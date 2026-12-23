# CreateVerse — Product and System Architecture

This document defines the intended global product architecture and the scope of
the first implementation increment. Phase 1 is a responsive web application
with a Spring Boot API, registration/login, a private artwork gallery, and
browser-based drawing/coloring. It does not claim that payments, AI generation,
printing, mobile apps, or regulatory compliance are already implemented.

## 1. System architecture

```mermaid
flowchart LR
  Browser[Responsive React + TypeScript web app]
  Mobile[Future React Native apps]
  CDN[CDN / static web hosting]
  API[Spring Boot REST API]
  DB[(PostgreSQL)]
  Redis[(Redis cache / rate limits)]
  Object[(Private object storage)]
  AI[Configurable image generation provider]
  Pay[Country-appropriate payment providers]
  POD[Print-on-demand providers]
  Email[Transactional email provider]
  Ops[Logs, metrics, tracing, alerts]

  Browser --> CDN
  Browser -->|HTTPS / JWT| API
  Mobile -. future shared API .-> API
  API --> DB
  API -. optional .-> Redis
  API -->|signed upload/download URLs| Object
  API -. safety-checked requests .-> AI
  API -. hosted checkout / verified webhooks .-> Pay
  API -. fulfillment API .-> POD
  API -. .-> Email
  API --> Ops
```

### Boundaries and operational principles

- The Spring Boot API owns authorization, validation, entitlements, credit
  accounting, order state, and provider webhooks. Clients never receive
  provider secrets.
- PostgreSQL is the source of truth. Redis is optional and never the only store
  for money, credits, consent, or artwork metadata.
- Artwork bytes belong in private object storage. The database stores metadata,
  ownership, visibility, and object keys. Use short-lived signed URLs and
  malware/content checks before accepting uploads.
- AI, payment, email, and print providers are behind provider interfaces.
  Select providers only after country coverage, age requirements, commercial
  terms, privacy, and operational capability are reviewed.
- Default artwork visibility is private. Child accounts need age-appropriate
  onboarding, parental-consent workflows where applicable, and data-minimizing
  defaults before launch.
- Use TLS, managed secrets, least-privilege roles, audit trails for admin
  actions, backups, retention policies, and regional privacy/legal review.
- Mobile apps will reuse REST contracts and shared business rules; they are not
  included in the Phase 1 deliverable.

## 2. Project folder structure

```text
createverse/
├── CREATEVERSE-ARCHITECTURE.md
├── README.md
├── .gitignore
├── docker-compose.yml                 # local PostgreSQL for development
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/createverse/
│       │   ├── auth/                  # registration, login, JWT
│       │   ├── artwork/               # projects, artwork, layers
│       │   ├── category/
│       │   ├── config/
│       │   ├── common/                # errors, validation, API response
│       │   └── user/
│       ├── main/resources/
│       │   ├── application.yml
│       │   └── db/migration/
│       └── test/
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── app/                       # app shell and routes
        ├── components/
        ├── features/
        │   ├── auth/
        │   ├── drawing/
        │   └── gallery/
        ├── lib/                       # API client and session
        └── styles/
```

The tree is the target organization; implementation can grow by feature while
keeping API, UI, and persistence boundaries explicit.

## 3. Database ER diagram

```mermaid
erDiagram
  USER ||--|| USER_PROFILE : has
  USER ||--o{ PARENT_CONSENT : is_child
  USER ||--o{ DRAWING_PROJECT : owns
  USER ||--o{ ARTWORK : owns
  ARTWORK_CATEGORY ||--o{ ARTWORK : classifies
  DRAWING_PROJECT ||--o{ DRAWING_LAYER : contains
  DRAWING_PROJECT ||--o| ARTWORK : publishes_as
  USER ||--o{ SUBSCRIPTION : holds
  USER ||--o{ AI_USAGE_CREDIT : receives
  USER ||--o{ AI_IMAGE_GENERATION : requests
  USER ||--o{ COLORING_BOOK : creates
  COLORING_BOOK ||--o{ COLORING_BOOK_PAGE : contains
  USER ||--o{ PAYMENT : makes
  USER ||--o{ SHIPPING_ADDRESS : saves
  PRODUCT ||--o{ PRINT_ORDER : ordered_as
  USER ||--o{ PRINT_ORDER : places
  PRINT_ORDER }o--|| SHIPPING_ADDRESS : ships_to
  USER ||--o{ ACHIEVEMENT : earns
  ADMIN ||--o{ AUDIT_LOG : creates

  USER {
    uuid id PK
    string email UK
    string password_hash
    string role
    string account_status
    datetime created_at
  }
  USER_PROFILE {
    uuid user_id PK,FK
    string display_name
    string country_code
    string locale
    string age_band
  }
  PARENT_CONSENT {
    uuid id PK
    uuid child_user_id FK
    string guardian_contact_hash
    string status
    datetime verified_at
  }
  ARTWORK_CATEGORY {
    uuid id PK
    string name
    boolean active
  }
  ARTWORK {
    uuid id PK
    uuid owner_id FK
    uuid category_id FK
    string title
    string object_key
    string visibility
  }
  DRAWING_PROJECT {
    uuid id PK
    uuid owner_id FK
    string title
    int canvas_width
    int canvas_height
    json document
    datetime updated_at
  }
  DRAWING_LAYER {
    uuid id PK
    uuid project_id FK
    string name
    int sort_order
    json document
  }
  SUBSCRIPTION {
    uuid id PK
    uuid user_id FK
    string plan
    string status
    string provider_reference
  }
  AI_USAGE_CREDIT {
    uuid id PK
    uuid user_id FK
    int balance
    datetime updated_at
  }
  AI_IMAGE_GENERATION {
    uuid id PK
    uuid user_id FK
    string prompt
    string status
    string provider_reference
  }
  COLORING_BOOK {
    uuid id PK
    uuid owner_id FK
    string title
    string size
    string status
  }
  COLORING_BOOK_PAGE {
    uuid id PK
    uuid book_id FK
    int page_number
    uuid artwork_id FK
  }
  PAYMENT {
    uuid id PK
    uuid user_id FK
    string provider
    string currency
    bigint amount_minor
    string status
  }
  PRODUCT {
    uuid id PK
    string sku UK
    string product_type
    string status
  }
  SHIPPING_ADDRESS {
    uuid id PK
    uuid user_id FK
    string country_code
    string encrypted_address
  }
  PRINT_ORDER {
    uuid id PK
    uuid user_id FK
    uuid product_id FK
    uuid address_id FK
    string status
    string currency
    bigint amount_minor
  }
  ACHIEVEMENT {
    uuid id PK
    uuid user_id FK
    string achievement_code
    datetime earned_at
  }
  ADMIN {
    uuid id PK
    string user_id FK
    string role
  }
  AUDIT_LOG {
    uuid id PK
    uuid admin_id FK
    string action
    string target
    datetime created_at
  }
```

Use UUID primary keys, UTC timestamps, explicit ownership foreign keys, unique
constraints for identities/provider event IDs, and database migrations rather
than production schema auto-generation. Store monetary values as integer minor
units with an ISO currency code. Never store raw payment card data.

## 4. API endpoint documentation

All endpoints are versioned under `/api/v1`; JSON errors use a consistent
problem response. Authenticated endpoints require a bearer access token.
Provider webhook endpoints must authenticate provider signatures and be
idempotent.

| Method | Path | Purpose | Delivery |
|---|---|---|---|
| POST | `/auth/register` | Validate and create account | Implemented |
| POST | `/auth/login` | Verify credentials and issue access token | Implemented |
| GET | `/users/me` | Read current account/profile | Implemented |
| PATCH | `/users/me` | Update allowed profile fields | Planned |
| GET | `/artwork` | List caller-owned artwork | Implemented |
| POST | `/artwork` | Save artwork metadata/document | Implemented |
| GET | `/artwork/{id}` | Read owned artwork | Implemented |
| PUT | `/artwork/{id}` | Update owned artwork | Implemented |
| DELETE | `/artwork/{id}` | Delete owned artwork | Implemented |
| GET | `/categories` | List active coloring categories/templates | Planned |
| POST | `/uploads/presign` | Request short-lived upload URL | Phase 2 |
| POST | `/ai/generations` | Validate prompt, debit credits, enqueue generation | Phase 2 |
| GET | `/ai/generations/{id}` | Read generation status/result | Phase 2 |
| POST | `/books` | Create book draft from selected artwork | Phase 3 |
| POST | `/books/{id}/preview` | Generate low-resolution preview | Phase 3 |
| POST | `/books/{id}/pdf` | Generate print-ready PDF | Phase 3 |
| POST | `/checkout/sessions` | Start provider-hosted checkout | Phase 3 |
| POST | `/webhooks/{provider}` | Verify and process provider events | Phase 3 |
| POST | `/print-orders` | Submit validated book order | Phase 3/4 |
| GET | `/print-orders/{id}` | Read order status and tracking | Phase 3/4 |
| GET/POST/PATCH | `/admin/*` | Role-protected catalog, user, order, and reporting ops | Phase 3+ |

Phase 1 request examples:

```json
POST /api/v1/auth/register
{
  "email": "creator@example.com",
  "password": "use-a-long-unique-password",
  "displayName": "Creator",
  "countryCode": "IN",
  "independentAccountConfirmed": true
}
```

```json
POST /api/v1/artwork
{
  "title": "Untitled creation",
  "canvasWidth": 1200,
  "canvasHeight": 800,
  "document": { "version": 1, "strokes": [] }
}
```

The production contract must add server-side payload limits, schema versioning,
pagination, rate limits, auditability, and a refresh/revocation strategy before
public launch.

## 5. UI screen designs

### Responsive navigation

```text
┌ CreateVerse ────────────────────────────────────────────────┐
│ Home   Studio   Coloring   My Art   Books     [Sign in]     │
└────────────────────────────────────────────────────────────┘
```

On phones, reduce to a compact top bar and bottom navigation. Keep creation
actions prominent and avoid exposing public profiles or child details.

### Home / creator dashboard

```text
┌ Welcome back                         [New drawing]          ┐
│ Continue creating: recent canvas cards                      │
│ Start with: Draw | Color a page | Daily challenge            │
│ Your recent artwork (private)                                │
└────────────────────────────────────────────────────────────┘
```

### Drawing studio

```text
┌ ← Back    Untitled creation       [Undo] [Redo] [Save] [Export] ┐
│ Tools        │                 Canvas                  │ Layers │
│ Brush        │                                           │ Layer1 │
│ Eraser       │                                           │   +    │
│ Color / size │                                           │        │
└──────────────┴───────────────────────────────────────────┴────────┘
```

Provide large touch targets, visible active-tool state, color/size controls,
keyboard-accessible buttons, and a responsive single-column layout on narrow
screens. Phase 1 includes one original garden line-art page with bucket fill;
the broader template library and multiple layers remain later work.

### Gallery / authentication

- Gallery: private-by-default artwork cards; clear create, rename, delete, and
  export actions; confirm destructive deletion.
- Sign in/register: email and password with plain-language privacy links;
  guardian-consent and age flows are required before enabling child accounts.
- Later book builder: selected-page strip, drag-to-reorder page preview, cover
  editor, print options, estimated quote, and an explicit checkout confirmation.

## 6. Development roadmap

1. **Phase 1 — foundation:** architecture, account registration/login, private
   artwork metadata, responsive React app, drawing/coloring canvas with one
   original template, save and PNG export, local development database,
   validation and tests.
2. **Phase 2 — gallery and AI:** object-storage uploads, gallery folders and
   revisions, original/licensed templates, AI provider adapter, prompt/content
   safety, transactional credit ledger, moderation and quotas.
3. **Phase 3 — books and commerce:** print-ready PDF validation, quotes,
   localized catalog, hosted payment checkout, signed webhooks, refunds,
   fulfillment integration, order support and reconciliation.
4. **Phase 4 — mobile and launch:** React Native clients, print-provider
   qualification in target markets, privacy/legal review, app-store review,
   support operations, load/security testing, disaster recovery.
5. **Phase 5 — growth and scale:** product analytics with data minimization,
   subscriptions and configurable pricing, referrals, experimentation,
   regional capacity planning and cost optimization.

Release gates include threat modeling, accessibility checks, privacy/legal
review, backup/restore drills, provider sandbox verification, support
runbooks, and tested deletion/retention workflows.

## 7. Deployment architecture

```text
Users
  │ HTTPS
  ├── CDN + static React assets (global edge, immutable hashed assets)
  └── WAF / API gateway
       └── Spring Boot containers (at least 2 replicas in production)
            ├── Managed PostgreSQL (private network, backups, HA by tier)
            ├── Object storage (private buckets, lifecycle rules)
            ├── Optional managed Redis
            └── Provider adapters (AI, payments, email, print)
Operations: centralized logs + metrics + traces + alerts + audit events
Delivery: CI tests → dependency/security checks → image scan → staged deploy
```

Keep dev/staging/production isolated. Use managed identity/workload identity
where supported, secret stores rather than committed credentials, database
migrations in controlled deployment steps, and region-specific data placement
after legal review. Phase 1 provides local development configuration only; it
does not create cloud resources.

## 8. Indicative infrastructure cost

These are planning ranges, not quotes, for a small early-stage deployment in a
single region at low traffic (roughly hundreds to a few thousand monthly active
users), USD/month, excluding engineering, tax, payment fees, AI inference,
printing, shipping, and support. Actual costs depend on cloud, region,
availability tier, image volume, traffic, egress, and retention.

| Component | Early-stage estimate |
|---|---:|
| Static hosting + CDN | $0–$40 |
| API compute (2 small instances/containers) | $60–$220 |
| Managed PostgreSQL with backups | $40–$180 |
| Object storage + image delivery | $5–$80 |
| Monitoring/logging | $0–$100 |
| Redis (optional) | $0–$80 |
| WAF, secrets, network/egress allowance | $20–$150 |
| **Indicative subtotal** | **$125–$850/month** |

Production HA, multi-region failover, large egress, extensive logs, and high
availability database tiers can raise the total substantially. Obtain current
regional quotes and model per-user storage, AI generation, payment, print, and
shipping unit economics before committing to public pricing.

## Phase 1 implementation boundaries

- Uses PostgreSQL, Spring Security, BCrypt, JWT access tokens, and Flyway.
- Artwork is stored as a versioned JSON drawing document in the database for
  this initial increment. Production image assets should move to private object
  storage with signed URLs and upload scanning.
- Browser authentication is suitable as a development foundation, not a
  complete child-safety or production identity solution. Phase 1 permits only
  independent accounts after an age-minimum self-attestation; it does not
  implement identity/age verification, child accounts, guardian verification,
  payments, AI, or printing. Do not market this phase to children or as
  compliant with any child-privacy law.
- The client provides local-first drawing, one original line-art template,
  bucket fill, and PNG export; API save requires authentication and is
  explicitly separate from local browser state.
