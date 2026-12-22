import assert from 'node:assert/strict'
import test from 'node:test'
import { buildResumeData, createResumePdf, getResumeFilename } from './resumePdf.js'

test('resume data uses published, non-sample content and safe links', () => {
  const data = buildResumeData([
    {
      section: 'site',
      slug: 'site-copy',
      is_published: true,
      content: {
        name: 'Disha Parmar',
        professional_identity: 'AI & Machine Learning Student',
        introduction_location: 'Indore, India',
        hero_lede: 'Learning to build practical tools.',
        email: 'disha@example.com',
        linkedin_url: 'https://linkedin.com/in/disha',
        github_url: 'javascript:alert(1)',
      },
    },
    { section: 'projects', title: 'Published Project', is_published: true, content: { tags: ['Python'] } },
    { section: 'projects', title: 'Unpublished Project', is_published: false, content: {} },
    { section: 'experience', title: 'Sample Role', is_published: true, content: { is_sample: true } },
  ])

  assert.equal(data.name, 'Disha Parmar')
  assert.equal(data.summary, 'Learning to build practical tools.')
  assert.equal(data.contact.email, 'disha@example.com')
  assert.equal(data.contact.linkedin, 'https://linkedin.com/in/disha')
  assert.equal(data.contact.github, '')
  assert.deepEqual(data.projects.map(project => project.title), ['Published Project'])
  assert.deepEqual(data.experience, [])
  assert.equal(buildResumeData([{
    section: 'site',
    slug: 'site-copy',
    title: 'Site copy',
    is_published: true,
    content: { email: 'name@example.com?bcc=attacker@example.net' },
  }]).name, '')
  assert.equal(buildResumeData([{
    section: 'site',
    slug: 'site-copy',
    title: 'Site copy',
    is_published: true,
    content: { name: 'Portfolio', email: 'name@example.com?bcc=attacker@example.net' },
  }]).contact.email, '')
})

test('resume PDF paginates, creates clickable links, and uses a dated filename', () => {
  const records = [{
    section: 'site',
    slug: 'site-copy',
    is_published: true,
    content: {
      name: 'Disha Parmar',
      email: 'disha@example.com',
      linkedin_url: 'https://linkedin.com/in/disha',
    },
  }]
  for (let index = 0; index < 55; index += 1) {
    records.push({
      section: 'projects',
      title: `Project ${index + 1}`,
      is_published: true,
      content: {
        summary: 'A detailed project description that demonstrates layout wrapping and multi-page resume output.'.repeat(3),
        href: `https://example.com/projects/${index + 1}`,
        tags: ['Python', 'Data analysis'],
      },
    })
  }

  const data = buildResumeData(records)
  const pdf = createResumePdf(data)
  const output = new Uint8Array(pdf.output('arraybuffer'))
  const preview = pdf.output('blob')
  const pageCount = pdf.internal.getNumberOfPages()
  const annotations = Array.from({ length: pageCount }, (_, index) =>
    pdf.internal.getPageInfo(index + 1).pageContext.annotations,
  ).flat()

  assert.equal(new TextDecoder().decode(output.slice(0, 5)), '%PDF-')
  assert.equal(preview.type, 'application/pdf')
  assert.ok(pageCount > 1)
  assert.ok(annotations.some(annotation => annotation.options.url === 'mailto:disha@example.com'))
  assert.ok(annotations.some(annotation => annotation.options.url === 'https://linkedin.com/in/disha'))
  assert.equal(getResumeFilename('Disha Parmar', new Date('2026-12-19T12:00:00Z')), 'disha-parmar-resume-2026-12-19.pdf')
})
