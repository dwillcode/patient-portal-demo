import { useEffect, useId, useRef } from 'react'
import { goToField } from '../formFocus'

export type FormError = [field: string, text: string]

/**
 * What's wrong with a form, as links: each goes to its field, by name. The box
 * takes focus each time someone tries to send the form, so it's seen and read.
 * The address is this page's own, because the part after # is what picks the page.
 */
export function ErrorLinks({ title, errors, attempt }: { title: string; errors: FormError[]; /** Goes up with each try. */ attempt: number }) {
  const box = useRef<HTMLDivElement>(null), id = useId()
  useEffect(() => { if (attempt) box.current?.focus() }, [attempt])
  if (!errors.length) return null
  return (
    <div className="error-box" ref={box} tabIndex={-1} role="group" aria-labelledby={id}>
      <strong id={id}>{title}</strong>
      <ul>{errors.map(([field, text]) => <li key={field + text}><a href={location.hash || '#'} onClick={e => { e.preventDefault(); goToField(e.currentTarget.closest('form'), field) }}>{text}</a></li>)}</ul>
    </div>
  )
}

/** The same error beside its field, which points to it with aria-describedby. */
export const FieldError = ({ field, text }: { field: string; text?: string }) => text ? <p id={`${field}-error`} className="error field-error">{text}</p> : null
