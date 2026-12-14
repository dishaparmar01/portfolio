# Disha Parmar — Portfolio Website

A personal AI/ML student portfolio website inspired by [brittanychiang.com](https://brittanychiang.com/).

## Project Structure

```
portfolio/
├── index.html        ← Main HTML file (all sections live here)
├── style.css         ← All styles and CSS variables
├── script.js         ← Navigation highlighting and mobile menu
├── assets/           ← Place project images here (e.g. project-name.png)
├── certificates/     ← Add certificate preview images and PDF files here
└── README.md         ← This file
```

---

## Running Locally

No build tools or Node.js required. This is a pure HTML/CSS/JavaScript site.

**Option 1 — Open directly in a browser:**
Just double-click `index.html` to open it in your browser.

**Option 2 — Use a local dev server (recommended for the best experience):**

If you have Python installed (it ships with most computers):
```bash
# Inside the portfolio/ folder:
python -m http.server 3000
```
Then open http://localhost:3000 in your browser.

---

## How to Update Your Content

All editable content lives in `index.html`. Here is where to find each section:

| What to update | Where in index.html |
|---|---|
| Name, headline, tagline | `<div class="sidebar__identity">` |
| About paragraphs | `<section id="about">` |
| Education entry | `<section id="education">` |
| Experience entries | `<section id="experience">` |
| Certificates | `<section id="certificates">` |
| Projects | `<section id="projects">` — see template below |
| Skills | `<section id="skills">` |
| Contact links | `<section id="contact">` |
| Social links (sidebar) | `<div class="sidebar__social">` |

### Adding a Project

1. Open `index.html` and find `<section id="projects">`.
2. There is a commented-out template block starting with `<!-- Example project entry`.
3. Remove the `<!--` and `-->` comment markers.
4. Fill in:
   - The project name in `<h3 class="project-entry__title">`
   - The GitHub repo URL in `href="https://github.com/dishaparmar01/repo-name"`
   - The description in `<p class="project-entry__desc">`
   - The technologies in the `<li class="tag">` items
5. For a project image, place a `.png` or `.jpg` file in the `assets/` folder and set the `src` attribute on the `<img>` tag.

### Adding a Certificate

Each certificate card uses two files: a JPG image to preview on the page and the original PDF that opens when someone selects **View Certificate**. The first-page JPG previews for the current PDF certificates are already in `certificates/`.

1. In the same folder as `index.html`, use the existing `certificates` folder. If it is missing in a fresh copy of the project, create a folder named `certificates`.
2. Add the certificate's original PDF and a JPG preview image to `certificates/`. Use a matching, easy-to-read filename for both. For example:
   - `python-certificate.jpg` — a JPG image of the certificate for the card preview.
   - `python-certificate.pdf` — the original certificate PDF.
3. Open `index.html` and find `<section id="certificates">`.
4. Copy one complete `<article class="certificate-card"> ... </article>` block inside `<div class="certificate-grid">`. The existing cards are examples you can copy; do not copy any surrounding HTML comments.
5. Update the copied card's title, issuing organization, completion date, and short description. Use only details shown on the certificate. If a detail is unknown, keep a clearly marked placeholder until you can confirm it.
6. Link the two files using paths relative to `index.html`. For the example filenames above:
   - Set the image `src` to `certificates/python-certificate.jpg`.
   - Set the button `href` to `certificates/python-certificate.pdf`.
7. Save `index.html` and open the page to check the preview and button. The button opens the linked PDF in a new browser tab. Use the exact filenames, including their extensions. In a URL, write spaces as `%20` and write an ampersand (`&`) in HTML as `&amp;`.

To make a JPG preview when you only have a PDF, open the PDF, export or save its first page as a JPG (or take and crop a clear screenshot of the first page), then save the image in `certificates/`. Repeat these steps with a new PDF/JPG pair and another copied card. Do not leave placeholder text or filenames in an active card.

The CODESPRINT’26 participation certificate is listed as **ArcFest Participation**. Its PDF is `certificates/arcfest_participation.pdf`, and its preview is `certificates/arcfest-participation-preview.jpg`. The folder also contains `hackathon_participation.jpeg`, another image of this certificate.

### Changing Your Email Address

Open `index.html` and search for the current email address. Update both the `mailto:` value (the address after `mailto:`) and any visible email text to the new address. The email appears in the sidebar social link and in the Contact section. Keep the two addresses the same so both links open a message to the right inbox.

### Customising Colors

All colors are CSS variables in `style.css` at the top of the file, inside the `:root { }` block. Change them there and every element using that color will update automatically.

---

## Deploying to GitHub Pages (Recommended for Students)

### Step 1 — Push your portfolio folder to GitHub

If you don't have a GitHub account, create one at https://github.com.

```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_USERNAME.github.io
git push -u origin main
```

> **Tip:** Name the repository `yourusername.github.io` (replace with your actual GitHub username) for a cleaner URL like `https://yourusername.github.io`.

### Step 2 — Enable GitHub Pages

1. Go to your repository on GitHub.
2. Click **Settings** → **Pages** (in the left sidebar).
3. Under **Source**, select **Deploy from a branch**.
4. Set branch to `main` and folder to `/ (root)`.
5. Click **Save**.

Within a few minutes your site will be live at `https://yourusername.github.io`.

---

## Deploying to Netlify (Easiest Option)

1. Go to https://netlify.com and sign in with GitHub.
2. Click **"Add new site"** → **"Import an existing project"**.
3. Connect your GitHub repo.
4. Netlify will automatically detect it as a static site. Click **Deploy site**.
5. Your site will be live at a free `*.netlify.app` URL.
6. You can configure a custom domain in the Netlify dashboard.

---

## Deploying to Vercel

1. Go to https://vercel.com and sign in with GitHub.
2. Click **"New Project"** and import your repository.
3. Keep all settings as default (Vercel will recognise it as a static site).
4. Click **Deploy**.

---

## Design Reference

This portfolio closely follows the visual design language of [brittanychiang.com](https://brittanychiang.com/):
- Deep navy background (`#0F172A`)
- Fixed left sidebar with vertical navigation indicators
- Teal accent color (`#5EEAD4`)
- Restrained typography using Inter
- Responsive layout: two-column desktop → single-column mobile
