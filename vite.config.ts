import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

export default defineConfig({
  base: process.env.PAGES_BASE || '/MyGameRoom/',
  plugins: [
    react(),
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
