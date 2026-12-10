# Kossan CMMS

Computerised maintenance management for Kossan plant operations.

- **Frontend:** React 19 · Vite 8 · TypeScript · Tailwind CSS 4 · Lucide · Recharts
- **Backend:** PHP 8.3 · Slim 4 · Composer (privileged actions, reports, scheduled jobs)
- **Data & auth:** Supabase (Postgres + RLS, Auth, Storage)
- **Repo:** `C:\dev\CMMS` (the earlier static prototype is kept in `prototype/` for design reference)

![Dashboard — light theme](docs/screenshots/dashboard.jpeg)

<details>
<summary>Login screen</summary>

![Login](docs/screenshots/login.jpeg)

</details>

## Current status

| Area | State |
|---|---|
| Dashboard | Built — KPIs, work order volume, status donut, priority jobs, alerts, upcoming PM, asset health, compliance, crew load |
| Other 11 modules | Requirement-gathering placeholder pages with planned capabilities |
| Master Settings | Built — master data, automation, notifications, re-auth & e-signature, audit config, document numbers, identity and brand identity |
| Administration | Built — staff records, onboarding, hierarchy, seven-role permissions and segregation of duties |
| App shell | Collapsible sidebar (icons only or full width, remembered), topbar, command palette (`Ctrl K`), theme switch, account menu, help dialog |
| Auth | Supabase email/password + profile/role loading; demo mode while Supabase is not linked |
| Database | Migration ready in `supabase/migrations/20261209090000_init.sql` — applying it is on hold |
| PHP API | `/api/health` and `/api/me` (verifies a Supabase access token, service-role profile read) |
| GitHub / CI | Linked to [FrankyFrank43/CMMS.Ver.1.00](https://github.com/FrankyFrank43/CMMS.Ver.1.00); first commit pushed, CI workflow added |

## Structure

```
CMMS/
  frontend/          Vite + React + TS + Tailwind app
    src/
      components/    Shared UI primitives
      features/      auth, dashboard, branding and site contexts, module placeholders
      layout/        App shell, sidebar, topbar, command palette
      lib/           env, Supabase client, nav registry, theme, types, utils
      modules/       Built Master Settings and Administration modules
      styles/        Tailwind entry + design tokens
  backend/           PHP 8.3 + Slim 4 API
    public/index.php Entry point
    src/             Application, controllers, middleware, support
  supabase/
    config.jsonc     Local CLI config
    migrations/      Versioned SQL schema
  prototype/         Original static HTML/CSS/JS prototype (reference only)
  docs/              Setup and linking notes
  .github/workflows/ CI
```

## Prerequisites

| Tool | Version used |
|---|---|
| Node.js | 26.x (18+ required by Vite) |
| npm | 11.x |
| PHP | 8.3 with `curl`, `mbstring`, `openssl`, `fileinfo`, `zip`, `pdo_pgsql` |
| Composer | 2.x |
| Supabase CLI | 3.x (optional, for migrations) |
| GitHub CLI | 2.x (optional, for repo setup) |

On this machine PHP and Composer are installed under the user profile; the session PATH may need:

```
C:\Users\<you>\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe
C:\Users\<you>\AppData\Local\Programs\Composer
C:\Program Files\nodejs
C:\Program Files\GitHub CLI
C:\Users\<you>\AppData\Local\Programs\Supabase
```

## Environment files

### `frontend/.env.local`

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_API_URL=/api
```

Only the **anon** key belongs here. It is public by design and protected by Row Level Security.

### `backend/.env`

```
APP_ENV=local
APP_DEBUG=true
ALLOWED_ORIGIN=http://localhost:5173
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

The **service-role key** is server-side only. Never commit it, paste it in chat, or expose it to the browser.

> Without these files the UI starts in **demo mode** (sample dashboard data, no database calls). This is intentional so the interface can be reviewed before linking.

## Run locally

Two terminals:

```powershell
# API
cd C:\dev\CMMS\backend
php -S 127.0.0.1:8000 -t public

# Web app
cd C:\dev\CMMS\frontend
npm run dev
```

- App: http://localhost:5173
- API health: http://localhost:8000/api/health
- Vite proxies `/api/*` to `127.0.0.1:8000`.

Build check:

```powershell
cd frontend
npm run build
```

## Supabase linking

```powershell
supabase login                 # browser approval, once
cd C:\dev\CMMS
supabase link --project-ref <project-ref>
supabase db push               # applies supabase/migrations/*.sql
```

Then create users in **Authentication → Users** (or allow sign-ups). A trigger creates a `profiles` row automatically; an admin changes the role in `profiles.role` (defaults to `technician`).

The migration seeds **Site 1 — Klang** and six areas. All tables have RLS enabled. Role helpers (`current_app_role`, `is_admin`) are `security definer` to avoid policy recursion.

## PHP API

| Route | Purpose |
|---|---|
| `GET /api/health` | Liveness, PHP version, Supabase configuration state |
| `GET /api/me` | Validates a Bearer Supabase token, returns the caller's profile and site |

`/api/me` needs `backend/.env` to be configured. CORS allows `ALLOWED_ORIGIN` only.

## Design notes

- Tokens live in `frontend/src/styles/index.css` (`--brand`, `--surface`, `--ink`, radii, shadows) and are exposed to Tailwind through `@theme inline`, so `bg-surface`, `text-ink`, `border-line` and dark mode (`[data-theme="dark"]`) work everywhere.
- The palette follows the Kossan red mark: warm neutral surfaces for the light and dark themes, with a computed brand set (`--brand`, `--brand-text`, `--brand-on-dark`, `--brand-soft`) so contrast stays readable on every surface.
- `BrandingProvider` stores the uploaded logo and accent colour in this browser (`cmms-branding-v1`) and applies the accent to buttons, links, charts, focus rings and the sidebar; the sidebar uses a deep maroon gradient instead of navy.
- `SitesProvider` stores the site list (`cmms-sites-v1`) and drives the sidebar site switcher, login screen and page footers.
- Theme is applied before paint by an inline script in `index.html`; `ThemeProvider` persists the choice under `cmms-theme`. The collapsed sidebar state is saved under `cmms-sidebar-collapsed`.
- Charts use Recharts; the prototype's hand-rolled SVG charts remain in `prototype/assets/js/charts.js` for reference.

## Next steps

1. Link Supabase and apply the migration.
2. Gather requirements module by module, starting with Work Order or Calendar.
3. Replace demo dashboard data with Supabase queries (TanStack Query) as modules land.
4. Move brand identity and the site list into Supabase tables with admin-only write policies.
