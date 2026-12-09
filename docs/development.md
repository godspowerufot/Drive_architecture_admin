# Development

## Prerequisites

- Node.js 20+
- npm
- A reachable Ryde API origin

## Setup

```bash
npm install
cp .env.example .env.local
```

Set `VITE_API_BASE_URL` to the backend origin.

```bash
npm run dev
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run typecheck` | Strict TypeScript |
| `npm run build` | Typecheck + production bundle |
| `npm run preview` | Serve the production bundle |

## Local seed admin

For this environment the operations seed user is:

- Email: `admin@email.com`
- Password: provided by the Ryde admin team for this project (do not commit additional secrets)

Sign in from `/login`. You can also set the API base URL there.

## Conventions

- Do not call Axios from components
- Do not hardcode production URLs
- Mark unknown contracts as `TODO — Confirm API Contract`
- Keep DELETE behind a confirmation dialog
- Sanitize tokens, passwords, and OTP fields in the JSON viewer
