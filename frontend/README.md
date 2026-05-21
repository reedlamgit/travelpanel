# Travel Portal Frontend

Frontend surfaces for the Travel Portal project, including the public discovery UI and the admin control panel.

## Included

- Vite + React + TypeScript scaffold
- Tailwind theme based on the provided visual direction
- environment-based API base URL
- TanStack Query fetch layer
- responsive app shell with top nav and mobile bottom nav
- admin shell with login, upload, and content management pages
- reusable components for cards, search, filter chips, pagination, loading, empty, and error states

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

Quality commands:

```bash
npm run lint
npm run test
```

## Environment

Set:

```bash
VITE_API_BASE_URL=http://localhost:8000
VITE_ENABLE_MOCK_DATA=false
```

For the production Docker/Cloud Run build, `VITE_API_BASE_URL` is intentionally left empty so the frontend uses the same origin as the FastAPI service.

The frontend expects the backend API routes to be available under:
- `/api/items`
- `/api/items/{id}`
- `/api/filters`
- `/api/admin/auth/login`
- `/api/admin/auth/me`
- `/api/admin/stats`
- `/api/admin/items`
- `/api/admin/upload`

Set `VITE_ENABLE_MOCK_DATA=true` only when you explicitly want the UI to render placeholder content without calling the live backend.

## Routes

- Public app: `/`
- Admin login: `/admin/login`
- Admin content management: `/admin/manage`
- Admin upload: `/admin/upload`

## Local Admin Access

The default local admin credentials come from the backend environment:

```bash
DEFAULT_ADMIN_EMAIL=admin@ethereal-traveler.com
DEFAULT_ADMIN_PASSWORD=admin123
```

If the admin user has not been created yet, seed it from the backend container or backend virtual environment with:

```bash
python -m app.cli.seed_admin
```

## Notes

- `.env.example` is included for local setup.
- The public app renders category chips, search, shop filtering, pagination, and loading/error states against either mock data or the live API.
- The admin app follows the provided Aero Admin reference screens for authentication, content management, and upload workflows.
