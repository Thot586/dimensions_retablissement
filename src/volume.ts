import {
  NeutralToneMapping,
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PCFSoftShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import temple from '../construction/temple.glb'
import mouvement from '../public/mouvement.wasm'
import type { Commandes, Etat, Vue } from './contrat'

type Mecanique = {
  angle(i: number, choix: number, appui: number, t: number): number
  hauteur(choix: number, appui: number, t: number): number
  pente(choix: number, appui: number, t: number): number
  renfort(appui: number, t: number): number
}

// L'ombre de contact est fixe. Elle évite un second rendu du sol à chaque geste.
function ombreAuSol() {
  const toile = document.createElement('canvas')
  toile.width = 512
  toile.height = 384
  const pinceau = toile.getContext('2d')!
  for (const [flou, opacite, dx, dy] of [
    [24, 0.3, 8, 2],
    [9, 0.38, 1, 1],
    [3, 0.38, 0, 0],
  ]) {
    pinceau.shadowBlur = flou
    pinceau.shadowColor = 'rgba(57,42,19,' + opacite + ')'
    pinceau.shadowOffsetX = 600 + dx
    pinceau.shadowOffsetY = dy
    pinceau.fillRect(91 - 600, 96, 330, 192)
  }
  const mat = new MeshBasicMaterial({
    map: new CanvasTexture(toile),
    transparent: true,
    depthWrite: false,
  })
  const plan = new Mesh(new PlaneGeometry(10.24, 7.68), mat)
  plan.rotation.x = -Math.PI / 2
  plan.position.set(0, -0.653, 0.965)
  return plan
}

function installerLumiere(scene: Scene, rendu: WebGLRenderer) {
  // Un seul calcul des reflets du studio. Le décor ne se dessine jamais à l'écran.
  const atelier = new RoomEnvironment()
  const filtre = new PMREMGenerator(rendu)
  const reflets = filtre.fromScene(atelier, 0.03, 0.1, 100, { size: 64 })
  scene.environment = reflets.texture
  scene.environmentIntensity = 0.94
  atelier.dispose()
  filtre.dispose()
  const fenetre = new DirectionalLight(0xfff0da, 2.05)
  fenetre.position.set(-4, 8, 5)
  fenetre.castShadow = true
  Object.assign(fenetre.shadow.camera, {
    left: -4.8,
    right: 4.8,
    top: 4.8,
    bottom: -4.8,
    near: 1,
    far: 20,
  })
  fenetre.shadow.camera.updateProjectionMatrix()
  fenetre.shadow.mapSize.set(1024, 1024)
  fenetre.shadow.bias = -0.0002
  fenetre.shadow.normalBias = 0.012
  const bord = new DirectionalLight(0xfff1d8, 0.95)
  bord.position.set(2, 5, -4)
  scene.add(fenetre, bord, new HemisphereLight(0xfffbf4, 0xe8caa5, 0.2))
  rendu.toneMapping = NeutralToneMapping
  rendu.toneMappingExposure = 0.76
  rendu.shadowMap.enabled = true
  rendu.shadowMap.type = PCFSoftShadowMap
  rendu.shadowMap.autoUpdate = false
  return () => {
    fenetre.shadow.dispose()
    reflets.dispose()
  }
}

async function installerVolume(toile: HTMLCanvasElement, commandes: Commandes): Promise<Vue> {
  const [fichier, module] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(temple.buffer, ''),
    WebAssembly.instantiate(mouvement),
  ])
  const mecanique = module.instance.exports as unknown as Mecanique
  const scene = new Scene()
  const objet = fichier.scene
  const piece = (nom: string) => {
    const p = objet.getObjectByName(nom)
    if (!p) throw new Error('Pièce manquante ' + nom)
    return p
  }
  const piliers = [0, 1, 2, 3].map((i) => piece('Pilier' + i))
  const fronton = piece('Fronton'),
    renfort = piece('Renfort')
  const sol = ombreAuSol()
  scene.add(objet, sol)
  const tints: MeshStandardMaterial[][] = piliers.map((p) => {
    const couleurs: MeshStandardMaterial[] = []
    p.traverse((m) => {
      if (m instanceof Mesh && m.material.name.startsWith('Émail')) couleurs.push(m.material)
    })
    return couleurs
  })
  objet.traverse((m) => {
    if (m instanceof Mesh) {
      m.castShadow = true
      m.receiveShadow = true
    }
  })
  const rendu = new WebGLRenderer({
    canvas: toile,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  const ranger = installerLumiere(scene, rendu)
  const camera = new OrthographicCamera(-4, 4, 3, -3, 0.1, 60)
  const visee = new Vector3(0, 1.35, 0.72)
  const angleInitial = 0.275,
    hauteurInitiale = 0.335
  let azimut = angleInitial,
    hauteur = hauteurInitiale
  let visible = true,
    supprime = false,
    trace = 0,
    largeurAvant = 0,
    hauteurAvant = 0
  let dernier: Etat | undefined
  const signal = new AbortController()
  const { signal: ecoute } = signal
  let dernierDessin = 0,
    lenteurs = 0,
    simplifier = false
  const position = new Vector3()
  function peindre() {
    if (!visible || supprime) return
    if (dernier && commandes.reperer) {
      position.set(0, 1.22, 0)
      piliers[dernier.choix].localToWorld(position).project(camera)
      commandes.reperer(
        ((position.x + 1) * largeurAvant) / 2,
        ((1 - position.y) * hauteurAvant) / 2,
        Math.abs(Math.cos(azimut)) > 0.36 && (Math.cos(azimut) > 0 || dernier.instant < 0.08),
      )
    }
    // Deux trames lentes consécutives déclenchent un rendu plus léger pendant le geste.
    const maintenant = performance.now()
    const delai = maintenant - dernierDessin
    dernierDessin = maintenant
    const mouvement = dernier && dernier.instant > 0 && dernier.instant < 1
    if (!mouvement) lenteurs = 0
    else if (delai > 65 && delai < 4000) lenteurs++
    if (lenteurs >= 2) simplifier = true
    const leger = Boolean(simplifier && mouvement)
    if (rendu.shadowMap.enabled === leger) {
      rendu.shadowMap.enabled = !leger
      rendu.shadowMap.needsUpdate = true
      if (leger) rendu.setPixelRatio(Math.min(1, Math.sqrt(150000 / (largeurAvant * hauteurAvant))))
      else rendu.setPixelRatio(densite())
    }
    rendu.render(scene, camera)
  }
  function dessiner() {
    if (!visible || supprime || trace) return
    trace = requestAnimationFrame(() => {
      trace = 0
      peindre()
    })
  }
  // Cadrage commun à toutes les poses, sans zoom brusque à la chute.
  function densite() {
    return Math.min(
      Math.max(window.devicePixelRatio || 1, 1.25),
      2,
      Math.sqrt(1_550_000 / (largeurAvant * hauteurAvant)),
    )
  }
  function cadrer() {
    const { clientWidth: w, clientHeight: h } = toile
    if (!w || !h) return
    const ratio = w / h
    visee.y = 1.35 + 0.24 * (1 - Math.cos(azimut))

    const redimensionner = w !== largeurAvant || h !== hauteurAvant
    if (redimensionner) {
      largeurAvant = w
      hauteurAvant = h
      rendu.setPixelRatio(densite())
      rendu.setSize(w, h, false)
    }
    const largeur = Math.max(
      8.45,
      ratio * (6.04 + Math.max(0, hauteur - 0.34) * 2.8 + Math.abs(Math.sin(azimut)) * 0.34),
    )
    camera.left = -largeur / 2
    camera.right = largeur / 2
    camera.top = largeur / ratio / 2
    camera.bottom = -camera.top
    camera.position.setFromSphericalCoords(15, Math.PI / 2 - hauteur, azimut).add(visee)
    camera.lookAt(visee)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // Le redimensionnement a effacé le tampon. Repeindre avant la prochaine présentation.
    if (redimensionner && dernier) {
      cancelAnimationFrame(trace)
      trace = 0
      peindre()
    } else dessiner()
  }
  function orienter(sens: -1 | 0 | 1) {
    if (sens === 0) {
      azimut = angleInitial
      hauteur = hauteurInitiale
    } else azimut += (sens * Math.PI) / 8
    cadrer()
  }
  let survol = -1
  function eclairer() {
    tints.forEach((groupe, i) =>
      groupe.forEach((m) => {
        m.emissive.copy(m.color)
        m.emissiveIntensity = i === survol ? 0.42 : i === dernier?.choix ? 0.13 : 0
      }),
    )
    dessiner()
  }
  function afficher(etat: Etat) {
    const { choix, instant: t, appui } = etat
    if (dernier?.choix === choix && dernier.instant === t && dernier.appui === appui) return
    const aide = Number(appui)
    piliers.forEach((p, i) => {
      p.rotation.x = mecanique.angle(i, choix, aide, t)
    })
    fronton.position.y = mecanique.hauteur(choix, aide, t)
    fronton.rotation.z = mecanique.pente(choix, aide, t)
    const niveau = mecanique.renfort(aide, t)
    renfort.visible = niveau > 0
    renfort.scale.y = niveau
    objet.updateMatrixWorld()
    rendu.shadowMap.needsUpdate = true
    const changement = dernier?.choix !== choix
    dernier = etat
    if (changement) eclairer()
    dessiner()
  }

  const rayon = new Raycaster(),
    souris = new Vector2()
  function trouver(e: PointerEvent) {
    const rect = toile.getBoundingClientRect()
    souris.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    rayon.setFromCamera(souris, camera)
    const cible = rayon
      .intersectObject(objet, true)
      .find((c) => c.object.parent?.visible !== false)?.object
    for (let n: Object3D | undefined | null = cible; n; n = n.parent) {
      const index = piliers.indexOf(n)
      if (index !== -1) return index
    }
    return -1
  }
  type Geste = {
    id: number
    x: number
    y: number
    index: number
    h: number
    a: number
    t: number
    bouge: boolean
  }
  let geste: Geste | undefined
  toile.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || geste) return
      const index = trouver(e)
      geste = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        a: azimut,
        h: hauteur,
        index,
        t: index === dernier?.choix ? dernier.instant : 0,
        bouge: false,
      }
      toile.setPointerCapture(e.pointerId)
    },
    { signal: ecoute },
  )
  toile.addEventListener(
    'pointermove',
    (e) => {
      if (!geste) {
        const cible = trouver(e)
        if (survol !== cible) {
          survol = cible
          toile.style.cursor = cible === -1 ? 'grab' : 'pointer'
          eclairer()
        }
        return
      }
      if (e.pointerId !== geste.id) return
      const dx = e.clientX - geste.x,
        dy = e.clientY - geste.y
      if (!geste.bouge && Math.hypot(dx, dy) < 6) return
      if (!geste.bouge && Math.abs(dx) > Math.abs(dy)) geste.index = -1
      geste.bouge = true
      if (geste.index === -1) {
        azimut = geste.a - (dx * 5) / toile.clientWidth
        hauteur = MathUtils.clamp(geste.h + (dy * 2) / toile.clientHeight, 0.06, 1.14)
        cadrer()
      } else {
        commandes.glisser(geste.index, MathUtils.clamp(geste.t + dy / (toile.clientHeight * 0.52), 0, 1))
      }
    },
    { signal: ecoute },
  )
  function terminer(e: PointerEvent) {
    if (!geste || geste.id !== e.pointerId) return
    const fin = geste
    geste = undefined
    if (fin.index !== -1 && e.type === 'pointerup') {
      if (!fin.bouge) commandes.choisir(fin.index)
      else commandes.lacher(fin.t)
    }
    survol = -1
    eclairer()
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    toile.addEventListener(type, terminer, { signal: ecoute })
  toile.addEventListener(
    'pointerleave',
    () => {
      if (survol !== -1) {
        survol = -1
        eclairer()
      }
    },
    { signal: ecoute },
  )
  toile.addEventListener('webglcontextlost', commandes.secours, { signal: ecoute })
  const taille = new ResizeObserver(cadrer)
  taille.observe(toile)
  const observer = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting
    if (visible) dessiner()
  })
  observer.observe(toile)
  cadrer()
  return {
    afficher,
    orienter,
    detruire() {
      supprime = true
      cancelAnimationFrame(trace)
      signal.abort()
      taille.disconnect()
      observer.disconnect()
      ranger()
      sol.material.map?.dispose()
      scene.traverse((m) => {
        if (m instanceof Mesh) {
          m.geometry.dispose()
          m.material.dispose()
        }
      })
      rendu.dispose()
    },
  }
}
window.installerVolume = installerVolume
