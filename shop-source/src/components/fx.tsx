import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion'
import { ArrowUp, Check, Heart, Search, X } from 'lucide-react'
import { useLang } from '../lib/lang'
import { waLink } from '../lib/contact'
import { storage } from '../lib/storage'
const ease = [0.22, 1, 0.36, 1] as const

/** Page-wide touches: magnetic buttons (mouse) and the scroll-velocity tilt that cards read from the --vt variable. */
export function GlobalFx() {
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    // 6 · Magnetic button: buttons lean a little towards the mouse pointer.
    const rects = new WeakMap<HTMLElement, DOMRect>()
    let cur: HTMLElement | null = null
    const release = (el: HTMLElement) => { el.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1)'; el.style.transform = '' }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = (e.target as Element | null)?.closest?.('.btn:not(:disabled)') as HTMLElement | null
      if (cur && cur !== el) { release(cur); cur = null }
      if (!el) return
      if (cur !== el) { cur = el; rects.set(el, el.getBoundingClientRect()) }
      const r = rects.get(el)!
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
      el.style.transition = 'transform .15s ease-out'
      el.style.transform = `translate(${Math.max(-8, Math.min(8, dx * 0.16))}px,${Math.max(-6, Math.min(6, dy * 0.26))}px)`
    }
    const leave = () => { if (cur) { release(cur); cur = null } }
    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)

    // 8 · Velocity tilt: cards tip back or forward with how fast the page is being scrolled.
    let lastY = window.scrollY, lastT = performance.now(), v = 0, raf = 0, shown = 0, nodes: HTMLElement[] = []
    const tick = (now: number) => {
      const y = window.scrollY, dt = Math.max(1, now - lastT)
      const inst = ((y - lastY) / dt) * 16.7   // px per frame
      lastY = y; lastT = now
      v += (inst - v) * 0.18
      const deg = Math.max(-4, Math.min(4, -v * 0.18))
      if (Math.abs(deg - shown) > 0.03) { shown = deg; const tr = `perspective(900px) rotateX(${deg.toFixed(2)}deg)`; for (const n of nodes) n.style.transform = tr }
      if (Math.abs(v) > 0.03 || Math.abs(shown) > 0.03) raf = requestAnimationFrame(tick)
      else { raf = 0; shown = 0; for (const n of nodes) n.style.transform = ''; nodes = [] }
    }
    const onScroll = () => { if (!raf) { lastT = performance.now(); nodes = Array.from(document.querySelectorAll<HTMLElement>('.vtilt')); raf = requestAnimationFrame(tick) } }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)
      for (const n of nodes) n.style.transform = ''
    }
  }, [reduce])
  return null
}

/** 1 · Search expand: a round search button that opens into a field. */
export function SearchExpand({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t } = useLang()
  const [open, setOpen] = useState(!!value)
  const inp = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) { const id = setTimeout(() => inp.current?.focus({ preventScroll: true }), 220); return () => clearTimeout(id) } }, [open])
  return (
    <motion.div initial={false} animate={{ width: open ? '100%' : 48 }} transition={{ duration: 0.4, ease }}
      className="relative ml-auto h-12 max-w-sm overflow-hidden rounded-full border border-forest/30 bg-white" role="search">
      <button type="button" onClick={() => (open ? inp.current?.focus() : setOpen(true))} aria-label={t('Search', 'খুঁজুন')} className="absolute left-0 top-0 grid h-12 w-12 place-items-center text-forest"><Search size={18} /></button>
      <input ref={inp} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} tabIndex={open ? 0 : -1}
        onKeyDown={(e) => { if (e.key === 'Escape') { onChange(''); setOpen(false) } }}
        className="h-full w-full bg-transparent pl-12 pr-12 text-[15px] text-char outline-none placeholder:text-char/40" style={{ opacity: open ? 1 : 0, transition: 'opacity .25s .1s' }} />
      <AnimatePresence>
        {open && (
          <motion.button type="button" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}
            onClick={() => { onChange(''); setOpen(false) }} aria-label={t('Close search', 'সার্চ বন্ধ করুন')} className="absolute right-0 top-0 grid h-12 w-12 place-items-center text-forest/70"><X size={16} /></motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/** 3 · Tab pill glide: one pill that slides under whichever tab is active. */
export function Tabs<K extends string>({ id, tabs, value, onChange, className = '' }: { id: string; tabs: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; className?: string }) {
  return (
    <div role="tablist" className={`flex gap-1 overflow-x-auto rounded-full border border-forest/15 bg-white/60 p-1 ${className}`}>
      {tabs.map(([k, label]) => (
        <button key={k} role="tab" type="button" aria-selected={value === k} onClick={() => onChange(k)}
          className={`relative shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${value === k ? 'text-forest' : 'text-forest/60 hover:text-forest'}`} style={{ minHeight: 40 }}>
          {value === k && <motion.span layoutId={`tabpill-${id}`} className="absolute inset-0 rounded-full border border-forest bg-forest/10" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className="relative whitespace-nowrap">{label}</span>
        </button>
      ))}
    </div>
  )
}

/** 4 · Toggle squash: the knob stretches and squashes as it slides across. */
export function Switch({ on, onChange, label, light = false }: { on: boolean; onChange: (v: boolean) => void; label: string; light?: boolean }) {
  const c = useAnimationControls()
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } void c.start({ scaleX: [1, 1.5, 1], scaleY: [1, 0.8, 1], transition: { duration: 0.4, ease: 'easeInOut' } }) }, [on, c])
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-[30px] w-[54px] shrink-0 rounded-full border transition-colors duration-300 ${on ? (light ? 'border-cream bg-cream/90' : 'border-forest bg-forest') : (light ? 'border-cream/40 bg-cream/10' : 'border-forest/30 bg-forest/10')}`}>
      <motion.span initial={false} animate={{ x: on ? 25 : 3 }} transition={{ type: 'spring', stiffness: 520, damping: 32 }} className="absolute left-0 top-[3px] block h-[22px] w-[22px]">
        <motion.span animate={c} style={{ originX: on ? 1 : 0 }} className={`block h-full w-full rounded-full shadow ${on ? (light ? 'bg-forest' : 'bg-cream') : (light ? 'bg-cream/80' : 'bg-forest/60')}`} />
      </motion.span>
    </button>
  )
}

/** 7 · Likes: a heart with a small burst. Remembered on this phone. */
export function LikeButton({ id, className = '' }: { id: string; className?: string }) {
  const { t } = useLang()
  const key = 'cf_like_' + id
  const [liked, setLiked] = useState(() => storage.get(key) === '1')
  const [burst, setBurst] = useState(0)
  const toggle = () => { const v = !liked; setLiked(v); storage.set(key, v ? '1' : '0'); if (v) setBurst((b) => b + 1) }
  return (
    <button type="button" onClick={toggle} aria-pressed={liked} aria-label={liked ? t('Remove from favourites', 'পছন্দ থেকে সরান') : t('Add to favourites', 'পছন্দের তালিকায় রাখুন')}
      className={`${className || "relative"} grid h-11 w-11 place-items-center rounded-full bg-cream/95 shadow-md`}>
      <motion.span key={'h' + burst} animate={liked ? { scale: [0.6, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: 'easeOut' }} className="grid place-items-center">
        <Heart size={20} className={liked ? 'fill-terra text-terra' : 'text-forest/70'} />
      </motion.span>
      {burst > 0 && liked && Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2
        return <motion.span key={burst + '-' + i} aria-hidden initial={{ x: 0, y: 0, opacity: 1, scale: 1 }} animate={{ x: Math.cos(a) * 22, y: Math.sin(a) * 22, opacity: 0, scale: 0.3 }} transition={{ duration: 0.55, ease: 'easeOut' }}
          className="pointer-events-none absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] h-1.5 w-1.5 rounded-full" style={{ background: i % 2 ? '#b4452c' : '#e0a33a' }} />
      })}
    </button>
  )
}

/** 9 · Hold to confirm: press and hold until the ring fills. Works with the keyboard (hold Enter or Space) too. */
export function HoldButton({ onConfirm, children, className = 'btn btn-terra', ms = 900 }: { onConfirm: () => void; children: ReactNode; className?: string; ms?: number }) {
  const [holding, setHolding] = useState(false)
  const [tip, setTip] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const startAt = useRef(0)
  const stop = () => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; if (Date.now() - startAt.current < 250) { setTip(true); setTimeout(() => setTip(false), 1600) } }
    setHolding(false)
  }
  const start = () => {
    if (timer.current) return
    startAt.current = Date.now(); setHolding(true); setTip(false)
    timer.current = setTimeout(() => { timer.current = null; setHolding(false); try { navigator.vibrate?.(30) } catch { /* not supported */ } onConfirm() }, ms)
  }
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  const { t } = useLang()
  return (
    <span className="relative inline-block">
      <button type="button" className={`${className} relative select-none overflow-hidden [-webkit-touch-callout:none] [touch-action:manipulation]`}
        onPointerDown={(e) => { if (e.button === 0 || e.pointerType !== 'mouse') start() }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start() } }} onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') stop() }}>
        <motion.span aria-hidden className="absolute inset-0 origin-left bg-current opacity-20" initial={false} animate={{ scaleX: holding ? 1 : 0 }} transition={{ duration: holding ? ms / 1000 : 0.25, ease: holding ? 'linear' : 'easeOut' }} />
        <span className="relative">{children}</span>
      </button>
      <AnimatePresence>{tip && <motion.span role="status" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute -top-8 right-0 whitespace-nowrap rounded-full bg-forest px-3 py-1 text-xs text-cream">{t('Keep holding…', 'ধরে রাখুন…')}</motion.span>}</AnimatePresence>
    </span>
  )
}

/** 8 · Button to progress: the label melts into a filling bar, then a tick, then the work is done. */
export function ProgressSubmit({ phase, label, disabled, ms = 1000, className = 'btn btn-primary w-full' }: { phase: 'idle' | 'busy' | 'ok'; label: ReactNode; disabled?: boolean; ms?: number; className?: string }) {
  const { t } = useLang()
  return (
    <button type="submit" disabled={disabled || phase !== 'idle'} className={`${className} relative overflow-hidden disabled:opacity-100 ${disabled && phase === 'idle' ? 'disabled:opacity-50' : ''}`} aria-busy={phase === 'busy'}>
      <motion.span aria-hidden className="absolute inset-y-0 left-0 w-full origin-left bg-forest/20" initial={false} animate={{ scaleX: phase === 'idle' ? 0 : phase === 'busy' ? 1 : 1 }} transition={{ duration: phase === 'busy' ? ms / 1000 : 0, ease: [0.4, 0.1, 0.3, 1] }} />
      <AnimatePresence mode="wait" initial={false}>
        {phase === 'idle' && <motion.span key="i" className="relative" exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>{label}</motion.span>}
        {phase === 'busy' && <motion.span key="b" className="relative" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{t('Sending…', 'পাঠানো হচ্ছে…')}</motion.span>}
        {phase === 'ok' && <motion.span key="o" className="relative inline-flex items-center gap-1.5" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}><Check size={18} />{t('Done', 'সম্পন্ন')}</motion.span>}
      </AnimatePresence>
    </button>
  )
}

/** Page chrome: a thin scroll-progress line along the top and a back-to-top button. */
export function PageChrome({ hideFab = false }: { hideFab?: boolean }) {
  const { t } = useLang()
  const bar = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)
  useEffect(() => {
    let raf = 0
    const upd = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight, y = window.scrollY
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`
      setShow(y > 700)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(upd) }
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on); on()
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [])
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px]"><div ref={bar} className="h-full origin-left bg-gradient-to-r from-[#e0a33a] to-terra" style={{ transform: 'scaleX(0)' }} /></div>
      {!hideFab && (
        <a href={waLink(t('Hello Clouds Farm, I would like to know more.', 'আসসালামু আলাইকুম, ক্লাউডস ফার্ম সম্পর্কে জানতে চাই।'))} target="_blank" rel="noopener noreferrer" aria-label={t('Chat on WhatsApp', 'হোয়াটসঅ্যাপে মেসেজ করুন')}
          className="fixed bottom-5 right-4 z-[60] grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 active:scale-95">
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-25 [animation-duration:2.6s]" /><span className="relative"><WaIcon size={28} /></span>
        </a>
      )}
      <AnimatePresence>
        {show && (
          <motion.button type="button" initial={{ opacity: 0, y: 16, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: 0.8 }} transition={{ duration: 0.25 }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label={t('Back to top', 'উপরে যান')}
            className="fixed bottom-24 right-5 z-[60] grid h-11 w-11 place-items-center rounded-full bg-forest text-cream shadow-lg hover:bg-forest2"><ArrowUp size={20} /></motion.button>
        )}
      </AnimatePresence>
    </>
  )
}

export const WaIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
)
export const FbIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
)
