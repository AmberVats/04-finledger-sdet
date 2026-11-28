# FinLedger & FinUI — Enterprise Banking Microservices & React Design System Quality Gate

![CI Pipeline](https://github.com/AmberVats/04-finledger-sdet/actions/workflows/ci.yml/badge.svg)
![React](https://img.shields.io/badge/React-18-61DAFB.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)
![Storybook](https://img.shields.io/badge/Storybook-8-FF4785.svg)
![Playwright](https://img.shields.io/badge/Playwright-1.44-green.svg)
![Axe WCAG 2.1 AA](https://img.shields.io/badge/A11y-WCAG%202.1%20AA-blueviolet.svg)
![Jest & RTL](https://img.shields.io/badge/Jest%20Coverage->90%25-brightgreen.svg)
![Java](https://img.shields.io/badge/Java-17-orange.svg)
![REST Assured](https://img.shields.io/badge/REST%20Assured-5.4.0-blue.svg)
![Python](https://img.shields.io/badge/Python-3.11-yellow.svg)
![PyTest](https://img.shields.io/badge/PyTest-7.4.3-green.svg)
![Gatling](https://img.shields.io/badge/Gatling-3.10.3-red.svg)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg)

An enterprise-grade, full-stack financial ecosystem pairing **FinUI** (an accessible banking design system and frontend test automation suite) with **FinLedger** (a containerized double-entry microservices ledger and performance engineering backend).

Designed specifically for **UI Developer – React & Test Automation** roles, featuring:
- **WCAG 2.1 AA Automated Audits (`@axe-core/playwright`)**
- **Strict Jest + React Testing Library Coverage Gates (`>= 85%`)**
- **Component & Storybook Documentation (Storybook 8 + `@storybook/addon-a11y`)**
- **Consumer-Driven API Contract Validation (Ajv JSON Schema vs Backend Specs)**
- **Double-Entry Balance Invariants, Concurrency Atomicity & Gatling SLA Gates**

---

## 1. Full-Stack Architecture Overview

```
 ┌────────────────────────────────────────────────────────────────────────┐
 │                    FinUI Banking Design System                         │
 │        (React 18 + TypeScript + Storybook 8 + Accessible Tokens)       │
 │   • Button  • CurrencyInput  • AccountBadge  • TransactionTable  • Modal │
 └───────────────────────────────────┬────────────────────────────────────┘
                                     │
         ┌───────────────────────────┴───────────────────────────┐
         │                                                       │
         ▼                                                       ▼
 ┌───────────────────────────────┐               ┌───────────────────────────────┐
 │       Frontend QA Gates       │               │      Backend QA Gates         │
 │ • Jest + RTL (>85% Coverage)  │               │ • REST Assured Contract Tests │
 │ • Playwright Axe WCAG 2.1 AA  │               │ • PyTest SQL Reconciliation   │
 │ • Playwright API Contracts    │               │ • Postman / Newman CLI        │
 │ • Visual Snapshot Audits      │               │ • Gatling SLA Load Simulation │
 └───────────────┬───────────────┘               └───────────────┬───────────────┘
                 │                                               │
                 └───────────────────────┬───────────────────────┘
                                         │
                                         v
 ┌────────────────────────────────────────────────────────────────────────┐
 │                   FinLedger Banking Microservices Stack                │
 │  Account Service (FastAPI :8081)  <--->  Ledger Service (FastAPI :8082)│
 │                                   │                                    │
 │                                   v                                    │
 │                    PostgreSQL 16 Engine (:5432)                       │
 │         (accounts, transactions, audit_log with row-level locks)       │
 └────────────────────────────────────────────────────────────────────────┘
```

---

## 2. FinUI Component Library & Accessibility Matrix

All components in `finui/` are built with strictly typed React props, semantic HTML5 tags, CSS custom properties (`theme.css`), and WCAG 2.1 AA compliance:

| Component | Responsibility & Features | Accessibility (WCAG 2.1 AA) & ARIA | Storybook States |
| :--- | :--- | :--- | :--- |
| **`Button`** | Primary, secondary, danger, and ghost variants; loading spinner with state retention. | Visible `:focus-visible` outline, `aria-busy`, `aria-disabled`, accessible spinner. | Primary, Secondary, Danger, Ghost, Loading, WithIcons, Disabled, Sm/Lg |
| **`CurrencyInput`** | Formatted money input for ISO currencies (USD, EUR, GBP, INR, JPY); decimal precision. | `aria-invalid`, `aria-live="polite"` error container, `aria-describedby` helper text. | Default USD, EUR, GBP, INR, JPY, Error, Helper, Disabled |
| **`AccountBadge`** | Financial state badges (`ACTIVE`, `FROZEN`, `CLOSED`, `PENDING`, `COMPLETED`, `FAILED`). | `role="status"`, `aria-label="Status: {status}"`, semantic contrast tokens. | Active, Frozen, Closed, Pending, Completed, Failed, Small |
| **`TransactionTable`**| Accessible transaction ledger grid, sorting headers, loading skeleton, empty & error states. | `<caption className="sr-only">`, `aria-sort="ascending|descending"`, keyboard sort buttons. | With Data, Loading Skeleton, Empty State, Error With Retry |
| **`TransferModal`** | Transaction initiation dialog with focus trapping and account balance validation. | `role="dialog"`, `aria-modal="true"`, focus trap (`Tab`/`Shift+Tab`), `Escape` close, focus return. | Default Open, Submitting, With Error, Insufficient Funds |

---

## 3. Frontend QA Gates & Verification Results

### A. Jest + React Testing Library (Strict Coverage Gate)
Configured with strict coverage thresholds (`>= 85%` across statements, branches, functions, and lines):

```text
-----------------------|---------|----------|---------|---------|-----------------------------
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s           
-----------------------|---------|----------|---------|---------|-----------------------------
All files              |   93.04 |    89.82 |   97.14 |   93.75 |                             
 AccountBadge.tsx      |     100 |       95 |     100 |     100 |                             
 Button.tsx            |     100 |      100 |     100 |     100 |                             
 CurrencyInput.tsx     |   95.34 |     92.5 |     100 |    97.5 |                             
 TransactionTable.tsx  |   91.42 |     93.1 |     100 |   93.75 |                             
 TransferModal.tsx     |   91.01 |    80.35 |   93.75 |   90.58 |                             
-----------------------|---------|----------|---------|---------|-----------------------------
Test Suites: 5 passed, 5 total
Tests:       39 passed, 39 total (100% pass rate)
```

Run locally:
```bash
cd finui
npm run test:coverage
```

### B. Playwright Automated Accessibility & Visual Gate (`@axe-core/playwright`)
Audits all rendered Storybook stories against the full **WCAG 2.1 AA** rule suite (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`):
- Verifies zero console warnings/errors during component render.
- Validates 4.5:1 minimum color contrast ratios across all states and badges.
- Asserts focus trapping in interactive dialogs.

Run locally:
```bash
cd finui
npm run build-storybook
npx playwright test tests/playwright/storybook-visual.spec.ts
```

### C. Consumer-Driven API Contract Validation
Bridges the TypeScript types and component data models with the backend [account-schema.json](file:///D:/SDET%20PRojects/04-finledger-sdet/tests-java-restassured/src/test/resources/account-schema.json) and [transfer-schema.json](file:///D:/SDET%20PRojects/04-finledger-sdet/tests-java-restassured/src/test/resources/transfer-schema.json) using Ajv:
- Proves bidirectional compatibility between frontend models and microservice responses.
- Rejects schema drifts, type mismatches, and contract regressions.

Run locally:
```bash
cd finui
npx playwright test tests/playwright/contract-consumer.spec.ts
```

---

## 4. Backend Microservices & Performance Suite

### Microservices Breakdown
- **`account-service` (Port 8081):** FastAPI service managing account creation and atomic balance debit/credit adjustments with row-level locking (`SELECT ... FOR UPDATE`).
- **`ledger-service` (Port 8082):** FastAPI service orchestrating double-entry transfers, enforcing idempotency via duplicate key detection (`409 Conflict`), and logging audit records.
- **`PostgreSQL` (Port 5432):** Relational store containing `accounts`, `transactions`, and `audit_log` tables.

### Backend Test Execution
1. **Launch Services:**
   ```bash
   docker compose up -d --build
   ```

2. **Java + REST Assured Suite:**
   ```bash
   cd tests-java-restassured
   mvn clean test
   ```

3. **Python + PyTest SQL Reconciliation:**
   ```bash
   cd tests-python-pytest
   pip install -r requirements.txt
   pytest -v --html=pytest-report.html --self-contained-html
   ```

4. **Postman / Newman Collection:**
   ```bash
   npx newman run postman/FinLedger.postman_collection.json -e postman/local.postman_environment.json
   ```

5. **Gatling Load & Performance Simulation:**
   ```bash
   cd tests-java-restassured
   mvn gatling:test -Dgatling.simulationClass=perf.TransferLoadSimulation
   ```

---

## 5. CI/CD Quality Gate Pipeline (`.github/workflows/ci.yml`)

The GitHub Actions workflow triggers on push and pull requests with two parallel quality gates:

1. **`finui-quality-gate` (Frontend Design System & QA):**
   - TypeScript Typecheck (`tsc --noEmit`)
   - Jest + React Testing Library Coverage Gate (`>= 85%`)
   - Storybook 8 Static Bundle Build
   - Playwright Chromium Headless Execution (15/15 tests passing: Axe WCAG 2.1 AA + API Contract Suite)
   - Test Report & Coverage Artifact Archival
2. **`test-and-verify` (Backend Microservices Stack):**
   - Docker Compose container orchestration with automated health check poll
   - Java REST Assured & JUnit 5 contract execution
   - Python PyTest + SQL data reconciliation
   - Postman collection execution via Newman
   - Gatling performance SLA assertions ($p95 < 300\text{ ms}$, $> 99\%$ success)

---

## 6. Deutsche Bank Role Alignment Matrix (`R0403981`)

| Role Requirement | Project Implementation |
| :--- | :--- |
| **Enterprise Design Systems & Reusable Components** | [finui/src/components](file:///D:/SDET%20PRojects/04-finledger-sdet/finui/src/components) — 5 banking components (`Button`, `CurrencyInput`, `AccountBadge`, `TransactionTable`, `TransferModal`) with design tokens in [theme.css](file:///D:/SDET%20PRojects/04-finledger-sdet/finui/src/tokens/theme.css). |
| **Storybook Documentation** | [finui/.storybook](file:///D:/SDET%20PRojects/04-finledger-sdet/finui/.storybook) — Storybook 8 with `@storybook/addon-a11y` and stories covering all component states. |
| **Jest + React Testing Library** | 39 test cases with `@testing-library/user-event` achieving **93% statement coverage** with an enforced 85% gate. |
| **Automated Accessibility Testing** | `@axe-core/playwright` scanning all stories for WCAG 2.1 AA compliance with zero violations. |
| **Visual & Story Verification** | Playwright headless audits against `storybook-static` verifying interactive focus traps and rendering integrity. |
| **API Contract Testing** | Ajv schema validator testing frontend TypeScript types against backend [account-schema.json](file:///D:/SDET%20PRojects/04-finledger-sdet/tests-java-restassured/src/test/resources/account-schema.json) and [transfer-schema.json](file:///D:/SDET%20PRojects/04-finledger-sdet/tests-java-restassured/src/test/resources/transfer-schema.json). |
| **CI/CD Quality Gates** | GitHub Actions multi-job workflow enforcing full frontend and backend regression prevention. |

---

## 7. License

This project is licensed under the MIT License - see the LICENSE file for details.
