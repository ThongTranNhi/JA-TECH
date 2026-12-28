import { useRef, useState, type SyntheticEvent } from 'react'

const cutoutCache = new Map<string, string | null>()

function removeLightBackground(image: HTMLImageElement): string | null {
  // Product cards render these at a few hundred pixels; processing full-size
  // catalog images here needlessly blocks the main thread while scrolling.
  const maxEdge = 400
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null

  context.drawImage(image, 0, 0, width, height)
  const pixels = context.getImageData(0, 0, width, height)
  const { data } = pixels
  const cornerIndexes = [0, (width - 1) * 4, (height - 1) * width * 4, (height * width - 1) * 4]
  const lightCorners = cornerIndexes
    .map((index) => [data[index], data[index + 1], data[index + 2]])
    .filter(([r, g, b]) => Math.min(r, g, b) > 190 && Math.max(r, g, b) - Math.min(r, g, b) < 52)
  if (lightCorners.length < 2) return null

  const matchesBackground = (pixelIndex: number) => {
    const offset = pixelIndex * 4
    const r = data[offset]
    const g = data[offset + 1]
    const b = data[offset + 2]
    if (Math.min(r, g, b) < 170 || Math.max(r, g, b) - Math.min(r, g, b) > 72) return false
    return lightCorners.some(
      ([br, bg, bb]) => Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb) < 105,
    )
  }

  const total = width * height
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0
  const enqueue = (index: number) => {
    if (visited[index] || !matchesBackground(index)) return
    visited[index] = 1
    queue[tail++] = index
  }
  for (let x = 0; x < width; x += 1) {
    enqueue(x)
    enqueue((height - 1) * width + x)
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(y * width)
    enqueue(y * width + width - 1)
  }

  while (head < tail) {
    const index = queue[head++]
    data[index * 4 + 3] = 0
    const x = index % width
    if (x > 0) enqueue(index - 1)
    if (x < width - 1) enqueue(index + 1)
    if (index >= width) enqueue(index - width)
    if (index + width < total) enqueue(index + width)
  }

  if (tail < total * 0.01) return null
  context.putImageData(pixels, 0, 0)
  return canvas.toDataURL('image/webp', 0.9)
}

interface ProductCutoutImageProps {
  src: string
  alt: string
  className?: string
  onError?: () => void
}

/**
 * Renders a product image with automatic flood-fill removal of near-white/gray
 * studio backgrounds so product photos blend seamlessly onto card surfaces.
 */
export function ProductCutoutImage({ src, alt, className, onError }: ProductCutoutImageProps) {
  const [cutoutMap, setCutoutMap] = useState<Record<string, string>>({})
  const processed = useRef<Set<string>>(new Set())

  const cached = cutoutMap[src] ?? cutoutCache.get(src)
  const displaySrc = cached ?? src

  function handleLoad(event: SyntheticEvent<HTMLImageElement>) {
    const imgEl = event.currentTarget
    // Staging media can be displayed cross-origin, but its pixels are not readable by canvas.
    if (new URL(imgEl.currentSrc, window.location.href).origin !== window.location.origin) return
    if (processed.current.has(src) || cutoutCache.has(src)) return
    processed.current.add(src)
    const run = () => {
      try {
        const cutout = removeLightBackground(imgEl)
        cutoutCache.set(src, cutout)
        if (cutout) {
          setCutoutMap((prev) => ({ ...prev, [src]: cutout }))
        }
      } catch {
        cutoutCache.set(src, null)
      }
    }
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(run, { timeout: 300 })
    } else {
      setTimeout(run, 16)
    }
  }

  return (
    <img
      src={displaySrc || undefined}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={handleLoad}
      onError={onError}
      className={className}
    />
  )
}
