# Linking Supabase and GitHub

Two external accounts need a one-time browser approval. Everything else can run locally.

## 1. Supabase

### Values you need

From **Supabase Dashboard → Project Settings → API**:

| Value | Where it goes | Safe to share? |
|---|---|---|
| Project URL | `frontend/.env.local`, `backend/.env` | Yes |
| `anon` / public key | `frontend/.env.local` | Yes (RLS protects data) |
| Project ref | Supabase CLI | Yes |
| `service_role` key | `backend/.env` only | **No — server-side secret** |
| Database password | `supabase link` prompt | **No** |

### CLI flow

```powershell
supabase login
cd C:\dev\CMMS
supabase link --project-ref <project-ref>
supabase db push
```

`supabase db push` applies `supabase/migrations/20261209090000_init.sql`.

If the CLI asks for the database password, it is the one chosen when the project was created. Reset it from **Project Settings → Database** if lost.

### Verify

```powershell
supabase migration list
```

Then in the dashboard **Table Editor** you should see `profiles`, `plants` and `locations`, and Plant 1 — Klang with six seeded areas.

### First user

1. **Authentication → Users → Add user** — create your own account (email + password).
2. The `handle_new_user` trigger creates a `profiles` row.
3. In **Table Editor → profiles**, set `role` to `admin` for your account.
4. Fill `backend/.env` with the URL and service-role key.
5. Sign in at http://localhost:5173.

## 2. GitHub

### CLI flow

```powershell
gh auth login          # choose GitHub.com → HTTPS → browser
gh auth status
```

If the repository already exists (created in the GitHub UI):

```powershell
cd C:\dev\CMMS
git init
git add .
git commit -m "chore: scaffold CMMS monorepo"
git branch -M main
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

If it does not exist yet:

```powershell
gh repo create <owner>/<repo> --private --source . --remote origin --push
```

### Before the first push

```powershell
git config user.name "Your Name"
git config user.email "you@example.com"   # or <id>+<user>@users.noreply.github.com
```

Check that no secrets are staged:

```powershell
git status --short
git check-ignore -v backend/.env frontend/.env.local
```

`.gitignore` already excludes `node_modules`, `vendor`, `dist`, `.env*` (except `.env.example`) and Supabase temp state.

## 3. CI

`.github/workflows/ci.yml` runs on push/PR:

- frontend: install, type-check and build
- backend: PHP syntax check on `public/` and `src/`

No repository secrets are required for this workflow.
