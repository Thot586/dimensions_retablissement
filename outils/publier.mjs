import { build, context } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const developper = process.argv.includes('--dev')
mkdirSync('construction', { recursive: true })
// On conserve le GLB source localement. Seule sa version comprimée est distribuée.
if (!existsSync('public/temple.glb') || process.argv.includes('--blender')) {
  execFileSync(
    'blender',
    ['-b', '--factory-startup', '-t', '6', '--python-exit-code', '1', '--python', 'atelier/modele.py'],
    { stdio: 'inherit' },
  )
}
execFileSync(
  process.execPath,
  [
    'node_modules/gltfpack/cli.js',
    '-i',
    'public/temple.glb',
    '-o',
    'construction/temple.glb',
    '-kn',
    '-km',
    '-cc',
  ],
  { stdio: 'inherit' },
)
const options = {
  entryPoints: { guide: 'src/index.tsx', volume: 'src/volume.ts' },
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: !developper,
  charset: 'utf8',
  define: { 'process.env.NODE_ENV': JSON.stringify(developper ? 'development' : 'production') },
  loader: { '.glb': 'binary', '.wasm': 'binary' },
  external: ['../public/*woff2'],
  outdir: 'site',
  legalComments: 'eof',
  logLevel: 'info',
}
if (developper) {
  const session = await context(options)
  await session.watch()
  const { port } = await session.serve({ servedir: '.', host: '127.0.0.1' })
  console.log('http://127.0.0.1:' + port)
} else {
  await build(options)
  for (const [nom, max] of [
    ['guide.js', 90000],
    ['volume.js', 385000],
    ['guide.css', 10000],
  ]) {
    const poids = gzipSync(readFileSync('site/' + nom), { level: 9 }).length
    console.log(nom, poids, 'octets gzip')
    if (poids > max) throw Error('Budget dépassé pour ' + nom)
  }
  const licences = ['react', 'react-dom', 'scheduler', 'three'].map(
    (nom) => nom + '\n' + readFileSync('node_modules/' + nom + '/LICENSE', 'utf8'),
  )
  const mit = readFileSync('node_modules/three/LICENSE', 'utf8').split('Permission is hereby granted')[1]
  if (!mit) throw Error('Vérifier la licence MIT')
  licences.push(
    'MeshoptDecoder\nCopyright (C) 2016-2024, by Arseny Kapoulkine\n\nPermission is hereby granted' +
      mit,
  )
  writeFileSync('site/LICENCES.txt', licences.join('\n\n'))
}
