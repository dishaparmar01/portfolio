import path from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { discoverActiveModel } from './scripts/discover-model.mjs'

const activeModelVirtualId = 'virtual:active-model'
const resolvedActiveModelVirtualId = `\0${activeModelVirtualId}`

function activeModelPlugin(model) {
  return {
    name: 'active-model',
    resolveId(id) {
      return id === activeModelVirtualId ? resolvedActiveModelVirtualId : null
    },
    load(id) {
      if (id !== resolvedActiveModelVirtualId) return null
      return `export const activeModel = ${JSON.stringify(model)}`
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const model = discoverActiveModel({
    modelDirectory: path.resolve(process.cwd(), 'public/assets'),
    configPath: path.resolve(process.cwd(), 'model.config.json'),
    envActiveModel: env.VITE_ACTIVE_MODEL,
  })
  if (model.error) console.warn(`[active-model] ${model.error}`)

  return {
    base: process.env.GITHUB_ACTIONS === 'true' ? '/portfolio/' : '/',
    plugins: [react(), activeModelPlugin(model)],
  }
})
