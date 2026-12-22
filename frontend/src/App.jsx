import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import IdentityCard from './IdentityCard'
import { DEFAULT_ID_CARD_QUOTE } from './identityCardDefaults'
import ParticleField from './ParticleField'
import JourneyGalaxy from './JourneyGalaxy'
import { createLocalJourneySamples } from './journeyData'
import { fetchPortfolioContent, listenForPortfolioContentUpdates } from './portfolioData'
import { getProfileImagePaths } from './profileImagePaths'
import { getSupabasePublicClient } from './supabaseClient'
import SynchronizedImage from './SynchronizedImage'
import { withWebsiteCopyDefaults } from './websiteCopy'

const assetUrl = path => `${import.meta.env.BASE_URL}${path}`

function validPublicEmail(value) {
  const email = String(value || '').trim()
  return /^[a-z0-9._+-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email) ? email : ''
}

function validExternalUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function ContactValue({ value }) {
  const parts = String(value).split(/([@./_-])/)
  return (
    <strong className="contact-link__value" tabIndex={value.length > 32 ? 0 : undefined} aria-label={value}>
      {parts.map((part, index) => (
        <Fragment key={`${index}-${part}`}>{part}{/^[@./_-]$/.test(part) && <wbr />}</Fragment>
      ))}
    </strong>
  )
}

const navItems = [
  ['Introduction', 'introduction', 'nav_introduction'],
  ['Experience', 'experience', 'nav_experience'],
  ['Projects', 'projects', 'nav_projects'],
  ['Skills', 'skills', 'nav_skills'],
  ['Journey', 'education', 'nav_journey'],
  ['Certifications', 'certifications', 'nav_certifications'],
  ['Contact', 'contact', 'nav_contact'],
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
    tags: ['Python', 'Pandas', 'scikit-learn', 'Seaborn'],
    href: 'https://github.com/dishaparmar01/ShadowFox/tree/main/Beginner/boston_house_price_prediction',
    image: 'assets/boston-model-comparison.png',
    imageAlt: 'Actual model performance comparison plot from the Boston Housing project.',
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
  { title: 'AI-ML Virtual Internship', organization: 'EduSkills', pdf: 'AI-ML Virtual Internship.pdf', image: 'ai-ml-virtual-internship-preview.jpg' },
  { title: 'Introduction to Cybersecurity', organization: 'Cisco Networking Academy', pdf: 'cisco.pdf', image: 'cisco-preview.jpg' },
  { title: 'Machine Learning & Data Science Internship', organization: 'EduSkills Academy', pdf: 'eduskill_ML&DA_Course_Certificate.pdf', image: 'eduskill-ML-DA-Course-Certificate-preview.jpg' },
  { title: 'IBM Data Analytics with AI Internship', organization: 'BharatCares · IBM SkillsBuild · AICTE', pdf: 'IBMACBHDAI2527.pdf', image: 'ibmacbhdaI2527-preview.jpg' },
  { title: 'Machine Learning Engineer Intern', organization: 'ShadowFox', pdf: 'shadowfox_internship.pdf', image: 'shadowfox-internship-preview.jpg' },
  { title: 'ArcFest Participation', organization: 'ICA Sunstone · SAGE University', pdf: 'arcfest_participation.pdf', image: 'arcfest-participation-preview.jpg' },
]

const defaultSiteCopy = withWebsiteCopyDefaults({
  name: 'Disha Parmar',
  hero_eyebrow: 'AI / ML · DATA · NLP',
  professional_identity: 'AI & Machine Learning Student · Sage University',
  id_card_quote: DEFAULT_ID_CARD_QUOTE,
  id_card_quote_author: '',
  id_card_tagline: '',
  hero_headline_top: 'Curiosity,',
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
  education_intro: 'A growing collection of milestones in learning and education.',
  certifications_intro: 'Certificates and participation records retained from the provided project materials.',
  contact_headline_line_1: 'Have a problem',
  contact_headline_line_2: 'worth exploring?',
  contact_description: 'I’m open to learning opportunities, collaborations, and conversations about AI/ML and data science.',
  email: 'disha.parmar.ai@gmail.com',
  linkedin_url: 'https://www.linkedin.com/in/disha-parmar-8866aa380',
  linkedin_label: '/disha-parmar-8866aa380',
  github_url: 'https://github.com/dishaparmar01',
  github_label: '/dishaparmar01',
})

const defaultPortfolioData = {
  experiences,
  projects,
  skills: elements,
  education: createLocalJourneySamples(),
  certificates,
  site: defaultSiteCopy,
}

function ProjectArtwork({ project, photoUrlFor, copy }) {
  const thumbnailPath =
    typeof project.thumbnail === 'string'
      ? project.thumbnail.trim()
      : ''

  // A local Windows path cannot be used by a public website.
  const isLocalWindowsPath = /^(?:[a-z]:[\\/]|\\\\)/i.test(thumbnailPath)

  const uploadedImage =
    thumbnailPath && !isLocalWindowsPath
      ? photoUrlFor(thumbnailPath)
      : ''

  const fallbackImage = project.image ? assetUrl(project.image) : ''
  const [failedSources, setFailedSources] = useState([])
  const image = uploadedImage && !failedSources.includes(uploadedImage)
    ? uploadedImage
    : fallbackImage && !failedSources.includes(fallbackImage)
      ? fallbackImage
      : ''
  if (image) {
    return (
      <figure className="project-art project-art--plot">
        <img
          src={image}
          alt={project.imageAlt || `${project.title} project artwork`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSources(previous => previous.includes(image) ? previous : [...previous, image])}
        />
      </figure>
    )
  }

  if (uploadedImage || fallbackImage) {
    return (
      <figure className="project-art project-art--plot project-art--unavailable">
        <div role="img" aria-label={`${project.title} artwork could not be loaded`}>{copy.project_art_unavailable}</div>
      </figure>
    )
  }

  return (
    <figure className={`project-art project-art--${project.visual}`} aria-label={copy.project_art_alt.replaceAll('{title}', project.title)}>
      <div className="project-art__header">
        <span>{copy.project_art_type}</span>
        <span>{project.visual === 'save' ? '01' : project.visual === 'sales' ? '02' : '03'}</span>
      </div>
      {project.visual === 'save' && (
        <div className="save-art">
          <div className="save-art__flow">
            <div className="save-art__node"><small>{copy.project_art_page_context}</small><strong>{copy.project_art_page_title}</strong><span>{copy.project_art_selected_text}</span></div>
            <span className="art-arrow" aria-hidden="true">→</span>
            <div className="save-art__node save-art__node--highlight"><small>{copy.project_art_why_save}</small><strong>{copy.project_art_reason}</strong><span>{copy.project_art_local_fallback}</span></div>
          </div>
          <div className="save-art__memory"><span>{copy.project_art_memory}</span><i /><span>{copy.project_art_summary}</span><i /><span>{copy.project_art_revisit}</span></div>
        </div>
      )}
      {project.visual === 'sales' && (
        <div className="sales-art">
          <div className="sales-art__top"><strong>{copy.project_art_sales_profit}</strong><span>{copy.project_art_sales_controls}</span></div>
          <div className="sales-art__charts">
            <div className="sales-art__chart">
              <span>{copy.project_art_sales_trend}</span>
              <svg viewBox="0 0 280 118" aria-hidden="true">
                <path d="M4 96H276M4 64H276M4 32H276" />
                <polyline points="8,88 42,75 76,82 110,50 144,59 178,31 212,45 246,18 272,27" />
              </svg>
            </div>
            <div className="sales-art__chart">
              <span>{copy.project_art_product_mix}</span>
              <div className="sales-art__bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
            </div>
          </div>
          <div className="sales-art__legend"><i /> {copy.project_art_sales} <i /> {copy.project_art_profit} <i /> {copy.project_art_orders}</div>
        </div>
      )}
      {project.visual === 'food' && (
        <div className="food-art">
          <div className="food-art__stats">
            <div><strong>388</strong><span>{copy.project_art_raw_rows}</span></div>
            <span className="art-arrow" aria-hidden="true">→</span>
            <div><strong>285</strong><span>{copy.project_art_after_deduplication}</span></div>
          </div>
          <div className="food-art__models"><span>{copy.project_art_data_cleaning}</span><i /> <span>{copy.project_art_eda}</span><i /> <span>{copy.project_art_classifiers}</span></div>
          <p>{copy.project_art_caption_food}</p>
        </div>
      )}
      <figcaption>{copy.project_art_caption}</figcaption>
    </figure>
  )
}

function CertificateCard({ certificate, photoUrlFor, client, copy }) {
  const [documentError, setDocumentError] = useState('')
  const [opening, setOpening] = useState(false)
  const previewPath = certificate.preview_path || certificate.image
  const previewUrl = previewPath
    ? certificate.preview_path
      ? photoUrlFor(previewPath)
      : /^\d{10,13}-/.test(previewPath)
        ? photoUrlFor(previewPath)
        : assetUrl(`certificates/${encodeURI(previewPath)}`)
    : ''
  const legacyStorageDocument = /^\d{10,13}-/.test(certificate.pdf || '')
  const legacyDocument = certificate.pdf
    ? legacyStorageDocument
      ? photoUrlFor(certificate.pdf)
      : assetUrl(`certificates/${encodeURI(certificate.pdf)}`)
    : ''

  const openStoredDocument = async action => {
    if (opening || !certificate.document_path) return
    const previewWindow = action === 'open' ? window.open('about:blank', '_blank') : null
    if (previewWindow) previewWindow.opener = null
    if (action === 'open' && !previewWindow) {
      setDocumentError('Allow pop-ups to open this certificate.')
      return
    }

    setOpening(true)
    setDocumentError('')
    try {
      if (!client || !certificate.id) throw new Error('Certificate downloads are not configured.')
      const { data, error } = await client.functions.invoke(
        `public-certificate-document?id=${encodeURIComponent(certificate.id)}&action=${action}`,
        { method: 'GET' },
      )
      if (error) throw error
      if (typeof data?.signed_url !== 'string' || !/^https?:\/\//i.test(data.signed_url)) {
        throw new Error('The certificate document link was incomplete.')
      }

      if (action === 'open' && previewWindow) previewWindow.location.href = data.signed_url
      else {
        const link = document.createElement('a')
        link.href = data.signed_url
        link.rel = 'noopener'
        link.click()
      }
    } catch (error) {
      previewWindow?.close()
      console.error('Certificate document request failed.', error)
      setDocumentError(error instanceof Error ? error.message : 'Unable to open this certificate.')
    } finally {
      setOpening(false)
    }
  }

  return (
    <motion.article className="certificate-card" {...(certificate.reveal || {})}>
      <div className="certificate-image">
        {previewUrl
          ? <img src={previewUrl} alt={`Preview of ${certificate.title} certificate`} loading="lazy" decoding="async" />
          : <div className="certificate-image-placeholder" role="img" aria-label={`No preview available for ${certificate.title}`} />}
      </div>
      <div>
        <p>{certificate.organization}</p>
        <h3>{certificate.title}</h3>
        {certificate.document_path ? (
          <div className="certificate-document-actions">
            <button type="button" disabled={opening} onClick={() => openStoredDocument('open')}>{copy.certificate_view_action} ↗</button>
            <button type="button" disabled={opening} onClick={() => openStoredDocument('download')}>{copy.certificate_download_action}</button>
          </div>
        ) : legacyDocument ? (
          <div className="certificate-document-actions">
            <a href={legacyDocument} target="_blank" rel="noopener noreferrer">{copy.certificate_view_action} ↗</a>
            <a href={legacyDocument} download>{copy.certificate_download_action}</a>
          </div>
        ) : <p>{copy.certificate_missing_message}</p>}
        {documentError && <p className="certificate-document-error" role="alert">{documentError}</p>}
      </div>
    </motion.article>
  )
}

function App() {
  const reduceMotion = useReducedMotion()
  const supabaseClient = getSupabasePublicClient()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const mobileMenuRef = useRef(null)
  const initialAnchorRef = useRef('')
  const userNavigatedRef = useRef(false)
  const [active, setActive] = useState('Introduction')
  const [filter, setFilter] = useState('All')
  const [resumeDownload, setResumeDownload] = useState({ loading: false, state: '', message: '' })
  const hasSupabaseConfig = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
  const [portfolioData, setPortfolioData] = useState(hasSupabaseConfig ? null : defaultPortfolioData)
  const [dataStatus, setDataStatus] = useState(hasSupabaseConfig ? 'loading' : 'local')

  useLayoutEffect(() => {
    const hash = window.location.hash.slice(1)
    let targetId = ''
    let target = null
    if (hash) {
      try {
        targetId = decodeURIComponent(hash)
        target = document.getElementById(targetId)
      } catch {
        targetId = ''
      }
    }

    initialAnchorRef.current = targetId
    if (target) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' })
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    }
  }, [])

  useEffect(() => {
    if (dataStatus === 'loading' || userNavigatedRef.current || !initialAnchorRef.current) return
    document.getElementById(initialAnchorRef.current)?.scrollIntoView({
      behavior: 'instant',
      block: 'start',
    })
  }, [dataStatus])

  useEffect(() => {
    if (!hasSupabaseConfig) return undefined

    let activeRequest = true
    let latestRequest = 0
    let hasLoadedContent = false
    const applyPortfolioContent = data => {
      if (!data) return
      setPortfolioData({
        ...data,
        site: withWebsiteCopyDefaults({ ...defaultSiteCopy, ...(data.site || {}) }),
      })
      setDataStatus('remote')
      hasLoadedContent = true
    }

    const loadPortfolioContent = refresh => {
      const requestNumber = ++latestRequest
      fetchPortfolioContent({ refresh })
        .then(data => {
          if (!activeRequest || requestNumber !== latestRequest) return
          if (!data) {
            setPortfolioData(defaultPortfolioData)
            setDataStatus('fallback')
            hasLoadedContent = true
            return
          }
          applyPortfolioContent(data)
        })
        .catch(error => {
          if (!activeRequest || requestNumber !== latestRequest) return
          if (!refresh || !hasLoadedContent) {
            console.error('Unable to load portfolio updates; showing the saved fallback content.', error)
            setPortfolioData(defaultPortfolioData)
            setDataStatus('fallback')
          } else {
            console.error('Unable to refresh portfolio updates; keeping the currently displayed content.', error)
          }
        })
    }

    loadPortfolioContent(false)

    const stopListening = listenForPortfolioContentUpdates(() => {
      loadPortfolioContent(true)
    })

    return () => {
      activeRequest = false
      stopListening()
    }
  }, [hasSupabaseConfig])

  useEffect(() => {
    if (dataStatus === 'loading') return undefined

    const sections = [...document.querySelectorAll('[data-nav]')]
    const updateActiveSection = () => {
      const activationLine = window.innerHeight * 0.4
      const currentSection = sections
        .filter(section => {
          const bounds = section.getBoundingClientRect()
          return bounds.top <= activationLine && bounds.bottom >= activationLine
        })
        .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0]

      if (currentSection) setActive(currentSection.dataset.nav)
    }
    const observer = new IntersectionObserver(updateActiveSection, {
      rootMargin: '-35% 0px -55%',
      threshold: 0,
    })
    sections.forEach(section => observer.observe(section))
    window.addEventListener('resize', updateActiveSection, { passive: true })
    updateActiveSection()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [dataStatus])

  useEffect(() => {
    if (!menuOpen) return undefined

    const onKeyDown = event => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    mobileMenuRef.current?.querySelector('a')?.focus()
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  useEffect(() => {
    if (dataStatus === 'loading' || reduceMotion || !window.matchMedia('(pointer: fine)').matches) return undefined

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
  }, [reduceMotion, dataStatus])

  const goTo = (id, label) => {
    userNavigatedRef.current = true
    document.getElementById(id)?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    if (label) setActive(label)
    if (menuOpen) menuButtonRef.current?.focus()
    setMenuOpen(false)
  }

  const downloadActiveResume = async () => {
    if (resumeDownload.loading) return
    setResumeDownload({ loading: true, state: '', message: 'Preparing the active resume…' })

    try {
      const client = getSupabasePublicClient()
      if (!client) {
        setResumeDownload({
          loading: false,
          state: 'error',
          message: 'Resume downloads are not configured on this site.',
        })
        return
      }

      const { data, error } = await client.functions.invoke('public-active-resume', { method: 'GET' })
      if (error) {
        const response = error.context instanceof Response ? error.context : null
        if (response?.status === 404) {
          const payload = await response.clone().json().catch(() => null)
          if (payload?.code === 'NO_ACTIVE_RESUME') {
            setResumeDownload({
              loading: false,
              state: 'missing',
              message: 'No active resume is currently available.',
            })
            return
          }
        }
        throw error
      }

      if (
        typeof data?.signed_url !== 'string'
        || !/^https?:\/\//i.test(data.signed_url)
        || typeof data.filename !== 'string'
        || !data.filename.trim()
      ) {
        throw new Error('The active resume response was incomplete.')
      }

      const response = await fetch(data.signed_url, { cache: 'no-store' })
      if (!response.ok) {
        setResumeDownload({
          loading: false,
          state: 'error',
          message: 'The download link expired or the file could not be reached. Please try again for a fresh link.',
        })
        return
      }

      const file = await response.blob()
      if (!file.size) throw new Error('The active resume file was empty.')

      const objectUrl = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = data.filename
      link.rel = 'noopener'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)

      setResumeDownload({
        loading: false,
        state: 'success',
        message: 'Your resume download has started.',
      })
    } catch (error) {
      console.error('Public resume download failed.', error)
      const response = error?.context instanceof Response ? error.context : null
      const payload = response ? await response.clone().json().catch(() => null) : null
      setResumeDownload({
        loading: false,
        state: 'error',
        message: typeof payload?.error === 'string' && payload.error.trim()
          ? payload.error
          : typeof payload?.message === 'string' && payload.message.trim()
            ? payload.message
          : error instanceof Error
            ? error.message
            : 'The active resume could not be downloaded. Please try again.',
      })
    }
  }

  if (!portfolioData) {
    return (
      <main id="main" aria-busy="true">
        <span className="model-live-region" role="status" aria-live="polite">
          Loading the latest portfolio content.
        </span>
      </main>
    )
  }

  const { experiences: experienceItems, projects: projectItems, skills, education, certificates: certificateItems, site } = portfolioData
  const contactContent = portfolioData.contact?.[0] || {}
  const journeyMilestones = education.filter(item => item.is_published !== false)
  const profileContent = portfolioData.profile?.[0] || {}
  const photoUrlFor = path => {
    if (!path) return ''
    if (/^https?:\/\//i.test(path)) return path
    if (path.startsWith('assets/') || path.startsWith('certificates/')) return assetUrl(path)
    const client = getSupabasePublicClient()
    return client?.storage.from('portfolio-media').getPublicUrl(path).data.publicUrl || ''
  }
  const { profile: portraitPath, idCard: fallbackCardImagePath } =
    getProfileImagePaths(profileContent)

  const portraitUrl =
    photoUrlFor(portraitPath) || assetUrl('assets/disha-profile.jpeg')

  const cardImagePath =
    typeof site.id_card_image === 'string' && site.id_card_image.trim()
      ? site.id_card_image.trim()
      : fallbackCardImagePath

  const cardImageUrl = photoUrlFor(cardImagePath)
  const contactEmail = validPublicEmail(site.email || contactContent.email)
  const linkedinUrl = validExternalUrl(site.linkedin_url || contactContent.linkedin_url)
  const githubUrl = validExternalUrl(site.github_url || contactContent.github_url)
  const linkedinLabel = site.linkedin_label || contactContent.linkedin_label || (linkedinUrl ? new URL(linkedinUrl).hostname.replace(/^www\./, '') : '')
  const githubLabel = site.github_label || contactContent.github_label || (githubUrl ? new URL(githubUrl).hostname.replace(/^www\./, '') : '')
  const displayName = site.name || 'Portfolio'
  const initials = displayName.split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  const filteredElements = filter === 'All' ? skills : skills.filter(el => el[2] === filter)
  const reveal = reduceMotion ? {} : {
    initial: { opacity: 0, y: 16 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.12 },
    transition: { duration: 0.55, ease: [0.2, 0.65, 0.25, 1] },
  }

  const renderNavigation = mobile => navItems.map(([defaultLabel, id, copyKey]) => {
    const label = site[copyKey] || defaultLabel
    return (
    <a
      key={id}
      href={`#${id}`}
      className={active === defaultLabel ? (mobile ? 'is-active' : 'active') : ''}
      aria-current={active === defaultLabel ? 'location' : undefined}
      onClick={event => {
        event.preventDefault()
        goTo(id, defaultLabel)
      }}
    >
      {label}
    </a>
    )
  })

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      {dataStatus === 'loading' && <span className="model-live-region" role="status" aria-live="polite">Loading portfolio updates. Saved content remains available.</span>}
      {dataStatus === 'fallback' && <span className="model-live-region" role="status" aria-live="polite">Showing saved portfolio content because updates could not be loaded.</span>}
      <header className="topbar">
        <button className="wordmark" onClick={() => goTo('top', 'Introduction')} aria-label="Back to top">
          <span>{initials}</span><b>{displayName.toUpperCase()}</b>
        </button>
        <nav className="desktop-nav" aria-label="Main navigation">{renderNavigation(false)}</nav>
        <button ref={menuButtonRef} className={`menu-button${menuOpen ? ' is-open' : ''}`} aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
      </header>
      <AnimatePresence initial={false}>
        {menuOpen && (
          <motion.nav
            ref={mobileMenuRef}
            className="mobile-menu"
            id="mobile-menu"
            aria-label="Mobile navigation"
            initial={reduceMotion ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.2, 0.65, 0.25, 1] }}
          >
            {renderNavigation(true)}
          </motion.nav>
        )}
      </AnimatePresence>

      <main id="main">
        <section className="hero" id="top" data-nav="Introduction">
          <div className="hero-spotlight" aria-hidden="true" />
          <ParticleField reducedMotion={reduceMotion} />
          <motion.div className="hero-copy" initial={reduceMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.65, 0.25, 1] }}>
            <p className="eyebrow"><span /> {site.hero_eyebrow}</p>
            <p className="hero-name">{site.name} <span>{site.professional_identity}</span></p>
            <motion.h1 initial={reduceMotion ? false : { opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.12, ease: [0.2, 0.65, 0.25, 1] }}>{site.hero_headline_top}</motion.h1>
            <p className="hero-lede">{site.hero_lede}</p>
            <div className="hero-actions">
              <button className="primary" onClick={() => goTo('projects', 'Projects')}>{site.hero_projects_action} <span>↗</span></button>
              <button className="text-button" onClick={() => goTo('introduction', 'Introduction')}>{site.hero_about_action}</button>
              <button
                className="text-button resume-download-button"
                type="button"
                onClick={downloadActiveResume}
                disabled={resumeDownload.loading}
                aria-busy={resumeDownload.loading}
              >
                {resumeDownload.loading ? site.hero_resume_loading : site.hero_resume_action}
              </button>
            </div>
            {resumeDownload.message && (
              <p
                className="resume-download-status"
                data-state={resumeDownload.state}
                role={resumeDownload.state === 'error' || resumeDownload.state === 'missing' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {resumeDownload.message}
              </p>
            )}
          </motion.div>

          <motion.div className="identity" initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2, delay: 0.2, ease: [0.2, 0.65, 0.25, 1] }}>
            <IdentityCard
              name={displayName}
              role={site.professional_identity}
              eyebrow={site.hero_eyebrow}
              image={cardImageUrl}
              details={site.card_details}
              quote={site.id_card_quote}
              quoteAuthor={site.id_card_quote_author}
              tagline={site.id_card_tagline}
              reducedMotion={reduceMotion}
            />
          </motion.div>
        </section>

        <section className="introduction section-pad" id="introduction" data-nav="Introduction">
          <motion.div className="intro-portrait-wrap" {...reveal}>
            <div className="intro-photo-frame">
              <SynchronizedImage src={portraitUrl} alt={`Portrait of ${displayName}`} loading="lazy" decoding="async" />
            </div>
            <p className="intro-photo-caption">{site.name} <span>· {site.introduction_location}</span></p>
          </motion.div>
          <motion.div className="intro-copy" {...reveal}>
            <p className="section-index">{site.introduction_section_index}</p>
            <h2>{site.introduction_headline_line_1}<br />{site.introduction_headline_line_2}<br /><em>{site.introduction_headline_line_3}</em></h2>
            {site.introduction_paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <div className="interest-list" aria-label={site.interests_label}>
              {site.interests.map(interest => <span key={interest}>{interest}</span>)}
            </div>
          </motion.div>
        </section>

        <section className="experience-section section-pad" id="experience" data-nav="Experience">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">{site.experience_section_index}</p><h2>{site.experience_heading_line_1}<br />{site.experience_heading_line_2}</h2></div>
            <p>{site.experience_intro}</p>
          </motion.div>
          <div className="experience-list">
            {experienceItems.map((item, index) => (
              <motion.article className="experience-card" key={item.slug || item.organization} {...reveal}>
                <span className="experience-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="experience-main">
                  <p>{item.period}</p>
                  <h3>{item.role}</h3>
                  <strong>{item.organization}</strong>
                  <span>{item.description}</span>
                </div>
              </motion.article>
            ))}
          </div>
          <p className="experience-note"><strong>{site.experience_note_label}</strong> {site.experience_note}</p>
        </section>

        <section className="projects-section section-pad" id="projects" data-nav="Projects">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">{site.projects_section_index}</p><h2>{site.projects_heading_line_1}<br />{site.projects_heading_line_2}</h2></div>
            <p>{site.projects_intro}</p>
          </motion.div>
          <div className="project-showcase">
            {projectItems.map((project, index) => (
              <motion.article className="project-card" key={project.slug || project.title} {...reveal}>
                <ProjectArtwork project={project} photoUrlFor={photoUrlFor} copy={site} />
                <div className="project-copy">
                  <p className="project-type"><span>{String(index + 1).padStart(2, '0')}</span>{project.type}</p>
                  <h3>{project.title}</h3>
                  <p className="project-summary">{project.summary}</p>
                  <dl className="project-details">
                    <div><dt>{site.project_problem_label}</dt><dd>{project.problem}</dd></div>
                    <div><dt>{site.project_approach_label}</dt><dd>{project.approach}</dd></div>
                    <div><dt>{site.project_contribution_label}</dt><dd>{project.contribution}</dd></div>
                    <div><dt>{site.project_learning_label}</dt><dd>{project.learning}</dd></div>
                  </dl>
                  <ul className="project-tags" aria-label={`${project.title} technologies`}>
                    {project.tags.map(tag => <li key={tag}>{tag}</li>)}
                  </ul>
                  {(project.href || project.live_url) && (
                    <div className="project-links">
                      {project.href && <a className="project-repo" href={project.href} target="_blank" rel="noopener noreferrer" aria-label={`${site.project_repository_action}: ${project.title} (opens in a new tab)`}>{site.project_repository_action} <span>↗</span></a>}
                      {project.live_url && <a className="project-repo" href={project.live_url} target="_blank" rel="noopener noreferrer" aria-label={`${site.project_live_action}: ${project.title} (opens in a new tab)`}>{site.project_live_action} <span>↗</span></a>}
                    </div>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="technology section-pad" id="skills" data-nav="Skills">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">{site.skills_section_index}</p><h2>{site.skills_heading_line_1}<br />{site.skills_heading_line_2}</h2></div>
            <p>{site.skills_intro}</p>
          </motion.div>
          <div className="periodic-shell">
            <div className="filters" role="group" aria-label={site.skills_filter_label}>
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

        <section className="journey-section section-pad" id="education" data-nav="Journey">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">{site.journey_section_index}</p><h2>{site.journey_heading_line_1}<br />{site.journey_heading_line_2}</h2></div>
            <p>{site.education_intro}</p>
          </motion.div>
          <JourneyGalaxy
            milestones={journeyMilestones}
            reducedMotion={reduceMotion}
            photoUrlFor={photoUrlFor}
            client={supabaseClient}
            copy={site}
          />
        </section>

        <section className="credentials section-pad" id="certifications" data-nav="Certifications">
          <motion.div className="section-heading" {...reveal}>
            <div><p className="section-index">{site.certifications_section_index}</p><h2>{site.certifications_heading_line_1}<br />{site.certifications_heading_line_2}</h2></div>
            <p>{site.certifications_intro}</p>
          </motion.div>
          <div className="certificate-grid">
            {certificateItems.map(certificate => (
              <CertificateCard
                key={certificate.id || certificate.title}
                certificate={{ ...certificate, reveal }}
                photoUrlFor={photoUrlFor}
                client={getSupabasePublicClient()}
                copy={site}
              />
            ))}
          </div>
        </section>

        <section className="contact section-pad" id="contact" data-nav="Contact">
          <motion.div className="contact-copy" {...reveal}>
            <p className="section-index">{site.contact_section_index}</p>
            <h2>{site.contact_headline_line_1}<br />{site.contact_headline_line_2}</h2>
            {site.contact_description && <p className="contact-copy__description">{site.contact_description}</p>}
            {(site.professional_identity || site.introduction_location) && (
              <div className="contact-context">
                {site.professional_identity && <span>{site.professional_identity}</span>}
                {site.introduction_location && <strong>{site.introduction_location}</strong>}
              </div>
            )}
          </motion.div>
          <motion.div className="contact-panel" {...reveal}>
            <div className="contact-panel__header">
              <span>{site.contact_channels_heading}</span>
              <span aria-hidden="true"><i /> {contactEmail ? site.contact_email_available : site.contact_social_links_status}</span>
            </div>
            <div className="contact-links">
              {contactEmail && (
                <a className="contact-link contact-link--email" href={`mailto:${contactEmail}?subject=Portfolio%20inquiry`}>
                  <span>{site.contact_email_label}</span><ContactValue value={contactEmail} /><i aria-hidden="true">↗</i>
                </a>
              )}
              {linkedinUrl && (
                <a className="contact-link" href={linkedinUrl} target="_blank" rel="noopener noreferrer">
                  <span>{site.contact_linkedin_label}</span><ContactValue value={linkedinLabel || site.contact_open_profile_label} /><i aria-hidden="true">↗</i>
                </a>
              )}
              {githubUrl && (
                <a className="contact-link" href={githubUrl} target="_blank" rel="noopener noreferrer">
                  <span>{site.contact_github_label}</span><ContactValue value={githubLabel || site.contact_open_profile_label} /><i aria-hidden="true">↗</i>
                </a>
              )}
              {!contactEmail && !linkedinUrl && !githubUrl && (
                <p className="contact-empty">{site.contact_missing_message}</p>
              )}
            </div>
            {contactEmail && (
              <a className="contact-cta" href={`mailto:${contactEmail}?subject=Portfolio%20inquiry`}>
                {site.contact_conversation_action} <span aria-hidden="true">↗</span>
              </a>
            )}
          </motion.div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="site-footer__main">
          <div className="site-footer__identity">
            <a className="site-footer__mark" href="#top" onClick={event => { event.preventDefault(); goTo('top', 'Introduction') }} aria-label={`Back to top, ${displayName}`}>{initials}</a>
            <div>
              <strong>{displayName}</strong>
              {site.professional_identity && <span>{site.professional_identity}</span>}
            </div>
            {site.contact_description && <p>{site.contact_description}</p>}
          </div>
          <nav className="site-footer__nav" aria-label="Footer navigation">
            <span>{site.footer_explore_label}</span>
            {navItems.map(([defaultLabel, id, copyKey]) => (
                <a key={id} href={`#${id}`} onClick={event => { event.preventDefault(); goTo(id, defaultLabel) }}>{site[copyKey] || defaultLabel}</a>
            ))}
          </nav>
          <div className="site-footer__connect">
            <span>{site.footer_connect_label}</span>
            {contactEmail && <a href={`mailto:${contactEmail}`}><ContactValue value={contactEmail} /></a>}
            {linkedinUrl && <a href={linkedinUrl} target="_blank" rel="noopener noreferrer">{site.contact_linkedin_label} ↗</a>}
            {githubUrl && <a href={githubUrl} target="_blank" rel="noopener noreferrer">{site.contact_github_label} ↗</a>}
            <a href="#contact" onClick={event => { event.preventDefault(); goTo('contact', 'Contact') }}>{site.footer_contact_link}</a>
          </div>
        </div>
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} {displayName}</span>
          <button type="button" onClick={() => goTo('top', 'Introduction')}>{site.footer_back_to_top} <span aria-hidden="true">↑</span></button>
        </div>
      </footer>
    </>
  )
}

export default App