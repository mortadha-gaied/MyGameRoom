import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const locales = readdirSync('src/locales')
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.slice(0, -5))
const manifestName = (code: string) =>
  code === 'en' ? 'manifest.webmanifest' : 'manifest-' + code + '.webmanifest'
function metadata(code = 'en') {
  const { home, language } = JSON.parse(readFileSync('src/locales/' + code + '.json', 'utf8'))
  const manifest = {
    lang: code,
    dir: language.direction,
    name: home.title,
    short_name: home.title,
    description: home.description,
    ...JSON.parse(readFileSync('src/services/manifest.json', 'utf8')),
  }
  return { manifest: JSON.stringify(manifest), home }
}
export default defineConfig({
  base: process.env.PAGES_BASE || '/MyGameRoom/',
  plugins: [
    react(),
    {
      name: 'arena-metadata',
      transformIndexHtml(html) {
        const { home } = metadata()
        const escape = (v: string) =>
          v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
        return html
          .replace('__ARENA__', escape(home.title))
          .replace('__DESCRIPTION__', escape(home.description))
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const code = locales.find((lang) => req.url?.split('?')[0].endsWith('/' + manifestName(lang)))
          if (code) {
            res.setHeader('Content-Type', 'application/manifest+json')
            res.end(metadata(code).manifest)
          } else next()
        })
      },
      generateBundle() {
        for (const code of locales)
          this.emitFile({ type: 'asset', fileName: manifestName(code), source: metadata(code).manifest })
      },
    },
    tailwind(),
    {
      name: 'offline-shell',
      apply: 'build',
      closeBundle() {
        const files = readdirSync('dist', { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile() && f.name !== 'sw.js')
          .map((f) =>
            [f.parentPath, f.name]
              .join('/')
              .replaceAll('\\', '/')
              .replace(/^dist\//, '')
          )
        const template = readFileSync('src/services/sw.template', 'utf8')
        const hash = createHash('sha256').update(template)
        for (const file of files) hash.update(readFileSync('dist/' + file))
        writeFileSync(
          'dist/sw.js',
          template
            .replace('__VERSION__', hash.digest('hex').slice(0, 16))
            .replace('__FILES__', JSON.stringify(files))
        )
      },
    },
  ],
})
