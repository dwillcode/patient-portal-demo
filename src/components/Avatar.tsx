import { photos, sprite, cropOf } from '../data/photos'
import { records } from '../data/households'
import { fmtDate } from '../lib'

/**
 * A record's profile photo, shown as one cell of the photo sprite (see
 * src/data/photos.ts). Next to the person's name it's decorative and hidden
 * from screen readers, since the name already says who it is. On its own it's
 * an image with a text alternative naming the person and the visit.
 */
export function Avatar({ recordId, size = 40, decorative = false }: { recordId: string; size?: number; decorative?: boolean }) {
  const p = photos[recordId]
  const name = records[recordId]?.patient.name ?? 'Patient'
  const box = { width: size, height: size }
  if (!p) return <span className="avatar" style={box} aria-hidden="true" />
  const { x, y, stripWidth, side } = cropOf(p)
  const k = size / side
  const w = stripWidth * k
  const fade = `${sprite.feather * 100}%`
  const mask = `linear-gradient(to right, transparent, #000 ${fade}, #000 calc(100% - ${fade}), transparent)`
  const face = (
    <span
      className="avatar-face"
      style={{
        width: w, left: (size - w) / 2,
        backgroundImage: `url(${import.meta.env.BASE_URL}faces/${sprite.file})`,
        backgroundSize: `${sprite.width * k}px ${sprite.height * k}px`,
        backgroundPosition: `${-x * k}px ${-y * k}px`,
        WebkitMaskImage: mask, maskImage: mask,
      }}
    />
  )
  const outer = { ...box, backgroundColor: sprite.background }
  if (decorative) return <span className="avatar" style={outer} aria-hidden="true" data-cell={p.cell}>{face}</span>
  const label = `Photo of ${name}, taken at the new-patient visit on ${fmtDate(p.takenOn)}. AI-generated picture of a fictional person.`
  return <span className="avatar" style={outer} role="img" aria-label={label} data-cell={p.cell}>{face}</span>
}
