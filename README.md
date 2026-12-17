# Disha Parmar | AI & Machine Learning Portfolio

The public portfolio is a responsive React 19 and Vite application in `portfolio/`. The page keeps its existing visual design and reads published content from Supabase when configured; its bundled content remains available immediately as a fallback.

## Run locally

```powershell
cd portfolio
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` to enable database reads. Leave them empty to run with the bundled portfolio content. The anon/publishable key is intended for browser use; table access is restricted by the included row-level security policies.

## Supabase setup

1. Create a Supabase project.
2. Run [`supabase/migrations/20261217000000_portfolio_content.sql`](supabase/migrations/20261217000000_portfolio_content.sql) in the Supabase SQL Editor. It creates the content table and RLS policies and seeds the current portfolio content without overwriting existing rows.
3. Create an Auth user for the administrator and set its **app metadata** to `{"role":"portfolio_admin"}` in the Supabase Dashboard. Do not put this role in user-editable metadata.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your local `.env.local`.
5. To enable public reads on GitHub Pages, add those same names as repository **Actions variables**. The deployment workflow passes them to Vite at build time. The site continues to work with local content when the variables are not configured.

## Private Streamlit CMS

The separate dashboard is in [`cms/`](cms/). Follow [`cms/README.md`](cms/README.md) to run locally or deploy `cms/app.py` to Streamlit Community Cloud. Configure only the Supabase URL and anon/publishable key in Streamlit secrets; do not use a service-role key. Auth plus RLS restrict content writes to the designated administrator.

## GitHub Pages

The workflow at `.github/workflows/deploy-pages.yml` builds the Vite application and publishes only `portfolio/dist/`. A push to `main` or a manual workflow run deploys the project site at <https://dishaparmar01.github.io/portfolio/>.

See [`portfolio/README.md`](portfolio/README.md) for application structure and implementation details.
