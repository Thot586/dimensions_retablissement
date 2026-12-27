import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { absente, absentes, effet } from './equilibre'
import { dimensions, limite } from './texte'
import { Scene, type Affichage } from './Scene'
import { Icone } from './Icone'
import { Fiche, Lectures, type Panneau } from './Lectures'
import './style.css'

function Guide() {
  const [manque, enlever] = useState(0)
  const [appui, soutenir] = useState(false)
  const [touchee, toucher] = useState(0)
  const [panneau, ouvrir] = useState<Panneau | null>(null)
  const [mode, changerMode] = useState<Affichage>('attente')
  const [impression, imprimer] = useState(false)
  const [grand, agrandir] = useState(false)
  const [reduire, reduction] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const adapter = () => reduction(media.matches)
    const sortir = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !panneau) agrandir(false)
    }
    const preparer = () => imprimer(true)
    const apres = () => imprimer(false)
    window.addEventListener('beforeprint', preparer)
    window.addEventListener('afterprint', apres)
    window.addEventListener('keydown', sortir)
    media.addEventListener('change', adapter)
    return () => {
      window.removeEventListener('beforeprint', preparer)
      window.removeEventListener('afterprint', apres)
      window.removeEventListener('keydown', sortir)
      media.removeEventListener('change', adapter)
    }
  }, [panneau])
  // En grand, le geste « retour » du téléphone referme la vue au lieu de quitter la page.
  useEffect(() => {
    if (!grand || !('CloseWatcher' in window)) return
    const garde = new CloseWatcher()
    garde.onclose = () => agrandir(false)
    return () => garde.destroy()
  }, [grand])
  const basculer = (boule: number) => {
    const suite = manque ^ (1 << boule)
    enlever(suite)
    // L'exemple suit la dernière place vide.
    toucher(absente(suite, boule) ? boule : Math.max(0, absentes(suite).at(-1) ?? 0))
    if (!suite) soutenir(false)
  }
  const origine = useRef<HTMLElement | null>(null)
  const ouvrirPage = (p: Panneau) => {
    origine.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ouvrir(p)
  }
  const fermer = () => {
    ouvrir(null)
    requestAnimationFrame(() => origine.current?.focus({ preventScroll: true }))
  }
  const exemple = dimensions[touchee]
  return (
    <>
      <div className={'ecran' + (grand ? ' projeter' : '')}>
        <header>
          {/* La maison et le nom ne font qu'une touche : le haut de la page reste à un appui. */}
          <button
            className="marque"
            aria-label="Accueil, Rétablissement"
            aria-current="page"
            onClick={() => window.scrollTo({ top: 0, behavior: reduire ? 'auto' : 'smooth' })}
          >
            <span className="rond maison">
              <Icone nom="maison" />
            </span>
            <img src="public/marque.svg" alt="" width="44" height="44" />
            Rétablissement
          </button>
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
          <section className="explication" aria-labelledby="titre">
            <h1 id="titre">Qu’est-ce qui me manque ?</h1>
            <p className="intro">
              Choisissez dans la liste ce qui vous manque aujourd’hui. Choisissez-le à nouveau pour le
              remettre.
            </p>
            <div className="liste" role="group" aria-label="Ce qui me manque">
              {dimensions.map((d, i) => (
                <button
                  key={d.nom}
                  data-choix={i}
                  aria-pressed={absente(manque, i)}
                  onClick={() => basculer(i)}
                >
                  <span className="medaille">
                    <Icone nom={d.picto} taille={25} />
                    <span className="numero-boule" aria-hidden="true">
                      {i + 1}
                    </span>
                  </span>
                  <span>
                    <strong>{d.nom}</strong>
                    <span className="resume">{d.resume}</span>
                  </span>
                  <span className="repere">{absente(manque, i) && 'Il manque'}</span>
                </button>
              ))}
            </div>
            {manque > 0 && (
              <div className="temoignage" data-choix={touchee} aria-live="polite" aria-atomic="true">
                <h2>
                  {appui ? 'Avec un appui' : 'Un exemple'}{' '}
                  <span>· dimension {exemple.nom.toLowerCase()}</span>
                </h2>
                <p>{appui ? exemple.soutien : exemple.cascade}</p>
              </div>
            )}
            <button className="texte detail" onClick={() => ouvrirPage('modele')}>
              En savoir plus sur le modèle <Icone nom="droite" taille={17} />
            </button>
          </section>
          <section className="expo" aria-label="Maquette du rétablissement">
            <Scene
              etat={{ manque, appui, direct: reduire }}
              actions={{ basculer, secours: () => changerMode('images') }}
              mode={mode}
              changerMode={changerMode}
              grand={grand}
              agrandir={() => agrandir(!grand)}
            />
            <p className="legende" role="status">
              {mode === 'volume' || !manque || appui
                ? effet(manque, appui)
                : 'La place vide est en tirets. Les autres boules tiennent.'}
            </p>
            <button
              className="primaire"
              aria-pressed={appui}
              aria-disabled={!manque}
              onClick={() => {
                if (manque) soutenir(!appui)
              }}
            >
              <Icone nom="appui" />
              {appui ? 'Enlever l’appui' : 'Ajouter un appui'}
            </button>
          </section>
          <aside>
            <Icone nom="info" taille={23} />
            <p>
              <strong>Un manque ne fait pas forcément tout tomber.</strong> {limite}
            </p>
          </aside>
        </main>
      </div>
      {panneau && <Lectures page={panneau} fermer={fermer} ouvrir={ouvrir} />}
      <Fiche manque={manque} appui={appui} chargement={impression} />
    </>
  )
}
createRoot(document.getElementById('racine')!).render(<Guide />)
