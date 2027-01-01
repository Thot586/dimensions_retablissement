import { useEffect, useRef } from 'react'
import { absente } from './equilibre'
import { Icone } from './Icone'
import { Images } from './Scene'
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
        <li>Chaque boule est une dimension du rétablissement.</li>
        <li>
          Touchez une boule qui vous manque, sur la maquette ou dans la liste. Sa place reste visible, en
          tirets. Le plateau penche.
        </li>
        <li>Touchez « Ajouter un appui ». Le plateau se redresse. La place vide reste visible.</li>
        <li>Touchez encore la boule pour la remettre.</li>
      </ol>
      <h3>Où s’arrête la comparaison ?</h3>
      <p>
        {limite} Par exemple, une personne retrouve du plaisir à travailler et entend encore des voix.
      </p>
      <p>
        Une boule est là ou elle manque. Dans la vie, c’est souvent entre les deux. La pente du plateau
        ne mesure pas un risque. L’appui est un exemple d’aide. Aucune étude citée ne garantit son effet.
      </p>
      <h3>Quatre questions pour en parler</h3>
      <ul>
        {dimensions.map((d) => (
          <li key={d.nom}>
            <strong>{d.nom}</strong> · {d.sens} <i>{d.question}</i>
            <br />
            Un exemple : « {d.exemple} »
          </li>
        ))}
      </ul>
      <p>Vous choisissez ce que vous souhaitez partager. Le site ne garde aucune réponse.</p>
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
        , adapté par N. Franck et E. Gilliot (2017). Le plateau qui penche et l’appui sont des choix de
        cette page.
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
          <button className="rond fermer" onClick={fermer}>
            <Icone nom="fermeture" taille={18} />
            Fermer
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

export function Fiche({
  manque,
  appui,
  chargement,
}: {
  manque: number
  appui: boolean
  chargement: boolean
}) {
  return (
    <section className="fiche">
      <h2>Qu’est-ce qui me manque ?</h2>
      <div className="cadre">
        <Images manque={manque} appui={appui} differer={!chargement} />
        {dimensions.map((d, i) => (
          <div key={d.nom} className="etiquettes" data-choix={i}>
            <span className="nom" data-manque={absente(manque, i)}>
              {d.nom}
            </span>
          </div>
        ))}
      </div>
      <p>{limite} Une boule en tirets est une boule qui manque.</p>
      {dimensions.map((d, i) => (
        <section key={d.nom} data-choix={i}>
          <h3>
            {d.nom}
            {absente(manque, i) && <span className="repere"> · Il manque</span>}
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
