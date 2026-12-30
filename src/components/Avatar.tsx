import { photos, sprite, cropOf, type Photo } from '../data/photos'
import { records } from '../data/households'
import { fmtDate } from '../lib'
import { useT } from '../i18n'

/** One face from a photo sprite. Without a label it's decorative and hidden from screen readers. */
export function Face({ photo, sheet = sprite, size, label }: { photo: Omit<Photo, 'takenOn'>; sheet?: typeof sprite; size: number; label?: string }) {
  const { x, y, stripWidth, side } = cropOf(photo, sheet)
  const k = size / side
  const w = stripWidth * k
  const fade = `${sheet.feather * 100}%`
  const mask = `linear-gradient(to right, transparent, #000 ${fade}, #000 calc(100% - ${fade}), transparent)`
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
  return (
    <span className="avatar" style={{ width: size, height: size, backgroundColor: sheet.background }} data-cell={photo.cell} {...a11y}>
      <span
        className="avatar-face"
        style={{
          width: w, left: (size - w) / 2,
          backgroundImage: `url(${import.meta.env.BASE_URL}faces/${sheet.file})`,
          backgroundSize: `${sheet.width * k}px ${sheet.height * k}px`,
          backgroundPosition: `${-x * k}px ${-y * k}px`,
          WebkitMaskImage: mask, maskImage: mask,
        }}
      />
    </span>
  )
}

/**
 * A record's profile photo, shown as one cell of the photo sprite (see
 * src/data/photos.ts). Next to the person's name it's decorative and hidden
 * from screen readers, since the name already says who it is. On its own it's
 * an image with a text alternative naming the person and the visit.
 */
export function Avatar({ recordId, size = 40, decorative = false }: { recordId: string; size?: number; decorative?: boolean }) {
  const p = photos[recordId]
  const { t } = useT()
  const name = records[recordId]?.patient.name ?? 'Patient'
  // No photo yet: initials, as on a paper chart.
  if (!p) return <span className="avatar initials" style={{ width: size, height: size, fontSize: size * 0.38 }} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': t.record.noPhotoAlt(name) })}>{name.split(' ').map(w => w[0]).join('')}</span>
  return <Face photo={p} size={size} label={decorative ? undefined : t.record.photoAlt(name, fmtDate(p.takenOn))} />
}
