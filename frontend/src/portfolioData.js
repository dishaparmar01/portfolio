import { normalizeEducationRecord } from './journeyData'
import { getSupabasePublicClient } from './supabaseClient'

const sectionNames = [
  'profile',
  'about',
  'experience',
  'projects',
  'skills',
  'education',
  'certifications',
  'achievements',
  'gallery',
  'contact',
  'site',
]
let portfolioContentRequest

const contentUpdateChannelName = 'portfolio-content-updated'
let contentUpdateChannel

export function fetchPortfolioContent({ refresh = false } = {}) {
  if (refresh) portfolioContentRequest = undefined
  if (!portfolioContentRequest) {
    const request = loadPortfolioContent().catch(error => {
      if (portfolioContentRequest === request) portfolioContentRequest = undefined
      throw error
    })
    portfolioContentRequest = request
  }
  return portfolioContentRequest
}

export function notifyPortfolioContentUpdated() {
  if (typeof BroadcastChannel === 'undefined') return
  if (!contentUpdateChannel) contentUpdateChannel = new BroadcastChannel(contentUpdateChannelName)
  contentUpdateChannel.postMessage({ type: 'saved' })
}

export function listenForPortfolioContentUpdates(onUpdate) {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const channel = new BroadcastChannel(contentUpdateChannelName)
  const handleMessage = event => {
    if (event.data?.type === 'saved') onUpdate()
  }
  channel.addEventListener('message', handleMessage)
  return () => {
    channel.removeEventListener('message', handleMessage)
    channel.close()
  }
}

async function loadPortfolioContent() {
  const client = getSupabasePublicClient()
  if (!client) return null

  const { data, error } = await client
    .from('portfolio_content')
    .select('id, section, slug, title, content, sort_order')
    .eq('is_published', true)
    .order('sort_order')
    .order('title')

  if (error) throw error

  const siteRecord = data?.find(record => record.section === 'site' && record.slug === 'site-copy')
  if (!siteRecord) throw new Error('Published portfolio site copy is missing; retaining saved content.')

  const records = Object.fromEntries(sectionNames.map(section => [
    section,
    (data || []).filter(record => record.section === section),
  ]))

  return {
    experiences: records.experience.map(record => ({
      slug: record.slug,
      period: record.content.period,
      role: record.title,
      organization: record.content.organization,
      description: record.content.description,
    })),
    projects: records.projects.map(record => ({
      ...record.content,
      tags: Array.isArray(record.content.tags) ? record.content.tags : [],
      slug: record.slug,
      title: record.title,
    })),
    skills: records.skills.map((record, index) => [
      record.content.symbol || record.title.slice(0, 2),
      record.title,
      record.content.category || 'Language',
      record.content.number ?? index + 1,
    ]),
    education: records.education.map(normalizeEducationRecord),
    certificates: records.certifications.map(record => ({
      id: record.id,
      slug: record.slug,
      title: record.title,
      organization: record.content.organization || '',
      document_path: record.content.document_path || '',
      document_name: record.content.document_name || '',
      pdf: record.content.pdf || '',
      preview_path: record.content.preview_path || '',
      image: record.content.image || '',
    })),
    profile: records.profile.map(record => ({ slug: record.slug, ...record.content })),
    about: records.about.map(record => ({ slug: record.slug, ...record.content })),
    achievements: records.achievements.map(record => ({ slug: record.slug, title: record.title, ...record.content })),
    gallery: records.gallery.map(record => ({ slug: record.slug, title: record.title, ...record.content })),
    contact: records.contact.map(record => ({ slug: record.slug, ...record.content })),
    site: siteRecord.content,
  }
}
