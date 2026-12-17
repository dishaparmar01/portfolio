const sectionNames = ['experience', 'projects', 'skills', 'education', 'certifications', 'site']
let portfolioContentRequest

export function fetchPortfolioContent() {
  if (!portfolioContentRequest) {
    portfolioContentRequest = loadPortfolioContent().catch(error => {
      portfolioContentRequest = undefined
      throw error
    })
  }
  return portfolioContentRequest
}

async function loadPortfolioContent() {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

  if (!url || !anonKey) return null

  const { createClient } = await import('@supabase/supabase-js')
  const client = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  const { data, error } = await client
    .from('portfolio_content')
    .select('section, slug, title, content, sort_order')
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
      slug: record.slug,
      title: record.title,
    })),
    skills: records.skills.map(record => [
      record.content.symbol,
      record.title,
      record.content.category,
      record.content.number,
    ]),
    education: records.education.map(record => ({
      ...record.content,
      slug: record.slug,
      degree: record.title,
    })),
    certificates: records.certifications.map(record => [
      record.title,
      record.content.organization,
      record.content.pdf,
      record.content.image,
    ]),
    site: siteRecord.content,
  }
}
