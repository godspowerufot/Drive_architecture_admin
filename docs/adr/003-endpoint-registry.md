# Context

The dashboard must list every documented operation without scattering paths through HTML.

# Decision

A typed `ENDPOINTS` registry in `src/api/endpoints.ts` is the source of truth for the explorer. Each item includes method, path, domain, auth flags, params, and contract status.

# Alternatives

- Hardcoded HTML tables
- Runtime OpenAPI import only
- Generating UI directly from Swagger UI

# Consequences

The explorer can filter, search, and inspect without duplicating paths. When the official OpenAPI file is available, the registry should be updated and `contractStatus` flipped to `documented`. Unknown paths are labeled **TODO — Confirm API Contract** instead of silently guessed in the UI.
