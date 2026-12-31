# Floot Central API source overlay

This directory mirrors the application files changed in the active Floot project so the GitHub repository retains a reviewable source snapshot.

- Active Floot project: **Hossein Central API**
- Published app: https://serverapi88886.floot.app
- Runtime database/authentication: the existing Floot-managed PostgreSQL database and Floot OAuth resources.
- These files are an overlay on the Floot project, not a standalone Node application. Framework helpers such as the database/session implementation remain provided by Floot and are intentionally not duplicated here.

## Architecture
- Email-first login, with the entered address checked against the verified Floot OAuth email.
- Backend spaces persisted in the existing centralRecords table, partitioned by authenticated user.
- Each space has an independent appId and API keys.
- Deleting a space revokes its active keys.
- Public data API: /_api/central/data
- Dedicated static IP is not exposed or guaranteed by the current Floot hosting setup.

Do not deploy the legacy Node/Postgres prototype in the parent folder. Do not copy secrets or OAuth credentials into GitHub.
