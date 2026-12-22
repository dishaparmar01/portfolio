import test from 'node:test'
import assert from 'node:assert/strict'
import { getProfileImagePaths } from './profileImagePaths.js'

test('profile and ID card images use their own CMS fields', () => {
  assert.deepEqual(getProfileImagePaths({
    profile_image: 'profile/new-photo.jpg',
    id_card_image: 'profile/id-card.jpg',
  }), {
    profile: 'profile/new-photo.jpg',
    idCard: 'profile/id-card.jpg',
  })
})

test('a missing ID card image does not reuse the profile image', () => {
  assert.deepEqual(getProfileImagePaths({ profile_image: 'profile/new-photo.jpg' }), {
    profile: 'profile/new-photo.jpg',
    idCard: '',
  })
})
