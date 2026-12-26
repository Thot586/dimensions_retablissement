import { useEffect, useRef, useState } from 'react'
import type { Commandes, Etat, Vue } from './contrat'
import { Icone } from './Icone'
import { dimensions } from './texte'

export type Affichage = 'attente' | 'volume' | 'images'

function chargerVolume() {
  return new Promise<void>((ok, erreur) => {
    if (window.installerVolume) return ok()
    const script = document.createElement('script')
    script.src = 'site/volume.js'
    script.onload = () => ok()
    script.onerror = erreur
    document.head.append(script)
  })
}

export function Scene({
  etat,
  actions,
  mode,
  changerMode,
}: {
  etat: Etat
  actions: Commandes
  mode: Affichage
  changerMode: (m: Affichage) => void
}) {
  const marque = useRef<HTMLSpanElement>(null)
  const toile = useRef<HTMLCanvasElement>(null)
  const vue = useRef<Vue | null>(null)
  const suivi = useRef(actions)
  const actuel = useRef(etat)
  const [indice, setIndice] = useState(false)
  useEffect(() => {
    suivi.current = actions
    actuel.current = etat
    vue.current?.afficher(etat)
  }, [etat, actions])

  useEffect(() => {
    const canevas = toile.current!
    let termine = false
    const commandes: Commandes = {
      choisir: (i) => suivi.current.choisir(i),
      glisser: (i, t) => suivi.current.glisser(i, t),
      lacher: (t) => suivi.current.lacher(t),
      reperer: (x, y, visible) => {
        const rond = marque.current
        if (!rond) return
        rond.hidden = !visible
        rond.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)'
      },
      secours: () => {
        if (termine) return
        termine = true
        vue.current?.detruire()
        vue.current = null
        suivi.current.secours()
      },
    }
    async function lancer() {
      if (
        typeof WebAssembly === 'undefined' ||
        !window.WebGL2RenderingContext ||
        !canevas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
      )
        return commandes.secours()
      await chargerVolume()
      if (termine) return
      const moteur = await window.installerVolume!(canevas, commandes)
      if (termine) {
        moteur.detruire()
        return
      }
      vue.current = moteur
      moteur.afficher(actuel.current)
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!termine) changerMode('volume')
        }),
      )
    }
    lancer().catch(commandes.secours)
    return () => {
      termine = true
      vue.current?.detruire()
    }
  }, [changerMode])

  const { choix, instant: t, appui } = etat
  const pose =
    t === 0
      ? 'depart'
      : appui
        ? t < 0.55
          ? 'renfort'
          : 'appui-' + choix
        : t < 0.66
          ? 'cascade-' + choix
          : 'chute'
  const fin = mode === 'volume' ? t === 1 : t >= (appui ? 0.55 : 0.66)
  const description =
    t === 0
      ? 'Quatre piliers reliés portent un toit marqué « Rétablissement ».'
      : appui
        ? !fin
          ? 'Deux tiges soutiennent le toit pendant la bascule.'
          : 'Le toit reste en place. Un pilier est abaissé.'
        : !fin
          ? 'Bascule des piliers et descente du toit en cours.'
          : 'Le toit est descendu sur ses butées. Les quatre piliers sont couchés.'
  return (
    <div className="scene" data-affichage={mode}>
      <div className="plan">
        <div className="decor" aria-hidden="true" />
        <canvas
          ref={toile}
          role="img"
          aria-label={description + ' Dimension choisie : ' + dimensions[choix].nom + '.'}
        />
        <span aria-hidden="true" className="badge" ref={marque} data-choix={choix}>
          <Icone nom={dimensions[choix].picto} taille={21} />
        </span>
        {mode !== 'volume' && <img className="fixe" src={'public/poses/' + pose + '.webp'} alt="" />}
        {mode === 'volume' && (
          <button
            className="rond centrer"
            aria-label="Recentrer la vue"
            title="Recentrer la vue"
            onClick={() => vue.current?.orienter(0)}
          >
            <Icone nom="vue" />
          </button>
        )}
      </div>
      {mode === 'volume' ? (
        <div className="tourner">
          <button
            className="rond"
            aria-label="Tourner à gauche"
            onClick={() => vue.current?.orienter(-1)}
          >
            <Icone nom="gauche" taille={19} />
          </button>
          <button className="texte geste" aria-expanded={indice} onClick={() => setIndice(!indice)}>
            <Icone nom="tourner" />
            {indice ? 'Masquer les gestes' : 'Tirez un pilier vers le bas'}
          </button>
          <button
            className="rond"
            aria-label="Tourner à droite"
            onClick={() => vue.current?.orienter(1)}
          >
            <Icone nom="droite" taille={19} />
          </button>
        </div>
      ) : (
        <p className="tourner">
          {mode === 'images' ? 'Vue en images fixes' : 'Préparation de la vue 3D…'}
        </p>
      )}
      {indice && mode === 'volume' && (
        <p className="astuce">
          Touchez un pilier pour le choisir. Glissez sur le fond pour tourner la maquette. Les boutons et
          le curseur permettent aussi ces gestes.
        </p>
      )}
    </div>
  )
}
