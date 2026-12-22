import { useEffect, useRef, useState } from 'react'
import { activeModel } from 'virtual:active-model'
import ParticleLoader from './ParticleLoader.jsx'

const MODEL_URL = activeModel.path ? `${import.meta.env.BASE_URL}${activeModel.path}` : ''
let modelBufferPromise

function loadModelBuffer() {
  if (!MODEL_URL) {
    return Promise.reject(new Error(activeModel.error || 'No GLB model is configured.'))
  }
  if (!modelBufferPromise) {
    modelBufferPromise = fetch(MODEL_URL)
      .then(response => {
        if (!response.ok) throw new Error(`Model request failed (${response.status}).`)
        return response.arrayBuffer()
      })
      .catch(error => {
        modelBufferPromise = undefined
        throw error
      })
  }
  return modelBufferPromise
}

function disposeScene(root) {
  root.traverse(object => {
    if (!object.isMesh) return

    object.geometry.dispose()
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    materials.forEach(material => {
      Object.values(material).forEach(value => {
        if (value?.isTexture) value.dispose()
      })
      material.dispose()
    })
  })
}

function ModelViewer() {
  const canvasRef = useRef(null)
  const [phase, setPhase] = useState('loading')
  const [status, setStatus] = useState('')
  const [showParticles, setShowParticles] = useState(true)

  useEffect(() => {
    if (phase === 'loading' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    setShowParticles(false)
    return undefined
  }, [phase])

  const finishParticleTransition = event => {
    if (event.target !== event.currentTarget || event.propertyName !== 'opacity') return
    setShowParticles(false)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const container = canvas?.parentElement
    if (!canvas || !container) return undefined

    let cancelled = false
    let renderer
    let camera
    let scene
    let model
    let resizeObserver
    let pointerX = null
    let render = () => {}

    const reportError = (error, message) => {
      console.error(message, error)
      if (!cancelled) {
        setStatus(message)
        setPhase('error')
      }
    }

    const onPointerDown = event => {
      if (!model || (event.button !== undefined && event.button !== 0)) return
      pointerX = event.clientX
      canvas.setPointerCapture(event.pointerId)
    }

    const onPointerMove = event => {
      if (pointerX === null || !model) return
      const deltaX = event.clientX - pointerX
      pointerX = event.clientX
      if (deltaX !== 0) {
        model.rotation.y += deltaX * 0.006
        render()
      }
    }

    const onPointerUp = event => {
      pointerX = null
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }

    const onKeyDown = event => {
      if (!model || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
      event.preventDefault()
      model.rotation.y += event.key === 'ArrowLeft' ? 0.12 : -0.12
      render()
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('keydown', onKeyDown)

    const initialize = async () => {
      let context
      try {
        context = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        })
      } catch (error) {
        reportError(error, '3D preview is unavailable in this browser.')
        return
      }

      if (!context) {
        reportError(new Error('WebGL 2 is unavailable.'), '3D preview is unavailable in this browser.')
        return
      }

      const [runtime, modelBuffer] = await Promise.all([
        import('./threeRuntime.js'),
        loadModelBuffer(),
      ])
      if (cancelled) return
      const {
        ACESFilmicToneMapping,
        Box3,
        DirectionalLight,
        GLTFLoader,
        HemisphereLight,
        MeshoptDecoder,
        PerspectiveCamera,
        Scene,
        SRGBColorSpace,
        Vector3,
        WebGLRenderer,
      } = runtime

      try {
        renderer = new WebGLRenderer({
          canvas,
          context,
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        })
      } catch (error) {
        reportError(error, '3D preview is unavailable in this browser.')
        return
      }

      const isSmallScreen = window.matchMedia('(max-width: 800px)').matches
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.25 : 1.5))
      renderer.outputColorSpace = SRGBColorSpace
      renderer.toneMapping = ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.05

      scene = new Scene()
      camera = new PerspectiveCamera(32, 1, 0.1, 20)
      camera.position.set(0, 0.02, 2.5)

      scene.add(new HemisphereLight(0xe8edff, 0x34394b, 1.8))
      const keyLight = new DirectionalLight(0xffffff, 2.4)
      keyLight.position.set(-1.5, 2.5, 3)
      scene.add(keyLight)
      const rimLight = new DirectionalLight(0xb9c9ff, 1.1)
      rimLight.position.set(1.5, 1.2, -2)
      scene.add(rimLight)

      render = () => renderer.render(scene, camera)
      const resize = () => {
        const { width, height } = container.getBoundingClientRect()
        if (!width || !height) return
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.setSize(width, height, false)
        render()
      }

      resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(container)
      resize()

      const loader = new GLTFLoader()
      loader.setMeshoptDecoder(MeshoptDecoder)
      loader.parse(
        modelBuffer,
        new URL('.', new URL(MODEL_URL, document.baseURI)).href,
        gltf => {
          if (cancelled) {
            disposeScene(gltf.scene)
            return
          }
          model = gltf.scene
          const bounds = new Box3().setFromObject(model)
          model.position.sub(bounds.getCenter(new Vector3()))
          scene.add(model)
          render()
          setStatus('')
          setPhase('ready')
        },
        error => reportError(error, 'Unable to load the 3D model.'),
      )
    }

    initialize().catch(error => reportError(
      error,
      activeModel.error ? '3D model is unavailable.' : 'Unable to initialize the 3D preview.',
    ))

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('keydown', onKeyDown)
      if (model) disposeScene(model)
      renderer?.dispose()
    }
  }, [])

  return (
    <div className={`model-viewer${phase === 'ready' ? ' model-viewer--ready' : ''}`}>
      <canvas
        ref={canvasRef}
        className="model-canvas"
        aria-label="3D model in a crossed-arm standing pose. Drag horizontally, or focus and use the left and right arrow keys, to rotate."
        aria-busy={phase === 'loading'}
        tabIndex={0}
      />
      {showParticles && (
        <div
          className={`model-particle-loader${phase === 'loading' ? '' : ' model-particle-loader--fading'}`}
          aria-hidden="true"
          onTransitionEnd={finishParticleTransition}
        >
          <ParticleLoader active={phase === 'loading'} />
        </div>
      )}
      <span className="model-live-region" role="status" aria-live="polite">
        {phase === 'loading' ? 'Loading the 3D character preview.' : ''}
      </span>
      {phase === 'error' && <span className="model-status" role="status">{status}</span>}
    </div>
  )
}

export default ModelViewer
