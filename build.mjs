import { build } from 'esbuild'
await Promise.all([
  build({
    entryPoints: [
      'app/question-bank.ts',
      'app/training.ts',
      'app/lesson-assets.ts',
    ],
    platform: 'node',
    bundle: true,
    format: 'esm',
    outdir: 'build/test-lib',
    outExtension: { '.js': '.mjs' },
  }),
  build({
    entryPoints: ['client.tsx'],
    outfile: 'build/client.js',
    bundle: true,
    jsx: 'automatic',
    format: 'esm',
    minify: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/*.webp', '/*.svg', '/*.png', '/*.woff2'],
    legalComments: 'linked',
    logLevel: 'info',
  }),
  build({
    entryPoints: ['lib/hq.ts'],
    outfile: 'build/hq.mjs',
    bundle: true,
    platform: 'node',
    target: 'node24',
    format: 'esm',
    logLevel: 'info',
  }),
])

import { gzipSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
for (const file of ['build/client.js', 'build/client.css']) {
  writeFileSync(file + '.gz', gzipSync(readFileSync(file), { level: 9 }))
}
