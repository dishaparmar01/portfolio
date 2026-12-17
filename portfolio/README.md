# Disha Parmar | AI & Machine Learning Portfolio

A responsive React portfolio with a distinct cinematic hero, the supplied crossed-arm 3D model, a separate introduction with Disha's original portrait, and dedicated experience, project, skills, education, certification, and contact sections.

## Stack

- React 19 and Vite
- Framer Motion for restrained section and entrance transitions
- Three.js for the supplied GLB model in the hero
- CSS for responsive layouts and project illustrations

The crossed-arm GLB is preloaded from the document head and its cached request is parsed by the dynamically imported Three.js viewer. The viewer supports pointer/touch and keyboard rotation, caps its pixel ratio, and does not run a continuous animation loop. When the model is ready, the point-cloud loader stops and fades out over 400 ms; reduced-motion preferences are respected. Project visuals without supplied screenshots are explicitly labeled as illustrations; Boston's model-comparison image is an actual project output.

## Run locally

From this directory in PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`).

## Production build

```powershell
npm.cmd run build
npm.cmd run preview
```

The production files are written to `dist/`. Local builds use the root path; the GitHub Actions build uses `/portfolio/` for the project Pages URL.

## GitHub Pages deployment

The repository's Pages workflow builds the Vite app from its `portfolio/` directory and publishes only `portfolio/dist/`. A push to `main` triggers the workflow. The app and its public assets use Vite's base URL so the GLB, portrait, certificate previews, PDFs, and favicon resolve from the project-site path.

## Supabase content

The page fetches published content once when it loads. It uses the bundled, resume-verified content immediately and keeps it visible if Supabase is not configured or a read fails. To enable live content, copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The included migration and administrator-only write policies are in the repository's `supabase/` directory. Never place a service-role key in the frontend.

## Content and assets

- `src/App.jsx` — page sections, local fallback content, navigation, periodic-table skills, and project visuals.
- `src/portfolioData.js` — public Supabase read adapter and content mapping.
- `src/ModelViewer.jsx` — interactive Three.js GLB viewer.
- `src/styles.css` — responsive visual system and reduced-motion behavior.
- `public/assets/` — supplied model, original portrait copy, and actual Boston project plot.
- `public/certificates/` — certificate PDFs and previews.

The resume-verified content remains available without database credentials. `.env.example` contains only the names of the public build-time variables; keep real `.env.local` files out of version control.
