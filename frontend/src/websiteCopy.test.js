import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_WEBSITE_COPY, WEBSITE_COPY_FIELDS, withWebsiteCopyDefaults } from './websiteCopy.js'

test('website copy defaults every required heading and label', () => {
  const copy = withWebsiteCopyDefaults()
  const requiredTextFields = WEBSITE_COPY_FIELDS.filter(([, , kind, , required]) => required && kind !== 'list')

  for (const [key, label] of requiredTextFields) {
    assert.equal(typeof copy[key], 'string', `${label} should have a string fallback`)
    assert.ok(copy[key].trim(), `${label} should not be blank`)
  }
})

test('saved values override defaults while blank required headings fall back', () => {
  const copy = withWebsiteCopyDefaults({
    hero_headline_top: 'A new heading',
    projects_heading_line_1: '',
    introduction_paragraphs: [],
    id_card_quote_author: '',
  })

  assert.equal(copy.hero_headline_top, 'A new heading')
  assert.equal(copy.projects_heading_line_1, DEFAULT_WEBSITE_COPY.projects_heading_line_1)
  assert.deepEqual(copy.introduction_paragraphs, DEFAULT_WEBSITE_COPY.introduction_paragraphs)
  assert.equal(copy.id_card_quote_author, '')
})

test('non-empty saved list content is retained', () => {
  const copy = withWebsiteCopyDefaults({ interests: ['Research', ' Product design '] })

  assert.deepEqual(copy.interests, ['Research', 'Product design'])
})
