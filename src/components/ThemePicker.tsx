import { setTheme, THEMES, useTheme, type Theme } from '../theme'

/** Light, dark or auto. The words come from the caller, so the admin app doesn't load the portal's. */
export function ThemePicker({ label, names }: { label: string; names: Record<Theme, string> }) {
  const theme = useTheme()
  return (
    <label className="theme-pick">
      <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" /></svg>
      <span className="sr">{label}</span>
      <select name="theme" value={theme} onChange={e => setTheme(e.target.value as Theme)}>
        {THEMES.map(k => <option key={k} value={k}>{names[k]}</option>)}
      </select>
    </label>
  )
}
