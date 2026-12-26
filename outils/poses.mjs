import { lancer, url } from '../tests/navigateur.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'

// Les images sans WebGL sortent du même moteur que la scène : le plateau avec ou sans appui,
// puis chaque boule présente ou absente. La page les empile.
const navigateur = await lancer()
try {
  const page = await navigateur.newPage({ viewport: { width: 900, height: 720 } })
  await page.goto(url.replace('index.html', 'public/marque.svg'))
  await page.goto('about:blank')
  await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>')
  await page.addScriptTag({ path: 'site/volume.js' })
  const places = await page.evaluate(async () => {
    const places = []
    window.vue = await window.installerVolume(document.querySelector('canvas'), {
      reperer: (i, x, y, r) => {
        places[i] = [x / 9, y / 7.2, r / 9].map((n) => Math.round(n * 100) / 100)
      },
      secours: () => {
        throw Error('Contexte perdu')
      },
    })
    window.vue.isoler(-1, 0, false)
    return places
  })
  console.log('Places des noms dans style.css, en % : x, y, rayon', JSON.stringify(places))
  mkdirSync('public/poses', { recursive: true })
  const images = [
    ['plateau', -1, 0, false],
    ['appui', -1, 0, true],
    ...[0, 1, 2, 3].flatMap((i) => [
      ['boule-' + i, i, 0, false],
      ['vide-' + i, i, 15, false],
    ]),
  ]
  for (const [nom, ...etat] of images) {
    const image = await page.evaluate((etat) => {
      window.vue.isoler(...etat)
      return document.querySelector('canvas').toDataURL('image/webp', 0.88)
    }, etat)
    if (!image.startsWith('data:image/webp')) throw Error('Conversion WebP indisponible')
    writeFileSync('public/poses/' + nom + '.webp', Buffer.from(image.split(',')[1], 'base64'))
  }
} finally {
  await navigateur.close()
}
