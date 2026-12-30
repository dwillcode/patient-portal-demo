/**
 * "Try it yourself" links from the work page: `?try=family` picks the person,
 * and a short list of steps stays on screen. The visitor signs in and presses
 * everything themselves. work/problems.ts uses the same steps, so the page
 * and the portal can't disagree. Kept in memory only.
 */
import { useSyncExternalStore } from 'react'
import type { Lang } from './i18n'
import type { Persona } from './data/households'

export type TryId = 'access' | 'next' | 'result' | 'family' | 'helper'
/** The first step, typing the code, is the same for all of them. */
export interface Try { persona: Persona['id']; hash: string; title: Record<Lang, string>; steps: Record<Lang, string[]> }

export const TRIES: Record<TryId, Try> = {
  access: {
    persona: 'single', hash: '#settings',
    title: { en: 'Make the portal easier to see', es: 'Haga que el portal se vea mejor' },
    steps: {
      en: ['Under Text size, choose 175%.', 'Turn on High contrast.', 'Change the language to Español at the top of the page.'],
      es: ['En Tamaño del texto, elija 175%.', 'Active Alto contraste.', 'Cambie el idioma a English en la parte superior de la página.'],
    },
  },
  next: {
    persona: 'caregiver', hash: '#home',
    title: { en: 'See what needs doing for two people', es: 'Vea qué hay pendiente para dos personas' },
    steps: {
      en: ['Scroll to the numbered list for Evelyn, Marcus’s mother.', 'Choose the first item. It opens that result in her record.', 'Go back to Home and see that the list is one shorter.'],
      es: ['Baje hasta la lista numerada de Evelyn, la madre de Marcus.', 'Elija el primer elemento. Se abre ese resultado en el expediente de ella.', 'Vuelva a Inicio y vea que la lista tiene uno menos.'],
    },
  },
  result: {
    persona: 'single', hash: '#results',
    title: { en: 'Read a result and book the follow-up', es: 'Lea un resultado y haga la cita de seguimiento' },
    steps: {
      en: ['Scroll to Hemoglobin A1c and read what the number means.', 'Go back up and choose Book a follow-up for Triglycerides.', 'Pick a time and book it. The follow-up is now marked as booked.'],
      es: ['Baje hasta Hemoglobina A1c y lea qué significa el número.', 'Vuelva arriba y elija hacer la cita de seguimiento de triglicéridos.', 'Elija una hora y haga la cita. El seguimiento queda marcado con su cita.'],
    },
  },
  family: {
    persona: 'parent', hash: '#appointments/new?for=sofia',
    title: { en: 'Two parents, one child', es: 'Dos padres, una hija' },
    steps: {
      en: ['As Alicia, pick a time and book the visit for Sofia.', 'Sign out, then sign in as Daniel, Sofia’s father.', 'Open Sofia’s record, then Appointments. The visit says that Alicia booked it.'],
      es: ['Como Alicia, elija una hora y haga la cita para Sofia.', 'Cierre sesión y entre como Daniel, el padre de Sofia.', 'Abra el expediente de Sofia y luego Citas. La cita dice que la hizo Alicia.'],
    },
  },
  helper: {
    persona: 'single', hash: '#helper',
    title: { en: 'See when the helper stops', es: 'Vea cuándo se detiene el asistente' },
    steps: {
      en: ['Type “I have chest pain” and choose Ask. The helper stops and shows 911.', 'Then ask “How do I book a visit?” to see an ordinary answer.'],
      es: ['Escriba “Me duele el pecho” y elija Preguntar. El asistente se detiene y muestra el 911.', 'Luego pregunte cómo hacer una cita para ver una respuesta normal.'],
    },
  },
}

const asked = () => { try { return new URLSearchParams(location.search).get('try') } catch { return null } }
const known = (id: string | null): TryId | null => (id && Object.hasOwn(TRIES, id) ? (id as TryId) : null)
let now: TryId | null = known(asked()), picked = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach(l => l())

export const useTry = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => now)
export const closeTry = () => { now = null; tell() }
/** Whose account the link asked for. Only once, so signing out goes to the usual page with everyone on it. */
export const personToTry = (): Persona['id'] | null => { if (!now || picked) return null; picked = true; return TRIES[now].persona }
/** For tests: as if the page had just been opened with this link. */
export const openTryForTests = (id: string | null) => { now = known(id); picked = false; tell() }
