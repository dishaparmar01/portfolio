# Disha Parmar — Personal Portfolio

A modern, interactive personal portfolio showcasing my journey as an AI/ML student, projects, technical skills, education, experience, and achievements.

Built with React, Vite, Supabase, and Three.js, the portfolio combines a responsive interface, interactive visual experiences, and an admin-managed content system.

**Live Website:** https://disha-portfolio-5co.pages.dev/

**GitHub Repository:** https://github.com/dishaparmar01/portfolio

---

## Overview

This portfolio is designed to present my academic journey, technical interests, projects, and professional development in one place.

It includes a public-facing website and a dedicated admin panel for managing portfolio content.

## Features

### Public Portfolio
- Responsive and modern portfolio interface.
- Profile and introduction section.
- Education and academic journey.
- Experience and internship details.
- Technical skills and areas of interest.
- Project showcase.
- Certifications and achievements.
- Resume access.
- Interactive animations and visual elements.

### Interactive Journey Galaxy
- Three-dimensional academic and professional journey.
- Interactive milestone exploration.
- Animated visual elements.
- Camera movement and milestone selection.

### Admin CMS
- Dedicated admin interface.
- Supabase-backed content management.
- Manage portfolio information and sections.
- Upload and manage supported media.
- Resume and certificate management.

### Backend
- Supabase database integration.
- Supabase Storage.
- Supabase Edge Functions.
- Database migrations.
- Secure separation of public and administrative operations.

---

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, Vite |
| Styling | CSS |
| 3D Experience | Three.js |
| Animations | Framer Motion |
| Backend | Supabase |
| Database | PostgreSQL |
| Storage | Supabase Storage |
| Serverless Functions | Supabase Edge Functions |
| Deployment | Cloudflare Pages |
| Version Control | Git & GitHub |

---

## Project Structure

```text
portfolio/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── AdminApp.jsx
│   │   ├── JourneyGalaxy.jsx
│   │   ├── components/
│   │   └── ...
│   ├── scripts/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── .env.example
│
├── supabase/
│   ├── functions/
│   ├── migrations/
│   └── config.toml
│
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- A Supabase project for backend functionality

### 1. Clone the repository

```bash
git clone https://github.com/dishaparmar01/portfolio.git
cd portfolio
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Configure environment variables

Create a local environment file using the example:

```bash
cp .env.example .env.local
```

Configure the required variables:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```

Use the appropriate public Supabase key. Never expose service-role keys or other privileged secrets in frontend environment variables.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL provided by Vite.

### 5. Create a production build

```bash
npm run build
```

The optimized production files are generated inside:

```text
frontend/dist/
```

---

## Deployment

The frontend is deployed using Cloudflare Pages.

Recommended build configuration:

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |

Configure the required Supabase environment variables in the Cloudflare Pages project settings.

For manual deployment using Wrangler:

```bash
npx wrangler pages deploy dist --project-name=disha-portfolio
```

Run the command from the `frontend` directory after building.

---

## Backend Setup

The `supabase/` directory contains the backend configuration, database migrations, and Edge Functions.

Supabase CLI is available through the root project tooling.

```bash
npx supabase --help
```

Apply migrations and deploy Edge Functions to the intended Supabase project using the Supabase CLI.

Ensure the correct project is linked before deploying backend changes.

---

## Security

- Environment files containing real credentials are excluded from Git.
- Never commit service-role keys or privileged backend credentials.
- Administrative operations should be protected by server-side authorization.
- Keep production environment variables configured through the hosting platform.

---

## Author

**Disha Parmar**

AI / ML · Data · NLP

AI & Machine Learning Student

- GitHub: [@dishaparmar01](https://github.com/dishaparmar01)
- LinkedIn: [Disha Parmar](https://www.linkedin.com/in/disha-parmar-8866aa380/)
- Email: disha.parmar.ai@gmail.com

---

*Designed and developed to document my learning journey, projects, and growth in Artificial Intelligence and Machine Learning.*