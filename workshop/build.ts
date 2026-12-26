import { readFileSync } from 'node:fs'
import { zipSync } from 'fflate'
import type { Plugin } from 'vite'

const files = [
  'README.md',
  'index.html',
  'inbox.json',
  'starter.mjs',
  'reference.mjs',
  'check.mjs',
  'server.mjs',
  'review.mjs',
]

export function workshopZip() {
  const entries = files.map((name) => [name, readFileSync(new URL(name, import.meta.url))])
  return zipSync(Object.fromEntries(entries))
}

export function workshop(): Plugin {
  const fileName = 'mail-workshop.zip'
  return {
    name: 'mail-workshop',
    configureServer(server) {
      server.middlewares.use('/' + fileName, (_req, res) => {
        res.setHeader('Content-Type', 'application/zip')
        res.end(workshopZip())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName, source: workshopZip() })
    },
  }
}
