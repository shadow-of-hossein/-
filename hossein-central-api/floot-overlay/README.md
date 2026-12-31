# Floot Central API source overlay

This directory documents the Floot-native implementation that is active in the **Hossein Central API** project. It is not a full export of the Floot project; the runtime source remains in Floot, while this manifest records the overlay paths and architecture for review.

- Published app: https://serverapi88886.floot.app
- Runtime database/authentication: the existing Floot-managed PostgreSQL database and Floot OAuth resources.
- The legacy Node/Postgres prototype in the parent folder is not the deployment path.

## Architecture
- Email-first login, with the entered address checked against the verified Floot OAuth email.
- Backend spaces persisted in the existing centralRecords table, partitioned by authenticated user.
- Each space has an independent appId and API keys.
- Deleting a space revokes its active keys.
- Public data API: /_api/central/data
- Dedicated static IP is not exposed or guaranteed by the current Floot hosting setup.

## Source files changed in the Floot project
See [SOURCE-MANIFEST.md](./SOURCE-MANIFEST.md). The full Floot project scaffold and shared framework helpers remain managed by Floot; no OAuth credentials or API secrets are stored in this repository.

## Limits
Floot OAuth identifies the user to this app; it does not grant permission to create or manage separate Floot projects inside arbitrary visitors' accounts. The backend spaces are isolated namespaces in this app's database, not independent Floot projects.
