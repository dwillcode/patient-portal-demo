import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import type { Section } from '../data/households'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { cx } from '../lib'
import { GROUPS, searchMenu, type Group } from '../menu'
import { usePortal } from '../store'

export interface MenuPage { id: Section; icon: string }

/** The sidebar's links, in named groups, with a search over pages and common tasks. */
export function Menu({ pages, route, unread, open, collapsed, onExpand }: { pages: MenuPage[]; route: string; unread: number; open: boolean; collapsed: boolean; onExpand: () => void }) {
  const { canSee, access } = usePortal()
  const { t } = useT()
  const { features, practice } = useConfig()
  const x = t.menu
  const [query, setQuery] = useState('')
  const box = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const uid = useId()
  useEffect(() => { setQuery('') }, [collapsed, open])

  const typed = query.trim()
  const found = searchMenu(typed, pages.map(p => p.id), { t, access, features, canSee })
  const submit = (e: FormEvent) => { e.preventDefault(); list.current?.querySelector('a')?.focus() }
  const picked = (href: string) => {
    setQuery('')
    // Already there: nothing will load and take focus, so send it to the page title.
    if (href === location.hash) document.getElementById('page-title')?.focus()
  }

  const item = (p: MenuPage) => (
    <li key={p.id}>
      <a href={`#${p.id}`} className={cx('nav-item', route === p.id && 'on')} aria-current={route === p.id ? 'page' : undefined} title={collapsed ? t.routes[p.id] : undefined}>
        <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d={p.icon} /></svg> <span className="nav-label">{t.routes[p.id]}</span>
        {p.id === 'messages' && unread > 0 && <span className="count"><span aria-hidden="true">{unread}</span><span className="sr">{t.shell.unread(unread)}</span></span>}
      </a>
    </li>
  )
  const shown = pages.filter(p => canSee(p.id))
  return (
    <nav aria-label={t.shell.navLabel} className={cx('nav', open && 'open')} id="portal-nav">
      <form role="search" aria-label={x.search} className="nav-search" onSubmit={submit}>
        <label htmlFor={`${uid}-q`}>{x.search}</label>
        <input ref={box} id={`${uid}-q`} type="search" autoComplete="off" maxLength={60} value={query} aria-describedby={`${uid}-n`}
          onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') } }} />
        <p id={`${uid}-n`} role="status" className="nav-count">{typed && (found.length ? x.count(found.length) : x.none(practice.phone))}</p>
      </form>
      <button type="button" className="nav-item nav-find" title={x.search} onClick={() => { onExpand(); setTimeout(() => box.current?.focus(), 0) }}>
        <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21" /></svg><span className="nav-label">{x.search}</span>
      </button>
      {typed ? found.length > 0 && (
        <ul ref={list} role="list" className="nav-found" aria-label={x.results}>
          {found.map(f => <li key={f.href}><a className="nav-item" href={f.href} onClick={() => picked(f.href)}><span>{f.label}{f.page && <span className="nav-in">{x.on(f.page)}</span>}</span></a></li>)}
        </ul>
      ) : (
        <>
          <ul role="list">{shown.filter(p => p.id === 'home').map(item)}</ul>
          {(Object.keys(GROUPS) as Group[]).map(g => {
            const items = shown.filter(p => (GROUPS[g] as readonly Section[]).includes(p.id))
            return items.length > 0 && <div key={g} className="nav-group"><p id={`${uid}-${g}`} className="nav-h">{x.groups[g]}</p><ul role="list" aria-labelledby={`${uid}-${g}`}>{items.map(item)}</ul></div>
          })}
        </>
      )}
    </nav>
  )
}
