import { useEffect, useRef } from 'react'
import type { Commandes, Etat, Vue } from './contrat'
import { absente, places } from './equilibre'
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

// La boule du devant passe en dernier : elle cache un peu le socle du centre.
const ordre = [1, 3, 0, 2]

/** La maquette en images : le plateau vide, puis une image par boule. */
export function Images({
  manque,
  appui,
  differer = false,
}: {
  manque: number
  appui: boolean
  differer?: boolean
}) {
  const chargement = differer ? 'lazy' : 'eager'
  return (
    <>
      <img
        className="fixe"
        loading={chargement}
        src={'public/poses/' + (appui ? 'appui' : 'plateau') + '.webp'}
        alt=""
      />
      {ordre.map((i) => (
        <img
          key={i}
          className="fixe"
          loading={chargement}
          src={'public/poses/' + (absente(manque, i) ? 'vide-' : 'boule-') + i + '.webp'}
          alt=""
        />
      ))}
    </>
  )
}

export function Scene({
  etat,
  actions,
  mode,
  changerMode,
  grand,
  agrandir,
}: {
  etat: Etat
  actions: Commandes
  mode: Affichage
  changerMode: (m: Affichage) => void
  grand: boolean
  agrandir: () => void
}) {
  const noms = useRef<(HTMLDivElement | null)[]>([])
  const mesureReperes = useRef<HTMLSpanElement>(null)
  const toile = useRef<HTMLCanvasElement>(null)
  const vue = useRef<Vue | null>(null)
  const suivi = useRef(actions)
  const actuel = useRef(etat)
  useEffect(() => {
    suivi.current = actions
    actuel.current = etat
    vue.current?.afficher(etat)
  }, [etat, actions])

  useEffect(() => {
    const mesure = mesureReperes.current!
    // La requête CSS mesure le cadre des images dans l’unité du texte, y compris au zoom.
    const observateur = new ResizeObserver(([entree]) => {
      mesure.toggleAttribute('data-numeroter', entree.contentRect.width > 0)
    })
    observateur.observe(mesure)
    return () => observateur.disconnect()
  }, [])

  useEffect(() => {
    const canevas = toile.current!
    let termine = false
    const commandes: Commandes = {
      basculer: (i) => suivi.current.basculer(i),
      reperer: (i, x, y, rayon) => {
        const style = noms.current[i]?.style
        style?.setProperty('--x', x + 'px')
        style?.setProperty('--y', y + 'px')
        style?.setProperty('--r', rayon + 'px')
      },
      secours: () => {
        if (termine) return
        termine = true
        vue.current?.detruire()
        vue.current = null
        // Les noms reprennent leur place sur les images fixes.
        for (const nom of noms.current) nom?.removeAttribute('style')
        suivi.current.secours()
      },
    }
    async function lancer() {
      if (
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

  const manquantes = dimensions.filter((_, i) => absente(etat.manque, i)).map((d) => d.nom)
  const description =
    'Un plateau porte quatre boules : ' +
    dimensions.map((d) => d.nom).join(', ') +
    '. ' +
    (manquantes.length ? 'Il manque : ' + manquantes.join(', ') + '. ' : 'Rien ne manque. ') +
    (etat.appui ? 'Quatre colonnettes tiennent le plateau.' : '')
  return (
    <div className="scene" data-affichage={mode}>
      <div className="plan">
        <canvas ref={toile} role="img" aria-label={description} />
        <div className="cadre" aria-hidden="true">
          <span ref={mesureReperes} className="mesure-reperes" />
          {mode !== 'volume' && <Images manque={etat.manque} appui={etat.appui} />}
          {places.map((_, i) => (
            <div
              key={i}
              className="etiquettes"
              data-choix={i}
              ref={(n) => {
                noms.current[i] = n
              }}
            >
              <span className="nom nom-boule" data-manque={absente(etat.manque, i)}>
                {dimensions[i].nom}
              </span>
              <span className="nom numero-boule" data-manque={absente(etat.manque, i)}>
                {i + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="outils">
        {mode === 'volume' && (
          <>
            <button
              className="rond"
              aria-label="Tourner à gauche"
              title="Tourner à gauche"
              onClick={() => vue.current?.orienter(-1)}
            >
              <Icone nom="gauche" taille={19} />
            </button>
            <button
              className="rond"
              aria-label="Recentrer la vue"
              title="Recentrer la vue"
              onClick={() => vue.current?.orienter(0)}
            >
              <Icone nom="vue" />
            </button>
            <button
              className="rond"
              aria-label="Tourner à droite"
              title="Tourner à droite"
              onClick={() => vue.current?.orienter(1)}
            >
              <Icone nom="droite" taille={19} />
            </button>
          </>
        )}
        {mode === 'images' && <p>Vue en images fixes</p>}
        {mode === 'attente' && <p>Préparation de la vue 3D…</p>}
        <button
          className={grand ? 'rond fermer' : 'rond'}
          aria-label={grand ? undefined : 'Agrandir la maquette'}
          title={grand ? undefined : 'Agrandir la maquette'}
          onClick={agrandir}
        >
          {grand ? (
            <>
              <Icone nom="fermeture" taille={18} /> Fermer
            </>
          ) : (
            <Icone nom="grand" />
          )}
        </button>
      </div>
    </div>
  )
}
