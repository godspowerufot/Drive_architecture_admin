# Architecture

## Layers

1. **UI** (`components/`, `pages/`, `app.ts`) renders state. It never imports Axios.
2. **Services** (`auth.service.ts`, `health.service.ts`, `endpoint.service.ts`) orchestrate use cases.
3. **API** (`api/client.ts`, `*.api.ts`) performs HTTP. Domain modules wrap the shared client.
4. **Registry** (`api/endpoints.ts`) is the source of truth for explorer rows.
5. **Types** describe contracts and do not import UI.
6. **Config** holds environment values.

## State

A small pub/sub store in `src/store/app.store.ts` holds route, filters, health, and endpoint statuses. No Redux.

## Routing

History API routes:

| Path | Page |
| --- | --- |
| `/` | Overview |
| `/endpoints` | Endpoint explorer |
| `/drivers` | Drivers |
| `/vehicles` | Vehicles |
| `/pricing` | Pricing |
| `/rides` | Rides |
| `/health` | API health |
| `/settings` | Settings |
| `/login` | Sign in |

## Status model

Endpoint runtime status is recorded only after a real request:

`operational | degraded | failed | unknown | loading`

Unchecked endpoints stay **Not Checked**. Health checks never execute POST, PUT, or DELETE automatically.

## Migration to React

Replace `el()` render functions with React components of the same names. Keep `api/`, `services/`, `types/`, and `config/` unchanged.
