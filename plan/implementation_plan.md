# Travel Portal Phase-by-Phase Implementation Plan

## Project Goal
Build a responsive travel portal that imports recommendation data from `imports/Travel Content farm 332c8f319e9380d7b6e9f90e7ccddc05_all.csv`, stores it in PostgreSQL, exposes it through a FastAPI backend, and renders it in a React web app optimized for both desktop and mobile use.

## Source Data Summary
The current CSV contains 62 rows and 7 populated columns:

| Column | Type | Notes |
| :--- | :--- | :--- |
| `Name` | String | Primary display title for each recommendation |
| `Category` | String | Raw category label from source data |
| `Price` | String | Free-form price text |
| `Remark` | Text | Description and recommendation details |
| `ShopName` | String | Store, venue, or attraction name |
| `Source` | String | Content source or video segment description |
| `ytlink` | String | YouTube URL |

## Key Delivery Decisions
- Keep the raw CSV values in the database for fidelity.
- Add a normalized category field during import so the frontend can support clean filtering.
- Derive YouTube thumbnail URLs from `ytlink` instead of storing a separate image field initially.
- For admin-uploaded custom thumbnails, store one logical object path but serve responsive mobile and desktop variants.
- Use pagination first; infinite scrolling can be added later if needed.
- Treat the CSV import as a repeatable seed process for local and staging environments.

---

## Phase 1: Discovery and Data Modeling

### Objective
Validate the source data and lock the minimal schema, API contract, and normalization rules before implementation starts.

### Tasks
- Inspect the CSV and confirm row count, encoding, and field consistency.
- Define the initial database model for `travel_items`.
- Define normalization rules for `category_normalized` so similar raw values can be grouped for filtering.
- Decide search scope for `name`, `shop_name`, `remark`, and `source`.
- Define how YouTube thumbnails will be generated from `ytlink`.
- Define responsive thumbnail delivery for admin-uploaded custom images.

### Deliverables
- Approved schema for the `travel_items` table.
- Approved API response shape for list and detail endpoints.
- Category normalization mapping document or seed script config.
- Clear import assumptions and validation rules.
- Thumbnail delivery rules for YouTube-derived images and custom uploaded images.

### Exit Criteria
- We can describe exactly what gets stored, what gets derived, and what the frontend can safely rely on.

---

## Phase 2: Backend Foundation

### Objective
Set up the FastAPI service, database connection, and migration workflow.

### Tech Stack
- FastAPI
- SQLAlchemy
- `asyncpg`
- Alembic
- PostgreSQL

### Tasks
- Scaffold the backend project structure.
- Configure environment-based settings for local, staging, and production.
- Set up SQLAlchemy models and async database session handling.
- Create the initial Alembic migration.
- Add health-check and OpenAPI-ready app bootstrapping.

### Proposed Initial Table
| Column | Type | Constraint | Purpose |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK | Internal identifier |
| `name` | String(255) | Not Null | Recommendation title |
| `category_raw` | String(255) | Not Null | Original CSV category |
| `category_normalized` | String(100) | Not Null | Filter-friendly category |
| `price` | String(255) | Not Null | Display price text |
| `remark` | Text | Not Null | Long-form description |
| `shop_name` | String(255) | Not Null | Venue or store name |
| `source` | String(255) | Not Null | Recommendation source |
| `ytlink` | String(512) | Not Null | Original YouTube URL |
| `youtube_video_id` | String(32) | Not Null | Parsed video ID |
| `created_at` | Timestamp | Not Null | Audit field |
| `updated_at` | Timestamp | Not Null | Audit field |

### Deliverables
- Running FastAPI app.
- Database connection layer.
- Initial migration committed.

### Exit Criteria
- The backend starts locally and migrations can be applied successfully.

---

## Phase 3: Import and Seeding Pipeline

### Objective
Build a reliable importer for the CSV and load the initial dataset into PostgreSQL.

### Tasks
- Implement a CSV parsing script with UTF-8 BOM handling.
- Transform raw rows into database-ready records.
- Parse `ytlink` into `youtube_video_id`.
- Apply category normalization rules during import.
- Add validation and logging for malformed rows.
- Make the seed script idempotent or clearly document reset behavior.

### Deliverables
- Import script for local/staging use.
- Seeded PostgreSQL database with the CSV data.
- Import report showing inserted row count and any skipped rows.

### Exit Criteria
- Running the seed process consistently produces the expected database contents from the CSV.

---

## Phase 4: API Implementation

### Objective
Expose the imported data through production-ready REST endpoints.

### Planned Endpoints
- `GET /health`
- `GET /api/items`
- `GET /api/items/{id}`
- `GET /api/filters`

### `GET /api/items` Query Parameters
- `q`: full-text style search across selected fields
- `category`: normalized category filter
- `shop`: optional shop name filter
- `page`: page number
- `size`: page size

### Response Shape
```json
{
  "total": 2,
  "page": 1,
  "size": 20,
  "items": [
    {
      "id": 1,
      "name": "醬油蟹醬 (Ganjang Gejang)",
      "category_raw": "美食料理",
      "category_normalized": "food-dining",
      "price": "約 30,000 - 50,000 韓元",
      "remark": "被譽為「偷飯賊」，口感細滑如海膽，無腥味，推薦配麻油與海苔捏碎的拳頭飯食用。",
      "shop_name": "花蟹世界 (Kkotge Segye)",
      "source": "一隻阿圓推薦第一餐",
      "ytlink": "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
      "thumbnail_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      "thumbnail_mobile_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      "thumbnail_desktop_url": "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg"
    }
  ]
}
```

### Tasks
- Implement paginated listing endpoint.
- Implement item detail endpoint.
- Implement filter metadata endpoint for available categories.
- Add request validation and response schemas with Pydantic.
- Add indexes for search and filtering hotspots.
- Document the API through FastAPI’s OpenAPI output.

### Deliverables
- Working API endpoints with pagination and filtering.
- OpenAPI documentation.
- Basic backend tests for list, detail, and filter behavior.

### Exit Criteria
- Frontend can consume stable endpoints without hardcoded assumptions.

---

## Phase 5: Frontend Foundation

### Objective
Create the React application shell and basic UI architecture.

### Tech Stack
- React 19
- Vite
- TypeScript
- Tailwind CSS (with custom color palette, container queries)
- Fonts: Plus Jakarta Sans, Material Symbols Outlined

### Tasks
- Scaffold the frontend app.
- Configure Tailwind with the custom "Ethereal Traveler" color palette (e.g., `primary: #006973`, `surface-container-lowest: #ffffff`).
- Configure API base URL and environment handling.
- Build the main page layout featuring a glassmorphism top navigation and a mobile-specific bottom navigation bar.
- Create reusable UI components for cards, filters (horizontal scrolling chips), search, pagination, loading, and empty states.
- Establish a simple client-side data-fetching pattern.

### Deliverables
- Frontend app bootstrapped and connected to the backend.
- Reusable component structure.
- Responsive page shell.

### Exit Criteria
- The app loads and can render mocked or live API data in a stable layout.

---

## Phase 6: Search, Filter, and Listing Experience

### Objective
Deliver the primary browsing workflow for end users.

### Tasks
- Implement search input tied to `q` (placed in top nav on desktop).
- Implement normalized category filter as horizontally scrolling chips ("All Collections", "Urban Sanctuary", etc.).
- Implement optional shop filtering if it proves useful in testing.
- Render paginated result cards from live API data featuring hover scale effects (`group-hover:scale-110`).
- Display responsive thumbnails with `srcSet` so mobile prefers smaller assets.
- Add empty, loading, and error states.
- Ensure responsive behavior on mobile (bottom nav) and desktop (top nav).
- Implement the mobile bottom navigation bar (Explore, Search, Saved, Profile).

### Product Card Fields
- Thumbnail image derived from YouTube (with scale-on-hover effect)
- Category label (absolute positioned, pill style)
- Recommendation name
- Price text (styled prominently)
- Shop name
- Short remark preview
- CTA linking to the original YouTube content (styled with play_circle icon)

### Deliverables
- Fully usable listing page.
- Search and filter controls working against real API data.
- Responsive card layout.

### Exit Criteria
- A user can find and browse recommendations without needing to inspect raw data.

---

## Phase 7: Quality, Testing, and Hardening

### Objective
Reduce delivery risk and make the system maintainable.

### Tasks
- Add backend tests for importer logic, pagination, filtering, and detail retrieval.
- Add frontend tests for rendering, filter interaction, and loading states.
- Validate edge cases such as invalid YouTube URLs, long text, and sparse category groups.
- Add linting and formatting for both backend and frontend.
- Confirm accessibility basics for form controls and interactive elements.

### Deliverables
- Test coverage for the highest-risk flows.
- Lint and formatting configuration.
- Bug fixes from QA pass.

### Exit Criteria
- The main user path is covered by automated tests and manual QA.

---

## Phase 8: Local DevOps and Deployment

### Objective
Package the application for local development and cloud deployment.

### Tasks
- Create backend `Dockerfile`.
- Create frontend `Dockerfile` if containerized deployment is preferred.
- Add `docker-compose.yml` for local app + database setup.
- Prepare deployment configuration for:
  - Backend on Google Cloud Run
  - Frontend on static hosting such as Google Cloud Storage + CDN or Firebase Hosting
- Add environment variable documentation.

### Deliverables
- Local containerized workflow.
- Deployment-ready configuration and documentation.

### Exit Criteria
- Another developer can run the stack locally and deploy with documented steps.

---

## Phase 9: Post-MVP Enhancements

### Objective
Capture optional improvements after the core portal is live.

### Candidate Enhancements
- Infinite scrolling instead of pagination
- Saved filters or favorites
- Multi-language UI labels
- Admin upload flow for replacing the CSV
- Richer category taxonomy management
- Analytics for most-viewed categories or items

### Exit Criteria
- Enhancements are prioritized separately from MVP delivery so the main scope stays focused.

---

## MVP Scope Summary
The MVP is complete when all of the following are done:
- CSV data imports into PostgreSQL successfully.
- FastAPI exposes paginated, searchable, filterable item endpoints.
- React frontend displays responsive travel recommendation cards.
- Category filtering uses normalized values instead of raw inconsistent labels.
- YouTube thumbnails are derived reliably from `ytlink`.
- Local development works through documented setup or Docker Compose.

## Recommended Implementation Order
1. Phase 1: Discovery and Data Modeling
2. Phase 2: Backend Foundation
3. Phase 3: Import and Seeding Pipeline
4. Phase 4: API Implementation
5. Phase 5: Frontend Foundation
6. Phase 6: Search, Filter, and Listing Experience
7. Phase 7: Quality, Testing, and Hardening
8. Phase 8: Local DevOps and Deployment
9. Phase 9: Post-MVP Enhancements

## Review Checkpoints
- After Phase 1: confirm schema and normalization strategy
- After Phase 4: confirm API contract before UI integration
- After Phase 6: confirm UX and mobile responsiveness
- After Phase 8: confirm deployment path and environment setup

## Phase 1 Artifacts
- `docs/phase_1_foundation.md`
- `docs/api_contract_v1.md`
- `config/category_normalization.v1.json`
