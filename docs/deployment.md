# Deployment

## Build

```bash
npm ci
npm run build
```

The static site is emitted to `dist/`.

## Hosting

Serve `dist/` from any static host (S3, Cloudflare Pages, Nginx, Netlify). Configure fallback to `index.html` for history routes.

Example Nginx:

```
location / {
  try_files $uri /index.html;
}
```

## Environment

Vite inlines `VITE_*` variables at build time. Use separate builds or a runtime config injection strategy per environment.

Recommended:

- `VITE_APP_ENV=production`
- `VITE_API_BASE_URL` pointing at the production API origin
- TLS everywhere
- Cookie-based auth if a BFF is added

## Security

- Do not ship JWTs or API keys in the bundle
- Restrict the dashboard to a private network or SSO gateway
- Enable CORS on the API only for the dashboard origin
- Keep request timeout conservative
