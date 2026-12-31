# Connection Center Floot Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the standalone admin-password flow with verified Floot sign-in and persistent per-user backend spaces.

**Architecture:** A static email gateway forwards to the existing Floot app. The Floot app verifies the entered email during its OAuth callback, then stores backend spaces and keys in its existing Floot database, scoped by authenticated user id.

**Tech Stack:** Existing Floot OAuth, React 19, TypeScript, Kysely/Postgres, Node test runner for the gateway.

**Spec:** docs/superpowers/specs/2026-12-31-connection-center-floot-auth-design.md

## Global Constraints
- Use only existing Floot resources; no paid infrastructure.
- Never treat typed email as authentication.
- Never claim per-visitor Floot project provisioning or a fixed IP.
- Keep every backend space and API key isolated by authenticated user and appId.

## Review Focus
- Email case/whitespace differences must normalize before comparison.
- A mismatched Floot account must not create an app session.
- A user must not read, rename, or delete another user's backend space.
- Deleting a space must revoke its active API keys.
- A user must retain their backend spaces after changing devices.

---

### Task 1: Email gateway

**Files:**
- Modify: connection-center/web/index.html
- Modify: connection-center/web/app.js
- Modify: connection-center/web/styles.css
- Modify: connection-center/tests/web.test.js

**Interfaces:**
- Consumes: an email address from the visitor.
- Produces: redirect to https://serverapi88886.floot.app/login#email=<encoded>.

- [ ] Add failing tests for the email-only form, absence of admin credentials, and fragment-based redirect.
- [ ] Run npm test in connection-center and confirm the new tests fail against the old screen.
- [ ] Replace the old API URL/password form with the responsive email gateway.
- [ ] Run the full Connection Center test suite and JavaScript syntax checks.

### Task 2: Floot OAuth email binding

**Files:**
- Modify: pages/login.tsx, pages/login.module.css
- Modify: components/OAuthButtonGroup.tsx, components/FlootLoginButton.tsx, components/OAuthLoginButton.tsx
- Modify: endpoints/auth/oauth_authorize_GET.schema.ts, endpoints/auth/oauth_authorize_GET.ts, endpoints/auth/oauth_callback_GET.ts
- Create: helpers/oauthEmail.tsx, helpers/oauthEmail.spec.tsx

**Interfaces:**
- Floot login button accepts the email entered on the login page.
- OAuth authorize stores a short-lived expected email; callback verifies it against the provider's verified email before account/session creation.

- [ ] Add helper tests for case-insensitive email matching.
- [ ] Run the helper test and confirm it fails before implementing the helper.
- [ ] Add email-first UI and pass the expected email through the OAuth authorize request.
- [ ] Verify the expected email in the OAuth callback before user lookup/creation.
- [ ] Run Floot tests and wait for type diagnostics.

### Task 3: Persistent backend spaces

**Files:**
- Create: endpoints/central/backends_GET.ts
- Create: endpoints/central/backends_POST.schema.ts
- Create: endpoints/central/backends_POST.ts
- Create: helpers/backendRecords.tsx, helpers/backendRecords.spec.tsx
- Modify: pages/_index.tsx, pages/_index.module.css, endpoints/central/health_GET.ts

**Interfaces:**
- GET /_api/central/backends returns only spaces owned by the authenticated user.
- POST /_api/central/backends supports create, rename, and delete.
- Delete also revokes all active keys belonging to that user's deleted space.

- [ ] Add helper tests for owner scoping and record key construction.
- [ ] Run tests and confirm they fail before implementation.
- [ ] Implement authenticated persistence using the existing centralRecords table.
- [ ] Replace localStorage backend storage with the authenticated endpoints.
- [ ] Add rename/delete actions and accurate managed-hosting/IP copy.
- [ ] Verify tests, endpoint type diagnostics, and preview behavior.

### Task 4: Repository alignment and final verification

**Files:**
- Modify: README.md
- Modify: connection-center/README.md
- Modify: hossein-central-api/README.md

- [ ] Document the Floot-hosted architecture and explicit limitations.
- [ ] Mark the standalone Node/Postgres server as a legacy prototype, not the deployment path.
- [ ] Run both repository CI workflows and review the resulting diffs.
- [ ] Do not merge or publish production changes until the final review step.
