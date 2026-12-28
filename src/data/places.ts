/**
 * Where visits happen. MADE UP, like everything else here: the addresses and
 * streets don't exist, so map apps may not find them. The maps are drawn by
 * components/Place.tsx from `streets`; nothing is loaded from a map service.
 */
export interface Place {
  /** As written on appointments; also how a visit finds its place. */
  name: string
  street: string
  city: string
  /** The street along the front of the building, then the one it meets. */
  streets: [string, string]
  /** How to find the door: a key in the language files (places.finding). */
  finding: 'suite210' | 'suite120' | 'specialty'
  /** The building sits left or right of the crossing street. */
  side: 'left' | 'right'
}

const city = 'Springfield, OH 45000'
export const places: Place[] = [
  { name: 'Oakridge Family Medicine, suite 210', street: '100 Sample Parkway, Suite 210', city, streets: ['Sample Parkway', 'Example Avenue'], finding: 'suite210', side: 'right' },
  { name: 'Oakridge Pediatrics, suite 120', street: '100 Sample Parkway, Suite 120', city, streets: ['Sample Parkway', 'Example Avenue'], finding: 'suite120', side: 'right' },
  { name: 'Oakridge Specialty Center', street: '75 Placeholder Street', city, streets: ['Placeholder Street', 'Demo Lane'], finding: 'specialty', side: 'left' },
]
export const placeFor = (name?: string) => places.find(p => p.name === name)

/** Directions in the common map apps. Only the clinic's address goes in the link, never anything about the patient. */
export function mapLinks(p: Place) {
  const to = encodeURIComponent(`${p.street}, ${p.city}`)
  return [
    { app: 'Apple Maps', href: `https://maps.apple.com/?daddr=${to}` },
    { app: 'Google Maps', href: `https://www.google.com/maps/dir/?api=1&destination=${to}` },
    { app: 'Waze', href: `https://waze.com/ul?q=${to}&navigate=yes` },
  ]
}
