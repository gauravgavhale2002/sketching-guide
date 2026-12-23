# CreateVerse

CreateVerse is a creative platform for drawing, coloring, saving private
artwork, and eventually creating printed coloring books. The current increment
is a Phase 1 responsive web app and REST API foundation.

## Architecture and roadmap

See [CREATEVERSE-ARCHITECTURE.md](./CREATEVERSE-ARCHITECTURE.md) for the system
architecture, target folder structure, ER diagram, API inventory, UI concepts,
roadmap, deployment design, and indicative cost assumptions.

## Run locally

Requirements: Java 21, Maven 3.9+, Node.js 20+, npm 10+, and Docker (for the
local PostgreSQL service).

1. Start PostgreSQL: `docker compose up -d postgres`
2. Start the API: `cd backend; mvn spring-boot:run`
3. Start the web app in another terminal: `cd frontend; npm install; npm run dev`
4. Open the Vite URL (normally `http://localhost:5173`).

The local API listens on port 8080. The frontend proxies `/api` requests to it.
Registration and sign-in use JWT access tokens; the current web client keeps the
token in session storage. This is a development foundation, not a production
identity or child-safety system. The first release is for independent account
holders who attest that they meet the minimum age in their country. Child and
family accounts are not available. Configure `JWT_SECRET` with a unique random
secret of at least 32 bytes in every deployed environment.

## Phase 1 scope

- Account registration/login, authenticated profile lookup, and private
  artwork CRUD backed by PostgreSQL.
- Responsive drawing workspace with brush/eraser, color and brush-size
  controls, undo/redo, an original garden coloring page with fill, save, and
  PNG export.
- Local-first canvas operation; saving to the server requires sign-in.
- No live AI, payment, fulfillment, cloud deployment, or mobile integration.
  Those require selected providers and verified credentials/contracts.

Artwork documents are persisted as JSON in PostgreSQL for this initial phase.
Before production scale, move rendered image assets to private object storage,
add signed URLs and scanning, and review retention, privacy, security, and
parental-consent requirements for each launch market.

## Validation

From `backend`, run `mvn test`.
From `frontend`, run `npm run build`.
