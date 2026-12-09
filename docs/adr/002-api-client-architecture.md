# Context

UI screens must talk to a REST backend with consistent auth, timeouts, error shape, and timing.

# Decision

Use a centralized Axios client in `src/api/client.ts`. Domain modules (`auth.api.ts`, `drivers.api.ts`, …) wrap that client. Components never import Axios.

# Alternatives

- `fetch` from components
- React Query / TanStack Query
- Multiple Axios instances per domain

# Consequences

API behavior is consistent. Interceptors can attach tokens, measure duration, and normalize errors in one place. Tests can mock a single module.
