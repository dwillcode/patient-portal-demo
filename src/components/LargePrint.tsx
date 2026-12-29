import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { usePortal } from '../store'

/** Prints this page at 18 point or larger. Starts on for someone whose saved needs include large print. */
export function LargePrint() {
  const { savedNeeds, canSee } = usePortal()
  const { t } = useT()
  const [on, setOn] = useState(() => canSee('appointments') && !!savedNeeds.largePrint)
  useEffect(() => {
    const root = document.documentElement.classList
    root.toggle('print-large', on)
    return () => root.remove('print-large')
  }, [on])
  return <label className="checkline no-print"><input type="checkbox" name="large-print" checked={on} onChange={e => setOn(e.target.checked)} /><span>{t.take.large}</span></label>
}
