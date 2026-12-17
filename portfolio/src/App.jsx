import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import ModelViewer from './ModelViewer'
import ParticleField from './ParticleField'
import { fetchPortfolioContent } from './portfolioData'

const assetUrl = path => `${import.meta.env.BASE_URL}${path}`

const navItems = [
  ['Introduction', 'introduction'],
  ['Experience', 'experience'],
  ['Projects', 'projects'],
  ['Skills', 'skills'],
  ['Education', 'education'],
  ['Certifications', 'certifications'],
  ['Contact', 'contact'],
]

const projects = [
  {
    slug: 'savereason',
    title: 'SaveReason',
    type: 'Team hackathon · Chrome extension prototype',
    summary: 'A prototype for remembering why a webpage was saved, combining page context with a note from the person saving it.',
    problem: 'Useful pages are easy to save and easy to forget.',
    approach: 'A Chrome extension captures page details and a user-provided reason; a Node.js backend creates a structured memory entry with a deterministic fallback.',
    contribution: 'In a four-member team, I contributed to coding, product problem-solving, prompt development, and the presentation.',
    learning: 'Chrome extension APIs, API integration, prompt design, and fallback behavior.',
    status: 'Prototype. Gemini did not work reliably during the presentation; the repository includes a deterministic local fallback and in-memory storage.',
    tags: ['JavaScript', 'Node.js', 'Chrome APIs', 'CSS'],
    href: 'https://github.com/dishaparmar01/SaveReason',
    visual: 'save',
  },
  {
    slug: 'boston-house-price-prediction',
    title: 'Boston House Price Prediction',
    type: 'Machine learning · Educational project',
    summary: 'A regression workflow comparing three models and visualizing their performance on the historical Boston Housing dataset.',
    problem: 'Explore how property attributes relate to median home prices in a familiar regression task.',
    approach: 'Preprocessing and train/test evaluation for Linear Regression, Decision Tree, and Random Forest, with diagnostic plots.',
    contribution: 'Built the model-comparison workflow, evaluation, and visualizations documented in the project repository.',
    learning: 'Regression pipelines, model evaluation, and the importance of dataset limitations.',
    status: 'Educational only. The historical dataset has well-documented bias and is not suitable for real-world housing valuations.',
    tags: ['Python', 'Pandas', 'scikit-learn', 'Seaborn'],
    href: 'https://github.com/dishaparmar01/ShadowFox/tree/main/Beginner/boston_house_price_prediction',
    image: 'assets/boston-model-comparison.png',
    imageAlt: 'Actual model performance comparison plot from the Boston Housing project.',
    imageCaption: 'Actual project output · model comparison plot',
  },
  {
    slug: 'store-sales-profit-analysis',
    title: 'Store Sales & Profit Analysis',
    type: 'Data analytics · Streamlit dashboard',
    summary: 'An interactive Superstore analysis for exploring sales, profitability, product categories, customers, and filtered transaction data.',
    problem: 'Make retail transactions easier to explore across dates, regions, customer segments, and product categories.',
    approach: 'A Streamlit dashboard with interactive filters, Plotly charts, a data explorer, and filtered CSV export.',
    contribution: 'Implemented the dashboard flow, data filters, visual analysis, and export functionality represented in the repository.',
    learning: 'Data aggregation, interactive charting, and designing useful views for different slices of a dataset.',
    status: 'Dashboard source and notebook are in the repository. The README’s hosted demo URL has not been independently verified.',
    tags: ['Python', 'Pandas', 'Plotly', 'Streamlit'],
    href: 'https://github.com/dishaparmar01/ShadowFox/tree/main/Intermediate/Intership_project/Intership_project',
    visual: 'sales',
  },
  {
    slug: 'online-food-delivery-customer-analytics',
    title: 'Online Food Delivery Customer Analytics',
    type: 'Data analytics · Notebook and report',
    summary: 'An analysis of Bengaluru online-food-delivery survey data, including data cleaning, exploratory analysis, and model comparison.',
    problem: 'Explore which survey patterns may relate to customers’ online food-ordering behavior.',
    approach: 'Cleaned 388 raw rows to 285 after duplicate removal, explored the data, and compared six classifiers. The repository reports a best ROC-AUC of 0.777 for Random Forest.',
    contribution: 'Worked on Python data cleaning, exploratory and statistical analysis, feature selection, model comparison, and project reporting.',
    learning: 'Survey-data limitations, careful feature selection, and comparing classification models without overstating predictive value.',
    status: 'The repository contains a notebook, dataset, and report. Although its README describes a Streamlit dashboard, dashboard source is not present in the repository.',
    tags: ['Python', 'Pandas', 'scikit-learn', 'Jupyter'],
    href: 'https://github.com/dishaparmar01/disha_Student_OnlineFoodDeliveryAnalytics-',
    visual: 'food',
  },
]

const experiences = [
  {
    slug: 'shadowfox-machine-learning-internship',
    period: 'NOV 1–30, 2026 · COMPLETED',
    role: 'Machine Learning Engineer Intern',
    organization: 'ShadowFox · Virtual',
    description: 'Completed a one-month virtual internship with beginner and intermediate machine-learning tasks.',
  },
  {
    slug: 'eduskills-ai-ml-internship',
    period: 'COMPLETED',
    role: 'AI/ML Internship Program',
    organization: 'EduSkills',
    description: 'Completed the AI/ML program recorded on my resume.',
  },
  {
    slug: 'ibm-data-analysis-internship',
    period: 'AUG 17–SEP 30, 2026 · COMPLETED',
    role: 'IBM Data Analysis Internship',
    organization: 'IBM SkillsBuild · AICTE · BharatCares',
    description: 'Completed the six-week IBM SkillsBuild Data Analytics with AI Internship Program.',
  },
]

const elements = [
  ['Py', 'Python', 'Language', 1], ['Pa', 'Pandas', 'Data', 2], ['Nu', 'NumPy', 'Data', 3],
  ['Ml', 'ML', 'Models', 4], ['Np', 'NLP', 'Models', 5], ['Sk', 'scikit-learn', 'Models', 6],
  ['Mt', 'Matplotlib', 'Data', 7], ['St', 'Streamlit', 'Tools', 8], ['Js', 'JavaScript', 'Language', 9],
  ['Nd', 'Node.js', 'Tools', 10], ['Git', 'Git', 'Tools', 11], ['Vs', 'VS Code', 'Tools', 12],
  ['Ds', 'Data Structures', 'Core', 13], ['Al', 'Algorithms', 'Core', 14], ['Os', 'Operating Systems', 'Core', 15],
  ['C', 'C / C++', 'Language', 16], ['Sq', 'SQL', 'Data', 17], ['Or', 'Orange AI', 'Tools', 18],
]

const certificates = [
  ['AI-ML Virtual Internship', 'EduSkills', 'AI-ML Virtual Internship.pdf', 'ai-ml-virtual-internship-preview.jpg'],
  ['Introduction to Cybersecurity', 'Cisco Networking Academy', 'cisco.pdf', 'cisco-preview.jpg'],
  ['Machine Learning & Data Science Internship', 'EduSkills Academy', 'eduskill_ML&DA_Course_Certificate.pdf', 'eduskill-ML-DA-Course-Certificate-preview.jpg'],
  ['IBM Data Analytics with AI Internship', 'BharatCares · IBM SkillsBuild · AICTE', 'IBMACBHDAI2527.pdf', 'ibmacbhdaI2527-preview.jpg'],
  ['Machine Learning Engineer Intern', 'ShadowFox', 'shadowfox_internship.pdf', 'shadowfox-internship-preview.jpg'],
  ['ArcFest Participation', 'ICA Sunstone · SAGE University', 'arcfest_participation.pdf', 'arcfest-participation-preview.jpg'],
]

const defaultEducation = [{
  slug: 'sage-university-btech-ai-ml',
  period: 'UNDERGRADUATE · EXPECTED JULY 2029',
  degree: 'Bachelor of Technology',
  specialization: 'Artificial Intelligence & Machine Learning',
  institution: 'Sage University',
  location: 'Indore, Madhya Pradesh',
  progress: 'THIRD SEMESTER COMPLETED',
  cgpa: '7.68',
  scale: '10 CGPA',
}]

const defaultSiteCopy = {
  name: 'Disha Parmar',
  hero_eyebrow: 'AI / ML · DATA · NLP',
  professional_identity: 'AI & Machine Learning Student · Sage University',
  hero_headline_top: 'Curiosity,',
  hero_headline_bottom: 'put to work.',
  hero_lede: 'Welcome to my learning space. I’m building a foundation in data analysis, machine learning, and NLP—and exploring how to turn real questions into practical tools.',
  introduction_location: 'Indore, India',
  introduction_headline_line_1: 'A curious mind,',
  introduction_headline_line_2: 'learning to build',
  introduction_headline_line_3: 'for the real world.',
  introduction_paragraphs: [
    'I’m a B.Tech student specializing in Artificial Intelligence and Machine Learning at Sage University in Indore. I’ve completed my third semester with a CGPA of 7.68/10 and expect to graduate in July 2029.',
    'I’m learning to make data useful through Python, analysis, regression, Random Forest, and foundational NLP. I’m especially interested in applied machine learning, natural language processing, and generative AI.',
    'My goal is to grow into a practitioner who can turn careful analysis and intelligent tools into useful, responsible solutions.',
  ],
  interests: ['Applied machine learning', 'Data analysis', 'NLP', 'Generative AI'],
  experience_intro: 'Early experience, honest scope: completed programs and the work documented in my resume.',
  experience_note: 'a SkillNexis internship offer, not yet started. It is not presented here as completed experience.',
  projects_intro: 'Four genuine projects, with the work, evidence, and limitations shown as they are.',
  skills_intro: 'Explore the periodic-table view by category. These represent areas I have studied or used in my projects.',
  education_intro: 'Current studies and progress, based on my latest resume.',
  certifications_intro: 'Certificates and participation records retained from the provided project materials.',
  contact_headline_line_1: 'Have a problem',
  contact_headline_line_2: 'worth exploring?',
  contact_description: 'I’m open to learning opportunities, collaborations, and conversations about AI/ML and data science.',
  email: 'disha.parmar.ai@gmail.com',
  linkedin_url: 'https://www.linkedin.com/in/disha-parmar-8866aa380',
  linkedin_label: '/disha-parmar-8866aa380',
  github_url: 'https://github.com/dishaparmar01',
  github_label: '/dishaparmar01',
}

const defaultPortfolioData = {
  experiences,
  projects,
  skills: elements,
  education: defaultEducation,
  certificates,
  site: defaultSiteCopy,
}

function ProjectArtwork({ project }) {
  if (project.image) {
    return (
      <figure className="project-art project-art--plot">
        <img src={assetUrl(project.image)} alt={project.imageAlt} loading="lazy" decoding="async" />
        <figcaption>{project.imageCaption || 'Project image'}</figcaption>
      </figure>
    )
  }

  return (
    <figure className={`project-art project-art--${project.visual}`} aria-label={`Original concept illustration for ${project.title}; not an application screenshot.`}>
      <div className="project-art__header">
        <span>PROJECT VISUAL / CONCEPT</span>
        <span>{project.visual === 'save' ? '01' : project.visual === 'sales' ? '02' : '03'}</span>
      </div>
      {project.visual === 'save' && (
        <div className="save-art">
          <div className="save-art__flow">
            <div className="save-art__node"><small>PAGE CONTEXT</small><strong>Title · URL</strong><span>Selected text</span></div>
            <span className="art-arrow" aria-hidden="true">→</span>
            <div className="save-art__node save-art__node--highlight"><small>WHY SAVE IT?</small><strong>Your reason</strong><span>Local fallback</span></div>
          </div>
          <div className="save-art__memory"><span>MEMORY</span><i /><span>SUMMARY</span><i /><span>REVISIT</span></div>
        </div>
      )}
      {project.visual === 'sales' && (
        <div className="sales-art">
          <div className="sales-art__top"><strong>SALES / PROFIT</strong><span>FILTER · EXPLORE · EXPORT</span></div>
          <div className="sales-art__charts">
            <div className="sales-art__chart">
              <span>SALES TREND</span>
              <svg viewBox="0 0 280 118" aria-hidden="true">
                <path d="M4 96H276M4 64H276M4 32H276" />
                <polyline points="8,88 42,75 76,82 110,50 144,59 178,31 212,45 246,18 272,27" />
              </svg>
            </div>
            <div className="sales-art__chart">
              <span>PRODUCT MIX</span>
              <div className="sales-art__bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
            </div>
          </div>
          <div className="sales-art__legend"><i /> SALES <i /> PROFIT <i /> ORDERS</div>
        </div>
      )}
      {project.visual === 'food' && (
        <div className="food-art">
          <div className="food-art__stats">
            <div><strong>388</strong><span>RAW ROWS</span></div>
            <span className="art-arrow" aria-hidden="true">→</span>
            <div><strong>285</strong><span>AFTER DEDUPLICATION</span></div>
          </div>
          <div className="food-art__models"><span>DATA CLEANING</span><i /> <span>EDA</span><i /> <span>6 CLASSIFIERS</span></div>
          <p>Illustrative analysis flow · notebook project</p>
        </div>
      )}
      <figcaption>Original illustration · not a screenshot</figcaption>
    </figure>
  )
}

function App() {
  const reduceMotion = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState('Introduction')
  const [filter, setFilter] = useState('All')
  const hasSupabaseConfig = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
  const [portfolioData, setPortfolioData] = useState(defaultPortfolioData)
  const [dataStatus, setDataStatus] = useState(hasSupabaseConfig ? 'loading' : 'local')

  useEffect(() => {
    if (!hasSupabaseConfig) return undefined

    let activeRequest = true
    fetchPortfolioContent()
      .then(data => {
        if (!activeRequest) return
        if (!data) {
          setDataStatus('fallback')
          return
        }
        setPortfolioData(data)
        setDataStatus('remote')
      })
      .catch(error => {
        console.error('Unable to load portfolio updates; keeping the saved content visible.', error)
        if (activeRequest) setDataStatus('fallback')
      })

    return () => {
      activeRequest = false
    }
  }, [hasSupabaseConfig])

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.dataset.nav)
      })
    }, { rootMargin: '-35% 0px -55%', threshold: 0 })
    document.querySelectorAll('[data-nav]').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (reduceMotion || !window.matchMedia('(pointer: fine)').matches) return undefined

    const hero = document.querySelector('.hero')
    let frame = 0
    let x = 0
    let y = 0
    const update = () => {
      hero?.style.setProperty('--pointer-x', `${x}px`)
      hero?.style.setProperty('--pointer-y', `${y}px`)
      frame = 0
    }
    const onPointerMove = event => {
      x = event.clientX
      y = event.clientY
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.cancelAnimationFrame(frame)
    }
  }, [reduceMotion])

  const goTo = (id, label) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' })
    if (label) setActive(label)
    setMenuOpen(false)
  }

  const { experiences: experienceItems, projects: projectItems, skills, education, certificates: certificateItems, site } = portfolioData
  const filteredElements = filter === 'All' ? skills : skills.filter(el => el[2] === filter)
  const reveal = reduceMotion ? {} : {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.65 },
  }

  const renderNavigation = mobile => navItems.map(([label, id]) => (
    <a
      key={id}
      href={`#${id}`}
      className={!mobile && active === label ? 'active' : ''}
      aria-current={active === label ? 'location' : undefined}
      onClick={event => {
        event.preventDefault()
        goTo(id, label)
      }}
    >
      {label}
    </a>
  ))

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {dataStatus === 'loading' && <span className="model-live-region" role="status" aria-live="polite">Loading portfolio updates. Saved content remains available.</span>}
      {dataStatus === 'fallback' && <span className="model-live-region" role="status" aria-live="polite">Showing saved portfolio content because updates could not be loaded.</span>}
      <header className="topbar">
        <button className="wordmark" onClick={() => goTo('top', 'Introduction')} aria-label="Back to top">
          <span>DP</span><b>DISHA<br />PARMAR</b>
        </button>
        <nav className="desktop-nav" aria-label="Main navigation">{renderNavigation(false)}</nav>
        <button className="menu-button" aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
      </header>
      {menuOpen && (
        <nav className="mobile-menu" id="mobile-menu" aria-label="Mobile navigation">{renderNavigation(true)}</nav>
      )}

      <main id="main">
        <section className="hero" id="top" data-nav="Introduction">
          <div className="hero-spotlight" aria-hidden="true" />
          <ParticleField reducedMotion={reduceMotion} />
          <motion.div className="hero-copy" initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.65, 0.25, 1] }}>
            <p className="eyebrow"><span /> {site.hero_eyebrow}</p>
            <p className="hero-name">{site.name} <span>{site.professional_identity}</span></p>
            <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.12, ease: [0.2, 0.65, 0.25, 1] }}>{site.hero_headline_top}<br /><em>{site.hero_headline_bottom}</em></motion.h1>
            <p className="hero-lede">{site.hero_lede}</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => goTo('projects', 'Projects')}>Explore projects <span>↗</span></button>
              <button className="text-button" onClick={() => goTo('introduction', 'Introduction')}>Meet me</button>
            </div>
          </motion.div>

          <motion.div className="identity" initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, delay: 0.2, ease: [0.2, 0.65, 0.25, 1] }}>
            <div className="scene-kicker"><span>FIELD / 01</span><i /> INTELLIGENCE SYSTEMS</div>
            <div className="core-halo" />
            <ModelViewer />
            <div className="scene-readout scene-readout--top"><span>MODEL SPACE</span><b>01 — 04</b></div>
            <div className="scene-readout scene-readout--bottom"><i /> DRAG TO ROTATE <span>3D MODEL</span></div>
          </motion.div>
        </section>

        <section className="introduction section-pad" id="introduction" data-nav="Introduction">
          <motion.div className="intro-portrait-wrap" {...reveal}>
            <div className="intro-photo-frame">
              <img src={assetUrl('assets/disha-profile.jpeg')} alt="Portrait of Disha Parmar" loading="lazy" decoding="async" />
              <span className="intro-photo-index">D / 01</span>
            </div>
            <p className="intro-photo-caption">{site.name} <span>· {site.introduction_location}</span></p>
          </motion.div>
          <motion.div className="intro-copy" {...reveal}>
            <p className="section-index">01 / INTRODUCTION</p>
            <h2>{site.introduction_headline_line_1}<br />{site.introduction_headline_line_2}<br /><em>{site.introduction_headline_line_3}</em></h2>
            {site.introduction_paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <div className="interest-list" aria-label="Areas of interest">
              {site.interests.map(interest => <span key={interest}>{interest}</span>)}
            </div>
          </motion.div>
        </section>

        <section className="experience-section section-pad" id="experience" data-nav="Experience">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">02 / EXPERIENCE</p><h2>Learning through<br />hands-on work.</h2></div>
            <p>{site.experience_intro}</p>
          </motion.div>
          <div className="experience-list">
            {experienceItems.map((item, index) => (
              <motion.article className="experience-card" key={item.slug || item.organization} {...reveal}>
                <span className="experience-number">0{index + 1}</span>
                <div className="experience-main">
                  <p>{item.period}</p>
                  <h3>{item.role}</h3>
                  <strong>{item.organization}</strong>
                  <span>{item.description}</span>
                </div>
              </motion.article>
            ))}
          </div>
          <p className="experience-note"><strong>Also on my resume:</strong> {site.experience_note}</p>
        </section>

        <section className="projects-section section-pad" id="projects" data-nav="Projects">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">03 / PROJECTS</p><h2>Questions turned<br />into working studies.</h2></div>
            <p>{site.projects_intro}</p>
          </motion.div>
          <div className="project-showcase">
            {projectItems.map((project, index) => (
              <motion.article className="project-card" key={project.slug || project.title} {...reveal}>
                <ProjectArtwork project={project} />
                <div className="project-copy">
                  <p className="project-type"><span>0{index + 1}</span>{project.type}</p>
                  <h3>{project.title}</h3>
                  <p className="project-summary">{project.summary}</p>
                  <dl className="project-details">
                    <div><dt>Problem</dt><dd>{project.problem}</dd></div>
                    <div><dt>Approach</dt><dd>{project.approach}</dd></div>
                    <div><dt>My contribution</dt><dd>{project.contribution}</dd></div>
                    <div><dt>Learning</dt><dd>{project.learning}</dd></div>
                  </dl>
                  <p className="project-status"><strong>Status &amp; notes</strong>{project.status}</p>
                  <ul className="project-tags" aria-label={`${project.title} technologies`}>
                    {project.tags.map(tag => <li key={tag}>{tag}</li>)}
                  </ul>
                  <a className="project-repo" href={project.href} target="_blank" rel="noopener noreferrer" aria-label={`View ${project.title} repository on GitHub (opens in a new tab)`}>View repository <span>↗</span></a>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="technology section-pad" id="skills" data-nav="Skills">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">04 / SKILLS</p><h2>The tools in my<br />learning system.</h2></div>
            <p>{site.skills_intro}</p>
          </motion.div>
          <div className="periodic-shell">
            <div className="filters" role="group" aria-label="Filter technologies">
              {['All', 'Language', 'Data', 'Models', 'Tools', 'Core'].map(item => (
                <button key={item} className={filter === item ? 'active' : ''} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
              ))}
            </div>
            <motion.div className="periodic-grid" layout>
              {filteredElements.map(([symbol, name, category, number]) => (
                <motion.div layout key={symbol} className={`element ${category.toLowerCase()}`} aria-label={`${name}, ${category}`}>
                  <span>{number}</span><strong>{symbol}</strong><small>{name}</small>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        <section className="education-section section-pad" id="education" data-nav="Education">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">05 / EDUCATION</p><h2>Building the<br />foundations.</h2></div>
            <p>{site.education_intro}</p>
          </motion.div>
          {education.map(item => <motion.article className="education-card" key={item.slug || item.degree} {...reveal}>
            <div className="education-mark" aria-hidden="true">AI<br /><span>ML</span></div>
            <div className="education-copy">
              <p>{item.period}</p>
              <h3>{item.degree}</h3>
              <h4>{item.specialization}</h4>
              <span>{item.institution} · {item.location}</span>
            </div>
            <div className="education-result"><span>{item.progress}</span><strong>{item.cgpa} <small>/ {item.scale}</small></strong></div>
          </motion.article>)}
        </section>

        <section className="credentials section-pad" id="certifications" data-nav="Certifications">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">06 / CERTIFICATIONS</p><h2>Learning,<br />documented.</h2></div>
            <p>{site.certifications_intro}</p>
          </motion.div>
          <div className="certificate-grid">
            {certificateItems.map(([title, org, pdf, image]) => (
              <motion.article className="certificate-card" key={title} {...reveal}>
                <div className="certificate-image"><img src={assetUrl(`certificates/${image}`)} alt={`Preview of ${title} certificate`} loading="lazy" decoding="async" /></div>
                <div><p>{org}</p><h3>{title}</h3><a href={assetUrl(`certificates/${encodeURI(pdf)}`)} target="_blank" rel="noopener noreferrer">View document ↗</a></div>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="contact section-pad" id="contact" data-nav="Contact">
          <motion.div {...reveal}>
            <p className="section-index">07 / CONTACT</p>
            <h2>{site.contact_headline_line_1}<br />{site.contact_headline_line_2}</h2>
            <p>{site.contact_description}</p>
          </motion.div>
          <div className="contact-links">
            <a href={`mailto:${site.email}`}><span>Email</span><strong>{site.email}</strong><i>↗</i></a>
            <a href={site.linkedin_url} target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><strong>{site.linkedin_label}</strong><i>↗</i></a>
            <a href={site.github_url} target="_blank" rel="noopener noreferrer"><span>GitHub</span><strong>{site.github_label}</strong><i>↗</i></a>
          </div>
        </section>
      </main>
      <footer><span>© {new Date().getFullYear()} Disha Parmar</span><button onClick={() => goTo('top', 'Introduction')}>Back to top ↑</button></footer>
    </>
  )
}

export default App
