# Les quatre dimensions du rétablissement

Une maquette à manipuler en groupe pour parler du rétablissement en santé mentale. Quatre piliers représentent le vécu personnel, les symptômes, les activités quotidiennes et la vie sociale.

| Au départ | En cascade | Avec un appui |
| :---: | :---: | :---: |
| ![Les quatre piliers soutiennent le fronton](public/poses/depart.webp) | ![Les piliers reliés se couchent et le fronton descend](public/poses/chute.webp) | ![Deux tiges maintiennent le fronton pendant que le premier pilier s’incline](public/poses/appui-0.webp) |

## Essayer

Téléchargez le dépôt, décompressez l’archive et ouvrez **index.html** dans un navigateur récent. Gardez à côté les dossiers `site/`, `public/` et `logo/`. Aucun compte, serveur ou service tiers n’est nécessaire. Le site peut être servi à la racine d’un sous-dossier.

1. Choisissez un pilier sur la maquette ou dans la liste. Un exemple décrit une situation fictive.
2. Tirez le pilier vers le bas ou utilisez « Faire basculer ». Faites une pause et revenez en arrière avec le curseur.
3. Passez de « En cascade » à « Avec un appui ». Le choix, la vue et la position du curseur restent identiques. La comparaison porte sur deux hypothèses, sans probabilités.
4. Utilisez les flèches pour tourner la vue ou le cube pour la recentrer. Le bouton d’agrandissement réserve plus d’espace à la projection. Échap permet de revenir.
5. Le bouton d’impression sur ordinateur ou la commande Imprimer du navigateur fournit une fiche de discussion A4.

Le modèle de référence place le rétablissement personnel au centre. L’alignement, l’axe entre les piliers et les deux renforts sont des choix d’illustration. Une difficulté ne conduit pas toujours à un recul général. Le soutien utile dépend de la personne. Lire [les sources, les limites et les questions pour le groupe](docs/modele.md).

## Exécution

- React et TypeScript strict gèrent la lecture, les exemples et les commandes accessibles. Les textes et les exemples restent disponibles en images fixes en l’absence de WebGL 2 ou de WebAssembly.
- [Blender](atelier/README.md) génère sept pièces nommées. Three.js affiche les matériaux, les reflets et les ombres. Les gestes de sélection et de rotation passent par la même interface que les boutons.
- [Rust](mecanique/README.md) calcule la pose à partir de la dimension, du scénario et de l’instant. Cette cinématique peut se relire dans les deux sens. Aucun calcul médical n’est effectué.
- Le moteur 3D est chargé à la demande après détection des capacités. Le module WebAssembly et le GLB compact sont incorporés au script pour permettre l’ouverture locale. Les vues de repli sont des rendus de ce même objet.
- Au repos, le moteur ne redessine pas la scène. La définition est plafonnée. Si deux trames ralentissent, les ombres dynamiques et la définition diminuent pendant la manipulation. L’onglet masqué se met en pause. Le réglage de mouvement réduit donne accès aux états finaux et au curseur manuel.

## Développer et vérifier

Pour reconstruire le site, utiliser Node.js 24, npm, Rust stable (essais avec 1.90), Blender 4.3 et DejaVu Serif Bold. Aucun de ces outils n’est requis pour consulter la version déjà compilée. Les dépendances sont verrouillées.

```sh
npm ci
rustup target add wasm32-unknown-unknown
npm run calcul
npm run build
npx playwright install chromium
npm test
```

- `npm run dev` démarre le serveur de développement local. Il écrit dans `site/`. Refaire `npm run build` avant tout commit.
- Pour refaire la géométrie après modification du script, exécuter `blender -b --factory-startup -t 6 --python-exit-code 1 --python atelier/modele.py`. L’option `-- --blend` conserve aussi le fichier de travail. Le GLB de travail est ignoré par Git.
- Après une modification de la géométrie, de l’éclairage ou des poses, reconstruire puis exécuter `node outils/poses.mjs` et vérifier visuellement les images. Pour utiliser un navigateur déjà présent, définir `CHROMIUM` sur son exécutable.
- `npm run build` vérifie les types, les tests Rust et les budgets de poids. `npm test` produit ses sorties dans `test-results/`. Les fichiers publiables sont intégrés au dépôt pour conserver le déploiement statique existant, sans ajouter de workflow.

Voir [le compte rendu des vérifications](docs/verification.md).

## Crédits et licences

Les crédits et les logos historiques restent accessibles dans « Sources et crédits ». Le dépôt garde sa [licence d’origine](LICENSE). Les composants tiers restent couverts par leurs conditions respectives.

- [React, React DOM, Scheduler, Three.js et le décodeur Meshopt](site/LICENCES.txt), licences MIT.
- Polices locales [Jost](public/polices/LICENCE-jost.txt) et [Atkinson Hyperlegible Next](public/polices/LICENCE-atkinson-hyperlegible-next.txt), SIL Open Font License 1.1. Fichiers latins et latins étendus des paquets variables Fontsource 5.3.0.
- Lettrage modélisé avec [DejaVu Serif Bold](atelier/LICENCE-DejaVu.txt). La géométrie est produite dans Blender. Les logos restent ceux des organismes indiqués.
