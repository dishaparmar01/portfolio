import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { formatEducationScore } from './journeyData'
import { DEFAULT_WEBSITE_COPY } from './websiteCopy'

const PLANET_VARIANTS = ['cyan', 'teal', 'blue', 'teal']
const SUPPORTED_VARIANTS = [...PLANET_VARIANTS, 'violet', 'lime', 'rose', 'ringed']

function milestoneKey(item, index) {
  return String(item.slug || item.id || index)
}

function sortValue(value, fallback) {
  return value !== undefined && value !== null && value !== '' && Number.isFinite(Number(value))
    ? Number(value)
    : fallback
}

function createOrbitPlan(milestones) {
  const ordered = [...milestones].sort((a, b) => sortValue(a.sort_order, 0) - sortValue(b.sort_order, 0))
  const prepared = ordered.map((item, index) => ({
    item,
    id: milestoneKey(item, index),
    ring: Number.isInteger(Number(item.orbital_ring)) && Number(item.orbital_ring) > 0
      ? Number(item.orbital_ring)
      : index + 1,
  }))
  const ringNumbers = [...new Set(prepared.map(entry => entry.ring))].sort((a, b) => a - b)
  const ringIndexes = new Map(ringNumbers.map((ring, index) => [ring, index]))
  const groups = new Map(ringNumbers.map(ring => [ring, []]))

  prepared.forEach(entry => groups.get(entry.ring).push(entry))
  const positions = new Map()
  groups.forEach(group => {
    group.sort((a, b) => {
      const orderDifference = sortValue(a.item.orbital_order, sortValue(a.item.sort_order, 0))
        - sortValue(b.item.orbital_order, sortValue(b.item.sort_order, 0))
      return orderDifference || a.id.localeCompare(b.id)
    })
    group.forEach((entry, index) => positions.set(entry.id, index))
  })

  const pathCount = Math.max(8, ringNumbers.length)
  const planets = prepared.map(entry => {
    const ringIndex = ringIndexes.get(entry.ring)
    const position = positions.get(entry.id)
    const ringSize = groups.get(entry.ring).length
    const orbitIndex = ringNumbers.length <= 1
      ? Math.floor((pathCount - 1) / 2)
      : Math.round((ringIndex / (ringNumbers.length - 1)) * (pathCount - 1))
    const size = Math.min(1.65, Math.max(0.65, sortValue(entry.item.star_size, 1)))
    const savedVariant = String(entry.item.visual_variant || '').toLowerCase()

    return {
      ...entry,
      phase: -Math.PI / 2 + (position / Math.max(1, ringSize)) * Math.PI * 2,
      ringIndex,
      orbitIndex,
      speed: (ringIndex % 2 === 0 ? 1 : -1) * (Math.PI * 2 / (72 + ringIndex * 14)),
      size,
      variant: PLANET_VARIANTS[ringIndex % PLANET_VARIANTS.length],
      orbitAdornment: savedVariant === 'ringed' || (!savedVariant && ringIndex === 1 && position === 0),
    }
  })

  return { planets, rings: Array.from({ length: pathCount }, (_, index) => index) }
}

function statusLabel(status) {
  if (status === 'completed') return 'Completed'
  if (status === 'current') return 'Current'
  if (status === 'future') return 'Future'
  return ''
}

function getImages(item) {
  return [...new Set([...(Array.isArray(item.images) ? item.images : []), item.photo_path].filter(Boolean))]
}

function getExternalLinks(item) {
  return (Array.isArray(item.external_links) ? item.external_links : []).flatMap(value => {
    try {
      const url = new URL(value)
      return url.protocol === 'https:' ? [{ href: url.href, label: url.hostname.replace(/^www\./, '') }] : []
    } catch {
      return []
    }
  })
}

function overlapArea(first, second) {
  const width = Math.max(0, Math.min(first.right, second.right) - Math.max(first.left, second.left))
  const height = Math.max(0, Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top))
  return width * height
}

export default function JourneyGalaxy({
  milestones = [],
  reducedMotion,
  photoUrlFor,
  client,
  copy = DEFAULT_WEBSITE_COPY,
}) {
  const stageRef = useRef(null)
  const ringRefs = useRef(new Map())
  const planetRefs = useRef(new Map())
  const elapsedRef = useRef(0)
  const [selectedId, setSelectedId] = useState('')
  const [interactionPaused, setInteractionPaused] = useState(false)
  const [failedImages, setFailedImages] = useState([])
  const [documentBusy, setDocumentBusy] = useState(false)
  const [documentError, setDocumentError] = useState('')
  const closeButtonRef = useRef(null)

  const { planets, rings } = useMemo(() => createOrbitPlan(milestones), [milestones])
  const selected = planets.find(planet => planet.id === selectedId)
  const selectedItem = selected?.item

  const setRingRef = (ring, node) => {
    if (node) ringRefs.current.set(ring, node)
    else ringRefs.current.delete(ring)
  }

  const setPlanetRef = (id, node) => {
    if (node) planetRefs.current.set(id, node)
    else planetRefs.current.delete(id)
  }

  const selectMilestone = (id, event) => {
    event.currentTarget.focus()
    setSelectedId(id)
    setFailedImages([])
    setDocumentError('')
  }

  const closeDetails = () => {
    const selectedButton = planetRefs.current.get(selectedId)
    setSelectedId('')
    setFailedImages([])
    setDocumentError('')
    requestAnimationFrame(() => selectedButton?.focus())
  }

  useEffect(() => {
    if (!selectedId) return undefined

    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDetails()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId])

  useEffect(() => {
    if (selected) return
    if (selectedId) setSelectedId('')
  }, [selected, selectedId])

  useEffect(() => {
    if (!selectedId) return
    closeButtonRef.current?.focus()
  }, [selectedId])

  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return undefined

    let active = true
    let visible = true
    let frame = 0
    let lastFrameTime = 0
    let width = 0
    let height = 0
    const core = stage.querySelector('.journey-orbit-core')

    const updateLayout = elapsed => {
      const bounds = stage.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      if (!width || !height) return

      const mobile = window.matchMedia('(max-width: 700px)').matches
      const hasSelection = Boolean(selectedId)
      const centerX = mobile ? width * 0.5 : width * (hasSelection ? 0.31 : 0.5)
      const centerY = mobile ? height * (hasSelection ? 0.25 : 0.5) : height * 0.5
      const orbitWidth = width * (mobile ? 0.94 : hasSelection ? 0.58 : 0.96)
      const orbitTilt = -0.07
      const orbitHeightRatio = 0.36
      if (core) {
        core.style.transform = `translate3d(${centerX}px, ${centerY}px, 0) translate(-50%, -50%)`
      }

      rings.forEach((ring, index) => {
        const progress = (index + 1) / (rings.length + 1)
        const radiusX = orbitWidth * (0.11 + progress * 0.41)
        const radiusY = radiusX * orbitHeightRatio
        const element = ringRefs.current.get(ring)
        if (element) {
          element.style.width = `${radiusX * 2}px`
          element.style.height = `${radiusY * 2}px`
          element.style.left = `${centerX}px`
          element.style.top = `${centerY}px`
        }
      })

      const planetLayouts = planets.map(planet => {
        const progress = (planet.orbitIndex + 1) / (rings.length + 1)
        const radiusX = orbitWidth * (0.11 + progress * 0.41)
        const radiusY = radiusX * orbitHeightRatio
        const angle = planet.phase + elapsed * planet.speed
        const element = planetRefs.current.get(planet.id)
        if (!element) return null
        const x = Math.cos(angle) * radiusX
        const y = Math.sin(angle) * radiusY
        const rotatedX = x * Math.cos(orbitTilt) - y * Math.sin(orbitTilt)
        const rotatedY = x * Math.sin(orbitTilt) + y * Math.cos(orbitTilt)
        const planetX = centerX + rotatedX
        const planetY = centerY + rotatedY
        const label = element.querySelector('.journey-planet__label')
        const size = element.offsetWidth
        return {
          element,
          label,
          centerX: planetX,
          centerY: planetY,
          radius: size / 2 + 7,
          width: label?.offsetWidth || 0,
          height: label?.offsetHeight || 0,
          rect: {
            left: planetX - size / 2 - 4,
            right: planetX + size / 2 + 4,
            top: planetY - size / 2 - 4,
            bottom: planetY + size / 2 + 4,
          },
        }
      })
      const placedLabels = []
      const labelMargin = 6
      const panel = stage.querySelector('.journey-detail-panel')
      const panelBounds = panel?.getBoundingClientRect()
      const panelRect = panelBounds && {
        left: panelBounds.left - bounds.left,
        right: panelBounds.right - bounds.left,
        top: panelBounds.top - bounds.top,
        bottom: panelBounds.bottom - bounds.top,
      }

      planetLayouts.forEach(layout => {
        if (layout) {
          layout.element.style.transform = `translate3d(${layout.centerX}px, ${layout.centerY}px, 0) translate(-50%, -50%)`
        }
      })

      planetLayouts
        .filter(layout => layout && layout.label)
        .sort((first, second) => second.width * second.height - first.width * first.height)
        .forEach(layout => {
          const { label, centerX, centerY, radius, width: labelWidth, height: labelHeight } = layout
          const halfWidth = labelWidth / 2
          const halfHeight = labelHeight / 2
          const candidates = [
            { side: 'top', x: centerX, y: centerY - radius - labelHeight / 2 - 3, dx: 0, dy: -1 },
            { side: 'right', x: centerX + radius + labelWidth / 2 + 3, y: centerY, dx: 1, dy: 0 },
            { side: 'bottom', x: centerX, y: centerY + radius + labelHeight / 2 + 3, dx: 0, dy: 1 },
            { side: 'left', x: centerX - radius - labelWidth / 2 - 3, y: centerY, dx: -1, dy: 0 },
          ]
          const minX = Math.min(width / 2, labelMargin + halfWidth)
          const maxX = Math.max(width / 2, width - labelMargin - halfWidth)
          const minY = Math.min(height / 2, labelMargin + halfHeight)
          const maxY = Math.max(height / 2, height - labelMargin - halfHeight)
          const preferredSide = label.dataset.placement
          let best

          candidates.forEach(candidate => {
            const x = Math.max(minX, Math.min(maxX, candidate.x))
            const y = Math.max(minY, Math.min(maxY, candidate.y))
            const rect = {
              left: x - halfWidth,
              right: x + halfWidth,
              top: y - halfHeight,
              bottom: y + halfHeight,
            }
            const expandedRect = {
              left: rect.left - 3,
              right: rect.right + 3,
              top: rect.top - 3,
              bottom: rect.bottom + 3,
            }
            const collisions = placedLabels.reduce(
              (total, placed) => total + overlapArea(expandedRect, placed),
              0,
            )
            const planetCollisions = planetLayouts.reduce(
              (total, planet) => total + (planet ? overlapArea(expandedRect, planet.rect) : 0),
              0,
            )
            const panelCollision = panelRect ? overlapArea(expandedRect, panelRect) : 0
            const displacement = Math.abs(x - candidate.x) + Math.abs(y - candidate.y)
            const outward = candidate.dx * (centerX - width / 2) + candidate.dy * (centerY - height / 2)
            const score = collisions * 1000
              + planetCollisions * 100
              + panelCollision * 1000
              + displacement * 0.25
              + (preferredSide && candidate.side !== preferredSide ? 12 : 0)
              + (outward < 0 ? 8 : 0)

            if (!best || score < best.score) best = { ...candidate, x, y, rect, score }
          })

          label.dataset.placement = best.side
          label.style.setProperty('--planet-label-x', `${best.x - centerX}px`)
          label.style.setProperty('--planet-label-y', `${best.y - centerY}px`)
          placedLabels.push({
            left: best.rect.left - 3,
            right: best.rect.right + 3,
            top: best.rect.top - 3,
            bottom: best.rect.bottom + 3,
          })
        })
    }

    const stop = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      lastFrameTime = 0
    }

    const animate = now => {
      if (!active || !visible) {
        stop()
        return
      }
      if (lastFrameTime) elapsedRef.current += Math.min(now - lastFrameTime, 50) / 1000
      lastFrameTime = now
      updateLayout(elapsedRef.current)
      if (!reducedMotion && !interactionPaused) frame = requestAnimationFrame(animate)
      else frame = 0
    }

    const start = () => {
      updateLayout(elapsedRef.current)
      if (!reducedMotion && !interactionPaused && visible && !frame) frame = requestAnimationFrame(animate)
    }

    const resizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(start)
    resizeObserver?.observe(stage)

    const visibilityObserver = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        else stop()
      }, { rootMargin: '80px' })
    visibilityObserver?.observe(stage)

    window.addEventListener('resize', start)
    start()

    return () => {
      active = false
      stop()
      resizeObserver?.disconnect()
      visibilityObserver?.disconnect()
      window.removeEventListener('resize', start)
    }
  }, [planets, rings, selectedId, reducedMotion, interactionPaused])

  const openDocument = async action => {
    if (!selectedItem?.document_path || documentBusy) return
    const previewWindow = action === 'open' ? window.open('about:blank', '_blank') : null
    if (previewWindow) previewWindow.opener = null
    if (action === 'open' && !previewWindow) {
      setDocumentError('Allow pop-ups to open this document.')
      return
    }

    setDocumentBusy(true)
    setDocumentError('')
    try {
      if (!client || !selectedItem.id) throw new Error('Journey document access is not configured.')
      const { data, error } = await client.functions.invoke(
        `public-journey-document?id=${encodeURIComponent(selectedItem.id)}&action=${action}`,
        { method: 'GET' },
      )
      if (error) throw error
      if (typeof data?.signed_url !== 'string' || !/^https?:\/\//i.test(data.signed_url)) {
        throw new Error('The Journey document link was incomplete.')
      }

      if (action === 'open' && previewWindow) previewWindow.location.href = data.signed_url
      else {
        const link = document.createElement('a')
        link.href = data.signed_url
        link.rel = 'noopener'
        link.click()
      }
    } catch (error) {
      previewWindow?.close()
      console.error('Journey document request failed.', error)
      setDocumentError(error instanceof Error ? error.message : 'Unable to open this document.')
    } finally {
      setDocumentBusy(false)
    }
  }

  const images = selectedItem ? getImages(selectedItem) : []
  const externalLinks = selectedItem ? getExternalLinks(selectedItem) : []
  const status = selectedItem ? statusLabel(selectedItem.status) : ''
  const score = selectedItem ? formatEducationScore(selectedItem) : ''
  const specialization = selectedItem?.specialization && selectedItem.specialization !== selectedItem.stream
    ? selectedItem.specialization
    : ''

  return (
    <div className={`journey-galaxy${selected ? ' journey-galaxy--selected' : ''}`}>
      <div className="journey-orbit-stage" ref={stageRef}>
        <div
          className="journey-orbit-system"
          role="group"
          aria-label={copy.journey_orbit_label}
          onPointerEnter={event => {
            if (event.pointerType === 'mouse') setInteractionPaused(true)
          }}
          onPointerLeave={event => {
            if (event.pointerType === 'mouse') {
              setInteractionPaused(Boolean(event.currentTarget.contains(document.activeElement)))
            }
          }}
          onFocusCapture={() => setInteractionPaused(true)}
          onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setInteractionPaused(false)
          }}
        >
          {rings.map(ring => (
            <span
              className="journey-orbit-ring"
              key={ring}
              ref={node => setRingRef(ring, node)}
              aria-hidden="true"
            />
          ))}
          <span className="journey-orbit-core" aria-hidden="true"><i /><i /><i /></span>
          {planets.map((planet, index) => {
            const title = planet.item.degree || copy.journey_empty_milestone
            const variant = SUPPORTED_VARIANTS.includes(planet.item.visual_variant) && planet.item.visual_variant !== 'ringed'
              ? planet.item.visual_variant
              : planet.variant
            return (
              <button
                type="button"
                key={planet.id}
                ref={node => setPlanetRef(planet.id, node)}
                className={`journey-planet journey-planet--${variant}${planet.orbitAdornment ? ' journey-planet--ringed' : ''}${selectedId === planet.id ? ' is-selected' : ''}`}
                style={{ '--planet-size': `${planet.size}` }}
                aria-label={`${title}${planet.item.year ? `, ${planet.item.year}` : ''}${planet.item.category ? `, ${planet.item.category}` : ''}`}
                aria-pressed={selectedId === planet.id}
                onClick={event => selectMilestone(planet.id, event)}
              >
                <span className="journey-planet__orbit" aria-hidden="true" />
                <span className="journey-planet__surface" aria-hidden="true" />
                <span className="journey-planet__label" aria-hidden="true">
                  <strong>{title}</strong>
                  {planet.item.year && <small>{planet.item.year}</small>}
                </span>
                <span className="journey-planet__index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              </button>
            )
          })}
          {planets.length === 0 && (
            <p className="journey-orbit-empty" role="status">{copy.journey_empty_message}</p>
          )}
        </div>

        {selectedItem && (
          <motion.aside
            className="journey-detail-panel"
            key={selected.id}
            initial={reducedMotion ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
            aria-labelledby="journey-detail-title"
          >
            <header className="journey-detail-panel__header">
              <p>{selectedItem.category || copy.journey_milestone_label}</p>
              <button
                type="button"
                ref={closeButtonRef}
                className="journey-detail-panel__close"
                onClick={closeDetails}
                aria-label={copy.journey_close_details_label}
              >
                <span aria-hidden="true">×</span>
              </button>
            </header>
            <div className="journey-detail-panel__content">
              <h3 id="journey-detail-title">{selectedItem.degree || copy.journey_empty_milestone}</h3>
              {selectedItem.year && <p className="journey-detail-panel__year">{selectedItem.year}</p>}
              {(selectedItem.institution || selectedItem.location) && (
                <p className="journey-detail-panel__institution">
                  {[selectedItem.institution, selectedItem.location].filter(Boolean).join(' · ')}
                </p>
              )}
              {selectedItem.description && <p className="journey-detail-panel__description">{selectedItem.description}</p>}

              {(status || selectedItem.stream || score || selectedItem.progress || specialization) && (
                <div className="journey-detail-panel__facts">
                  {status && <span className={`journey-status journey-status--${selectedItem.status}`}>{status}</span>}
                  {selectedItem.stream && <span>{selectedItem.stream}</span>}
                  {specialization && <span>{specialization}</span>}
                  {score && <span>{score}</span>}
                  {selectedItem.progress && <span>{selectedItem.progress}</span>}
                </div>
              )}

              {images.length > 0 && (
                <div className="journey-detail-panel__images" aria-label={copy.journey_photos_label}>
                  {images.map((path, index) => (
                    !failedImages.includes(path) && (
                      <img
                        key={path}
                        src={photoUrlFor(path)}
                        alt={`${selectedItem.degree || copy.journey_milestone_label} photo ${index + 1}`}
                        loading="lazy"
                        onError={() => setFailedImages(previous => [...previous, path])}
                      />
                    )
                  ))}
                </div>
              )}

              {Array.isArray(selectedItem.achievements) && selectedItem.achievements.length > 0 && (
                <section className="journey-detail-panel__list">
                  <h4>{copy.journey_achievements_label}</h4>
                  <ul>{selectedItem.achievements.map((achievement, index) => <li key={`${achievement}-${index}`}>{achievement}</li>)}</ul>
                </section>
              )}
              {Array.isArray(selectedItem.responsibilities) && selectedItem.responsibilities.length > 0 && (
                <section className="journey-detail-panel__list">
                  <h4>{copy.journey_responsibilities_label}</h4>
                  <ul>{selectedItem.responsibilities.map((responsibility, index) => <li key={`${responsibility}-${index}`}>{responsibility}</li>)}</ul>
                </section>
              )}
              {externalLinks.length > 0 && (
                <section className="journey-detail-panel__links">
                  <h4>{copy.journey_external_links_label}</h4>
                  {externalLinks.map(link => (
                    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
                      {link.label}<span aria-hidden="true"> ↗</span>
                    </a>
                  ))}
                </section>
              )}
              {selectedItem.document_path && (
                <section className="journey-detail-panel__document">
                  <h4>{selectedItem.document_name || copy.journey_document_label}</h4>
                  <div className="certificate-document-actions">
                    <button type="button" disabled={documentBusy} onClick={() => openDocument('open')}>{copy.journey_view_document_action}</button>
                    <button type="button" disabled={documentBusy} onClick={() => openDocument('download')}>{copy.journey_download_action}</button>
                  </div>
                  {documentError && <p className="certificate-document-error" role="alert">{documentError}</p>}
                </section>
              )}
            </div>
          </motion.aside>
        )}
      </div>
      <p className="journey-orbit-hint">{copy.journey_hint}</p>
    </div>
  )
}
