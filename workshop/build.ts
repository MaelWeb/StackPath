import { readFileSync } from 'node:fs'
import { zipSync } from 'fflate'
import type { Plugin } from 'vite'

function exercise(folder: string, ...extras: string[]) {
  return [
    'harness.mjs',
    ...['README.md', 'starter.mjs', 'solution.mjs', 'check.mjs', ...extras].map(
      (name) => folder + '/' + name,
    ),
  ]
}
const archives = {
  'release-workshop.zip': [
    'policy/data.mjs',
    'policy/solution.mjs',
    ...exercise('release', 'fixtures.mjs', 'demo.mjs'),
  ],
  'agent-workshop.zip': exercise('agent', 'store.mjs', 'server.mjs', 'index.html'),
  'policy-workshop.zip': exercise('policy', 'data.mjs', 'demo.mjs'),
  'drafts-workshop.zip': ['inbox.json', ...exercise('drafts', 'server.mjs', 'index.html')],
  'mail-workshop.zip': [
    'README.md',
    'index.html',
    'inbox.json',
    'starter.mjs',
    'reference.mjs',
    'check.mjs',
    'server.mjs',
    'review.mjs',
  ],
  'tickets-workshop.zip': [
    'inbox.json',
    'reference.mjs',
    'tickets/README.md',
    'tickets/package.json',
    'tickets/package-lock.json',
    'tickets/database.mjs',
    'tickets/starter.mjs',
    'tickets/solution.mjs',
    'tickets/demo.mjs',
    'tickets/check.mjs',
  ],
} as const

export function workshopZip(name: keyof typeof archives = 'mail-workshop.zip') {
  const entries = archives[name].map((path) => [path, readFileSync(new URL(path, import.meta.url))])
  return zipSync(Object.fromEntries(entries))
}

export function workshop(): Plugin {
  const names = Object.keys(archives) as Array<keyof typeof archives>
  return {
    name: 'mail-workshop',
    configureServer(server) {
      for (const fileName of names) {
        server.middlewares.use('/' + fileName, (_req, res) => {
          res.setHeader('Content-Type', 'application/zip')
          res.end(workshopZip(fileName))
        })
      }
    },
    generateBundle() {
      for (const fileName of names)
        this.emitFile({ type: 'asset', fileName, source: workshopZip(fileName) })
    },
  }
}
