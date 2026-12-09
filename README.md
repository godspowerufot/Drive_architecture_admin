# Ryde Admin API Dashboard

Internal admin tool for monitoring and exercising the Ryde ride-hailing backend API.

## Purpose

Operators can:

- See API connectivity and environment
- Browse every documented endpoint by domain and HTTP method
- Inspect request/response payloads
- Execute tests against live APIs
- Manage drivers, vehicles, pricing, and rides
- Identify failing endpoints without polling mutating APIs

## Tech stack

- HTML, CSS, TypeScript
- Vite
- Axios (single shared client)
- Vanilla TypeScript modules (no UI framework)

The module layout is intentionally close to a future React/Next.js app: `api/`, `components/`, `pages/`, `services/`, `types/`.

## Folder structure

```
src/
  api/           Axios client, endpoint registry, domain API modules
  components/    Presentational UI
  config/        Environment
  pages/         Route views
  services/      Auth, health, endpoint execution
  store/         Small in-memory store
  styles/        Design tokens and layout
  types/         Shared TypeScript contracts
  utils/         Pure helpers
docs/
  adr/           Architecture decision records
```

## Environment variables

Copy `.env.example` to `.env.local`:

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Backend origin, no trailing slash |
| `VITE_API_PREFIX` | Path prefix, default `/api/v1` |
| `VITE_API_TIMEOUT` | Axios timeout in ms |
| `VITE_API_WITH_CREDENTIALS` | `true` only for cookie auth with a specific CORS origin (not `*`) |
| `VITE_APP_ENV` | `development` \| `staging` \| `production` |
| `VITE_HEALTH_PATH` | Health check path, default `/health` |

Never commit `.env` files or JWTs.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open the printed local URL (default `http://localhost:5173`).

Sign in with an admin account. Configure the API base URL on the login screen if it is not set in env.

## API configuration

The Axios instance reads `baseURL` on every request from:

1. Session override (Settings / login form)
2. `VITE_API_BASE_URL`

Paths in `src/api/endpoints.ts` are the dashboard source of truth. Where the OpenAPI contract was not available in this repo, entries are marked **TODO — Confirm API Contract**.

## Authentication

`src/services/auth.service.ts` owns login, logout, and token storage.

The Axios request interceptor attaches `Authorization: Bearer <token>` when a token exists. `401` responses clear the session.

Production should prefer HTTP-only cookies. This SPA uses `sessionStorage` plus in-memory fallback because there is no first-party BFF in this repository.

## Architecture decisions

See `docs/architecture.md` and `docs/adr/`.

## Testing

```bash
npm run typecheck
npm run build
```

Exercise endpoints from the Endpoint Explorer. Destructive methods require confirmation.

## Deployment

See `docs/deployment.md`.
# Drive_architecture_admin
# Drive_architecture_admin
