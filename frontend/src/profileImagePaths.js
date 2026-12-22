export function getProfileImagePaths(profile = {}) {
  return {
    profile: typeof profile.profile_image === 'string' ? profile.profile_image : '',
    idCard: typeof profile.id_card_image === 'string' ? profile.id_card_image : '',
  }
}
