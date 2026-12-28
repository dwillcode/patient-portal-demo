/**
 * Read-only: the settings the portal is using. The portal never writes
 * settings; only src/admin/ does. Anything damaged, or from a version this
 * code doesn't know, falls back to the defaults so the portal still opens.
 */
import { useSyncExternalStore } from 'react'
import { DEFAULT_CONFIG, parseConfig, type PortalConfig } from './schema'

export const PUBLISHED_KEY = 'ppd.config.published'
export const DRAFT_KEY = 'ppd.config.draft'

/** `?preview=1` shows the admin app's draft, in the browser that holds it. */
export const isPreview = () => { try { return new URLSearchParams(location.search).get('preview') === '1' } catch { return false } }

const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const json = (raw: string | null): unknown => { try { return raw ? JSON.parse(raw) : null } catch { return null } }

export function publishedConfig(): PortalConfig { return parseConfig(json(read(PUBLISHED_KEY))) ?? DEFAULT_CONFIG }
const draftConfig = () => parseConfig((json(read(DRAFT_KEY)) as { config?: unknown } | null)?.config)

let seen: string | undefined
let current: PortalConfig = DEFAULT_CONFIG
/** The settings in use now. The same object comes back until something changes. */
export function getConfig(): PortalConfig {
  const preview = isPreview()
  const mark = `${preview}|${read(PUBLISHED_KEY)}|${preview ? read(DRAFT_KEY) : ''}`
  if (mark !== seen) { seen = mark; current = (preview && draftConfig()) || publishedConfig() }
  return current
}

/** Other tabs announce a change with a storage event. */
export function onStorage(fn: () => void) {
  window.addEventListener('storage', fn)
  return () => window.removeEventListener('storage', fn)
}
export const useConfig = () => useSyncExternalStore(onStorage, getConfig)
