import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// Label stacked table cells with their column header for phone layouts.
const labeller = new MutationObserver(() => {
  for (const c of document.querySelectorAll<HTMLTableCellElement>('.stack td:not([data-l])')) {
    let i = 0, p: Element | null = c
    while ((p = p.previousElementSibling)) i += (p as HTMLTableCellElement).colSpan
    c.dataset.l = c.closest('table')?.rows[0]?.cells[i]?.textContent ?? ''
  }
})
labeller.observe(document, { childList: true, subtree: true })

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
