const clean = value => String(value ?? '').trim()

export function normalizeJourneyLabel(value) {
  const label = clean(value)
  if (label === '12') return '12th'
  if (/^pcm$/i.test(label)) return 'PCM'
  return label
    .replace(/\bpcm\b/gi, 'PCM')
    .replace(/\bsecondry\b/gi, 'Secondary')
}

function parseLegacyScale(value) {
  const scale = clean(value)
  const match = scale.match(/^(\d+(?:\.\d+)?)\s*(.*)$/)
  return match
    ? { maximum: match[1], unit: match[2].trim() }
    : { maximum: '', unit: scale }
}

function normalizeScoreUnit(value) {
  const unit = normalizeJourneyLabel(value)
  return /^(?:%|percent(?:age)?)$/i.test(unit) ? '%' : unit
}

function normalizeInstitution(value) {
  return clean(value)
    .replace(/secondry/gi, 'Secondary')
    .replace(/(?:\s*[·•|]\s*)+$/, '')
}

function normalizeTextList(value) {
  if (!Array.isArray(value)) return []
  return value.filter(item => typeof item === 'string').map(clean).filter(Boolean)
}

export function normalizeEducationContent(content = {}, title = '') {
  const legacyScale = parseLegacyScale(content.scale)
  const score = clean(content.score ?? content.cgpa)
  const maximum = clean(content.maximum_score ?? content.max_score ?? legacyScale.maximum)
  const unit = normalizeScoreUnit(content.score_unit ?? legacyScale.unit)
  const rawRing = Number(content.orbital_ring)
  const rawOrder = Number(content.orbital_order)

  return {
    ...content,
    degree: normalizeJourneyLabel(title || content.degree),
    category: clean(content.category) || clean(content.badge_text),
    year: clean(content.year ?? content.period),
    institution: normalizeInstitution(content.institution),
    location: clean(content.location),
    stream: normalizeJourneyLabel(content.stream ?? content.group ?? content.specialization),
    achievements: normalizeTextList(content.achievements),
    responsibilities: normalizeTextList(content.responsibilities),
    images: normalizeTextList(content.images),
    external_links: normalizeTextList(content.external_links),
    document_path: clean(content.document_path),
    document_name: clean(content.document_name),
    orbital_ring: Number.isInteger(rawRing) && rawRing > 0 ? rawRing : null,
    orbital_order: content.orbital_order !== undefined
      && content.orbital_order !== null
      && content.orbital_order !== ''
      && Number.isFinite(rawOrder)
      ? rawOrder
      : null,
    visual_variant: clean(content.visual_variant).toLowerCase(),
    badge_text: clean(content.badge_text),
    score,
    maximum_score: maximum,
    score_unit: unit,
    star_size: Number.isFinite(Number(content.star_size)) && Number(content.star_size) > 0
      ? Number(content.star_size)
      : 1,
    status: clean(content.status).toLowerCase(),
    is_sample: content.is_sample === true,
  }
}

export function normalizeEducationRecord(record) {
  const content = normalizeEducationContent(record.content, record.title)
  const rawSortOrder = Number(record.sort_order)
  const sortOrder = record.sort_order !== null && record.sort_order !== ''
    && Number.isFinite(rawSortOrder)
    ? rawSortOrder
    : 10
  return {
    ...content,
    id: record.id,
    slug: record.slug,
    sort_order: sortOrder,
    orbital_ring: content.orbital_ring || Math.max(1, Math.ceil(sortOrder / 10)),
    orbital_order: content.orbital_order ?? sortOrder,
    is_published: record.is_published,
  }
}

export function getEducationFormValues(content = {}, sortOrder = 10) {
  const normalized = normalizeEducationContent(content, content.degree)
  const rawDisplayOrder = Number(sortOrder)
  const displayOrder = sortOrder !== null && sortOrder !== ''
    && Number.isFinite(rawDisplayOrder)
    ? rawDisplayOrder
    : 10
  return {
    ...normalized,
    orbital_ring: normalized.orbital_ring || Math.max(1, Math.ceil(displayOrder / 10)),
    orbital_order: normalized.orbital_order ?? displayOrder,
  }
}

export function formatEducationScore(item) {
  const score = clean(item.score ?? item.cgpa)
  if (!score) return ''

  const percentValue = score.endsWith('%')
  const numericScore = percentValue ? score.slice(0, -1).trim() : score
  const legacyScale = parseLegacyScale(item.scale)
  const maximum = clean(item.maximum_score ?? item.max_score ?? legacyScale.maximum)
  const unit = normalizeScoreUnit(item.score_unit ?? legacyScale.unit)
  const isSchoolResult = /^(?:10(?:th)?|12(?:th)?)(?:\b|\s|$)/i.test(clean(item.degree ?? item.title))

  if (percentValue || unit === '%' || (isSchoolResult && (!maximum || (Number(maximum) === 100 && !unit)))) {
    return `${numericScore}%`
  }
  if (maximum) {
    return `${numericScore} / ${maximum}${unit && unit !== '%' ? ` ${unit}` : ''}`
  }
  return `${numericScore}${unit ? ` ${unit}` : ''}`
}

export function createLocalJourneySamples() {
  const records = [{
    slug: 'sage-university-btech-ai-ml',
    degree: 'Bachelor of Technology',
    year: 'Expected July 2029',
    period: 'UNDERGRADUATE · EXPECTED JULY 2029',
    specialization: 'Artificial Intelligence & Machine Learning',
    institution: 'Sage University',
    location: 'Indore, Madhya Pradesh',
    progress: 'THIRD SEMESTER COMPLETED',
    score: '7.68',
    maximum_score: '10',
    score_unit: 'CGPA',
    badge_text: 'AI ML',
    status: 'current',
    star_size: 1.45,
    sort_order: 10,
  }]

  const samples = [
    ['sample-10th-standard', '10th Standard — sample record'],
    ['sample-12th-standard', '12th — sample record'],
    ...Array.from({ length: 7 }, (_, index) => [
      `sample-journey-${String(index + 3).padStart(2, '0')}`,
      `Sample Journey milestone ${String(index + 3).padStart(2, '0')}`,
    ]),
  ]

  samples.forEach(([slug, degree], index) => {
    records.push({
      slug,
      degree,
      year: '',
      institution: /^(?:10th Standard|12th)/.test(degree)
        ? 'Govt. Higher Secondary School, Tilawad'
        : '',
      location: '',
      description: 'Sample record. Replace with verified details in the Admin dashboard.',
      status: '',
      star_size: 0.85,
      badge_text: '',
      is_sample: true,
      is_published: false,
      sort_order: (index + 2) * 10,
    })
  })

  return records.map(record => normalizeEducationContent(record, record.degree))
}
