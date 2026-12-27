import {
  NeutralToneMapping,
  CanvasTexture,
  DirectionalLight,
  Group,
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
import boules from '../construction/boules.glb'
import type { Commandes, Etat, Vue } from './contrat'
import { absente, places, posture } from './equilibre'

// L'ombre de contact est fixe. Elle évite un second rendu du sol à chaque geste.
function ombreAuSol() {
  const toile = document.createElement('canvas')
  toile.width = toile.height = 256
  const pinceau = toile.getContext('2d')!
  const fondu = pinceau.createRadialGradient(128, 128, 55, 128, 128, 126)
  fondu.addColorStop(0, 'rgba(70,50,20,.5)')
  fondu.addColorStop(0.35, 'rgba(70,50,20,.2)')
  fondu.addColorStop(1, 'rgba(70,50,20,0)')
  pinceau.fillStyle = fondu
  pinceau.fillRect(0, 0, 256, 256)
  const mat = new MeshBasicMaterial({
    map: new CanvasTexture(toile),
    transparent: true,
    depthWrite: false,
  })
  const plan = new Mesh(new PlaneGeometry(6.9, 6.3), mat)
  plan.rotation.x = -Math.PI / 2
  plan.position.set(0.05, -1.94, 0.1)
  return plan
}

const RAYON = 0.76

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
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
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
  const fichier = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(boules.buffer, '')
  const scene = new Scene()
  const objet = fichier.scene
  const piece = (nom: string) => {
    const p = objet.getObjectByName(nom)
    if (!p) throw new Error('Pièce manquante ' + nom)
    return p
  }
  const pied = piece('Pied'),
    plateau = piece('Plateau')
  const appui = piece('Appui')
  const jeu = places.map((_, i) => ({
    pleine: piece('Boule' + i),
    vide: piece('Vide' + i),
    teintes: [] as MeshStandardMaterial[],
    verres: [] as MeshStandardMaterial[],
  }))
  const sol = ombreAuSol()
  scene.add(objet, sol)
  objet.traverse((m) => {
    if (m instanceof Mesh) {
      const dessin = m.material.name.startsWith('Encre') || m.material.name.startsWith('Verre')
      m.castShadow = !dessin
      m.receiveShadow = !dessin
    }
  })
  for (const support of [pied, plateau])
    support.traverse((m) => {
      // Matières propres au support, pour l'effacer seul dans isoler().
      if (m instanceof Mesh) m.material = m.material.clone()
    })
  for (const t of jeu) {
    // Chaque boule a sa matière : elle seule s'éclaire au survol.
    t.pleine.traverse((m) => {
      if (m instanceof Mesh && m.material.name.startsWith('Émail')) {
        m.material = m.material.clone()
        t.teintes.push(m.material)
      }
    })
    t.vide.traverse((m) => {
      if (m instanceof Mesh && m.material.name.startsWith('Verre')) {
        m.material = m.material.clone()
        m.material.transparent = true
        m.material.depthWrite = false
        t.verres.push(m.material)
      }
    })
  }
  appui.scale.y = 0
  appui.visible = false
  // Le plateau et les boules tournent ensemble autour de la rotule, à l'origine.
  const bascule = new Group()
  objet.add(bascule)
  objet.updateMatrixWorld()
  for (const p of [plateau, ...jeu.flatMap((t) => [t.pleine, t.vide])]) bascule.attach(p)

  const rendu = new WebGLRenderer({
    canvas: toile,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  const ranger = installerLumiere(scene, rendu)
  const camera = new OrthographicCamera(-4, 4, 3, -3, 0.1, 60)
  const visee = new Vector3(0, 0.16, 0)
  const hauteurInitiale = 0.56
  let azimut = 0,
    hauteur = hauteurInitiale
  let visible = true,
    supprime = false,
    trace = 0,
    largeurAvant = 0,
    hauteurAvant = 0
  let dernier: Etat | undefined
  const signal = new AbortController()
  const { signal: ecoute } = signal
  const position = new Vector3()

  function peindre() {
    if (!visible || supprime) return
    if (commandes.reperer) {
      const rayon = (RAYON * largeurAvant) / (camera.right - camera.left)
      jeu.forEach((t, i) => {
        t.pleine.getWorldPosition(position).project(camera)
        commandes.reperer!(
          i,
          ((position.x + 1) * largeurAvant) / 2,
          ((1 - position.y) * hauteurAvant) / 2,
          rayon,
        )
      })
    }
    rendu.render(scene, camera)
  }
  let avant = 0
  function dessiner() {
    if (!visible || supprime || trace) return
    trace = requestAnimationFrame((maintenant) => {
      trace = 0
      const encore = incliner(Math.min(120, maintenant - avant))
      avant = maintenant
      peindre()
      if (encore) dessiner()
    })
  }
  // Le plateau rejoint sa position en une demi-seconde environ, puis le dessin s'arrête.
  function incliner(delai: number) {
    if (!dernier) return false
    const but = posture(dernier.manque, dernier.appui)
    const leve = Number(dernier.appui)
    const dx = but.x - bascule.rotation.x,
      dz = but.z - bascule.rotation.z,
      dy = but.y - bascule.position.y,
      da = leve - appui.scale.y
    if (!dx && !dz && !dy && !da) return false
    const fini = dernier.direct || Math.hypot(dx, dz, dy, da) < 0.0015
    const part = fini ? 1 : 1 - Math.exp(-Math.max(delai, 8) / 110)
    bascule.rotation.x = fini ? but.x : bascule.rotation.x + dx * part
    bascule.rotation.z = fini ? but.z : bascule.rotation.z + dz * part
    bascule.position.y = fini ? but.y : bascule.position.y + dy * part
    appui.scale.y = fini ? leve : appui.scale.y + da * part
    appui.visible = appui.scale.y > 0.02
    objet.updateMatrixWorld()
    rendu.shadowMap.needsUpdate = true
    return !fini
  }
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
    const redimensionner = w !== largeurAvant || h !== hauteurAvant
    if (redimensionner) {
      largeurAvant = w
      hauteurAvant = h
      rendu.setPixelRatio(densite())
      rendu.setSize(w, h, false)
    }
    // Au-dessus des boules, la place des noms.
    const etiquettes = w > 560 ? 62 : 34
    const cos = Math.cos(hauteur),
      sin = Math.sin(hauteur)
    const bas = 2.08 * cos + 2.72 * sin + 0.2
    const haut = 1.5 * cos + (1.12 + 2.12 * Math.abs(Math.sin(azimut))) * sin + 0.12
    const unite = Math.min(w / 7.3, (h - etiquettes) / (bas + haut))
    camera.left = -w / unite / 2
    camera.right = -camera.left
    camera.bottom = -bas - Math.max(0, h - etiquettes - (bas + haut) * unite) / unite / 2
    camera.top = camera.bottom + h / unite
    camera.position.setFromSphericalCoords(18, Math.PI / 2 - hauteur, azimut).add(visee)
    camera.lookAt(visee)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // Le redimensionnement a effacé le tampon. Repeindre avant la prochaine présentation.
    if (redimensionner && dernier) peindre()
    dessiner()
  }
  function tourner(a: number, h: number) {
    // La vue reste devant : les noms ne se croisent pas.
    azimut = MathUtils.clamp(a, -0.6, 0.6)
    hauteur = MathUtils.clamp(h, 0.36, 0.86)
    cadrer()
  }
  let survol = -1
  function eclairer(index: number) {
    if (survol === index) return
    survol = index
    jeu.forEach((t, i) => {
      for (const m of t.teintes) {
        m.emissive.copy(m.color)
        m.emissiveIntensity = i === survol ? 0.3 : 0
      }
      for (const m of t.verres) m.opacity = i === survol ? 0.42 : 0.16
    })
    dessiner()
  }
  function montrer(manque: number) {
    jeu.forEach((t, i) => {
      t.vide.visible = absente(manque, i)
      t.pleine.visible = !t.vide.visible
    })
    rendu.shadowMap.needsUpdate = true
  }

  const viseur = new Raycaster(),
    souris = new Vector2()
  function trouver(e: PointerEvent) {
    const rect = toile.getBoundingClientRect()
    souris.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    viseur.setFromCamera(souris, camera)
    const visibles = [pied, plateau, ...jeu.map((t) => (t.vide.visible ? t.vide : t.pleine))]
    for (let n: Object3D | null = viseur.intersectObjects(visibles, true)[0]?.object; n; n = n.parent) {
      const index = jeu.findIndex((t) => t.pleine === n || t.vide === n)
      if (index !== -1) return index
    }
    return -1
  }
  let geste: { id: number; x: number; y: number; a: number; h: number; bouge: boolean } | undefined
  toile.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || geste) return
      geste = { id: e.pointerId, x: e.clientX, y: e.clientY, a: azimut, h: hauteur, bouge: false }
      toile.setPointerCapture(e.pointerId)
    },
    { signal: ecoute },
  )
  toile.addEventListener(
    'pointermove',
    (e) => {
      if (!geste) {
        const cible = trouver(e)
        toile.style.cursor = cible === -1 ? 'grab' : 'pointer'
        eclairer(cible)
        return
      }
      if (e.pointerId !== geste.id) return
      const dx = e.clientX - geste.x,
        dy = e.clientY - geste.y
      if (!geste.bouge && Math.hypot(dx, dy) < 6) return
      geste.bouge = true
      if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return
      tourner(
        geste.a - (dx * 3) / toile.clientWidth,
        e.pointerType === 'touch' ? geste.h : geste.h + (dy * 2) / toile.clientHeight,
      )
    },
    { signal: ecoute },
  )
  function terminer(e: PointerEvent) {
    if (!geste || geste.id !== e.pointerId) return
    const { bouge } = geste
    geste = undefined
    if (bouge || e.type !== 'pointerup') return
    const cible = trouver(e)
    if (cible !== -1) commandes.basculer(cible)
    if (e.pointerType !== 'mouse') eclairer(-1)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    toile.addEventListener(type, terminer, { signal: ecoute })
  toile.addEventListener('pointerleave', () => eclairer(-1), { signal: ecoute })
  toile.addEventListener('webglcontextlost', commandes.secours, { signal: ecoute })
  const taille = new ResizeObserver(cadrer)
  taille.observe(toile)
  const observer = new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting
    if (visible) dessiner()
  })
  observer.observe(toile)
  eclairer(-2)
  cadrer()
  return {
    afficher(etat) {
      if (dernier?.manque === etat.manque && dernier.appui === etat.appui) {
        dernier = etat
        return
      }
      dernier = etat
      montrer(etat.manque)
      dessiner()
    },
    orienter(sens) {
      if (sens === 0) tourner(0, hauteurInitiale)
      else tourner(azimut + sens * 0.3, hauteur)
    },
    isoler(boule, manque, soutenu) {
      montrer(manque)
      appui.scale.y = 1
      appui.visible = soutenu && boule === -1
      objet.updateMatrixWorld()
      sol.visible = boule === -1
      jeu.forEach((t, i) => {
        if (i !== boule) t.pleine.visible = t.vide.visible = false
      })
      // Le support cache le bas de la boule sans être dessiné.
      for (const p of [pied, plateau])
        p.traverse((m) => {
          if (m instanceof Mesh) m.material.colorWrite = boule === -1
        })
      peindre()
    },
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
