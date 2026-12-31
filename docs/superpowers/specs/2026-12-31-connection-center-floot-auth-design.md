# Connection Center — Floot account sign-in and persistent backends

## Intent
The first screen asks for the visitor's Floot account email, then starts Floot's official OAuth sign-in. The verified email must match the email entered before the dashboard is unlocked. Each signed-in app user sees only their own backend spaces and API keys, persisted in the existing Floot-managed database.

## Goals
- Remove the obsolete API URL + administrator password form.
- Use the existing Floot OAuth provider and server-side email verification.
- Persist backend spaces across devices and sessions, partitioned by authenticated app user.
- Keep API keys independently revocable and data isolated by appId.
- Show real API/backend URLs and clearly state that Floot does not expose a dedicated fixed IP for this project.

## Non-goals and limits
- Email entry is not authentication; the OAuth callback must verify the account.
- Floot OAuth identifies a Floot user for this app. It does not grant permission to create or manage separate Floot projects inside arbitrary visitors' Floot accounts.
- Backend spaces are independent namespaces in the Central API's existing Floot database, not separate Floot projects.
- Do not invent a static IP, WebSocket endpoint, or infrastructure resource not exposed by Floot.
- No paid VPS, external database, or paid provider.

## Approaches
1. Keep the standalone Node/Postgres server and ask for an API URL/password — rejected because it requires external infrastructure and contradicts the Floot-account flow.
2. Build a browser-only email gate with no verified sign-in — rejected because anyone could type another person's email.
3. Use Floot OAuth with a server-side expected-email check and persist backend spaces in the existing Floot database — selected because it uses the resources already provisioned and keeps ownership checks server-side.

## Design
- Connection Center's static entry page validates an email and forwards it in the URL fragment to the published Floot app, avoiding sending it as a query parameter.
- The Floot login page pre-fills that email and starts the existing Floot OAuth flow.
- The OAuth authorize endpoint stores a short-lived email intent server-side; the callback compares it with the verified Floot email before creating a user/session.
- Backend spaces are read/written through authenticated endpoints and keyed by user id. Deleting a space revokes its active API keys.
- The API base remains the published Floot app origin; the endpoint is /_api/central/data. Each space gets its own appId and API key.
- UI states explicitly that no dedicated fixed IP is available from the current Floot hosting setup.

## Constraints
- Keep the existing Floot-managed database, OAuth credentials, and authentication/session implementation.
- Do not expose OAuth client secrets or API key hashes.
- All ownership decisions are server-side; never trust a user id sent by the browser.
- Keep the existing public data endpoint's bearer-key check and per-app isolation.
