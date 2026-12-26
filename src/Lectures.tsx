import { useEffect, useRef } from 'react'
import { Icone } from './Icone'
import { dimensions, lectures, limite, references } from './texte'

export type Panneau = 'modele' | 'sources'

function Modele() {
  return (
    <>
      <p>Pour parler de rétablissement en santé mentale, on peut partir de cette question.</p>
      <blockquote>Qu’est-ce qui compte pour moi aujourd’hui ?</blockquote>
      <p>
        Dans le schéma de Franck et Gilliot, la personne et ce qui donne du sens à sa vie sont au centre.
        Les symptômes, les activités et la vie sociale peuvent évoluer à des rythmes différents.
      </p>
      <h3>Comment utiliser la maquette ?</h3>
      <ol>
        <li>Choisissez une dimension. Lisez l’exemple ou partez d’une situation que vous connaissez.</li>
        <li>
          Faites basculer le pilier. En cascade, un axe relie les quatre piliers. Ils se couchent et le
          toit tombe.
        </li>
        <li>
          Au même instant, passez à « Avec un appui ». Deux tiges soutiennent le toit et le pilier bouge
          seul. Vous pouvez rejouer la scène ou déplacer le curseur.
        </li>
      </ol>
      <h3>Où s’arrête la comparaison ?</h3>
      <p>
        {limite} Une personne peut par exemple retrouver du plaisir à travailler tout en entendant encore
        des voix.
      </p>
      <p>
        Ces deux scénarios sont inventés pour en discuter. La place des piliers et la vitesse des
        mouvements n’indiquent ni ordre, ni importance, ni risque. Aucune étude citée ne permet de
        prédire une chute ou de garantir l’effet d’une aide.
      </p>
      <h3>Quatre questions pour en parler</h3>
      <ul>
        {dimensions.map((d) => (
          <li key={d.nom}>
            <strong>{d.nom}</strong> · {d.sens} <i>{d.question}</i>
          </li>
        ))}
      </ul>
      <p>Vous choisissez ce que vous souhaitez partager. Rien n’est enregistré.</p>
    </>
  )
}

function Sources() {
  return (
    <>
      <p>
        Les deux premiers textes présentent le modèle. Les études suivantes explorent le vécu du
        rétablissement et ses liens avec les autres dimensions.
      </p>
      <p>
        Les études sur les troubles psychotiques ne décrivent pas forcément toutes les personnes
        concernées par un trouble psychique.
      </p>
      <ol className="references">
        {references.map((r) => (
          <li key={r.url}>
            <a href={r.url} target="_blank" rel="noopener noreferrer">
              {r.titre} <Icone nom="externe" taille={17} />
            </a>
            <p>
              {r.auteur} <i>{r.revue}</i>
            </p>
            <p>{r.apport}</p>
          </li>
        ))}
      </ol>
      <h3>Pour aller plus loin</h3>
      <ul>
        {lectures.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener noreferrer">
              {l.texte} <Icone nom="externe" taille={17} />
            </a>
          </li>
        ))}
      </ul>
      <h3>Crédits</h3>
      <p>
        Modèle de{' '}
        <a
          href="https://metadata.isbn.nl/981239/focus-op-persoonlijk-herstel-bij-psychische-problemen.html"
          rel="noopener noreferrer"
          target="_blank"
        >
          J. C. van der Stel (2012)
        </a>
        , adapté par N. Franck et E. Gilliot (2017). La maquette propose une autre disposition pour
        manipuler chaque pilier.
      </p>
      <ul>
        <li>Dr T. J. Félicien Fenohasina, psychiatre et développeur d’application web</li>
        <li>Cynthia BEGUE, chargée de mission « Directive anticipée en psychiatrie »</li>
        <li>Pr Nicolas Franck, PU-PH</li>
      </ul>
      <div className="logos">
        <a href="https://centre-ressource-rehabilitation.org" rel="noopener noreferrer" target="_blank">
          <img src="logo/crr.jpg" alt="Centre Ressource Réhabilitation" />
        </a>
        <a
          href="https://www.facebook.com/Psykozy?locale=fr_FR"
          rel="noopener noreferrer"
          target="_blank"
        >
          <img src="logo/psykozy.png" alt="Psy-kôzy Madagascar" />
        </a>
      </div>
      <p>
        <a href="site/LICENCES.txt">Licences des bibliothèques</a>
      </p>
    </>
  )
}

export function Lectures({
  page,
  fermer,
  ouvrir,
}: {
  page: Panneau
  fermer: () => void
  ouvrir: (p: Panneau) => void
}) {
  const cadre = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const boite = cadre.current!
    boite.showModal()
    return () => boite.close()
  }, [])
  useEffect(() => {
    const boite = cadre.current!
    boite.scrollTop = 0
    boite.querySelector('h2')?.focus({ preventScroll: true })
  }, [page])
  return (
    <dialog
      ref={cadre}
      aria-labelledby="titre-lecture"
      onCancel={(e) => {
        e.preventDefault()
        fermer()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) fermer()
      }}
    >
      <article>
        <div className="entete-dialogue">
          <h2 id="titre-lecture" tabIndex={-1}>
            {page === 'modele' ? 'Comprendre le modèle' : 'Sources et crédits'}
          </h2>
          <button className="rond" aria-label="Fermer" onClick={fermer}>
            <Icone nom="fermeture" />
          </button>
        </div>
        {page === 'modele' ? <Modele /> : <Sources />}
        <div className="bas-dialogue">
          <button className="primaire" onClick={fermer}>
            Retour à la maquette
          </button>
          <button className="texte" onClick={() => ouvrir(page === 'modele' ? 'sources' : 'modele')}>
            {page === 'modele' ? 'Sources et crédits' : 'Comprendre le modèle'}
          </button>
        </div>
      </article>
    </dialog>
  )
}

export function Fiche({ chargement }: { chargement: boolean }) {
  return (
    <section className="fiche">
      <h2>Les quatre dimensions du rétablissement</h2>
      <p>Qu’est-ce qui compte pour moi aujourd’hui ?</p>
      <div className="poses">
        {['depart', 'chute', 'appui-0'].map((pose, i) => (
          <figure key={pose}>
            <img loading={chargement ? 'eager' : 'lazy'} src={'public/poses/' + pose + '.webp'} alt="" />
            <figcaption>{['Au départ', 'En cascade', 'Avec un appui'][i]}</figcaption>
          </figure>
        ))}
      </div>
      <p>Les deux scénarios sont des exemples. {limite}</p>
      {dimensions.map((d) => (
        <section key={d.nom}>
          <h3>
            {d.numero} · {d.nom}
          </h3>
          <p>
            {d.sens} <i>{d.question}</i>
          </p>
        </section>
      ))}
      <p className="source-papier">
        D’après van der Stel (2012) et Franck et Gilliot (2017), Perspectives Psy, 56(3), 203–210.
        Synthèses complémentaires de Van Eck et al. (2018), doi.org/10.1093/schbul/sbx088 et de
        Leendertse et al. (2021), doi.org/10.3389/fpsyt.2021.622628.
      </p>
    </section>
  )
}
