import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

function readConfiguredModel(configPath) {
  try {
    const config = JSON.parse(readFileSync(configPath, 'utf8'))
    if (config.activeModel === undefined || config.activeModel === null) return ''
    if (typeof config.activeModel !== 'string') {
      return { error: 'model.config.json activeModel must be a string.' }
    }
    return config.activeModel.trim()
  } catch (error) {
    if (error?.code === 'ENOENT') return ''
    return { error: `Unable to read model.config.json: ${error.message}` }
  }
}

function validateModelName(value) {
  if (!value) return ''
  if (path.basename(value) !== value || value.includes('/') || value.includes('\\')) {
    return 'The active model name must be a filename without a directory.'
  }
  if (!value.toLowerCase().endsWith('.glb')) {
    return 'The active model must use the .glb extension.'
  }
  return ''
}

export function discoverActiveModel({
  modelDirectory,
  configPath,
  envActiveModel = '',
}) {
  let files
  try {
    files = readdirSync(modelDirectory, { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith('.glb'))
      .map(entry => entry.name)
      .sort((a, b) => a.localeCompare(b))
  } catch (error) {
    return {
      path: '',
      fileName: '',
      error: `Unable to inspect the model directory: ${error.message}`,
    }
  }

  const configured = readConfiguredModel(configPath)
  if (configured && configured.error) {
    return { path: '', fileName: '', error: configured.error }
  }

  const selected = String(envActiveModel || '').trim() || configured || ''
  const nameError = validateModelName(selected)
  if (nameError) {
    return { path: '', fileName: '', error: nameError }
  }

  let fileName = selected
  if (!fileName && files.length === 1) fileName = files[0]
  if (!fileName && files.length > 1) {
    return {
      path: '',
      fileName: '',
      error: `Multiple GLB files found (${files.join(', ')}). Set activeModel in model.config.json.`,
    }
  }
  if (!fileName) {
    return {
      path: '',
      fileName: '',
      error: 'No GLB model was found in frontend/public/assets.',
    }
  }
  if (!files.includes(fileName)) {
    return {
      path: '',
      fileName: '',
      error: `The configured GLB model "${fileName}" was not found in frontend/public/assets.`,
    }
  }

  return {
    path: `assets/${encodeURIComponent(fileName)}`,
    fileName,
    error: '',
  }
}
