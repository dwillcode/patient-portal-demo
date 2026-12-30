// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { readFileSync } from 'node:fs'
import { $, byText, click, go, mount, signIn, until } from './test-helpers'
import { loadTheme, setTheme, THEME_KEY } from './theme'

const html = () => document.documentElement
const pick = (sel: string, v: string) => act(async () => {
  const s = $().querySelector<HTMLSelectElement>(sel)!
  s.value = v
  s.dispatchEvent(new Event('change', { bubbles: true }))
})
const radio = (v: string) => $().querySelector<HTMLInputElement>(`input[name=theme-choice][value=${v}]`)!
beforeEach(() => setTheme('auto'))

describe('theme', () => {
  it('follows the device until someone chooses', async () => {
    await mount()
    expect($().querySelector<HTMLSelectElement>('.signin-top select[name=theme]')!.value).toBe('auto')
    expect(html().dataset.theme).toBeUndefined()
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })

  it('keeps the choice from the sign-in page through signing in and out, and matches Settings', async () => {
    await mount()
    await pick('.signin-top select[name=theme]', 'dark')
    expect(html().dataset.theme).toBe('dark')
    await signIn('single')
    expect(html().dataset.theme).toBe('dark')
    await go('settings')
    expect(radio('dark').checked).toBe(true)
    await click(radio('light'))
    expect(html().dataset.theme).toBe('light')
    expect($().querySelector<HTMLSelectElement>('.topbar select[name=theme]')!.value).toBe('light')
    await click(byText('button', 'Sign out')); await until(() => !!$().querySelector('.signin'))
    expect(html().dataset.theme).toBe('light')
  })

  it('goes back to auto when settings are reset', async () => {
    await mount()
    await signIn('single')
    await go('settings')
    await click(radio('dark'))
    await click(byText('button', 'Reset to defaults'))
    expect(html().dataset.theme).toBeUndefined()
    expect(radio('auto').checked).toBe(true)
  })

  it('ignores a saved value it doesn\'t know, and follows a change in another tab', () => {
    localStorage.setItem(THEME_KEY, 'purple')
    loadTheme()
    expect(html().dataset.theme).toBeUndefined()
    localStorage.setItem(THEME_KEY, 'dark')
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY })) })
    expect(html().dataset.theme).toBe('dark')
  })

  it('sets the saved theme before the page is drawn, on both pages', () => {
    const boot = readFileSync('public/theme.js', 'utf8')
    for (const [saved, want] of [['dark', 'dark'], ['light', 'light'], ['purple', undefined]] as const) {
      delete html().dataset.theme
      localStorage.setItem(THEME_KEY, saved)
      new Function(boot)()
      expect(html().dataset.theme, saved).toBe(want)
    }
    for (const page of ['index.html', 'admin/index.html']) {
      const s = readFileSync(page, 'utf8')
      expect(s.indexOf('<script src="/theme.js">'), page).toBeGreaterThan(0)
      expect(s.indexOf('<script src="/theme.js">')).toBeLessThan(s.indexOf('</head>'))
    }
  })
})
