import { Terms } from './Terms'

/** One answer in a group, with a hint that's read with it. */
export function Radio({ name, value, checked, label, hint, onChange }: { name: string; value: string; checked: boolean; label: string; hint?: string; onChange: () => void }) {
  return (
    <div className="choice">
      <label><input type="radio" name={name} value={value} checked={checked} aria-describedby={hint ? `${name}-${value}` : undefined} onChange={onChange} /><span>{label}</span></label>
      {hint && <p id={`${name}-${value}`} className="muted small"><Terms text={hint} /></p>}
    </div>
  )
}
