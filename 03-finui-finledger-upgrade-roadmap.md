# Project 3 Roadmap: Replace or Reframe FinLedger (`FinUI Banking Component Library`)

**Existing Repo:** `AmberVats/04-finledger-sdet`  
**Target Role Alignment:** Deutsche Bank — *UI Developer – React & Test Automation (R0403981)*  
**Why Change Project 3:** Currently `FinLedger` showcases `Java, REST Assured, PyTest, PostgreSQL, Gatling`. While banking domain + CI quality gates are relevant, `PyTest`/`PostgreSQL`/`Gatling` signal a backend SDET rather than a **React UI Developer & Frontend Test Automation** candidate.

Below are **two clear paths**: **Option A (Strongly Recommended)** directly hits the JD's *Preferred Experience* (*enterprise design systems, Storybook, reusable component libraries, visual regression, accessibility automation, API contract testing*). **Option B** shows how to reframe `FinLedger` if you want to keep the existing repo with minimal new coding.

---

## Option A (Recommended): Build `FinUI` — Banking Design System & QA Gate

**Repo Name:** Either a new repo `AmberVats/finui-design-system` (recommended) or a `packages/finui` frontend workspace inside `04-finledger-sdet`.

### 1. JD Requirements Covered by Option A
- **Enterprise design systems, Storybook, and reusable component libraries** (*Preferred Experience*)
- Strongly typed **React + TypeScript + HTML5 + CSS3** component architecture
- **Jest + React Testing Library** with strict coverage thresholds
- **Playwright** component/story testing, **visual regression**, **accessibility (`@axe-core/playwright`)**, and **API contract validation** in GitHub Actions

### 2. Target Folder Structure
```text
finui-design-system/
├── .storybook/
│   ├── main.ts                     # Storybook 8 + Vite/React-TS + addon-essentials + addon-a11y
│   └── preview.ts
├── src/
│   ├── tokens/
│   │   └── theme.css               # Design tokens (colors, spacing, typography, focus rings)
│   ├── components/
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.stories.tsx
│   │   │   └── Button.test.tsx     # Jest + RTL unit/a11y/interaction tests
│   │   ├── CurrencyInput/          # Formatted banking amount input + validation errors
│   │   ├── AccountBadge/           # Status tags (Active, Pending, Frozen)
│   │   ├── TransactionTable/       # Sortable, accessible ARIA table + empty/error states
│   │   └── TransferModal/          # Focus-trapped confirmation dialog (Esc, Tab trap)
│   └── index.ts                    # Tree-shakeable library export
├── tests/
│   ├── playwright/
│   │   ├── storybook-visual.spec.ts # Visual snapshot + Axe WCAG 2.1 AA across Storybook stories
│   │   └── contract-consumer.spec.ts # Validates component props/schema against FinLedger OpenAPI JSON
├── .github/workflows/ci.yml        # Lint -> Typecheck -> Jest coverage -> Build Storybook -> Playwright Gate
├── jest.config.ts
└── package.json
```

### 3. Step-by-Step Build Plan (Can Be Built in 3–5 Days)
- [ ] **Phase 1 — Core Components & Tokens (React + TypeScript):**
  - Build 5 banking-focused components (`Button`, `CurrencyInput`, `AccountBadge`, `TransactionTable`, `TransferModal`) using strict TypeScript interfaces and CSS custom properties (`theme.css`).
  - Prioritize **accessibility & keyboard UX**: visible `:focus-visible` outlines, `aria-sort`, modal focus trapping, `aria-live="polite"` validation feedback.
- [ ] **Phase 2 — Storybook Documentation:**
  - Set up **Storybook** with `@storybook/addon-a11y` and write stories for every state (`default`, `loading`, `disabled`, `error`, `mobile`).
- [ ] **Phase 3 — Jest + React Testing Library Coverage Gate:**
  - Write unit/interaction tests using `@testing-library/user-event` (keyboard navigation, decimal formatting in `CurrencyInput`, modal `Esc` close, sorting in `TransactionTable`).
  - Configure `jest.config.ts` with `coverageThreshold: { global: { branches: 85, functions: 85, lines: 85, statements: 85 } }`.
- [ ] **Phase 4 — Playwright Story Verification + API Contract Check + CI:**
  - Serve built Storybook (`npx http-server storybook-static`) in CI and run Playwright across all stories to verify:
    1. Zero console/page errors
    2. `@axe-core/playwright` WCAG 2.1 AA pass
    3. Visual regression snapshots (`toHaveScreenshot`)
  - Add a **REST API Contract Check** (validating `TransactionTable` TypeScript types/adapter against a sample `FinLedger` OpenAPI/JSON schema) to bridge your UI library with your `FinLedger` banking backend!

---

## Option B (Faster Alternative): Reframe `FinLedger` Without a Full Rebuild

If you don't have time before the application deadline to build a full Storybook library, **keep `04-finledger-sdet`**, add a lightweight **API Contract + Frontend Integration layer**, and reframe how it's presented:

### 1. What to Add/Update in `04-finledger-sdet`
- [ ] **OpenAPI / JSON Schema Contract Tests (TypeScript):**
  - Add a Playwright API (`APIRequestContext`) + TypeScript schema validation suite (using `zod` or `ajv`) verifying account, ledger, and transfer contracts between backend services and UI consumers.
- [ ] **De-emphasize Backend-Only Tools in `README.md` & Resume:**
  - Move `PyTest`, `PostgreSQL rollback`, and `Gatling` into a secondary "Backend/Load Verification" section in the README, and put **Dockerized Banking Services + API Contract Validation + GitHub Actions CI Quality Gates** at the top.

### 2. Why Option A Beats Option B for Deutsche Bank
- Deutsche Bank's JD explicitly lists **React**, **Jest + RTL**, **Storybook / Design Systems**, **Visual Regression**, and **Accessibility** across its core and preferred requirements.
- Option A gives you **3 out of 3 projects showcasing React + TypeScript**, while still tying into regulated banking/FinTech and CI quality gates.

---

## Verification Checklist (Option A)

- [ ] `npm run typecheck` (`tsc --noEmit`) passes with zero errors.
- [ ] `npm test -- --coverage` passes all Jest + RTL suites at `>= 85%` coverage.
- [ ] `npm run build-storybook` builds cleanly and Storybook runs locally with `@storybook/addon-a11y`.
- [ ] Playwright CI job runs visual + Axe checks against `storybook-static` in GitHub Actions and blocks merge on failure.
