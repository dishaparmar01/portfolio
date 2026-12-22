import { useState } from 'react'

export default function SynchronizedImage({ src, onLoad, onError, style, ...props }) {
  const [loadedSource, setLoadedSource] = useState('')
  const visible = loadedSource === src

  return (
    <img
      {...props}
      key={src}
      src={src}
      style={{ ...style, visibility: visible ? 'visible' : 'hidden' }}
      onLoad={event => {
        setLoadedSource(src)
        onLoad?.(event)
      }}
      onError={event => {
        setLoadedSource(current => current === src ? '' : current)
        onError?.(event)
      }}
    />
  )
}
