# Disha Parmar Portfolio

A React + Vite portfolio with a Supabase-backed Admin CMS, public portfolio content, an Admin-managed interactive hero ID card, and an accessible orbital Journey.

## Local setup

From this directory:

```powershell
npm.cmd ci
npm.cmd run dev
```

Create `frontend/.env.local` from `.env.example` when enabling live Supabase content. The active `.env` is retained for the current project and must not be committed.

## Production build

```powershell
npm.cmd run build
npm.cmd run preview
```

The build writes to `frontend/dist/`.

## Environment

The frontend requires only public browser variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Never place a Supabase service-role key in a Vite environment file.

## Hero ID card

The public hero card reads its name, professional role, specialty label, details, profile image, and reverse-side quote from the existing site-copy record. Edit these fields in **Admin → Profile**. The quote, optional attribution, and optional tagline are stored in the same JSON content; no extra table or migration is required. The card flips from its on-card control and can be dragged from the metal connector. The profile image is uploaded to the existing `portfolio-media` bucket and can be previewed, replaced, or removed before saving. Without a configured Supabase record, the local profile content and portrait remain as the preview fallback.

The original GLB assets and model-viewer source remain in the project, but are no longer rendered in the public hero.

## Supabase

The public application reads published `portfolio_content` records. The Admin CMS uses the same public URL and publishable/anon key with Supabase Auth and row-level security.

The authoritative backend files are in the project-root `supabase/` directory:

- `supabase/config.toml`
- `supabase/migrations/`
- `supabase/functions/`

Do not place service-role secrets in frontend environment files.

Journey milestones extend the existing `education` JSON content. Admins can manage orbit placement, photos, achievements, responsibilities, HTTPS links, and private PDF documents. Planet name tags remain visible during orbital motion and when milestone details are open. Journey PDFs stay in the private `portfolio-certificates` bucket and are shared only through short-lived links from `public-journey-document`, which checks that the education record is published.

## Resume generator

The protected **Admin → Resume Generator** creates a downloadable, ATS-friendly PDF from the latest published portfolio records fetched with the authenticated Admin client. Unpublished records and records marked as samples are excluded; only populated content is rendered, and valid email/HTTPS links remain clickable. The existing **Admin → Resume** upload and activation flow is unchanged.

Run its focused PDF checks with `npm.cmd run test:resume`.

## Frontend structure

- `src/main.jsx` — route selection and public/Admin entry
- `src/App.jsx` — public portfolio and local fallback content
- `src/AdminApp.jsx` — protected CMS
- `src/ResumeGenerator.jsx` — protected PDF resume generator
- `src/resumePdf.js` — published-content mapping and ATS-friendly PDF layout
- `src/portfolioData.js` — published content adapter
- `src/supabaseClient.js` — browser Supabase client
- `src/IdentityCard.jsx` — interactive, data-driven hero ID card
- `src/JourneyGalaxy.jsx` — accessible, lightweight orbital Journey and milestone details
- `src/threeRuntime.js` — shared dynamically loaded Three.js runtime
- `src/styles.css` — public visual system
- `src/admin.css` — Admin CMS visual system
- `public/assets/` — 3D model, portrait, and project plot
- `public/certificates/` — public certificate previews and PDFs

## Hosting

No hosting provider or deployment workflow is configured by this project. Keep the existing Vite base-path behavior until the target hosting platform is selected.
