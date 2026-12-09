# API integration

## Client

`src/api/client.ts` creates one Axios instance.

Responsibilities:

- `baseURL` from environment or Settings override
- timeout
- JSON `Content-Type` (skipped for `FormData`)
- Bearer token
- request start timestamp
- response duration
- normalized errors
- `401/403/404/422/429/5xx` messaging

Normalized error:

```ts
{
  status: number;
  message: string;
  details?: unknown;
  requestId?: string;
  durationMs?: number;
}
```

Authorization headers are never copied into UI header maps or logs.

## Domain modules

| Module | Area |
| --- | --- |
| `auth.api.ts` | Register, verify email, login |
| `account.api.ts` | Password reset and account update |
| `drivers.api.ts` | Driver admin and driver-self operations |
| `vehicles.api.ts` | Vehicle admin |
| `pricing.api.ts` | Pricing configs and fare calculate |
| `rides.api.ts` | Ride admin and driver lifecycle |

## Registry

`src/api/endpoints.ts` lists every operation from the product brief.

Because this repository did not include an OpenAPI or Postman collection, **paths are inferred from operation names** and tagged `contractStatus: "todo"`. Confirm them against the backend before production use.

## Health

`GET {prefix}{VITE_HEALTH_PATH}` is used for connectivity. If that path 404s, the client tries `HEAD /` and reports that the dedicated health route needs confirmation.

## Safe GET refresh

**Check GET APIs** only runs GET endpoints that have no required path parameters. It never auto-invokes POST, PUT, or DELETE.
