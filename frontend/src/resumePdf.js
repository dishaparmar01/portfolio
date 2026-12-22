import { jsPDF } from 'jspdf'

function text(value) {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function firstText(...values) {
  return values.map(text).find(Boolean) || ''
}

function textList(value) {
  if (!Array.isArray(value)) return []
  return value.map(text).filter(Boolean)
}

function validEmail(value) {
  const email = text(value)
  return /^[a-z0-9._+-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(email) ? email : ''
}

function validHttpsUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ? url.href : ''
  } catch {
    return ''
  }
}

function recordsIn(records, section) {
  return records.filter(record =>
    record.section === section
    && record.is_published !== false
    && record.content?.is_sample !== true,
  )
}

function unique(values) {
  return [...new Set(values.map(text).filter(Boolean))]
}

export function buildResumeData(records) {
  const siteRecord = recordsIn(records, 'site').find(record => record.slug === 'site-copy')
  const site = siteRecord?.content || {}
  const profile = recordsIn(records, 'profile')[0]?.content || {}
  const about = recordsIn(records, 'about')
  const contactRecords = recordsIn(records, 'contact').map(record => record.content || {})

  const name = firstText(site.name, profile.name)
  const introParagraphs = textList(site.introduction_paragraphs)
  const summary = firstText(
    site.resume_summary,
    about.find(record => text(record.content?.summary))?.content?.summary,
    site.hero_lede,
    introParagraphs[0],
  )
  const contact = {
    email: validEmail(firstText(site.email, ...contactRecords.map(record => record.email))),
    linkedin: validHttpsUrl(firstText(site.linkedin_url, ...contactRecords.map(record => record.linkedin_url))),
    github: validHttpsUrl(firstText(site.github_url, ...contactRecords.map(record => record.github_url))),
  }

  const experience = recordsIn(records, 'experience').map(record => ({
    title: text(record.title),
    organization: text(record.content?.organization),
    period: firstText(record.content?.period, record.content?.year),
    description: text(record.content?.description),
  })).filter(item => item.title || item.organization || item.description)

  const projects = recordsIn(records, 'projects').map(record => ({
    title: text(record.title),
    type: text(record.content?.type),
    summary: firstText(record.content?.summary, record.content?.approach),
    contribution: text(record.content?.contribution),
    tags: textList(record.content?.tags),
    links: [
      { label: 'Repository', url: validHttpsUrl(record.content?.href) },
      { label: 'Live demo', url: validHttpsUrl(record.content?.live_url) },
    ].filter(link => link.url),
  })).filter(item => item.title || item.summary || item.tags.length)

  const education = recordsIn(records, 'education').map(record => {
    const content = record.content || {}
    return {
      title: text(record.title),
      details: unique([
        content.specialization,
        content.institution,
        content.location,
        content.period,
        content.year,
        content.progress,
        content.cgpa && `CGPA ${text(content.cgpa)}${text(content.scale) ? ` / ${text(content.scale)}` : ''}`,
        content.score && `Score ${text(content.score)}${text(content.maximum_score) ? ` / ${text(content.maximum_score)}` : ''}${text(content.score_unit) ? ` ${text(content.score_unit)}` : ''}`,
        ...textList(content.achievements),
      ]),
    }
  }).filter(item => item.title || item.details.length)

  const skillsByCategory = new Map()
  for (const record of recordsIn(records, 'skills')) {
    const skill = text(record.title)
    if (!skill) continue
    const category = firstText(record.content?.category, 'Skills')
    skillsByCategory.set(category, [...(skillsByCategory.get(category) || []), skill])
  }
  const skills = [...skillsByCategory].map(([category, items]) => ({ category, items }))

  const certifications = recordsIn(records, 'certifications').map(record => ({
    title: text(record.title),
    organization: text(record.content?.organization),
    date: firstText(record.content?.date, record.content?.year),
  })).filter(item => item.title || item.organization)

  const achievements = recordsIn(records, 'achievements').map(record => ({
    title: text(record.title),
    organization: text(record.content?.organization),
    date: text(record.content?.date),
    description: text(record.content?.description),
    url: validHttpsUrl(record.content?.url),
  })).filter(item => item.title || item.description)

  return {
    name,
    identity: firstText(site.professional_identity, profile.professional_identity),
    location: firstText(site.introduction_location, profile.location),
    summary,
    contact,
    experience,
    projects,
    education,
    skills,
    certifications,
    achievements,
  }
}

function safePdfText(value) {
  return text(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2012-\u2015]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
}

export function createResumePdf(data) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 18
  const contentWidth = pageWidth - margin * 2
  let y = margin

  doc.setProperties({ title: `${data.name} - Resume`, author: data.name, subject: 'Resume' })

  const ensureSpace = height => {
    if (y + height > pageHeight - margin) {
      doc.addPage()
      y = margin
    }
  }

  const write = (value, { size = 9, bold = false, color = [47, 57, 69], indent = 0 } = {}) => {
    const valueText = safePdfText(value)
    if (!valueText) return
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lineHeight = size * 0.46
    const lines = doc.splitTextToSize(valueText, contentWidth - indent)
    for (const line of lines) {
      ensureSpace(lineHeight + 1)
      doc.text(line, margin + indent, y)
      y += lineHeight
    }
  }

  const writeLink = (label, value, url) => {
    const line = safePdfText(`${label}: ${value}`)
    if (!line || !url) return
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(54, 94, 115)
    const lines = doc.splitTextToSize(line, contentWidth)
    for (const part of lines) {
      ensureSpace(5)
      const linkWidth = Math.min(doc.getTextWidth(part) + 1, contentWidth)
      doc.text(part, margin, y)
      doc.link(margin, y - 3.5, linkWidth, 4.5, { url })
      y += 4.2
    }
  }

  const section = (heading, hasContent, render) => {
    if (!hasContent) return
    ensureSpace(13)
    y += 4
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    doc.setTextColor(32, 63, 76)
    doc.text(heading.toUpperCase(), margin, y)
    y += 2
    doc.setDrawColor(183, 204, 211)
    doc.setLineWidth(0.25)
    doc.line(margin, y, pageWidth - margin, y)
    y += 5
    render()
  }

  write(data.name, { size: 23, bold: true, color: [22, 32, 45] })
  if (data.identity) write(data.identity, { size: 11, color: [67, 87, 100] })
  if (data.location) write(data.location, { size: 9, color: [76, 91, 103] })
  y += 2
  if (data.contact.email) writeLink('Email', data.contact.email, `mailto:${data.contact.email}`)
  if (data.contact.linkedin) writeLink('LinkedIn', data.contact.linkedin, data.contact.linkedin)
  if (data.contact.github) writeLink('GitHub', data.contact.github, data.contact.github)

  section('Professional Summary', data.summary, () => write(data.summary, { size: 9.5, color: [47, 57, 69] }))
  section('Experience', data.experience.length, () => {
    for (const item of data.experience) {
      write(item.title, { size: 9.5, bold: true, color: [30, 42, 55] })
      write([item.organization, item.period].filter(Boolean).join(' | '), { size: 8.5, color: [87, 100, 111] })
      write(item.description, { size: 9, indent: 3 })
      y += 2
    }
  })
  section('Projects', data.projects.length, () => {
    for (const item of data.projects) {
      write(item.title, { size: 9.5, bold: true, color: [30, 42, 55] })
      write(item.type, { size: 8.5, color: [87, 100, 111] })
      write(item.summary, { size: 9, indent: 3 })
      if (item.contribution) write(`Contribution: ${item.contribution}`, { size: 9, indent: 3 })
      if (item.tags.length) write(`Technologies: ${item.tags.join(', ')}`, { size: 8.5, indent: 3 })
      for (const link of item.links) writeLink(link.label, link.url, link.url)
      y += 2
    }
  })
  section('Education', data.education.length, () => {
    for (const item of data.education) {
      write(item.title, { size: 9.5, bold: true, color: [30, 42, 55] })
      for (const detail of item.details) write(detail, { size: 9, indent: 3 })
      y += 2
    }
  })
  section('Skills', data.skills.length, () => {
    for (const item of data.skills) write(`${item.category}: ${item.items.join(', ')}`, { size: 9 })
  })
  section('Certifications', data.certifications.length, () => {
    for (const item of data.certifications) {
      write([item.title, item.organization, item.date].filter(Boolean).join(' | '), { size: 9 })
    }
  })
  section('Achievements', data.achievements.length, () => {
    for (const item of data.achievements) {
      write(item.title, { size: 9.5, bold: true, color: [30, 42, 55] })
      write([item.organization, item.date].filter(Boolean).join(' | '), { size: 8.5, color: [87, 100, 111] })
      write(item.description, { size: 9, indent: 3 })
      if (item.url) writeLink('Details', item.url, item.url)
      y += 2
    }
  })

  const pages = doc.internal.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(113, 123, 132)
    doc.text(`${data.name} | ${page} / ${pages}`, pageWidth - margin, pageHeight - 9, { align: 'right' })
  }

  return doc
}

export function getResumeFilename(name, date = new Date()) {
  const safeName = text(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'portfolio'
  return `${safeName}-resume-${date.toISOString().slice(0, 10)}.pdf`
}
