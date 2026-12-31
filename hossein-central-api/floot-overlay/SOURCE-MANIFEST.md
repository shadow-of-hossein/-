# Floot source manifest

## New helpers and tests
- helpers/oauthEmail.tsx
- helpers/oauthEmail.spec.tsx
- helpers/oauthStatePayload.tsx
- helpers/oauthStatePayload.spec.tsx
- helpers/backendRecords.tsx
- helpers/backendRecords.spec.tsx

## New endpoints
- endpoints/central/backends_GET.ts
- endpoints/central/backends_POST.ts
- endpoints/central/backends_POST.schema.ts
- endpoints/central/health_GET.ts

## Page source snapshots
- pages/login.tsx
- pages/login.module.css
- pages/_index.tsx
- pages/_index.module.css.append

## Targeted patches to existing Floot files
- patches/auth-ui.patch — OAuthLoginButton, FlootLoginButton, OAuthButtonGroup.
- patches/auth-endpoints.patch — oauth_authorize_GET and oauth_callback_GET.
- endpoints/auth/oauth_authorize_GET.schema.ts — updated schema/client helper.

## Existing endpoints used by the dashboard
- endpoints/central/keys_POST.ts
- endpoints/central/keys_POST.schema.ts
- endpoints/central/data_POST.ts
- endpoints/central/data_POST.schema.ts

The app's existing Floot database, OAuth credentials, session helpers, realtime provider, and other shared framework files were reused rather than duplicated. Copy the overlay files into the matching paths in the Floot project; apply the patch files to the existing components and endpoints.
