import { useEffect, useMemo, useRef, useState } from 'react'
import { getSupabaseClient } from './supabaseClient'
import { getEducationFormValues, normalizeJourneyLabel } from './journeyData'
import { DEFAULT_ID_CARD_QUOTE } from './identityCardDefaults'
import { notifyPortfolioContentUpdated } from './portfolioData'
import { WEBSITE_COPY_GROUPS, WEBSITE_COPY_FIELDS, withWebsiteCopyDefaults } from './websiteCopy'
import ResumeGenerator from './ResumeGenerator'
import './admin.css'

const ADMIN_ROLE = 'portfolio_admin'
const TABLE = 'portfolio_content'

function isAuthorizationError(error) {
  const status = Number(error?.context?.status ?? error?.status)
  return status === 401 || status === 403 || error?.code === 'PGRST301'
}

const sections = [
  { slug: 'dashboard', label: 'Dashboard', icon: '⌂', section: null },
  { slug: 'profile', label: 'Profile', icon: 'P', section: 'profile' },
  { slug: 'about', label: 'About', icon: 'A', section: 'about' },
  { slug: 'projects', label: 'Projects', icon: 'J', section: 'projects' },
  { slug: 'skills', label: 'Skills', icon: 'S', section: 'skills' },
  { slug: 'experience', label: 'Experience', icon: 'E', section: 'experience' },
  { slug: 'education', label: 'Journey', icon: 'J', section: 'education' },
  { slug: 'certifications', label: 'Certifications', icon: 'C', section: 'certifications' },
  { slug: 'achievements', label: 'Achievements', icon: 'H', section: 'achievements' },
  { slug: 'gallery', label: 'Gallery', icon: 'G', section: 'gallery' },
  { slug: 'contact', label: 'Contact', icon: '@', section: 'contact' },
  { slug: 'resume', label: 'Resume', icon: 'R', section: null },
  { slug: 'resume-generator', label: 'Resume Generator', icon: 'PDF', section: null },
  { slug: 'headings', label: 'Website Headings & Content', icon: 'T', section: null },
  { slug: 'settings', label: 'Settings', icon: '⚙', section: 'site' },
]

const fieldDefinitions = {
  profile: [
    ['name', 'ID card name', 'text'],
    ['professional_identity', 'ID card professional role', 'text'],
    ['hero_eyebrow', 'ID card specialty label', 'text'],
    ['card_details', 'ID card details (one per line)', 'list'],
  ],
  idCardBack: [
    ['id_card_quote', 'Back-side quote', 'textarea', 140],
    ['id_card_quote_author', 'Quote attribution (optional)', 'text', 60],
    ['id_card_tagline', 'Short tagline (optional)', 'text', 80],
  ],
  about: [
    ['introduction_location', 'Location', 'text'],
    ['introduction_headline_line_1', 'Introduction headline 1', 'text'],
    ['introduction_headline_line_2', 'Introduction headline 2', 'text'],
    ['introduction_headline_line_3', 'Introduction headline 3', 'text'],
    ['introduction_paragraphs', 'Introduction paragraphs (one per line)', 'list'],
    ['interests', 'Areas of interest (one per line)', 'list'],
  ],
  experience: [
    ['period', 'Period or status', 'text'],
    ['organization', 'Organization', 'text'],
    ['description', 'Verified description', 'textarea'],
  ],
  projects: [
    ['type', 'Project type', 'text'],
    ['summary', 'Summary', 'textarea'],
    ['problem', 'Problem', 'textarea'],
    ['approach', 'Approach', 'textarea'],
    ['contribution', 'My contribution', 'textarea'],
    ['learning', 'Learning', 'textarea'],
    ['status', 'Status and limitations', 'textarea'],
    ['tags', 'Technology tags (one per line)', 'list'],
    ['href', 'Repository URL', 'url'],
    ['live_url', 'Live demo URL', 'url'],
  ],
  skills: [
    ['symbol', 'Table symbol', 'text'],
    ['category', 'Category', 'category'],
    ['number', 'Display number', 'number'],
  ],
  education: [
    ['category', 'Milestone category', 'text'],
    ['year', 'Year or period', 'text'],
    ['description', 'Milestone description', 'textarea'],
    ['institution', 'Institution', 'text'],
    ['location', 'Location (optional)', 'text'],
    ['stream', 'Stream or specialization', 'text'],
    ['achievements', 'Achievements (one per line)', 'list'],
    ['responsibilities', 'Responsibilities (one per line)', 'list'],
    ['external_links', 'External HTTPS links (one per line)', 'list'],
    ['orbital_ring', 'Orbital ring (positive number)', 'number'],
    ['orbital_order', 'Planet order within ring', 'number'],
    ['visual_variant', 'Planet color variant', 'variant'],
    ['progress', 'Progress', 'text'],
    ['score', 'Score', 'text'],
    ['maximum_score', 'Maximum score (optional)', 'text'],
    ['score_unit', 'Score unit (e.g. CGPA or %)', 'text'],
    ['badge_text', 'Badge text (optional)', 'text'],
    ['status', 'Milestone status', 'status'],
    ['star_size', 'Star size', 'number'],
    ['is_sample', 'Show sample-record label', 'checkbox'],
  ],
  certifications: [
    ['organization', 'Issuing organization', 'text'],
  ],
  achievements: [
    ['description', 'Description', 'textarea'],
    ['organization', 'Organization', 'text'],
    ['date', 'Achievement date', 'date'],
    ['url', 'Supporting URL', 'url'],
    ['file_path', 'Supporting file path', 'text'],
  ],
  gallery: [
    ['description', 'Description', 'textarea'],
    ['category', 'Category', 'text'],
    ['alt_text', 'Alternative text', 'text'],
    ['image_path', 'Image storage path', 'text'],
  ],
  contact: [
    ['email', 'Public email address', 'email'],
    ['linkedin_url', 'LinkedIn URL', 'url'],
    ['linkedin_label', 'LinkedIn label', 'text'],
    ['github_url', 'GitHub URL', 'url'],
    ['github_label', 'GitHub label', 'text'],
  ],
  site: [
    ['name', 'Name', 'text'],
    ['hero_eyebrow', 'Hero eyebrow', 'text'],
    ['professional_identity', 'Professional identity', 'text'],
    ['hero_headline_top', 'Hero headline — first line', 'text'],
    ['hero_lede', 'Hero introduction', 'textarea'],
    ['introduction_location', 'Introduction location', 'text'],
    ['introduction_headline_line_1', 'Introduction headline 1', 'text'],
    ['introduction_headline_line_2', 'Introduction headline 2', 'text'],
    ['introduction_headline_line_3', 'Introduction headline 3', 'text'],
    ['introduction_paragraphs', 'Introduction paragraphs (one per line)', 'list'],
    ['interests', 'Areas of interest (one per line)', 'list'],
    ['experience_intro', 'Experience introduction', 'textarea'],
    ['experience_note', 'Experience note', 'textarea'],
    ['projects_intro', 'Projects introduction', 'textarea'],
    ['skills_intro', 'Skills introduction', 'textarea'],
    ['education_intro', 'Journey introduction', 'textarea'],
    ['certifications_intro', 'Certifications introduction', 'textarea'],
    ['contact_headline_line_1', 'Contact headline — first line', 'text'],
    ['contact_headline_line_2', 'Contact headline — second line', 'text'],
    ['contact_description', 'Contact description', 'textarea'],
    ['email', 'Public email address', 'email'],
    ['linkedin_url', 'LinkedIn URL', 'url'],
    ['linkedin_label', 'LinkedIn display label', 'text'],
    ['github_url', 'GitHub URL', 'url'],
    ['github_label', 'GitHub display label', 'text'],
  ],
}

function getProfileEditorValues(content = {}) {
  const storedValues = content || {}
  return {
    id_card_quote: DEFAULT_ID_CARD_QUOTE,
    id_card_quote_author: '',
    id_card_tagline: '',
    id_card_image: '',
    ...storedValues,
  }
}

function slugify(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function getRoute() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const hash = window.location.hash.replace(/^#/, '')
  if (hash.startsWith('/admin')) return hash
  if (path.includes('/admin')) return path.slice(path.indexOf('/admin'))
  return '/admin'
}

function navigate(route) {
  window.history.pushState({}, '', route)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function Login({ client, onAuthenticated, notice }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async event => {
    event.preventEvent?.()
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { data, error: authError } = await client.auth.signInWithPassword({ email, password })
      if (authError) {
        setError(authError.message)
        return
      }
      const role = data.user?.app_metadata?.role
      if (role !== ADMIN_ROLE) {
        await client.auth.signOut()
        setError('This account does not have portfolio administrator access.')
        return
      }
      onAuthenticated(data.user)
    } catch {
      setError('Unable to sign in. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-login">
      <form className="admin-login__card" onSubmit={submit}>
        <div className="admin-login__mark">DP</div>
        <p className="admin-kicker">Portfolio administration</p>
        <h1>Sign in</h1>
        {notice && <div className="admin-alert" role="status">{notice}</div>}
        {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
        <label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="username" required /></label>
        <label>Password<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required /></label>
        <button className="admin-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}

function MediaUpload({
  client,
  bucket = 'portfolio-media',
  accept = 'image/jpeg,image/png,image/webp',
  folder,
  previewTitle = 'Certificate document preview',
  value,
  legacyPreviewPrefix = '',
  onUploaded,
  onClear,
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const [filePreview, setFilePreview] = useState('')
  const [savedPreview, setSavedPreview] = useState('')
  const [previewError, setPreviewError] = useState('')

  useEffect(() => {
    setPreviewError('')
  }, [filePreview, savedPreview])

  useEffect(() => {
    if (!selectedFile) {
      setFilePreview('')
      return undefined
    }
    const previewUrl = URL.createObjectURL(selectedFile)
    setFilePreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [selectedFile])

  useEffect(() => {
    let active = true
    setSavedPreview('')
    if (!value) return () => { active = false }

    const loadPreview = async () => {
      if (value.startsWith('http://') || value.startsWith('https://')) {
        if (active) setSavedPreview(value)
        return
      }
      if (value.startsWith('assets/')) {
        if (active) setSavedPreview(`${import.meta.env.BASE_URL}${value}`)
        return
      }
      if (legacyPreviewPrefix && !value.includes('/') && !/^\d{10,13}-/.test(value)) {
        if (active) setSavedPreview(`${import.meta.env.BASE_URL}${legacyPreviewPrefix}${encodeURIComponent(value)}`)
        return
      }
      if (bucket === 'portfolio-certificates') {
        const { data, error } = await client.storage.from(bucket).createSignedUrl(value, 300)
        if (error) {
          if (active) setMessage(`Unable to preview saved document: ${error.message}`)
          return
        }
        if (active) setSavedPreview(data?.signedUrl || '')
      } else {
        const { data } = client.storage.from(bucket).getPublicUrl(value)
        if (active) setSavedPreview(data.publicUrl)
      }
    }

    loadPreview().catch(error => {
      if (active) setMessage(error?.message || 'Unable to preview the saved file.')
    })
    return () => { active = false }
  }, [bucket, client, value])

  const selectFile = event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    setMessage('')
    if (!file) return
    const allowedTypes = accept.split(',').map(type => type.trim()).filter(type => !type.endsWith('/*'))
    if (!allowedTypes.includes(file.type)) {
      setSelectedFile(null)
      setMessage('Choose a supported file type.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setMessage('Files must be 10 MB or smaller.')
      return
    }
    setSelectedFile(file)
  }

  const upload = async event => {
    event.preventDefault()
    if (!selectedFile) return
    setBusy(true)
    setMessage('')
    try {
      const extension = {
        'application/pdf': '.pdf',
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
      }[selectedFile.type]
      if (!extension) {
        setMessage('Choose a supported file type.')
        return
      }
      const path = `${folder}/${crypto.randomUUID()}${extension}`
      const { error } = await client.storage.from(bucket).upload(path, selectedFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: selectedFile.type,
      })
      if (error) {
        setMessage(`Upload failed: ${error.message}`)
      } else {
        onUploaded?.(path, selectedFile)
        setSelectedFile(null)
        setMessage('Upload complete. Save the record to publish this file.')
      }
    } catch (error) {
      setMessage(error?.message || 'Upload failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-media-upload">
      <label>{selectedFile ? selectedFile.name : 'Choose file'}<input type="file" accept={accept} onChange={selectFile} disabled={busy} /></label>
      {(filePreview || savedPreview) && (
        previewError
          ? null
          : selectedFile?.type === 'application/pdf' || (!selectedFile && value?.toLowerCase().endsWith('.pdf'))
            ? <iframe className="admin-media-preview admin-media-preview--document" src={filePreview || savedPreview} title={previewTitle} />
            : <img className="admin-media-preview" src={filePreview || savedPreview} alt="Selected image preview" onError={() => setPreviewError('Image preview could not be loaded. Verify the saved file path or choose another image.')} />
      )}
      {previewError && <span role="alert">{previewError}</span>}
      {selectedFile && <button className="admin-secondary" type="button" disabled={busy} onClick={upload}>{busy ? 'Uploading…' : 'Upload selected file'}</button>}
      {value && <button className="admin-danger-link" type="button" disabled={busy} onClick={onClear}>Remove saved file</button>}
      {message && <span role={message.startsWith('Upload failed') || message.startsWith('Choose') || message.startsWith('Files') ? 'alert' : 'status'}>{message}</span>}
    </div>
  )
}

function JourneyImageUpload({ client, values = [], onUploaded, onCleanupFailed, onRemove }) {
  const [selectedFiles, setSelectedFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const previews = useMemo(
    () => selectedFiles.map(file => ({ file, url: URL.createObjectURL(file) })),
    [selectedFiles],
  )

  useEffect(() => () => previews.forEach(preview => URL.revokeObjectURL(preview.url)), [previews])

  const selectFiles = event => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    setMessage('')
    if (!files.length) return
    const invalidFile = files.find(file => !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type))
    if (invalidFile) {
      setSelectedFiles([])
      setMessage(`Choose a supported image format for ${invalidFile.name}.`)
      return
    }
    const oversizedFile = files.find(file => file.size > 10 * 1024 * 1024)
    if (oversizedFile) {
      setSelectedFiles([])
      setMessage(`${oversizedFile.name} is larger than 10 MB.`)
      return
    }
    setSelectedFiles(files)
  }

  const upload = async () => {
    if (!selectedFiles.length || busy) return
    setBusy(true)
    setMessage('')
    const uploaded = []
    try {
      const extensions = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/gif': '.gif',
      }
      for (const file of selectedFiles) {
        const extension = extensions[file.type]
        if (!extension) throw new Error(`Unsupported image format: ${file.name}`)
        const path = `journey/${crypto.randomUUID()}${extension}`
        const { error } = await client.storage.from('portfolio-media').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        })
        if (error) throw new Error(`Upload failed for ${file.name}: ${error.message}`)
        uploaded.push(path)
      }
      onUploaded(uploaded)
      setSelectedFiles([])
      setMessage(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} uploaded. Save the record to publish them.`)
    } catch (error) {
      let cleanupWarning = ''
      let cleanupFailed = false
      if (uploaded.length) {
        try {
          const { error: cleanupError } = await client.storage.from('portfolio-media').remove(uploaded)
          if (cleanupError) {
            cleanupFailed = true
            cleanupWarning = ` Uploaded files could not be cleaned up: ${cleanupError.message}`
          }
        } catch (cleanupError) {
          cleanupFailed = true
          cleanupWarning = ` Uploaded files could not be cleaned up: ${cleanupError?.message || 'Storage cleanup failed.'}`
        }
      }
      if (cleanupFailed) onCleanupFailed?.(uploaded)
      setMessage(`Upload failed: ${error?.message || 'Image upload failed.'}${cleanupWarning}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="journey-image-upload">
      <strong>Additional milestone photos</strong>
      <label>{selectedFiles.length ? `${selectedFiles.length} image${selectedFiles.length === 1 ? '' : 's'} selected` : 'Choose images'}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={selectFiles} disabled={busy} />
      </label>
      {(values.length > 0 || previews.length > 0) && (
        <div className="journey-image-upload__grid">
          {values.map((path, index) => {
            const preview = client.storage.from('portfolio-media').getPublicUrl(path).data.publicUrl
            return (
              <figure key={path}>
                <img src={preview} alt={`Saved Journey photo ${index + 1}`} />
                <button className="admin-danger-link" type="button" disabled={busy} onClick={() => onRemove(path)}>Remove photo</button>
              </figure>
            )
          })}
          {previews.map(({ file, url }) => (
            <figure key={`${file.name}-${file.lastModified}`}>
              <img src={url} alt={`Selected ${file.name}`} />
              <figcaption>{file.name}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {selectedFiles.length > 0 && <button className="admin-secondary" type="button" disabled={busy} onClick={upload}>{busy ? 'Uploading…' : 'Upload selected images'}</button>}
      {message && <span role={message.includes('failed') || message.includes('Failed') || message.includes('Choose') || message.includes('Unsupported') || message.includes('larger') ? 'alert' : 'status'}>{message}</span>}
    </div>
  )
}

const siteCopyEditors = new Set(['profile', 'about', 'contact', 'site'])
const mediaFieldsBySection = {
  profile: [
    { key: 'profile_image', bucket: 'portfolio-media' },
    { key: 'id_card_image', bucket: 'portfolio-media' },
  ],
  projects: [{ key: 'thumbnail', bucket: 'portfolio-media' }],
  education: [
    { key: 'photo_path', bucket: 'portfolio-media' },
    { key: 'images', bucket: 'portfolio-media' },
    { key: 'document_path', bucket: 'portfolio-certificates' },
  ],
  gallery: [{ key: 'image_path', bucket: 'portfolio-media' }],
  achievements: [{ key: 'file_path', bucket: 'portfolio-media' }],
  certifications: [
    { key: 'preview_path', bucket: 'portfolio-media' },
    { key: 'document_path', bucket: 'portfolio-certificates' },
    { key: 'image', bucket: 'portfolio-media', legacyOnly: true },
    { key: 'pdf', bucket: 'portfolio-media', legacyOnly: true },
  ],
}

function isManagedStoragePath(path, bucket) {
  if (typeof path !== 'string' || !path || path.includes('://')) return false
  if (bucket === 'portfolio-certificates') {
    return /^(?:certificates|journey-documents)\/[A-Za-z0-9_-]{1,128}\.(?:pdf|jpe?g|png|webp)$/i.test(path)
  }
  return /^(?:(?:profile|projects|journey|certificate-previews|gallery|achievements)\/[A-Za-z0-9_-]{1,128}\.(?:pdf|jpe?g|png|webp|gif)|\d{10,13}-[A-Za-z0-9._-]{1,200})$/i.test(path)
}

function getStoredMediaFiles(sectionName, content = {}) {
  const fields = mediaFieldsBySection[sectionName] || []
  return fields.flatMap(({ key, bucket, legacyOnly }) => {
    const paths = Array.isArray(content[key]) ? content[key] : [content[key]]
    return paths.flatMap(path => {
      if (legacyOnly && !/^\d{10,13}-/.test(String(path || ''))) return []
      return isManagedStoragePath(path, bucket) ? [{ bucket, path }] : []
    })
  })
}

async function removeStoredMedia(client, files) {
  const failures = []
  const buckets = [...new Set(files.map(file => file.bucket))]
  for (const bucket of buckets) {
    const paths = [...new Set(files.filter(file => file.bucket === bucket).map(file => file.path))]
    if (!paths.length) continue
    try {
      const { error } = await client.storage.from(bucket).remove(paths)
      if (error) failures.push({ bucket, error })
    } catch (error) {
      failures.push({ bucket, error: { message: error?.message || 'Storage cleanup failed.' } })
    }
  }
  return failures
}

function GenericEditor({ client, sectionName }) {
  const [records, setRecords] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [sortOrder, setSortOrder] = useState(10)
  const [published, setPublished] = useState(sectionName !== 'education')
  const [values, setValues] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pendingFilesRef = useRef([])
  const savingRef = useRef(false)

  const definitions = fieldDefinitions[sectionName] || []
  const targetSection = siteCopyEditors.has(sectionName) ? 'site' : sectionName
  const isSiteCopyEditor = siteCopyEditors.has(sectionName)

  const load = async () => {
    setLoading(true)
    setError('')
    let query = client
      .from(TABLE)
      .select('id,section,slug,title,content,sort_order,is_published')
      .eq('section', targetSection)
    if (isSiteCopyEditor) query = query.eq('slug', 'site-copy')
    const { data, error: loadError } = await query
      .order('sort_order')
      .order('title')
    if (loadError) setError(loadError.message)
    const loadedRecords = data || []
    setRecords(loadedRecords)
    if (isSiteCopyEditor && loadedRecords.length === 1 && !selectedId) {
      const record = loadedRecords[0]
      setSelectedId(record.id)
      setTitle(record.title)
      setSlug(record.slug)
      setSortOrder(record.sort_order)
      setPublished(record.is_published)
      setValues(sectionName === 'profile' ? getProfileEditorValues(record.content || {}) : (record.content || {}))
    }
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [sectionName])

  const discardPendingFiles = () => {
    const pending = pendingFilesRef.current
    pendingFilesRef.current = []
    if (pending.length) {
      removeStoredMedia(client, pending).then(failures => {
        if (failures.length) console.error('Unable to clean up discarded Admin uploads.', failures)
      })
    }
  }

  useEffect(() => () => {
    if (savingRef.current || pendingFilesRef.current.length === 0) return
    removeStoredMedia(client, pendingFilesRef.current).then(failures => {
      if (failures.length) console.error('Unable to clean up unsaved Admin uploads.', failures)
    })
  }, [client])

  const selectRecord = record => {
    discardPendingFiles()
    const storedValues = record.content || {}
    const recordValues = sectionName === 'education'
      ? getEducationFormValues(storedValues, record.sort_order)
      : sectionName === 'profile'
        ? getProfileEditorValues(storedValues)
        : storedValues
    setSelectedId(record.id)
    setTitle(sectionName === 'education' ? normalizeJourneyLabel(record.title) : record.title)
    setSlug(record.slug)
    setSortOrder(record.sort_order)
    setPublished(sectionName === 'education' && recordValues.is_sample === true ? false : record.is_published)
    setValues(recordValues)
    setConfirmDelete(false)
    setSuccess('')
  }

  const reset = () => {
    discardPendingFiles()
    setSelectedId('')
    setTitle('')
    setSlug('')
    setSortOrder((records.length + 1) * 10)
    setPublished(sectionName !== 'education')
    setValues({})
    setConfirmDelete(false)
  }

  const setField = (key, value) => setValues(previous => ({ ...previous, [key]: value }))
  const uploadField = (key, path, bucket, metadata) => {
    setField(key, path)
    if (metadata) setField(metadata.key, metadata.value)
    const pending = [...pendingFilesRef.current, { key, path, bucket }]
    pendingFilesRef.current = pending
  }
  const uploadJourneyImages = paths => {
    setValues(previous => ({
      ...previous,
      images: [...(Array.isArray(previous.images) ? previous.images : []), ...paths],
    }))
    pendingFilesRef.current = [
      ...pendingFilesRef.current,
      ...paths.map(path => ({ key: 'images', path, bucket: 'portfolio-media' })),
    ]
  }

  const save = async event => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (isSiteCopyEditor && records.length === 0) {
      setError('The canonical site-copy record is missing. Restore or seed it before editing public copy.')
      return
    }
    if (!title.trim() && !isSiteCopyEditor) {
      setError('Title is required.')
      return
    }
    if (
      sectionName === 'profile'
      && (!String(values.name || '').trim() || !String(values.professional_identity || '').trim())
    ) {
      setError('ID card name and professional role are required.')
      return
    }
    const finalSlug = isSiteCopyEditor ? 'site-copy' : (slug.trim() || slugify(title))
    if (!finalSlug) {
      setError('A valid slug is required.')
      return
    }
    for (const [key, , kind] of definitions) {
      if (kind === 'url' && values[key] && !String(values[key]).startsWith('https://')) {
        setError(`${key.replaceAll('_', ' ')} must start with https://.`)
        return
      }
    }
    if (sectionName === 'education') {
      const invalidLink = (Array.isArray(values.external_links) ? values.external_links : [])
        .find(link => {
          try {
            return new URL(link).protocol !== 'https:'
          } catch {
            return true
          }
        })
      if (invalidLink) {
        setError('Journey external links must be valid HTTPS URLs.')
        return
      }
      if (values.orbital_ring !== undefined && (!Number.isInteger(Number(values.orbital_ring)) || Number(values.orbital_ring) < 1)) {
        setError('Orbital ring must be a positive whole number.')
        return
      }
      if (values.orbital_order !== undefined && !Number.isInteger(Number(values.orbital_order))) {
        setError('Planet order within a ring must be a whole number.')
        return
      }
      if (values.visual_variant && !['cyan', 'teal', 'blue', 'ringed', 'violet', 'lime', 'rose'].includes(values.visual_variant)) {
        setError('Choose a supported planet color variant.')
        return
      }
    }
    if (
      sectionName === 'certifications'
      && published
      && (!String(values.organization || '').trim() || !(values.document_path || values.pdf))
    ) {
      setError('Published certificates need an issuing organization and an actual document.')
      return
    }
    const payload = {
      section: targetSection,
      slug: finalSlug,
      title: isSiteCopyEditor ? 'Site copy' : title.trim(),
      content: sectionName === 'education'
        ? { ...values, badge_text: String(values.badge_text ?? '').trim() }
        : values,
      sort_order: Number(sortOrder),
      is_published: isSiteCopyEditor
        ? true
        : sectionName === 'education' && values.is_sample === true
          ? false
          : published,
    }
    savingRef.current = true
    let response
    try {
      response = selectedId
        ? await client.from(TABLE).update(payload).eq('id', selectedId)
        : await client.from(TABLE).insert(payload)
    } catch (saveError) {
      const cleanupFailures = await removeStoredMedia(client, pendingFilesRef.current)
      pendingFilesRef.current = []
      savingRef.current = false
      setError(`${saveError?.message || 'Unable to save this record.'}${cleanupFailures.length ? ' Some uploaded files could not be cleaned up.' : ''}`)
      return
    }
    if (response.error) {
      const failedUploads = pendingFilesRef.current.map(({ bucket, path }) => ({ bucket, path }))
      const cleanupFailures = await removeStoredMedia(client, failedUploads)
      pendingFilesRef.current = []
      savingRef.current = false
      setValues(previous => Object.fromEntries(
        Object.entries(previous).map(([key, value]) => [
          key,
          Array.isArray(value) ? value.filter(path => !failedUploads.some(file => file.path === path)) : value,
        ]).filter(([, value]) => !failedUploads.some(file => file.path === value)),
      ))
      const cleanupWarning = cleanupFailures.length
        ? ` Uploaded files could not be cleaned up: ${cleanupFailures.map(item => item.error.message).join('; ')}`
        : ''
      setError(`${response.error.message}${cleanupWarning}`)
      return
    }

    const previousRecord = records.find(record => record.id === selectedId)
    const oldFiles = getStoredMediaFiles(sectionName, previousRecord?.content || {})
    const savedFiles = getStoredMediaFiles(sectionName, payload.content)
    const savedPaths = new Set(savedFiles.map(file => `${file.bucket}:${file.path}`))
    const unusedNewFiles = pendingFilesRef.current
      .filter(file => !savedPaths.has(`${file.bucket}:${file.path}`))
      .map(({ bucket, path }) => ({ bucket, path }))
    const replacedFiles = oldFiles.filter(file => !savedPaths.has(`${file.bucket}:${file.path}`))
    const cleanupFailures = await removeStoredMedia(client, [...unusedNewFiles, ...replacedFiles])
    pendingFilesRef.current = []
    await load()
    savingRef.current = false
    setSuccess(selectedId ? 'Changes saved.' : 'Record added.')
    if (sectionName === 'profile') notifyPortfolioContentUpdated()
    if (cleanupFailures.length) {
      setError(`Changes saved, but old files could not be removed: ${cleanupFailures.map(item => item.error.message).join('; ')}`)
    }
  }

  const remove = async () => {
    if (!selectedId || !confirmDelete) return
    const record = records.find(item => item.id === selectedId)
    const { error: deleteError } = await client.from(TABLE).delete().eq('id', selectedId)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    const cleanupFailures = await removeStoredMedia(client, getStoredMediaFiles(sectionName, record?.content || {}))
    reset()
    await load()
    setSuccess('Record deleted.')
    if (cleanupFailures.length) {
      setError(`Record deleted, but associated files could not be removed: ${cleanupFailures.map(item => item.error.message).join('; ')}`)
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div>
          <p className="admin-kicker">Content</p>
          <h1>{sections.find(item => item.section === sectionName)?.label || sectionName}</h1>
        </div>
        {!isSiteCopyEditor && <button className="admin-secondary" type="button" onClick={reset}>Add new</button>}
      </div>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert--success" role="status">{success}</div>}
      <div className="admin-editor">
        <aside className="admin-record-list">
          {loading ? <div className="admin-skeleton" /> : records.length === 0 ? (
            <div className="admin-empty">{sectionName === 'education' ? 'No Journey milestones yet.' : 'No records yet.'}</div>
          ) : records.map(record => (
            <button
              type="button"
              key={record.id}
              className={selectedId === record.id ? 'is-selected' : ''}
              onClick={() => selectRecord(record)}
            >
              <strong>{sectionName === 'education' ? normalizeJourneyLabel(record.title) : record.title}</strong>
              <span>{record.is_published ? 'Published' : 'Draft'} · {record.sort_order}</span>
            </button>
          ))}
        </aside>
        <form className="admin-form" onSubmit={save}>
          {['profile', 'projects', 'certifications', 'achievements', 'gallery', 'education'].includes(sectionName) && (
            <div className="admin-form__grid">
              {sectionName === 'gallery' && <MediaUpload client={client} folder="gallery" accept="image/jpeg,image/png,image/webp,image/gif" value={values.image_path} onUploaded={path => uploadField('image_path', path, 'portfolio-media')} onClear={() => setField('image_path', '')} />}
              {sectionName === 'profile' && (
                <>
                  <div className="admin-media-field">
                    <strong>Profile Photo</strong>
                    <MediaUpload client={client} folder="profile" value={values.profile_image} onUploaded={path => uploadField('profile_image', path, 'portfolio-media')} onClear={() => setField('profile_image', '')} />
                  </div>
                  <div className="admin-media-field">
                    <strong>ID Card Photo</strong>
                    <MediaUpload client={client} folder="profile" value={values.id_card_image} onUploaded={path => uploadField('id_card_image', path, 'portfolio-media')} onClear={() => setField('id_card_image', '')} />
                  </div>
                </>
              )}
              {sectionName === 'projects' && <MediaUpload client={client} folder="projects" value={values.thumbnail} onUploaded={path => uploadField('thumbnail', path, 'portfolio-media')} onClear={() => setField('thumbnail', '')} />}
              {sectionName === 'achievements' && <MediaUpload client={client} folder="achievements" accept="image/jpeg,image/png,image/webp,application/pdf" value={values.file_path} onUploaded={path => uploadField('file_path', path, 'portfolio-media')} onClear={() => setField('file_path', '')} />}
              {sectionName === 'education' && (
                <>
                  <div className="admin-media-field">
                    <strong>Primary milestone photo</strong>
                    <MediaUpload client={client} folder="journey" value={values.photo_path} onUploaded={path => uploadField('photo_path', path, 'portfolio-media')} onClear={() => setField('photo_path', '')} />
                  </div>
                  <JourneyImageUpload
                    client={client}
                    values={Array.isArray(values.images) ? values.images : []}
                    onUploaded={uploadJourneyImages}
                    onCleanupFailed={paths => {
                      pendingFilesRef.current = [
                        ...pendingFilesRef.current,
                        ...paths.map(path => ({ key: 'images', path, bucket: 'portfolio-media' })),
                      ]
                    }}
                    onRemove={path => setField('images', (Array.isArray(values.images) ? values.images : []).filter(image => image !== path))}
                  />
                  <div className="admin-media-field">
                    <strong>Private milestone document (PDF)</strong>
                    <MediaUpload
                      client={client}
                      bucket="portfolio-certificates"
                      folder="journey-documents"
                      accept="application/pdf"
                      previewTitle="Journey document preview"
                      value={values.document_path}
                      onUploaded={(path, file) => uploadField('document_path', path, 'portfolio-certificates', { key: 'document_name', value: file.name })}
                      onClear={() => { setField('document_path', ''); setField('document_name', '') }}
                    />
                  </div>
                </>
              )}
              {sectionName === 'certifications' && (
                <>
                  <MediaUpload client={client} folder="certificate-previews" accept="image/jpeg,image/png,image/webp" value={values.preview_path || values.image} legacyPreviewPrefix="certificates/" onUploaded={path => uploadField('preview_path', path, 'portfolio-media')} onClear={() => { setField('preview_path', ''); setField('image', '') }} />
                  <MediaUpload client={client} bucket="portfolio-certificates" folder="certificates" accept="application/pdf,image/jpeg,image/png,image/webp" value={values.document_path} onUploaded={(path, file) => uploadField('document_path', path, 'portfolio-certificates', { key: 'document_name', value: file.name })} onClear={() => { setField('document_path', ''); setField('document_name', ''); setField('pdf', '') }} />
                  {!values.document_path && values.pdf && (
                    <button className="admin-danger-link" type="button" onClick={() => setField('pdf', '')}>Remove legacy document</button>
                  )}
                </>
              )}
            </div>
          )}
          {!isSiteCopyEditor && (
            <div className="admin-form__grid">
              <label>Title<input value={title} onChange={event => setTitle(event.target.value)} required /></label>
              <label>Stable slug<input value={slug} onChange={event => setSlug(event.target.value)} placeholder="Generated from title" /></label>
            </div>
          )}
          {definitions.map(([key, label, kind, maxLength]) => (
            <FormField
              key={key}
              fieldKey={key}
              label={label}
              kind={kind}
              maxLength={maxLength}
              value={values[key]}
              onChange={value => {
                setField(key, value)
                if (sectionName === 'education' && key === 'is_sample' && value) setPublished(false)
              }}
            />
          ))}
          {sectionName === 'profile' && (
            <section className="admin-form__subsection" aria-labelledby="id-card-back-heading">
              <div>
                <h2 id="id-card-back-heading">ID Card reverse side</h2>
                <p>Saved with the existing site-copy record and shown when the public badge is flipped.</p>
              </div>
              {fieldDefinitions.idCardBack.map(([key, label, kind, maxLength]) => (
                <FormField
                  key={key}
                  fieldKey={key}
                  label={label}
                  kind={kind}
                  maxLength={maxLength}
                  value={values[key]}
                  onChange={value => setField(key, value)}
                />
              ))}
            </section>
          )}
          <div className="admin-form__grid">
            {!isSiteCopyEditor && <label>Display order<input type="number" value={sortOrder} min="0" step="10" onChange={event => setSortOrder(event.target.value)} /></label>}
            {!isSiteCopyEditor && <label className="admin-checkbox"><input type="checkbox" checked={published} disabled={sectionName === 'education' && values.is_sample === true} onChange={event => setPublished(event.target.checked)} /> Published</label>}
          </div>
          <div className="admin-form__actions">
            <button className="admin-primary" type="submit">Save</button>
            {selectedId && !isSiteCopyEditor && (
              <div className="admin-delete">
                <label className="admin-checkbox"><input type="checkbox" checked={confirmDelete} onChange={event => setConfirmDelete(event.target.checked)} /> Confirm deletion</label>
                <button className="admin-danger" type="button" disabled={!confirmDelete} onClick={remove}>Delete</button>
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  )
}

function WebsiteCopyEditor({ client }) {
  const [record, setRecord] = useState(null)
  const [values, setValues] = useState(() => withWebsiteCopyDefaults())
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const { data, error: loadError } = await client
          .from(TABLE)
          .select('id,section,slug,title,content')
          .eq('section', 'site')
          .eq('slug', 'site-copy')
          .maybeSingle()
        if (loadError) throw loadError
        if (!data) throw new Error('The saved site-copy record is missing. Restore the canonical site-copy record before editing.')
        if (active) {
          setRecord(data)
          setValues(withWebsiteCopyDefaults(data.content || {}))
        }
      } catch (loadError) {
        if (active) setError(loadError?.message || 'Unable to load website headings and content.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [client])

  const setField = (key, value) => {
    setValues(previous => ({ ...previous, [key]: value }))
    setSuccess('')
  }

  const reset = () => {
    if (!record) return
    setValues(withWebsiteCopyDefaults(record.content || {}))
    setError('')
    setSuccess('')
  }

  const save = async event => {
    event.preventDefault()
    if (!record || saving) return
    setError('')
    setSuccess('')
    for (const [key, label, kind, , required] of WEBSITE_COPY_FIELDS) {
      if (required && typeof values[key] === 'string' && !values[key].trim()) {
        setError(`${label} cannot be blank.`)
        return
      }
      if (kind === 'url' && values[key]) {
        try {
          if (new URL(values[key]).protocol !== 'https:') throw new Error()
        } catch {
          setError(`${label} must be a valid HTTPS URL.`)
          return
        }
      }
    }

    setSaving(true)
    try {
      const managedCopy = Object.fromEntries(WEBSITE_COPY_FIELDS.map(([key]) => [key, values[key]]))
      const { data, error: saveError } = await client.rpc('update_website_copy', {
        copy_patch: managedCopy,
      })
      if (saveError) throw saveError
      const savedRecord = { ...record, content: data }
      setRecord(savedRecord)
      setValues(withWebsiteCopyDefaults(data || {}))
      setSuccess('Website headings and content saved.')
    } catch (saveError) {
      setError(saveError?.message || 'Unable to save website headings and content.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div>
          <p className="admin-kicker">Website copy</p>
          <h1>Website Headings &amp; Content</h1>
        </div>
      </div>
      <p className="admin-welcome">Edit public headings, subtitles, labels, and supporting copy. Project, experience, certificate, and Journey record titles remain editable in their existing sections.</p>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert--success" role="status">{success}</div>}
      {loading ? <div className="admin-skeleton" role="status" aria-label="Loading website copy" /> : (
        <form className="admin-form website-copy-form" onSubmit={save}>
          {WEBSITE_COPY_GROUPS.map(group => (
            <section className="admin-form__subsection" key={group.section} aria-label={group.section}>
              <h2>{group.section}</h2>
              {group.fields.map(([key, label, kind, , , maxLength]) => (
                <FormField
                  key={key}
                  fieldKey={key}
                  label={label}
                  kind={kind}
                  maxLength={maxLength}
                  value={values[key]}
                  onChange={value => setField(key, value)}
                />
              ))}
            </section>
          ))}
          <div className="admin-form__actions">
            <button className="admin-primary" type="submit" disabled={!record || saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button className="admin-secondary" type="button" onClick={reset} disabled={!record || saving}>
              Reset
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

function FormField({ fieldKey, label, kind, value, onChange, maxLength }) {
  if (kind === 'textarea') {
    return <label>{label}<textarea rows="5" maxLength={maxLength} value={value ?? ''} onChange={event => onChange(event.target.value)} /></label>
  }
  if (kind === 'list') {
    return <label>{label}<textarea rows="4" value={Array.isArray(value) ? value.join('\n') : (value ?? '')} onChange={event => onChange(event.target.value.split('\n').map(item => item.trim()).filter(Boolean))} /></label>
  }
  if (kind === 'category') {
    return <label>{label}<select value={value || 'Language'} onChange={event => onChange(event.target.value)}>{['Language','Data','Models','Tools','Core'].map(item => <option key={item}>{item}</option>)}</select></label>
  }
  if (kind === 'checkbox') {
    return <label className="admin-checkbox"><input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} /> {label}</label>
  }
  if (kind === 'number') {
    const min = fieldKey === 'star_size' ? '0.65' : fieldKey === 'orbital_ring' ? '1' : undefined
    const max = fieldKey === 'star_size' ? '1.65' : undefined
    const step = fieldKey === 'star_size' ? '0.05' : fieldKey.startsWith('orbital_') ? '1' : undefined
    return <label>{label}<input type="number" min={min} max={max} step={step} value={value ?? 0} onChange={event => onChange(Number(event.target.value))} /></label>
  }
  if (kind === 'variant') {
    return (
      <label>{label}
        <select value={value || ''} onChange={event => onChange(event.target.value)}>
          <option value="">Automatic</option>
          <option value="cyan">Cyan</option>
          <option value="teal">Teal</option>
          <option value="blue">Blue</option>
          <option value="ringed">Ringed cyan</option>
          <option value="violet">Violet</option>
          <option value="lime">Lime</option>
          <option value="rose">Rose</option>
        </select>
      </label>
    )
  }
  if (kind === 'status') {
    return (
      <label>{label}
        <select value={value || ''} onChange={event => onChange(event.target.value)}>
          <option value="">Not set</option>
          <option value="completed">Completed</option>
          <option value="current">Current</option>
          <option value="future">Future</option>
        </select>
      </label>
    )
  }
  return <label>{label}<input type={kind || 'text'} maxLength={maxLength} value={value ?? ''} onChange={event => onChange(event.target.value)} /></label>
}

function ResumeManager({ client, onAuthorizationFailure }) {
  const [resumes, setResumes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const reportError = async (operationError, fallback) => {
    if (isAuthorizationError(operationError)) {
      await onAuthorizationFailure(
        Number(operationError?.context?.status ?? operationError?.status) === 403
          ? 'This session is not authorized. Sign in with a portfolio administrator account.'
          : 'Your administrator session has expired. Please sign in again.',
      )
      return
    }
    setError(operationError?.message || fallback)
  }

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const { data, error: loadError } = await client
        .from('resume_metadata')
        .select('*')
        .order('uploaded_at', { ascending: false })
      if (loadError) {
        await reportError(loadError, 'Unable to load resume versions.')
        return
      }
      setResumes(data || [])
    } catch (loadError) {
      await reportError(loadError, 'Unable to load resume versions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const upload = async event => {
    const file = event.target.files?.[0]
    if (!file) return
    setError('')
    setSuccess('')
    if (file.type !== 'application/pdf') {
      setError('Only PDF resume files are accepted.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Resume files must be 10 MB or smaller.')
      return
    }
    const path = `resumes/${crypto.randomUUID()}.pdf`
    try {
      const { error: uploadError } = await client.storage.from('portfolio-resumes').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'application/pdf',
      })
      if (uploadError) {
        await reportError(uploadError, 'Unable to upload the resume.')
        return
      }
      const version = resumes.reduce((largest, record) => Math.max(largest, record.version || 0), 0) + 1
      const { error: insertError } = await client.from('resume_metadata').insert({
        filename: file.name,
        storage_path: path,
        file_type: 'application/pdf',
        file_size: file.size,
        version,
        is_active: false,
      })
      if (insertError) {
        const { error: cleanupError } = await client.storage.from('portfolio-resumes').remove([path])
        if (cleanupError) {
          if (isAuthorizationError(cleanupError)) {
            await reportError(cleanupError, 'Unable to clean up the uploaded file.')
          } else {
            setError(`Resume metadata could not be saved, and the uploaded file could not be removed: ${cleanupError.message}`)
          }
        } else {
          await reportError(insertError, 'Unable to save resume metadata.')
        }
        return
      }
      setSuccess('Resume uploaded.')
      await load()
    } catch (uploadError) {
      await reportError(uploadError, 'Unable to upload the resume.')
    } finally {
      event.target.value = ''
    }
  }

  const activate = async resume => {
    setError('')
    setSuccess('')
    try {
      const { error: activateError } = await client.rpc('set_active_resume', { resume_id: resume.id })
      if (activateError) {
        await reportError(activateError, 'Unable to activate this resume.')
        return
      }
      setSuccess('Active resume updated.')
      await load()
    } catch (activateError) {
      await reportError(activateError, 'Unable to activate this resume.')
    }
  }

  const preview = async resume => {
    setError('')
    const previewWindow = window.open('about:blank', '_blank')
    if (!previewWindow) {
      setError('Allow pop-ups to open a secure resume preview.')
      return
    }
    previewWindow.opener = null
    try {
      const { data, error: previewError } = await client.functions.invoke('active-resume', {
        body: { resume_id: resume.id },
      })
      if (previewError) {
        previewWindow.close()
        await reportError(previewError, 'Unable to create a secure resume preview.')
        return
      }
      if (!data?.signed_url) {
        previewWindow.close()
        setError('The resume preview response was incomplete.')
        return
      }
      previewWindow.location.href = data.signed_url
    } catch (previewError) {
      previewWindow.close()
      await reportError(previewError, 'Unable to create a secure resume preview.')
    }
  }

  const remove = async resume => {
    if (!window.confirm(`Delete resume version ${resume.version}?`)) return
    setError('')
    setSuccess('')
    try {
      const { error: deleteError } = await client.from('resume_metadata').delete().eq('id', resume.id)
      if (deleteError) {
        await reportError(deleteError, 'Unable to delete the resume metadata.')
        return
      }
      const { error: storageError } = await client.storage.from('portfolio-resumes').remove([resume.storage_path])
      if (storageError) {
        setError(`Resume metadata was deleted, but the private Storage file could not be removed: ${storageError.message}`)
        await load()
        return
      }
      setSuccess('Resume deleted.')
      await load()
    } catch (deleteError) {
      await reportError(deleteError, 'Unable to delete the resume.')
    }
  }

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div><p className="admin-kicker">Files</p><h1>Resume</h1></div>
        <label className="admin-upload-button">Upload PDF<input type="file" accept="application/pdf" onChange={upload} /></label>
      </div>
      {error && <div className="admin-alert admin-alert--error" role="alert">{error}</div>}
      {success && <div className="admin-alert admin-alert--success" role="status">{success}</div>}
      {loading ? <div className="admin-skeleton" /> : resumes.length === 0 ? (
        <div className="admin-empty admin-empty--card">No resume versions uploaded.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Filename</th><th>Version</th><th>Uploaded</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{resumes.map(resume => (
              <tr key={resume.id}>
                <td>{resume.filename}</td>
                <td>v{resume.version}</td>
                <td>{new Date(resume.uploaded_at).toLocaleDateString()}</td>
                <td>{resume.is_active ? <span className="admin-status">Active</span> : 'Previous'}</td>
                <td className="admin-table__actions">
                  <button type="button" onClick={() => preview(resume)}>Open</button>
                  {!resume.is_active && <button type="button" onClick={() => activate(resume)}>Set active</button>}
                  <button className="admin-danger-link" type="button" onClick={() => remove(resume)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function Dashboard({ client, user, records }) {
  const counts = useMemo(() => sections.reduce((result, item) => {
    if (item.section) {
      const sourceSection = siteCopyEditors.has(item.section) ? 'site' : item.section
      result[item.section] = records.filter(record => record.section === sourceSection).length
    }
    return result
  }, {}), [records])

  return (
    <section className="admin-page">
      <div className="admin-page__header">
        <div><p className="admin-kicker">Overview</p><h1>Content dashboard</h1></div>
      </div>
      <p className="admin-welcome">Signed in as {user.email}</p>
      <div className="admin-stat-grid">
        {sections.filter(item => item.section).map(item => (
          <button type="button" className="admin-stat" key={item.slug} onClick={() => navigate(`/admin/${item.slug}`)}>
            <span>{item.label}</span><strong>{counts[item.section] || 0}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}

export default function AdminApp() {
  const client = getSupabaseClient()
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState('')
  const [route, setRoute] = useState(getRoute())
  const [records, setRecords] = useState([])
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const updateRoute = () => setRoute(getRoute())
    window.addEventListener('popstate', updateRoute)
    window.addEventListener('hashchange', updateRoute)
    return () => {
      window.removeEventListener('popstate', updateRoute)
      window.removeEventListener('hashchange', updateRoute)
    }
  }, [])

  useEffect(() => {
    if (!client) {
      setAuthLoading(false)
      return
    }
    client.auth.getSession().then(({ data, error }) => {
      if (error) {
        setAuthNotice('Unable to verify your session. Please sign in again.')
        return
      }
      const sessionUser = data.session?.user
      setUser(sessionUser?.app_metadata?.role === ADMIN_ROLE ? sessionUser : null)
    }).catch(() => {
      setAuthNotice('Unable to verify your session. Please sign in again.')
    }).finally(() => setAuthLoading(false))
    const { data: subscription } = client.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user
      setUser(sessionUser?.app_metadata?.role === ADMIN_ROLE ? sessionUser : null)
      if (event === 'SIGNED_OUT') setAuthNotice(current => current || 'Your session has ended. Please sign in again.')
      else if (sessionUser?.app_metadata?.role === ADMIN_ROLE) setAuthNotice('')
    })
    return () => subscription.subscription.unsubscribe()
  }, [client])

  useEffect(() => {
    if (!client || !user) return
    client.from(TABLE).select('section').then(({ data }) => setRecords(data || []))
  }, [client, user])

  if (!client) {
    return <main className="admin-login"><div className="admin-login__card"><h1>Configuration required</h1><p>Set the public Supabase URL and publishable/anon key in the frontend environment.</p></div></main>
  }

  if (authLoading) return <main className="admin-loading">Loading administrator session…</main>
  if (!user) return <Login client={client} notice={authNotice} onAuthenticated={sessionUser => {
    setAuthNotice('')
    setUser(sessionUser)
  }} />

  const slug = route.replace(/^\/admin\/?/, '').split('/')[0] || 'dashboard'
  const active = sections.find(item => item.slug === slug) || sections[0]

  const logout = async () => {
    const { error } = await client.auth.signOut()
    if (error) setAuthNotice('Unable to end the session cleanly. Please close this page and sign in again.')
    navigate('/admin/login')
  }

  const handleAuthorizationFailure = async notice => {
    setAuthNotice(notice)
    setUser(null)
    await client.auth.signOut()
  }

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar${mobileOpen ? ' is-open' : ''}`}>
        <button type="button" className="admin-brand" onClick={() => navigate('/admin')}>
          <span>DP</span><strong>Portfolio CMS</strong>
        </button>
        <nav aria-label="Admin navigation">
          {sections.map(item => (
            <button
              type="button"
              key={item.slug}
              className={active.slug === item.slug ? 'is-active' : ''}
              onClick={() => {
                navigate(`/admin/${item.slug}`)
                setMobileOpen(false)
              }}
            >
              <span>{item.icon}</span>{item.label}
            </button>
          ))}
        </nav>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-menu" aria-label="Open navigation" onClick={() => setMobileOpen(value => !value)}>☰</button>
          <div><strong>{user.email}</strong><button type="button" onClick={logout}>Logout</button></div>
        </header>
        {slug === 'dashboard' && <Dashboard client={client} user={user} records={records} />}
        {slug === 'resume' && <ResumeManager client={client} onAuthorizationFailure={handleAuthorizationFailure} />}
        {slug === 'resume-generator' && <ResumeGenerator client={client} onAuthorizationFailure={handleAuthorizationFailure} />}
        {slug === 'headings' && <WebsiteCopyEditor client={client} />}
        {active.section && <GenericEditor client={client} sectionName={active.section} />}
      </div>
    </div>
  )
}
