# Kossan CMMS — frontend

React 19 + Vite 8 + TypeScript + Tailwind CSS 4.

See the repository root `README.md` for setup, environment variables and the Supabase link.

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle
npm run lint
```

Without `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` the app runs in **demo mode** with sample dashboard data.

Source map:

```
src/
  components/   shared UI primitives
  features/     auth, dashboard, module placeholders
  layout/       shell, sidebar, topbar, command palette
  lib/          env, Supabase client, nav registry, theme, types, utils
  styles/       Tailwind entry and design tokens
```
