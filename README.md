# Les quatre dimensions du rétablissement

Une maquette à manipuler, seul ou en groupe, pour parler du rétablissement en santé mentale. Quatre boules représentent le vécu personnel, les symptômes, les activités quotidiennes et la vie sociale. On enlève ce qui manque aujourd’hui : la place vide reste visible.

![Le plateau tenu par un appui : la boule « Sociale » manque, sa place est en tirets](docs/apercu.webp)

## Essayer

Téléchargez le dépôt, décompressez l’archive et ouvrez **index.html** dans un navigateur récent. Gardez à côté les dossiers `site/`, `public/` et `logo/`. Aucun compte, serveur ou service tiers n’est nécessaire.

1. Touchez une boule sur la maquette ou dans la liste. Elle laisse un contour en tirets et le plateau penche. Un exemple décrit une situation fictive.
2. Touchez « Ajouter un appui ». Des colonnettes redressent le plateau. La place vide reste visible et l’exemple montre une aide possible.
3. Touchez encore la boule pour la remettre.
4. Pour tourner la maquette au doigt, glissez vers la gauche ou la droite. Les flèches tournent aussi la vue et le cube la recentre. Le bouton d’agrandissement réserve plus d’espace à la projection. « Fermer » ou Échap permet de revenir. La maison, en haut, ramène au début de la page.
5. Le bouton d’impression ou la commande Imprimer du navigateur donne une fiche A4 avec les boules choisies.

Rien n’est enregistré. Lire [les sources, les limites et les questions pour le groupe](docs/modele.md).

## Exécution

- React et TypeScript strict gèrent les exemples et les commandes accessibles.
- [Blender](atelier/README.md) génère onze pièces nommées. Three.js affiche les matériaux, les reflets et les ombres.
- `src/equilibre.ts` calcule la position du plateau d’après les boules absentes et l’appui. Aucun calcul médical n’est effectué.
- Le moteur 3D est chargé à la demande. Le GLB compact est incorporé au script pour permettre l’ouverture locale. Sans WebGL 2, la page empile des images fixes de ce même objet.
- Au repos, le moteur ne redessine pas la scène. Le réglage de mouvement réduit change la position d’un coup.

## Développer et vérifier

Pour reconstruire le site, utiliser Node.js 24, npm, Blender 4.3 ou plus récent et DejaVu Serif Bold. Aucun de ces outils n’est requis pour consulter la version déjà compilée. Les dépendances sont verrouillées.

```sh
npm ci
npm run build
npx playwright install chromium
npm test
```

- `npm run dev` démarre le serveur de développement local. Il écrit dans `site/`. Refaire `npm run build` avant tout commit.
- Pour refaire la géométrie après modification du script, exécuter `blender -b --factory-startup -t 6 --python-exit-code 1 --python atelier/boules.py`. Le GLB de travail est ignoré par Git.
- Après une modification de la géométrie, de l’éclairage ou des poses, reconstruire puis exécuter `node outils/poses.mjs` et vérifier visuellement les images. Pour utiliser un navigateur déjà présent, définir `CHROMIUM` sur son exécutable.
- `npm run build` vérifie les types et les budgets de poids. `npm test` produit ses sorties dans `test-results/`. Les fichiers publiables sont intégrés au dépôt pour conserver le déploiement statique existant, sans ajouter de workflow.

Voir [le compte rendu des vérifications](docs/verification.md).

## Crédits et licences

Les crédits et les logos historiques restent accessibles dans « Sources et crédits ». Le dépôt garde sa [licence d’origine](LICENSE). Les composants tiers restent couverts par leurs conditions respectives.

- [React, React DOM, Scheduler, Three.js et le décodeur Meshopt](site/LICENCES.txt), licences MIT.
- Polices locales [Jost](public/polices/LICENCE-jost.txt) et [Atkinson Hyperlegible Next](public/polices/LICENCE-atkinson-hyperlegible-next.txt), SIL Open Font License 1.1. Fichiers latins et latins étendus des paquets variables Fontsource 5.3.0, réduits aux graisses 400 à 700 par le [socle 0.14.1](https://github.com/Thot586/fenohasina-socle/blob/1bff98a/REGISTRE.md).
- Lettrage modélisé avec [DejaVu Serif Bold](atelier/LICENCE-DejaVu.txt). La géométrie est produite dans Blender. Les logos restent ceux des organismes indiqués.
