# Context

Operators need health and latency signals without flooding the backend or mutating data.

# Decision

- Connectivity uses a dedicated health path (`VITE_HEALTH_PATH`), not a sweep of all routes.
- Endpoint status is recorded only after a user-initiated Test or an explicit **Check GET APIs** action.
- Check-all is limited to safe GET endpoints with no required path params.
- POST, PUT, and DELETE are never auto-executed.

# Alternatives

- Cron-style polling of every route
- Synthetic transactions for mutating APIs
- Trusting uptime only at the load balancer

# Consequences

Traffic stays low. Status stays honest: unchecked endpoints show **Not Checked**. Mutating admin actions remain explicit and confirmable.
