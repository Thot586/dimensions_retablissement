# Vérifications

La première version utilisait un plateau et quatre sphères. Une maquette de quatre piliers l’a remplacée pendant un temps. Les boules reviennent avec une place vide visible et un appui.

## Contrôles effectués le 27 décembre 2026

| Contrôle | Résultat |
| --- | --- |
| Construction | Blender 5.1.2, Node.js 22.24, TypeScript strict. Onze pièces nommées. |
| 3D | Chromium avec rendu logiciel SwiftShader. Les quatre boules enlevées et remises à la souris, avec et sans appui. Rotation, recentrage, glisser sans effet sur les boules. |
| Solution de repli | Ouverture locale, WebGL indisponible au démarrage, perte du contexte en cours de séance. Aucun appel vers un service externe. |
| Mise en page | Aucun débordement horizontal de 320 à 1 440 px sur 13 largeurs. Vues revues à 360, 390 et 1 280 px. |
| Accessibilité | Clavier, retour du focus, fermeture par Échap. Aucune violation relevée par axe-core (WCAG 2.0 et 2.1, A et AA) sur la scène, le mobile et les deux dialogues. |
| Impression | Une page A4 avec les boules choisies, leurs noms et quatre questions. |
| Repos | Aucun dessin 3D pendant 500 ms une fois le mouvement fini. |

## Limites

Un téléphone réel, un lecteur d’écran, Safari et Firefox restent à essayer. Les tests automatiques ne valent pas certification d’accessibilité. L’utilité de la maquette reste à discuter avec des personnes concernées.

## Reproduire

Après les étapes du [README](../README.md), utiliser `node tests/parcours.mjs --volume` pour la 3D et `node tests/parcours.mjs --images` pour les contrôles sans accélération. Le script sans option enchaîne les deux. Les vérifications sont locales.
