import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { lancer, url } from './navigateur.mjs'
import { resolve } from 'node:path'

const navigateur = await lancer()
const erreurs = []
const cible = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
const chemin = 'test-results/'
mkdirSync(chemin, { recursive: true })
const bouton = (p, name) => p.getByRole('button', { name, exact: true })
async function examiner(p, nom) {
  const problemes = await p.evaluate(async () => {
    const rapport = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return rapport.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])
  })
  if (problemes.length) erreurs.push([nom, problemes])
}
async function verifier(p, largeur, hauteur) {
  await p.setViewportSize({ width: largeur, height: hauteur })
  await p.evaluate(() => document.fonts.ready)
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Débordement à ' + largeur,
  )
}
async function capture(p, nom) {
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
  await p.screenshot({ path: chemin + nom + '.png', fullPage: true })
}
async function demarrer(images = false) {
  const p = await navigateur.newPage({
    viewport: { width: 1280, height: 840 },
    reducedMotion: images ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(45000)
  p.on('pageerror', (e) => erreurs.push(e.message))
  // Une origine de même domaine permet aussi à axe de lire les styles.
  const racine = 'https://exemple.invalid/dimensions_retablissement/'
  await p.route('**/*', (r) => {
    const adresse = r.request().url()
    const fichier = adresse.slice(racine.length)
    if (!adresse.startsWith(racine) || !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(fichier)) {
      erreurs.push(adresse)
      return r.abort()
    }
    return r.fulfill({ path: resolve(fichier) })
  })
  p.on('requestfailed', (r) => erreurs.push('Fichier absent ' + r.url() + ' ' + r.failure()?.errorText))
  if (images)
    await p.addInitScript(() => {
      window.WebGL2RenderingContext = undefined
    })
  else
    await p.addInitScript(() => {
      window.dessins = 0
      const proto = WebGL2RenderingContext.prototype
      const original = proto.drawElements
      proto.drawElements = function (...args) {
        window.dessins++
        return original.apply(this, args)
      }
    })
  await p.goto(racine + 'index.html')
  await p.waitForSelector('[data-affichage=' + (images ? 'images' : 'volume') + ']')
  await p.addScriptTag({ path: cible })
  return p
}
async function textes() {
  const horsLigne = await navigateur.newPage()
  await horsLigne.addInitScript(() => {
    window.WebGL2RenderingContext = undefined
  })
  await horsLigne.goto(url)
  await horsLigne.waitForSelector('[data-affichage=images]')
  assert.equal(
    await horsLigne.evaluate(() => getComputedStyle(document.querySelector('main')).display),
    'grid',
  )
  assert(
    await horsLigne.evaluate(() =>
      document
        .querySelector('.fixe')
        .decode()
        .then(() => true),
    ),
  )
  await horsLigne.close()
  const p = await demarrer(true)
  for (const largeur of [320, 360, 375, 390, 430, 560, 640, 768, 930, 941, 1024, 1280, 1440])
    await verifier(p, largeur, 844)
  for (let i = 0; i < 4; i++) {
    await p.locator('.liste button').nth(i).focus()
    await p.keyboard.press('Enter')
    assert.equal(await p.locator('.liste button').nth(i).getAttribute('aria-pressed'), 'true')
    await bouton(p, 'Voir l’effet').focus()
    await p.keyboard.press('Space')
    assert.match(await p.locator('.legende').innerText(), /toit tombe/)
    assert.match(await p.locator('.fixe').getAttribute('src'), /chute/)
    await bouton(p, 'Avec un appui').click()
    assert.match(await p.locator('.fixe').getAttribute('src'), new RegExp('appui-' + i))
    assert.match(await p.locator('.legende').innerText(), /en place/)
    await p.getByRole('slider').press('Home')
    await p.getByRole('slider').press('ArrowRight')
    assert.equal(await p.getByRole('slider').inputValue(), '50')
    await bouton(p, 'En cascade').click()
    assert.equal(await p.getByRole('slider').inputValue(), '50')
    await bouton(p, 'Remettre les piliers debout').click()
  }
  await verifier(p, 390, 844)
  await examiner(p, 'Mobile sans 3D')
  await bouton(p, 'Le modèle').click()
  await examiner(p, 'Modèle')
  await p.getByRole('dialog').getByText('Sources et crédits').click()
  assert.equal(await p.locator('.references a').count(), 6)
  await examiner(p, 'Sources')
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Le modèle')
  await bouton(p, 'Agrandir la maquette').click()
  await p.keyboard.press('Escape')
  assert(await bouton(p, 'Agrandir la maquette').isVisible())
  await p.pdf({ path: chemin + 'fiche.pdf', preferCSSPageSize: true, printBackground: true })
  await p.close()
  console.log('13 largeurs, navigation, dialogues, clavier et 8 scénarios en images vérifiés.')
}

async function scene() {
  const p = await demarrer()
  const attendre = () => p.waitForFunction(() => document.querySelector('.badge').style.transform !== '')
  await attendre()
  await capture(p, 'debout')
  await examiner(p, 'Scène 3D')
  const avant = await p.evaluate(() => window.dessins)
  await p.waitForTimeout(500)
  assert.equal(await p.evaluate(() => window.dessins), avant, 'Rendu au repos')
  console.log('Aucun dessin 3D en 500 ms au repos.')
  const medaille = p.locator('.badge')
  const centre = await medaille.boundingBox()
  const x = centre.x + centre.width / 2,
    y = centre.y + centre.height / 2
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x, y + 60)
  await p.waitForFunction(() => Number(document.querySelector('input').value) > 0)
  await p.mouse.up()
  await p.getByRole('button', { name: 'Rejouer', exact: true }).waitFor()
  await capture(p, 'cascade')
  await bouton(p, 'Avec un appui').click()
  assert.equal(await p.getByRole('slider').inputValue(), '1000')
  await capture(p, 'soutien')
  // Un geste de retour à mi-course doit laisser la maquette à cet endroit.
  const bas = await medaille.boundingBox()
  await p.mouse.move(bas.x + bas.width / 2, bas.y + bas.height / 2)
  await p.mouse.down()
  await p.mouse.move(bas.x + bas.width / 2, bas.y - 70)
  await p.mouse.up()
  await p.getByRole('button', { name: 'Reprendre', exact: true }).waitFor()
  const arret = await p.getByRole('slider').inputValue()
  await p.waitForTimeout(300)
  assert.equal(await p.getByRole('slider').inputValue(), arret)
  await bouton(p, 'Tourner à gauche').click()
  await bouton(p, 'Recentrer la vue').click()
  await p.emulateMedia({ reducedMotion: 'reduce' })
  for (let i = 0; i < 4; i++) {
    await p.locator('.liste button').nth(i).click()
    await bouton(p, 'Remettre les piliers debout').click()
    for (const action of ['En cascade', 'Avec un appui']) {
      await bouton(p, action).click()
      await bouton(p, 'Voir l’effet').click()
      assert.equal(await p.getByRole('slider').inputValue(), '1000')
      await bouton(p, 'Au départ').click()
    }
  }
  await bouton(p, 'En cascade').click()
  await verifier(p, 390, 844)
  await p.mouse.move(0, 0)
  await capture(p, 'mobile')
  await p.evaluate(() =>
    document
      .querySelector('canvas')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context')
      .loseContext(),
  )
  await p.waitForSelector('[data-affichage=images]')
  await bouton(p, 'Voir l’effet').click()
  assert.match(await p.locator('.legende').innerText(), /toit tombe/)
  console.log(
    '3D, glisser, lecture, 8 combinaisons en mouvement réduit, repos et perte de contexte vérifiés.',
  )
  await p.close()
}
try {
  if (!process.argv.includes('--volume')) await textes()
  if (!process.argv.includes('--images')) await scene()
  console.log(JSON.stringify(erreurs))
  assert.equal(erreurs.length, 0)
} finally {
  await navigateur.close()
}
