import { useEffect, useRef, useState } from 'react'

export const RATES = [0.75, 1, 1.25, 1.5] as const
const synthOf = () => (typeof window !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' ? window.speechSynthesis : undefined)

/**
 * Reads lines one at a time with the browser's own voice. Pausing stops the
 * voice and remembers the line, because pausing speech itself doesn't work in
 * every browser. `at` is the line being read, or where it will go on from.
 */
export function useNarrator(lines: string[], tag: string) {
  const synth = synthOf()
  const [at, setAt] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRateState] = useState<number>(1)
  // Each call to the voice gets a number, so the end of an old one is ignored.
  const turn = useRef(0)
  const latest = useRef({ lines, tag, rate })
  latest.current = { ...latest.current, lines, tag }

  const say = (i: number) => {
    const { lines, tag, rate } = latest.current, mine = ++turn.current
    if (!synth) return
    if (i >= lines.length) { setAt(0); setPlaying(false); return }
    synth.cancel()
    const u = new SpeechSynthesisUtterance(lines[i])
    u.lang = tag; u.rate = rate
    u.onend = () => { if (mine === turn.current) say(i + 1) }
    // Also when something else starts talking, such as Read aloud.
    u.onerror = () => { if (mine === turn.current) setPlaying(false) }
    setAt(i); setPlaying(true)
    synth.speak(u)
  }
  const pause = () => { if (!playing) return; turn.current++; synth?.cancel(); setPlaying(false) }
  const reset = () => { pause(); setAt(0) }
  const setRate = (r: number) => { latest.current.rate = r; setRateState(r); if (playing) say(at) }
  useEffect(() => () => { turn.current++; synthOf()?.cancel() }, [])
  return { can: !!synth, at, playing, rate, play: (from = at) => say(from), pause, reset, setRate }
}
