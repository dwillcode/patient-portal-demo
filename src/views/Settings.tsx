import { setTheme, THEMES, useTheme } from '../theme'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Card, PageHead } from '../components/ui'
import { LanguagePicker } from '../components/LanguagePicker'
import { defaultPrefs, LINE_SPACES, TEXT_SCALES, TIMEOUTS, type Prefs } from '../prefs'

/** Language, display and session settings. Each change applies at once and is saved for this account. */
export function Settings() {
  const { prefs, setPref, resetPrefs, toast, log } = usePortal()
  const { t, lang } = useT()
  const { features } = useConfig()
  const x = t.settings
  const theme = useTheme()
  const toggle = (k: 'contrast' | 'reduceMotion' | 'bigTargets' | 'easyRead' | 'wideLetters' | 'narrow', label: string, hint: string) => (
    <div className="setting">
      <label className="switch">
        <input type="checkbox" role="switch" name={k} checked={prefs[k]} aria-describedby={`${k}-hint`} onChange={e => setPref(k, e.target.checked)} />
        <span>{label}</span>
      </label>
      <p id={`${k}-hint`} className="muted small">{hint}</p>
    </div>
  )
  return (
    <>
      <PageHead title={x.title} lead={x.lead} />
      <div className="grid2">
        {(features.spanish || lang !== 'en') && <Card title={x.language}>
          <LanguagePicker className="wide" onChange={() => { log('LANGUAGE_CHANGED', 'settings') }} />
          <p className="muted small">{x.languageHint}</p>
        </Card>}
        <Card title={x.session}>
          <label>{x.timeout}
            <select name="timeout" value={prefs.timeoutMin} aria-describedby="timeout-hint" onChange={e => setPref('timeoutMin', Number(e.target.value) as Prefs['timeoutMin'])}>
              {TIMEOUTS.map(n => <option key={n} value={n}>{x.minutes(n)}</option>)}
            </select>
          </label>
          <p id="timeout-hint" className="muted small">{x.timeoutHint}</p>
        </Card>
      </div>
      <Card title={x.display} stop="settings">
        <fieldset className="setting">
          <legend>{x.theme}</legend>
          <div className="seg">
            {THEMES.map(k => (
              <label key={k} className="seg-opt"><input type="radio" name="theme-choice" value={k} checked={theme === k} onChange={() => setTheme(k)} /><span>{x.themes[k]}</span></label>
            ))}
          </div>
          <p className="muted small">{x.themeHint}</p>
        </fieldset>
        <fieldset className="setting">
          <legend>{x.textSize}</legend>
          <div className="seg">
            {TEXT_SCALES.map(s => (
              <label key={s} className="seg-opt"><input type="radio" name="text-size" value={s} checked={prefs.textScale === s} onChange={() => setPref('textScale', s)} /><span>{Math.round(s * 100)}%</span></label>
            ))}
          </div>
          <p className="muted small">{x.textSizeHint}</p>
        </fieldset>
        <fieldset className="setting">
          <legend>{x.lines}</legend>
          <div className="seg">
            {LINE_SPACES.map(k => (
              <label key={k} className="seg-opt"><input type="radio" name="line-space" value={k} checked={prefs.lines === k} onChange={() => setPref('lines', k)} /><span>{x.linesOpts[k]}</span></label>
            ))}
          </div>
          <p className="muted small">{x.linesHint}</p>
        </fieldset>
        {toggle('wideLetters', x.letters, x.lettersHint)}
        {toggle('narrow', x.narrow, x.narrowHint)}
        {toggle('contrast', x.contrast, x.contrastHint)}
        {toggle('reduceMotion', x.motion, x.motionHint)}
        {toggle('bigTargets', x.targets, x.targetsHint)}
        {toggle('easyRead', x.easyRead, x.easyReadHint)}
        <button type="button" className="btn ghost" onClick={() => { resetPrefs(defaultPrefs()); setTheme('auto'); toast(x.saved) }}>{x.reset}</button>
      </Card>
    </>
  )
}
