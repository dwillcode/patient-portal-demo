import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Hosts like GitHub Pages can't send response headers, so for those builds
 * (CSP_META=1) the Content Security Policy goes into a <meta> tag instead.
 * frame-ancestors can't be set this way; hosts that send headers use
 * public/_headers or vercel.json.
 */
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com", "img-src 'self' data:", "connect-src 'self'",
  "base-uri 'none'", "form-action 'self'", "object-src 'none'",
].join('; ')

const cspMeta = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: html =>
    process.env.CSP_META === '1'
      ? html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`)
      : html,
})

// base './' so the build runs from any static host or sub-path.
export default defineConfig({
  base: './',
  plugins: [react(), cspMeta()],
  // Two pages: the patient portal and the admin app. bundles.test.ts checks neither carries the other's code.
  build: { sourcemap: false, target: 'es2022', rollupOptions: { input: { portal: 'index.html', admin: 'admin/index.html' } } },
  test: { environment: 'node' },
} as any)
