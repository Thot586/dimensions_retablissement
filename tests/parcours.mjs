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
  const boules = p.locator('.liste button')
  for (const [largeur, hauteur, zoom, numeroter] of [
    [320, 740, 200, true],
    [412, 640, 150, true],
    [430, 640, 150, true],
    [412, 740, 150, true],
    [430, 740, 150, true],
    [430, 800, 150, false],
  ]) {
    await p.evaluate((zoom) => (document.documentElement.style.fontSize = `${zoom}%`), zoom)
    await verifier(p, largeur, hauteur)
    const reperes = p.locator(`.scene .${numeroter ? 'numero-boule' : 'nom-boule'}:visible`)
    await reperes.first().waitFor()
    const places = await reperes.evaluateAll((elements) =>
      elements.map((e) => e.getBoundingClientRect().toJSON()),
    )
    assert.equal(places.length, 4)
    for (const [i, a] of places.entries()) {
      assert(
        !places
          .slice(i + 1)
          .some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
        `Repères à ${largeur} × ${hauteur}, texte à ${zoom} %`,
      )
    }
    assert.deepEqual(
      await boules.locator('.numero-boule:visible').allTextContents(),
      numeroter ? await reperes.allTextContents() : [],
    )
  }
  await p.evaluate(() => document.documentElement.style.removeProperty('font-size'))
  const images = () => p.locator('.scene .fixe').evaluateAll((l) => l.map((i) => i.getAttribute('src')))
  await bouton(p, 'Ajouter un appui').press('Enter')
  assert.equal(await p.locator('.expo .primaire').getAttribute('aria-pressed'), 'false')
  for (let i = 0; i < 4; i++) {
    await boules.nth(i).focus()
    await p.keyboard.press('Enter')
    assert.equal(await boules.nth(i).getAttribute('aria-pressed'), 'true')
    assert.match(await boules.nth(i).innerText(), /Il manque/)
    assert((await images()).includes('public/poses/vide-' + i + '.webp'))
    const exemple = await p.locator('.temoignage p').innerText()
    await bouton(p, 'Ajouter un appui').focus()
    await p.keyboard.press('Space')
    assert((await images()).includes('public/poses/appui.webp'))
    assert((await images()).includes('public/poses/vide-' + i + '.webp'), 'La place vide reste visible')
    assert.match(await p.locator('.legende').innerText(), /plateau droit/)
    assert.notEqual(await p.locator('.temoignage p').innerText(), exemple)
    await boules.nth(i).press('Space')
    assert.equal(await p.locator('.temoignage').count(), 0)
    assert((await images()).includes('public/poses/plateau.webp'))
  }
  await boules.nth(0).click()
  await boules.nth(3).click()
  for (const largeur of [320, 360, 390, 768, 1280]) await verifier(p, largeur, 844)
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
  console.log('13 largeurs, navigation, dialogues, clavier et 8 états en images vérifiés.')
}

async function scene() {
  const p = await demarrer()
  await examiner(p, 'Scène 3D')
  await capture(p, 'entier')
  const repos = async (quand) => {
    // Le mouvement doit finir seul, puis plus aucun dessin pendant 500 ms.
    for (let essai = 0; essai < 20; essai++) {
      const avant = await p.evaluate(() => window.dessins)
      await p.waitForTimeout(500)
      if ((await p.evaluate(() => window.dessins)) === avant) return
    }
    assert.fail('Rendu au repos ' + quand)
  }
  await repos('au départ')
  const boules = p.locator('.liste button')
  // Le centre d'une boule se déduit de la place de son nom.
  const centre = (i) =>
    p.evaluate((i) => {
      const cadre = document.querySelector('canvas').getBoundingClientRect()
      const style = document.querySelectorAll('.etiquettes')[i].style
      return [
        cadre.x + parseFloat(style.getPropertyValue('--x')),
        cadre.y + parseFloat(style.getPropertyValue('--y')),
      ]
    }, i)
  const [xInitial] = await centre(1)
  for (let i = 0; i < 4; i++) {
    await p.mouse.click(...(await centre(i)))
    assert.equal(await boules.nth(i).getAttribute('aria-pressed'), 'true', 'Boule ' + i)
    assert.match(await p.locator('.legende').innerText(), i ? /penche/ : /descend/)
    await repos('boule ' + i)
    if (i === 3) await capture(p, 'manque')
    await bouton(p, 'Ajouter un appui').click()
    assert.match(await p.locator('.legende').innerText(), /plateau droit/)
    await repos('appui ' + i)
    if (i === 3) await capture(p, 'appui')
    await p.mouse.click(...(await centre(i)))
    assert.equal(await boules.nth(i).getAttribute('aria-pressed'), 'false')
    await repos('retour ' + i)
  }
  // Glisser tourne la vue et n'enlève rien.
  const [x, y] = await centre(1)
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + 90, y + 10, { steps: 4 })
  await p.mouse.up()
  assert.equal(await p.locator('.liste [aria-pressed=true]').count(), 0)
  assert.notEqual(Math.round((await centre(1))[0]), Math.round(x))
  await bouton(p, 'Tourner à gauche').click()
  await bouton(p, 'Recentrer la vue').click()
  await p.waitForFunction((x) => {
    const cadre = document.querySelector('canvas').getBoundingClientRect()
    const style = document.querySelectorAll('.etiquettes')[1].style
    return Math.round(cadre.x + parseFloat(style.getPropertyValue('--x'))) === Math.round(x)
  }, xInitial)
  await repos('recentré')
  assert.equal(Math.round((await centre(1))[0]), Math.round(xInitial))
  await boules.nth(3).click()
  await verifier(p, 390, 844)
  await p.mouse.move(0, 0)
  await repos('mobile')
  await capture(p, 'mobile')
  await p.evaluate(() =>
    document
      .querySelector('canvas')
      .getContext('webgl2')
      .getExtension('WEBGL_lose_context')
      .loseContext(),
  )
  await p.waitForSelector('[data-affichage=images]')
  assert.equal(await p.locator('.scene .fixe[src*=vide-3]').count(), 1)
  console.log('3D, boules touchées, appui, rotation, repos et perte de contexte vérifiés.')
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
