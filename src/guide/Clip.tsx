import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import type { StopId } from './stops'

/** Less motion asked for, on the device or in the portal's settings. */
const calm = () => {
  if (document.documentElement.classList.contains('reduce-motion')) return true
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}
/** Someone who pauses one clip doesn't want the next one moving either. */
let paused = false

/**
 * The thing to try, shown on repeat like a GIF, with no sound. Unlike a GIF it
 * can be paused (WCAG 2.2.2), and it waits for Play when less motion is asked
 * for. Hidden from screen readers: "Try it here" above says the same.
 */
export function Clip({ id, children }: { id: StopId; /** Goes beside the button. */ children: ReactNode }) {
  const { t, lang } = useT()
  const [on, setOn] = useState(() => !paused && !calm())
  const video = useRef<HTMLVideoElement>(null)
  const src = `./stops/${id}.${lang}`
  useEffect(() => {
    const v = video.current
    if (!v) return
    // Some phones refuse to start a video by themselves; then the button offers it.
    if (on) v.play()?.catch(() => { if (v.isConnected && v.paused) setOn(false) })
    else v.pause()
  }, [on, src])
  // Turning on Reduce motion stops it right away.
  useEffect(() => {
    const stop = () => { if (calm()) setOn(false) }
    const seen = new MutationObserver(stop)
    seen.observe(document.documentElement, { attributeFilter: ['class'] })
    return () => seen.disconnect()
  }, [])
  return (
    <div className="guide-clip">
      <video ref={video} key={src} src={`${src}.mp4`} poster={`${src}.webp`} width={840} height={476} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />
      <div className="guide-more">{children}<button type="button" className="link-btn" onClick={() => { paused = on; setOn(!on) }}>{on ? t.guide.clipPause : t.guide.clipPlay}</button></div>
    </div>
  )
}
