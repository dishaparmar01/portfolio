# Disha Parmar — Portfolio

A responsive personal portfolio for **Disha Parmar**, an Artificial Intelligence and Machine Learning undergraduate student. The site presents her background, education, experience, certificates, projects, technical skills, and contact links.

## Website sections

- About
- Education
- Experience
- Certificates
- Projects
- Skills
- Contact

## Featured projects

- **Online Food Delivery Customer Analytics & Prediction** — customer survey analysis and machine-learning classification with a Streamlit dashboard.
- **SaveReason** — a Chrome extension and web dashboard for saving and revisiting webpages.
- **Boston House Price Prediction** — a regression workflow comparing multiple machine-learning models.
- **Store Sales & Profit Analysis Using Python** — an interactive sales and profitability dashboard.

Project descriptions and technology tags are maintained in `portfolio/index.html`.

## Built with

- HTML5
- CSS3
- Vanilla JavaScript
- Google Fonts (Inter)

No package installation or build step is required.

## Run locally

From the repository root:

```bash
cd portfolio
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

You can also open `portfolio/index.html` directly, although using a local server is more representative of a deployed website.

## Repository structure

```text
portfolio/
├── README.md
├── index.html
├── style.css
├── script.js
├── assets/
└── certificates/
```

The website source is intentionally kept in the `portfolio/` subdirectory. Relative asset and certificate links are resolved from `portfolio/index.html`.

## Deploying with GitHub Pages

Because the website files are inside `portfolio/` rather than the repository root or `docs/`, GitHub Pages cannot publish this folder using the ordinary branch-and-folder selector.

Use a GitHub Actions workflow that uploads the `portfolio/` directory as the Pages artifact, then select **Settings → Pages → Build and deployment → GitHub Actions**. Do not select the repository root as a branch publishing folder unless you first move the website files there.

## Notes

- Update personal details and project descriptions only with accurate, verifiable information.
- Keep certificate preview images and their matching PDF files together in `portfolio/certificates/`.
- Keep project images in `portfolio/assets/`.
- The browser tab title and page metadata are set in the `<head>` of `portfolio/index.html`.
