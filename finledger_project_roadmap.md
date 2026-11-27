# Project Roadmap: FinLedger Microservices QA & Load Suite (`04-finledger-sdet`)

> **Goal:** Build a FinTech/Banking microservices test automation & performance engineering portfolio project that directly covers every core requirement in the Deutsche Bank SDET JD (`Java`, `REST Assured`, `Python`, `PyTest`, `SQL`, `Postman/Bruno`, `Gatling`, `Microservices`, `Docker`, `GitHub Actions`).

---

## 1. Architecture Overview

You will build a lightweight, containerized **2-microservice banking ledger** plus a **multi-layered QA & Performance suite** in one clean repository:

```text
04-finledger-sdet/
├── docker-compose.yml                  # Spins up postgres + account-service + ledger-service
├── services/
│   ├── account-service/                # Minimal FastAPI or Spring Boot service (accounts & balances)
│   └── ledger-service/                 # Minimal service calling account-service + writing ledger rows
├── db/
│   └── init.sql                        # PostgreSQL schema (accounts, transactions, audit_log)
├── tests-java-restassured/             # Maven: Java 17 + REST Assured + JUnit 5 + Gatling
│   ├── pom.xml
│   └── src/test/java/
│       ├── api/                        # Contract, schema, error-handling, service-to-service tests
│       └── perf/                       # Gatling Java DSL load simulations
├── tests-python-pytest/                # Python + PyTest + psycopg2 + httpx
│   ├── requirements.txt
│   └── tests/                          # E2E API + SQL integrity & reconciliation tests
├── postman/
│   ├── FinLedger.postman_collection.json
│   └── local.postman_environment.json
├── .github/
│   └── workflows/
│       └── ci.yml                      # Runs Docker stack + REST Assured + PyTest + Newman + Gatling
└── README.md                           # Architecture diagram, run commands, sample reports
```

---

## 2. Phase-by-Phase Build Plan

### Phase 1: Lightweight Microservices + PostgreSQL (`Day 1`)
Keep the System Under Test (SUT) intentionally small so **80% of your effort goes into testing**, not app boilerplate.

- **Database (`PostgreSQL`):**
  - `accounts(id, owner_name, currency, balance, status, created_at)`
  - `transactions(id, from_account_id, to_account_id, amount, idempotency_key, status, created_at)`
- **`account-service` (Port `8081`):**
  - `POST /accounts` — Create account (validates currency & initial deposit >= 0)
  - `GET /accounts/{id}` — Fetch account & balance (`404` if missing)
  - `POST /accounts/{id}/adjust` — Internal debit/credit endpoint called by `ledger-service`
- **`ledger-service` (Port `8082`):**
  - `POST /transfers` — Transfers funds between two accounts:
    - Calls `account-service` to verify & update balances
    - Enforces `idempotency_key` (`409 Conflict` or cached response on duplicate key)
    - Rejects insufficient balance (`422 Unprocessable Entity`) or frozen account (`403 Forbidden`)
    - Persists record in `transactions` table
  - `GET /transfers/{id}` — Fetch transfer status & audit details
- **Deliverable:** `docker compose up -d` starts all 3 containers cleanly with healthchecks.

---

### Phase 2: Java + REST Assured API & Microservices Suite (`Day 2`)
Focus on **contract testing, service-to-service flows, and negative edge cases** using Java 17, Maven, JUnit 5, and REST Assured (`json-schema-validator`).

- **Test Scenarios to Implement:**
  1. **Contract & Schema Validation:** Validate JSON schema, headers, and field types for `POST /accounts` and `POST /transfers`.
  2. **Service-to-Service Integration:** Trigger transfer in `ledger-service` and verify updated balances in `account-service`.
  3. **Idempotency & Concurrency Safety:** Replay identical `idempotency_key` twice; verify funds are only debited once.
  4. **Error Handling Matrix:**
     - `400` on negative/zero transfer amount or malformed payload
     - `404` on non-existent source/destination account
     - `422` on insufficient funds (verify balance remains unchanged)
- **Deliverable:** `mvn test` passes in `tests-java-restassured/` and generates Surefire/Allure reports.

---

### Phase 3: Python + PyTest + SQL Database Validation Suite (`Day 3`)
Demonstrate **Python (`PyTest`)** and **SQL data integrity verification** directly against PostgreSQL.

- **Test Scenarios to Implement:**
  1. **End-to-End Persistence Check:** Call `POST /transfers`, query PostgreSQL via `psycopg2`, and assert exact `transactions` row state and updated `accounts.balance`.
  2. **Double-Entry Reconciliation Query:** Execute a `SUM()` SQL query across `accounts` and `transactions` after a batch of transfers to prove zero money creation/loss (total system balance invariant).
  3. **Rollback / Atomicity Validation:** Trigger a failing transfer (e.g., destination account missing or insufficient funds) and verify via SQL that **no partial debit or orphan transaction row** exists.
  4. **Parametrized Boundary Tests:** Use `@pytest.mark.parametrize` for decimal precision (`0.01`, `999999.99`), currency mismatch, and same-account transfer rejection.
- **Deliverable:** `pytest -v --html=report.html` passes cleanly with clear SQL assertions.

---

### Phase 4: Postman / Bruno Collection + Newman (`Day 4`)
Provide an interactive API collection that QA and developers can run locally or in CI.

- Create `FinLedger.postman_collection.json` (can also be imported directly into **Bruno**):
  - Folder 1: **Health & Smoke**
  - Folder 2: **Account Lifecycle** (with Postman `pm.test(...)` assertions & `pm.environment.set("accountId", ...)` chaining)
  - Folder 3: **Transfer & Negative Cases**
- Verify CLI execution via **Newman**:
  ```bash
  npx newman run postman/FinLedger.postman_collection.json -e postman/local.postman_environment.json
  ```

---

### Phase 5: Gatling Performance & Load Testing (`Day 5`)
Use **Gatling Java DSL** (`io.gatling.highcharts:gatling-maven-plugin`) inside `tests-java-restassured/` so Java stays clean and unified.

- **Simulation Scenarios (`TransferLoadSimulation.java`):**
  - **Setup:** Seed test accounts via REST API before load injection.
  - **Load Profile:** Ramp up to `50 concurrent users/sec` over `60 seconds` mixing `GET /accounts/{id}` (70%) and `POST /transfers` (30%).
  - **SLA Assertions in Gatling:**
    - `global().responseTime().percentile3().lt(300)` (p95 < 300ms)
    - `global().successfulRequests().percent().gt(99.0)` (< 1% failure rate)
- **Deliverable:** `mvn gatling:test` produces an interactive HTML performance report; record your **actual observed p95 latency and RPS** for your README and resume!

---

### Phase 6: GitHub Actions CI/CD Quality Gate (`Day 6`)
Tie everything together in `.github/workflows/ci.yml`:
1. Checkout code & start `docker compose up -d --wait`.
2. Run **Java REST Assured** suite (`mvn test`).
3. Run **Python PyTest + SQL** suite (`pytest`).
4. Run **Postman/Newman** collection.
5. Run a short **Gatling smoke load profile** (e.g., 15–20s in CI) and fail the build if SLA assertions fail.
6. Upload Surefire, PyTest HTML, and Gatling HTML reports as GitHub Actions artifacts.
7. Teardown with `docker compose down -v`.

---

## 3. Interview Prep Checklist (Be Ready to Explain)
Once built, make sure you can answer:
- Why did you test **idempotency** and **double-entry balance invariants** in SQL?
- How does **REST Assured** handle schema validation and serialization (POJOs / Jackson)?
- Why use **PyTest fixtures & parametrization** alongside SQL checks?
- What is the difference between **p95 / p99 latency** vs. average latency in **Gatling**, and how did you set your SLA thresholds?
- How does your **GitHub Actions** workflow act as a release quality gate?
