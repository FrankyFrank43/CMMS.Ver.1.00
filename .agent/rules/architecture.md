# CMMS Architecture & Module Rules

## Tech Stack
- **Frontend (`frontend/`):** React 19, TypeScript, Vite 8, Tailwind CSS v4, Radix UI, React Router DOM v7, TanStack React Query v5, React Hook Form + Zod, Recharts, Lucide Icons, Sonner, Supabase JS (`@supabase/supabase-js`).
- **Backend (`backend/`):** PHP 8.3+, Slim 4 (`slim/slim`, `slim/psr7`), Guzzle HTTP, Monolog, `vlucas/phpdotenv`.
- **Database / Auth:** Supabase (`supabase/`).

## Folder Conventions
- `frontend/src/modules/` — Feature modules (`administration`, `assets`, `locations`, `master-settings`, `shared`).
- `frontend/src/components/` — Reusable UI primitives.
- `frontend/src/layout/` — App shell, sidebar navigation, and layout wrappers.
- `frontend/src/lib/` — Shared utilities, API/Supabase clients, and `env.ts`.
- `frontend/src/store/` — Global state management.
- `frontend/src/styles/` — Global styles and Tailwind configuration.
- `backend/src/` — `Controllers/`, `Middleware/`, and `Support/`.

## Module Isolation Rules
1. **Self-Contained Modules:** Place each new domain feature in its own directory under `frontend/src/modules/<module-name>/` with its own pages, components, types, and hooks.
2. **No Cross-Module Imports:** Modules must not import directly from another feature module's internals. Share common UI, types, or helpers only through `frontend/src/modules/shared/`, `frontend/src/components/`, or `frontend/src/lib/`.
3. **Isolated Routing & Navigation:** Register module routes cleanly in the router and sidebar without coupling route logic to other modules.
4. **Backend Separation:** Keep PHP endpoints organized by domain in `backend/src/Controllers/` and route all frontend API calls through `VITE_API_URL` (`/api` proxy in dev).

## Module Navigation & Permission Standard (Mandatory)
1. **Expandable Left-Sidebar Sub-Modules (1-to-1):** Every new module with multiple functional views must use expandable left-sidebar sub-modules with dedicated routes rather than horizontal inner page tabs. Sidebar sub-modules must strictly reflect actual implemented views without duplicate in-page tab bars.
2. **Permission Matrix Registration:** Every new sub-module must be registered in the Permission Matrix (`VIEW`, `CREATE`, `UPDATE`, `APPROVE / CLOSE`, `EXPORT`, `FULL MODULE`) and wired to both sidebar visibility and route/API access guards.
3. **Right-Side Slide-Over Drawers:** Record detail views and creation forms in Work Request and Work Order must use the shared right-side `Drawer` (`side="right"`) with sticky footer actions and single-column (`1 row = 1 field`) form layout.
