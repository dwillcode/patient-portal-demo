import { mapLinks, type Place } from '../data/places'
import { useT } from '../i18n'

/** A simple street map, drawn here so that no map company learns who is looking at a clinic visit. */
function PlaceMap({ place }: { place: Place }) {
  const { t, td } = useT()
  const x = t.places
  const [front, cross] = place.streets
  const right = place.side === 'right'
  const cx = right ? 78 : 242 // the crossing street
  const bx = right ? 126 : 74 // the building's left edge
  return (
    <svg className="map" viewBox="0 0 320 190" role="img" aria-label={x.mapAlt(td(place.name), front, cross)}>
      <rect className="map-land" width="320" height="190" />
      <path className="map-road" d={`M0 150H320M${cx} 0V190`} />
      <path className="map-line" d={`M0 150H${cx - 16}M${cx + 16} 150H320M${cx} 0V134M${cx} 166V190`} />
      <rect className="map-park" x={bx} y="10" width="120" height="34" rx="4" />
      <text className="map-t" x={bx + 60} y="32" textAnchor="middle">{x.parking}</text>
      <rect className="map-bldg" x={bx} y="56" width="120" height="66" rx="4" />
      <path className="map-pin" d={`M${bx + 60} 112c-12-14-17-20-17-28a17 17 0 0 1 34 0c0 8-5 14-17 28z`} />
      <circle className="map-dot" cx={bx + 60} cy="84" r="6" />
      <text className="map-t" x={right ? 312 : 8} y="155" textAnchor={right ? 'end' : 'start'}>{front}</text>
      <text className="map-t" transform={`translate(${cx + 5} 66) rotate(-90)`} textAnchor="middle">{cross}</text>
    </svg>
  )
}

/** Address, map and links to map apps for one clinic. */
export function PlaceInfo({ place }: { place: Place }) {
  const { t, td } = useT()
  const x = t.places
  return (
    <div className="place">
      <PlaceMap place={place} />
      <div>
        <address><strong>{td(place.name)}</strong><br />{place.street}<br />{place.city}</address>
        <p className="small">{x.finding[place.finding]}</p>
        <p className="small place-k">{x.directions}</p>
        <ul className="map-links">
          {mapLinks(place).map(m => (
            <li key={m.app}>
              <a className="btn ghost sm" href={m.href} target="_blank" rel="noopener noreferrer">{m.app}<span className="sr">{x.linkMore(td(place.name))}</span></a>
            </li>
          ))}
        </ul>
        <p className="muted small">{x.demo}</p>
      </div>
    </div>
  )
}
