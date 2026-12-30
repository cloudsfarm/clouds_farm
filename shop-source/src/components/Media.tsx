import { useEffect, useRef, useState } from 'react'
import { useLang } from '../lib/lang'
import type { MediaItem, Ratio } from '../data/farmMedia'
import { useImg } from '../store/store'

// Literal class names so Tailwind can see them. Aspect ratio is locked: swapping the file never shifts layout.
const RATIO: Record<Ratio, string> = { video: 'aspect-[16/9]', portrait: 'aspect-[4/5]', square: 'aspect-square' }

export function Media({ item, ratio, className = '', eager = false }: { item: MediaItem; ratio: Ratio; className?: string; eager?: boolean }) {
  const { l } = useLang()
  const [bad, setBad] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const src = useImg(item.src)
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => { setBad(false); const im = img.current; setLoaded(!!im && im.complete && im.naturalWidth > 0) }, [src])
  // Skeleton handoff: a shimmering placeholder holds the space, then the picture sharpens in over it.
  return (
    <div className={`relative w-full overflow-hidden bg-gradient-to-br from-forest2 to-forest ${RATIO[ratio]} ${className}`}>
      {!bad && (
        <img ref={img} src={src} alt={l(item.alt)} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setLoaded(true)}
          onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover transition-[opacity,filter,transform] duration-700 ease-out"
          style={{ opacity: loaded ? 1 : 0, filter: loaded ? 'blur(0)' : 'blur(12px)', transform: loaded ? 'scale(1)' : 'scale(1.04)' }} />
      )}
      {!bad && <div aria-hidden className={`skel absolute inset-0 transition-opacity duration-500 ${loaded ? 'pointer-events-none opacity-0' : 'opacity-100'}`} />}
    </div>
  )
}
