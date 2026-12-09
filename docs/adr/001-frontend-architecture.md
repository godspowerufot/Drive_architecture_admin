# Context

We needed an internal admin UI that can grow toward React/Next.js without rewriting HTTP, types, or endpoint metadata.

# Decision

Use Vite + TypeScript with small render functions (`el()`), a folder layout that mirrors React (`api`, `components`, `pages`, `services`), and a tiny pub/sub store.

# Alternatives

- React or Next.js immediately
- Alpine/Vue
- Server-rendered admin (Django/Rails)

# Consequences

The app stays dependency-light and fast to load. Full re-renders are acceptable at this size. A later React migration can keep the API layer intact.
