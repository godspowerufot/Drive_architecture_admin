# Context

The dashboard must authenticate against the Ryde API without embedding secrets in source.

# Decision

- `auth.service.ts` is the only module that stores and clears tokens.
- Axios reads the token in a request interceptor.
- Tokens live in memory and `sessionStorage` (tab scoped), not `localStorage`.
- `withCredentials` is off by default. The Ryde API CORS header is `*`, which browsers reject when credentials mode is `include`.
- Cookie auth can be enabled with `VITE_API_WITH_CREDENTIALS=true` only if the API echoes a specific origin.
- `401` (except login) clears the session and returns the operator to `/login`.

# Alternatives

- HTTP-only cookies only (preferred once a BFF exists)
- localStorage JWT
- Per-page login handlers

# Consequences

Pages cannot “forget” to send auth. Session leakage is limited to the tab. A production BFF should move storage to HTTP-only cookies and stop holding JWTs in JavaScript.
