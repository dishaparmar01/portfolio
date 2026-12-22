import { useEffect, useRef, useState } from 'react'
import { buildResumeData, createResumePdf, getResumeFilename } from './resumePdf'

const TABLE = 'portfolio_content'

async function loadPublishedRecords(client) {
  const { data, error } = await client
    .from(TABLE)
    .select('section, slug, title, content, sort_order, is_published, updated_at')
    .eq('is_published', true)
    .order('sort_order')
    .order('title')

  if (error) throw error
  return data || []
}

function isAuthorizationError(error) {
  const status = Number(error?.context?.status ?? error?.status)
  return status === 401 || status === 403 || error?.code === 'PGRST301'
}

function ResumeGenerator({ client, onAuthorizationFailure }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [generated, setGenerated] = useState(null)
  const authorizationFailure = useRef(onAuthorizationFailure)

  useEffect(() => {
    authorizationFailure.current = onAuthorizationFailure
  }, [onAuthorizationFailure])

  useEffect(() => {
    if (!generated?.previewUrl) return undefined
    return () => URL.revokeObjectURL(generated.previewUrl)
  }, [generated?.previewUrl])

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const publishedRecords = await loadPublishedRecords(client)
        if (active) setRecords(publishedRecords)
      } catch (loadError) {
        if (isAuthorizationError(loadError)) {
          await authorizationFailure.current(
            Number(loadError?.context?.status ?? loadError?.status) === 403
              ? 'This session is not authorized. Sign in with a portfolio administrator account.'
              : 'Your administrator session has expired. Please sign in again.',
          )
        } else if (active) {
          setError(loadError?.message || 'Unable to load published portfolio content.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [client])

  const generate = async () => {
    setGenerating(true)
    setError('')
    setSuccess('')
    setGenerated(null)
    try {
      const latestRecords = await loadPublishedRecords(client)
      const resumeData = buildResumeData(latestRecords)
      if (!resumeData.name) {
        throw new Error('Add a name to the published site or profile content before generating a resume.')
      }
      const hasResumeContent = Boolean(
        resumeData.summary
        || resumeData.contact.email
        || resumeData.contact.linkedin
        || resumeData.contact.github
        || resumeData.experience.length
        || resumeData.projects.length
        || resumeData.education.length
        || resumeData.skills.length
        || resumeData.certifications.length
        || resumeData.achievements.length,
      )
      if (!hasResumeContent) {
        throw new Error('Add at least one published resume detail before generating a PDF.')
      }
      const filename = getResumeFilename(resumeData.name)
      const pdf = createResumePdf(resumeData)
      const previewUrl = URL.createObjectURL(pdf.output('blob'))
      setGenerated({ pdf, filename, previewUrl })
      setRecords(latestRecords)
      setSuccess(`Resume generated as ${filename}. Review the preview, then download the PDF.`)
    } catch (generationError) {
      if (isAuthorizationError(generationError)) {
        await onAuthorizationFailure(
          Number(generationError?.context?.status ?? generationError?.status) === 403
            ? 'This session is not authorized. Sign in with a portfolio administrator account.'
            : 'Your administrator session has expired. Please sign in again.',
        )
      } else {
        setError(generationError?.message || 'Unable to generate the resume PDF.')
      }
    } finally {
      setGenerating(false)
    }
  }

  const download = () => {
    if (!generated) return
    setError('')
    try {
      generated.pdf.save(generated.filename)
      setSuccess(`Downloaded ${generated.filename}`)
    } catch (downloadError) {
      setError(downloadError?.message || 'Unable to download the generated PDF.')
    }
  }

  const resumeData = buildResumeData(records)
  const counts = {
    experience: resumeData.experience.length,
    projects: resumeData.projects.length,
    education: resumeData.education.length,
    skills: resumeData.skills.reduce((total, category) => total + category.items.length, 0),
    certifications: resumeData.certifications.length,
    achievements: resumeData.achievements.length,
  }

  return (
    <section className="admin-page resume-generator">
      <div className="admin-page__header">
        <div><p className="admin-kicker">Documents</p><h1>PDF Resume Generator</h1></div>
      </div>
      <p className="resume-generator__intro">
        Create an ATS-friendly PDF from the latest saved, published portfolio content. The existing uploaded-resume manager remains separate.
      </p>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert--success" role="status">{success}</div>}
      <div className="resume-generator__card">
        <div className="resume-generator__card-header">
          <div>
            <h2>Published content</h2>
            <p>Unpublished records and records marked as samples are not included.</p>
          </div>
          <span className="resume-generator__status">{loading ? 'Loading…' : `${records.length} records`}</span>
        </div>
        {loading ? (
          <div className="admin-skeleton" />
        ) : error ? (
          <p className="resume-generator__empty">Published content could not be loaded.</p>
        ) : (
          <div className="resume-generator__counts">
            {['experience', 'projects', 'education', 'skills', 'certifications', 'achievements'].map(section => (
              <div key={section}><span>{section}</span><strong>{counts[section] || 0}</strong></div>
            ))}
          </div>
        )}
        <div className="resume-generator__actions">
          <button type="button" className="admin-primary" onClick={generate} disabled={loading || generating}>
            {generating ? 'Generating PDF…' : 'Generate Resume'}
          </button>
          {generated && <button type="button" className="admin-secondary" onClick={download}>Download PDF</button>}
          <span>The generator re-fetches published records when you create the PDF.</span>
        </div>
        {generated && (
          <div className="resume-generator__preview">
            <div className="resume-generator__preview-header">
              <strong>Resume preview</strong>
              <span>{generated.filename}</span>
            </div>
            <iframe src={generated.previewUrl} title="Generated resume PDF preview" />
          </div>
        )}
      </div>
    </section>
  )
}

export default ResumeGenerator
