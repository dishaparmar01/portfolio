# Disha Parmar | AI & Machine Learning Portfolio

The current portfolio is a responsive React 19 and Vite application in `portfolio/`. It presents Disha's verified introduction, experience, four projects, periodic-table skills, education, certificates, and contact links. The hero uses the supplied crossed-arm GLB; the separate introduction uses her original portrait.

## Run locally

```bash
cd portfolio
npm ci
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`).

## Production build

```bash
cd portfolio
npm run build
npm run preview
```

The build is written to `portfolio/dist/` and does not require environment variables.

## GitHub Pages

The existing workflow at `.github/workflows/deploy-pages.yml` builds the Vite application and publishes only `portfolio/dist/`. A push to `main` or a manual workflow run deploys the site. The project-site URL is <https://dishaparmar01.github.io/portfolio/>.

## Repository notes

- The current application source is in `portfolio/src/`; public assets are in `portfolio/public/`.
- The original asset and certificate copies in `portfolio/assets/` and `portfolio/certificates/` are retained. The deployed copies are under `portfolio/public/`.
- The historical `portfolio/v1/` through `portfolio/v4/` prototypes and their legacy scripts/styles are not included in the live Pages build. They are retained for history and are not authoritative for current portfolio details.
- See [`portfolio/README.md`](portfolio/README.md) for the application structure and implementation details.
