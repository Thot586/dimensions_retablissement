import { lancer, url } from '../tests/navigateur.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'

// Les planches sans WebGL sortent du même moteur et des mêmes poses que la scène.
const navigateur = await lancer()
try {
  const page = await navigateur.newPage({ viewport: { width: 900, height: 630 } })
  await page.goto(url.replace('index.html', 'public/marque.svg'))
  await page.goto('about:blank')
  await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>')
  await page.addScriptTag({ path: 'site/volume.js' })
  await page.evaluate(async () => {
    window.vue = await window.installerVolume(document.querySelector('canvas'), {
      secours: () => {
        throw Error('Contexte perdu')
      },
    })
  })
  mkdirSync('public/poses', { recursive: true })
  for (const [nom, choix, appui, instant] of [
    ['depart', 0, false, 0],
    ['chute', 0, false, 1],
    ...[0, 1, 2, 3].flatMap((i) => [
      ['cascade-' + i, i, false, 0.34],
      ['appui-' + i, i, true, 1],
    ]),
    ['renfort', 0, true, 0.265],
  ]) {
    const image = await page.evaluate(
      async (etat) => {
        await new Promise(requestAnimationFrame)
        window.vue.afficher(etat)
        return new Promise((res) =>
          requestAnimationFrame(() =>
            res(document.querySelector('canvas').toDataURL('image/webp', 0.86)),
          ),
        )
      },
      { choix, appui, instant },
    )
    if (!image.startsWith('data:image/webp')) throw Error('Conversion WebP indisponible')
    writeFileSync('public/poses/' + nom + '.webp', Buffer.from(image.split(',')[1], 'base64'))
  }
} finally {
  await navigateur.close()
}
