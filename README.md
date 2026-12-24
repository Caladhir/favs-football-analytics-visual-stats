# FAVS Web

Football analytics dashboard with React, Vite, Tailwind and Supabase. Copy .env.example to .env.local and configure the public URL, anon key and API URL. Never supply privileged keys. Run npm ci, npm test, npm run build or npm run dev. The web server does not start collectors. The prediction widget and SQL downloads require the optional local API.

## TypeScript

Use Node 26 and npm 11. Run npm run typecheck, npm run lint, npm test and npm run build. The read-only Database projection is derived from PostgREST OpenAPI metadata, including nullable columns and relation targets. It does not declare write contracts. UUIDs and numeric provider IDs are separate types. Check unknown files at runtime before using them.

The optional local API defaults to http://127.0.0.1:8000. Start it separately. npm run api:types refreshes src/services/openapi.d.ts from /openapi.json while the local server is running. Keep environment files out of version control.

The live ticker uses the configured 25 competitions from Supabase. Optionally set VITE_RANKINGS_URL to a trusted public JSON feed with rankings ordered by rank and team.name, team.slug or rowName. Only the first 150 entries are used. The feed is read once per mount. Missing or unavailable rankings leave competition filtering active. Never put secrets in this URL.
