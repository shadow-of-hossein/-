# Floot source manifest

These paths were updated in the active Floot project during the current implementation.

## New helpers and tests
- helpers/oauthEmail.tsx
- helpers/oauthEmail.spec.tsx
- helpers/oauthStatePayload.tsx
- helpers/oauthStatePayload.spec.tsx
- helpers/backendRecords.tsx
- helpers/backendRecords.spec.tsx

## Authentication and login
- components/OAuthLoginButton.tsx
- components/FlootLoginButton.tsx
- components/OAuthButtonGroup.tsx
- pages/login.tsx
- pages/login.module.css
- endpoints/auth/oauth_authorize_GET.ts
- endpoints/auth/oauth_authorize_GET.schema.ts
- endpoints/auth/oauth_callback_GET.ts

## Persistent backend spaces
- endpoints/central/backends_GET.ts
- endpoints/central/backends_POST.ts
- endpoints/central/backends_POST.schema.ts
- endpoints/central/health_GET.ts
- pages/_index.tsx
- pages/_index.module.css

## Existing endpoints used by the UI
- endpoints/central/keys_POST.ts
- endpoints/central/keys_POST.schema.ts
- endpoints/central/data_POST.ts
- endpoints/central/data_POST.schema.ts

The app's existing Floot database, OAuth credentials, session helpers, realtime provider, and other shared framework files were reused rather than duplicated.
