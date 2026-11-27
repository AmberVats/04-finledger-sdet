# FinLedger Microservices QA & Performance Engineering Suite (`04-finledger-sdet`)

![CI Pipeline](https://github.com/AmberVats/04-finledger-sdet/actions/workflows/ci.yml/badge.svg)
![Java](https://img.shields.io/badge/Java-17-orange.svg)
![REST Assured](https://img.shields.io/badge/REST%20Assured-5.4.0-blue.svg)
![Python](https://img.shields.io/badge/Python-3.11-yellow.svg)
![PyTest](https://img.shields.io/badge/PyTest-7.4.3-green.svg)
![Gatling](https://img.shields.io/badge/Gatling-3.10.3-red.svg)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)

A production-grade banking and financial ledger microservices test automation & performance engineering suite. Designed for high-reliability financial systems, featuring contract testing, database invariants validation, double-entry reconciliation, idempotency enforcement, and high-throughput load simulations.

---

## 1. Architecture Overview

```
                      +-----------------------------+
                      |   Test Suites & Clients     |
                      | (REST Assured/PyTest/Newman)|
                      +--------------+--------------+
                                     |
                                     v
                       +---------------------------+
                       |       Ledger Service      |
                       |       (Port: 8082)        |
                       |  - POST /transfers        |
                       |  - GET  /transfers/{id}   |
                       +-------------+-------------+
                                     |
                  +------------------+------------------+
                  |                                     |
                  v                                     v
    +---------------------------+         +---------------------------+
    |      Account Service      |         |     PostgreSQL Database   |
    |       (Port: 8081)        |         |        (Port: 5432)       |
    |  - POST /accounts         |-------->|  - accounts table         |
    |  - GET  /accounts/{id}    |         |  - transactions table     |
    |  - POST /adjust (internal)|         |  - audit_log table        |
    +---------------------------+         +---------------------------+
```

### Microservices Breakdown
- **`account-service` (Port 8081):** Manages account lifecycle, balance verification, and atomic balance debit/credit adjustments with row-level locking (`SELECT ... FOR UPDATE`).
- **`ledger-service` (Port 8082):** Orchestrates transfers between accounts, enforces currency matching, guarantees idempotency via cached duplicate handling (`409 Conflict`), and records audit trails.
- **`PostgreSQL` (Port 5432):** Relational store containing `accounts`, `transactions`, and `audit_log` tables with integrity constraints, UUID primary keys, and foreign keys.

---

## 2. Repository Structure

```text
04-finledger-sdet/
├── docker-compose.yml                  # Spins up postgres + account-service + ledger-service
├── services/
│   ├── account-service/                # FastAPI service (accounts & balances)
│   │   ├── Dockerfile
│   │   ├── main.py
│   │   └── requirements.txt
│   └── ledger-service/                 # FastAPI service (transfers & idempotency)
│       ├── Dockerfile
│       ├── main.py
│       └── requirements.txt
├── db/
│   └── init.sql                        # PostgreSQL schema & initial seed data
├── tests-java-restassured/             # Maven: Java 17 + REST Assured + JUnit 5 + Gatling
│   ├── pom.xml
│   └── src/test/
│       ├── java/
│       │   ├── api/                    # Contract, schema & service-to-service tests
│       │   │   ├── BaseTest.java
│       │   │   ├── AccountServiceTest.java
│       │   │   └── TransferServiceTest.java
│       │   └── perf/                   # Gatling Java DSL load simulations
│       │       └── TransferLoadSimulation.java
│       └── resources/                  # JSON Schema definitions
│           ├── account-schema.json
│           └── transfer-schema.json
├── tests-python-pytest/                # Python + PyTest + psycopg2 + httpx
│   ├── requirements.txt
│   └── tests/
│       ├── conftest.py                 # Shared fixtures (DB connection, API client)
│       ├── test_e2e_persistence.py     # E2E API-to-DB persistence verification
│       ├── test_double_entry_reconciliation.py # SQL sum invariants & reconciliation
│       ├── test_rollback_atomicity.py  # Zero-leakage rollback & atomicity checks
│       └── test_boundary_parametrized.py # Precision, currency & edge-case matrix
├── postman/
│   ├── FinLedger.postman_collection.json # Automated test collection (Newman-ready)
│   └── local.postman_environment.json   # Local environment configuration
├── .github/
│   └── workflows/
│       └── ci.yml                      # Complete CI/CD quality gate pipeline
├── .gitignore
└── README.md
```

---

## 3. Technology Stack

| Domain | Technology / Tool | Version | Purpose |
|---|---|---|---|
| **Microservices** | Python / FastAPI / Uvicorn | 3.11 | High-performance asynchronous microservices |
| **Database** | PostgreSQL | 16 (Alpine) | Relational database with transactional atomicity |
| **Containers** | Docker & Docker Compose | 3.8+ | Microservice containerization and local orchestration |
| **Java QA** | Java / REST Assured / JUnit 5 | Java 17 | Contract testing, JSON schema validation, error matrix |
| **Performance** | Gatling Java DSL | 3.10.3 | High-throughput load simulations & SLA assertions |
| **Python QA** | PyTest / psycopg2 / HTTPX | 3.11 | Database invariants, double-entry reconciliation, SQL asserts |
| **API Automation** | Postman / Newman | 20+ | Interactive API collection and CLI CI execution |
| **CI/CD** | GitHub Actions | v4 | Automated quality gate on pushes and pull requests |

---

## 4. Quick Start

### Prerequisites
- [Docker](https://www.docker.com/) & Docker Compose
- [Java 17](https://adoptium.net/) & [Maven 3.8+](https://maven.apache.org/)
- [Python 3.11+](https://www.python.org/)
- [Node.js 18+](https://nodejs.org/) (for Newman)

### 1. Launch Services
```bash
docker compose up -d --build
```

### 2. Verify Health
```bash
# Account Service
curl -s http://localhost:8081/health

# Ledger Service
curl -s http://localhost:8082/health
```

---

## 5. Test Suites Execution

### A. Java + REST Assured Test Suite
Validates API contracts, JSON schemas, headers, status codes, and service-to-service integration:
```bash
cd tests-java-restassured
mvn clean test
```
*Key Scenarios Covered:*
- JSON Schema validation using `account-schema.json` and `transfer-schema.json`
- Service-to-service verification: transferring funds debits source and credits destination
- Idempotency safety: replaying the same `idempotency_key` returns `409 Conflict` and prevents double debits
- Negative error matrix: `400` (bad format), `403` (frozen account), `404` (non-existent entity), `422` (insufficient funds)

### B. Python + PyTest + SQL Verification Suite
Executes E2E flows against the API and inspects PostgreSQL directly for data integrity:
```bash
cd tests-python-pytest
pip install -r requirements.txt
pytest -v --html=pytest-report.html --self-contained-html
```
*Key Scenarios Covered:*
- **E2E Persistence:** Verifies API transfer triggers exact row insertion in `transactions` and `audit_log` tables
- **Double-Entry Reconciliation:** Proves that $\sum (\text{balances})$ remains strictly invariant across batch transactions (zero money creation/loss)
- **Rollback & Atomicity:** Asserts that failed transfers leave zero orphan rows or partial debits
- **Parametrized Boundaries:** Precision tests (`0.01` to `10000.00`), currency mismatch rejection (`USD` vs `EUR`), and self-transfer rejection

### C. Postman / Newman CLI Automation
```bash
npx newman run postman/FinLedger.postman_collection.json \
  -e postman/local.postman_environment.json \
  --reporters cli
```
*Features:*
- Dynamic environment variable chaining (`pm.environment.set`)
- Dynamic UUID generation for idempotency keys
- Automated validation of response payloads and status codes

### D. Gatling Performance & Load Testing
```bash
cd tests-java-restassured
mvn gatling:test -Dgatling.simulationClass=perf.TransferLoadSimulation
```
*Load Profile & SLA Invariants:*
- **Traffic Mix:** 70% `GET /accounts/{id}` (read load) + 30% `POST /transfers` (write transactions)
- **Load Curve:** Ramp up to 50 concurrent users/second over 60 seconds
- **SLA Assertions:**
  - $p95 \text{ response time} < 300\text{ ms}$
  - Overall successful request rate $> 99.0\%$
- An interactive HTML performance report is automatically generated in `target/gatling/`.

---

## 6. API Reference

### Account Service (`http://localhost:8081`)

| Method | Endpoint | Request Body | Description |
|---|---|---|---|
| `GET` | `/health` | None | Service health status |
| `POST` | `/accounts` | `{"owner_name": string, "currency": "USD", "initial_deposit": number}` | Create a new account |
| `GET` | `/accounts/{id}` | None | Retrieve account and current balance |
| `POST` | `/accounts/{id}/adjust` | `{"amount": number, "reference": string}` | Internal balance debit/credit adjustment |

### Ledger Service (`http://localhost:8082`)

| Method | Endpoint | Request Body | Description |
|---|---|---|---|
| `GET` | `/health` | None | Service & dependency health status |
| `POST` | `/transfers` | `{"from_account_id": UUID, "to_account_id": UUID, "amount": number, "idempotency_key": string}` | Transfer funds between accounts |
| `GET` | `/transfers/{id}` | None | Retrieve transfer status and audit details |

---

## 7. CI/CD Quality Gate Pipeline

The GitHub Actions workflow (`.github/workflows/ci.yml`) executes on every push and PR:
1. **Container Orchestration:** Spins up PostgreSQL, `account-service`, and `ledger-service` with automated healthcheck waits.
2. **Contract Testing:** Runs the Java REST Assured & JUnit 5 suite.
3. **Data Integrity Testing:** Runs PyTest SQL validation and reconciliation queries.
4. **Collection Automation:** Executes the Postman suite via Newman CLI.
5. **Load Testing:** Executes Gatling load simulation and validates SLA thresholds.
6. **Artifact Archival:** Publishes Surefire reports, PyTest HTML, and Gatling graphs as build artifacts.
7. **Clean Teardown:** Ensures Docker containers and volumes are purged.

---

## 8. License

This project is licensed under the MIT License - see the LICENSE file for details.
