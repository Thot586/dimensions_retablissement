import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { dimensions } from './texte'
import { Scene, type Affichage } from './Scene'
import { Icone } from './Icone'
import { Fiche, Lectures, type Panneau } from './Lectures'
import './style.css'

function Guide() {
  const [choix, selection] = useState(0)
  const [appui, soutenir] = useState(false)
  const [instant, placer] = useState(0)
  const [lecture, lire] = useState(false)
  const [panneau, ouvrir] = useState<Panneau | null>(null)
  const [mode, changerMode] = useState<Affichage>('attente')
  const [impression, imprimer] = useState(false)
  const [grand, agrandir] = useState(false)
  const [reduire, reduction] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const courant = useRef(0)
  const fiche = dimensions[choix]
  const termine = instant === 1
  const fixe = reduire || mode !== 'volume'
  const vers = (t: number) => {
    courant.current = t
    placer(t)
  }

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const adapter = () => {
      reduction(media.matches)
      if (media.matches) lire(false)
    }
    const sortir = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !panneau) agrandir(false)
    }
    const masquer = () => {
      if (document.hidden) lire(false)
    }
    const preparer = () => imprimer(true)
    const apres = () => imprimer(false)
    window.addEventListener('beforeprint', preparer)
    window.addEventListener('afterprint', apres)
    document.addEventListener('visibilitychange', masquer)
    window.addEventListener('keydown', sortir)
    media.addEventListener('change', adapter)
    return () => {
      window.removeEventListener('beforeprint', preparer)
      window.removeEventListener('afterprint', apres)
      media.removeEventListener('change', adapter)
      window.removeEventListener('keydown', sortir)
      document.removeEventListener('visibilitychange', masquer)
    }
  }, [panneau])
  useEffect(() => {
    if (!lecture) return
    // Garde les étapes lisibles même si le navigateur calcule peu d’images.
    let precedent = performance.now()
    let id = 0
    function avancer(maintenant: number) {
      const delta = Math.min(120, Math.max(0, maintenant - precedent))
      precedent = maintenant
      const t = Math.min(1, courant.current + delta / 2400)
      vers(t)
      if (t === 1) lire(false)
      else id = requestAnimationFrame(avancer)
    }
    id = requestAnimationFrame(avancer)
    return () => cancelAnimationFrame(id)
  }, [lecture])
  const choisir = (i: number) => {
    if (i !== choix) {
      lire(false)
      selection(i)
      vers(0)
    }
  }
  const basculer = () => {
    if (lecture) {
      lire(false)
      return
    }
    if (fixe) {
      vers(termine ? 0 : 1)
      return
    }
    if (termine) vers(0)
    lire(true)
  }
  const actions = {
    choisir,
    glisser: (i: number, t: number) => {
      lire(false)
      selection(i)
      vers(t)
    },
    lacher: (depart: number) => {
      if (!fixe && courant.current > depart && courant.current > 0.055 && courant.current < 1) lire(true)
    },
    secours: () => {
      lire(false)
      changerMode('images')
    },
  }
  const bouton = lecture
    ? 'Pause'
    : termine
      ? fixe
        ? 'Au départ'
        : 'Rejouer'
      : instant > 0 && !fixe
        ? 'Reprendre'
        : fixe
          ? 'Voir l’effet'
          : 'Faire basculer'
  const origine = useRef<HTMLElement | null>(null)
  const ouvrirPage = (p: Panneau) => {
    origine.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    lire(false)
    ouvrir(p)
  }
  const fermer = () => {
    ouvrir(null)
    requestAnimationFrame(() => origine.current?.focus({ preventScroll: true }))
  }
  const issue = appui
    ? 'Le toit reste en place. Un seul pilier se couche.'
    : 'Les quatre piliers se couchent et le toit tombe.'
  const sousTitre = termine ? (appui ? 'Avec un soutien' : 'Un effet en chaîne') : 'Un exemple'
  return (
    <>
      <div className={'ecran' + (grand ? ' projeter' : '')}>
        <header>
          <div className="marque">
            <img src="public/marque.svg" alt="" width="44" height="44" />
            Rétablissement
          </div>
          <nav aria-label="Pour aller plus loin">
            <button className="texte" aria-label="Le modèle" onClick={() => ouvrirPage('modele')}>
              <Icone nom="modele" />
              Le modèle
            </button>
            <button
              className="texte"
              aria-label="Sources et crédits"
              onClick={() => ouvrirPage('sources')}
            >
              <Icone nom="sources" />
              Sources<span> et crédits</span>
            </button>
            <button
              className="rond"
              aria-label="Imprimer la fiche"
              title="Imprimer la fiche"
              onClick={async () => {
                lire(false)
                imprimer(true)
                await new Promise(requestAnimationFrame)
                await Promise.allSettled(
                  Array.from(document.querySelectorAll<HTMLImageElement>('.fiche img'), (image) =>
                    image.decode(),
                  ),
                )
                window.print()
              }}
            >
              <Icone nom="imprimer" />
            </button>
          </nav>
        </header>
        <main>
          <section className="expo" aria-label="Maquette du rétablissement">
            <div className="barre">
              <div className="scenarios" role="group" aria-label="Scénario">
                {[false, true].map((a) => (
                  <button
                    key={String(a)}
                    aria-pressed={a === appui}
                    onClick={() => {
                      lire(false)
                      soutenir(a)
                    }}
                  >
                    <Icone nom={a ? 'appui' : 'cascade'} />
                    {a ? 'Avec un appui' : 'En cascade'}
                  </button>
                ))}
              </div>
              <button
                className="rond grandir"
                title={grand ? 'Quitter la projection' : 'Agrandir la maquette'}
                aria-label={grand ? 'Quitter la projection' : 'Agrandir la maquette'}
                onClick={() => agrandir(!grand)}
              >
                <Icone nom={grand ? 'petit' : 'grand'} />
              </button>
            </div>
            <Scene
              etat={{ choix, instant, appui }}
              actions={actions}
              mode={mode}
              changerMode={changerMode}
            />
            <div className="lecteur">
              <button className="primaire" onClick={basculer}>
                <Icone nom={lecture ? 'pause' : termine ? 'debut' : 'lecture'} taille={20} />
                {bouton}
              </button>
              <input
                aria-label="Position dans le mouvement"
                aria-valuetext={
                  instant === 0
                    ? 'Au départ'
                    : termine
                      ? 'À la fin'
                      : Math.round(instant * 100) + ' % du mouvement'
                }
                type="range"
                min="0"
                max="1000"
                step="1"
                value={Math.round(instant * 1000)}
                onChange={(e) => {
                  lire(false)
                  vers(Number(e.target.value) / 1000)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault()
                    lire(false)
                    vers(
                      Math.min(
                        1,
                        Math.max(
                          0,
                          Math.round((instant + (e.key === 'ArrowRight' ? 0.05 : -0.05)) * 100) / 100,
                        ),
                      ),
                    )
                  }
                }}
              />
              <button
                className="rond"
                aria-label="Remettre les piliers debout"
                title="Remettre les piliers debout"
                onClick={() => {
                  lire(false)
                  vers(0)
                }}
              >
                <Icone nom="debut" />
              </button>
            </div>
            <p className="legende" role="status">
              {termine
                ? issue
                : appui
                  ? 'Deux tiges se déploient pour soutenir le toit.'
                  : 'Un axe relie les quatre piliers.'}
            </p>
          </section>
          <section className="explication" aria-labelledby="titre">
            <h1 id="titre">Les quatre dimensions</h1>
            <p className="intro">Choisissez un pilier du rétablissement.</p>
            <div className="liste" role="group" aria-label="Dimension à explorer">
              {dimensions.map((d, i) => (
                <button key={d.nom} data-choix={i} aria-pressed={i === choix} onClick={() => choisir(i)}>
                  <span className="medaille">
                    <Icone nom={d.picto} taille={25} />
                  </span>
                  <span>
                    <strong>{d.nom}</strong>
                    <span className="resume">{d.resume}</span>
                  </span>
                  <span className="repere" aria-hidden="true">
                    {d.numero}
                  </span>
                </button>
              ))}
            </div>
            <div className="temoignage" data-choix={choix} aria-live="polite" aria-atomic="true">
              <h2>
                {sousTitre} <span>· dimension {fiche.nom.toLowerCase()}</span>
              </h2>
              <p>{termine ? (appui ? fiche.soutien : fiche.cascade) : fiche.exemple}</p>
            </div>
            {termine ? (
              <button className="texte detail" onClick={() => soutenir(!appui)}>
                {appui ? 'Revoir la chute en cascade' : 'Comparer avec un appui'}{' '}
                <Icone nom="droite" taille={17} />
              </button>
            ) : (
              <button className="texte detail" onClick={() => ouvrirPage('modele')}>
                En savoir plus sur le modèle <Icone nom="droite" taille={17} />
              </button>
            )}
          </section>
          <aside>
            <Icone nom="info" taille={23} />
            <p>
              <strong>La maquette montre un scénario possible.</strong> On peut progresser dans un
              domaine malgré des difficultés dans un autre.
            </p>
          </aside>
        </main>
      </div>
      {panneau && <Lectures page={panneau} fermer={fermer} ouvrir={ouvrir} />}
      <Fiche chargement={impression} />
    </>
  )
}
createRoot(document.getElementById('racine')!).render(<Guide />)
