# Vérifications de la refonte

Le point de départ est la fusion 32e5833. La version antérieure utilisait un plateau et quatre sphères. La correction ecc9b27 avait nuancé le texte. Le scénario du centre restait plus chaotique que les autres et certaines vitesses dépendaient du nombre d’images affichées.

## Contrôles effectués

| Contrôle | Résultat dans l’environnement de vérification |
| --- | --- |
| Construction | Blender 4.3.2, puis 5.1.2 pour les teintes et le dessus des colonnes, Node.js 24.24, Rust 1.90, TypeScript strict. Compilation réussie et format Rust vérifié. |
| Géométrie | Sept pièces nommées, 42 136 triangles, 23 primitives de matériau avant optimisation. Pivots aux quatre positions prévues et contrôles visuels debout et à plat. |
| Mouvement | Quatre tests Rust réussis. Positions extrêmes, séquence, contact et rebond, contrôle géométrique de 5 001 instants pour chacun des huit couples pilier et scénario. |
| Navigateur | Chromium avec rendu logiciel SwiftShader. Geste de chute, retour partiel maintenu en pause, comparaison à curseur constant, rotation et recentrage. Les huit combinaisons ont été parcourues en 3D avec mouvement réduit, puis en images fixes au clavier. |
| Solution de repli | Ouverture locale, sous-dossier simulé, WebGL indisponible au démarrage et perte du contexte en cours de séance. Aucun appel vers un service externe pendant les parcours. |
| Mise en page | Absence de débordement horizontal sur la page en images à 320, 360, 375, 390, 430, 560, 640, 768, 930, 941, 1 024, 1 280 et 1 440 px. Vues 3D revues à 390 et 1 280 px. |
| Accessibilité | Tests clavier, retour du focus après passage du modèle aux sources, fermeture par Échap. Aucune violation relevée par les règles automatisées WCAG 2.0 et 2.1 A/AA d’axe-core appliquées à la scène, au mobile en images et aux deux dialogues. |
| Impression | Sortie PDF Chromium inspectée, une page A4 avec trois illustrations, quatre questions et les références courtes. |
| Repos | Aucun appel supplémentaire à la fonction WebGL de dessin indexé pendant la fenêtre observée de 500 ms après stabilisation. |

## Poids et limites

Le GLB compact pèse 159 548 octets. Le calcul WebAssembly pèse 9 915 octets. Ils sont déjà compris dans le script 3D, qui représente 231 064 octets avec gzip niveau 9. L’interface React représente 78 153 octets et sa feuille de style 4 795 octets après la même compression. Les polices et illustrations sont distinctes. Les fichiers de repli s’affichent selon la situation, et les images de la fiche sont chargées à la demande. Les tailles gzip sont locales et dépendent de la configuration du serveur.

La séquence dure nominalement 2,4 secondes. Une trame très lente ne peut faire avancer l’animation que de 120 ms pour ne pas escamoter la chute. En rendu logiciel, la lecture peut donc durer sensiblement plus longtemps. La fluidité sur téléphone physique, les lecteurs d’écran, Safari, Firefox et une projection en conditions réelles restent à évaluer. Les tests automatiques ne valent pas certification d’accessibilité.

Les sources étayent les dimensions décrites. L’utilité pédagogique et la compréhension des deux scénarios doivent encore être discutées avec des personnes concernées et l’équipe.

## Reproduire

Après les étapes du [README](../README.md), utiliser `node tests/parcours.mjs --volume` pour la 3D et `node tests/parcours.mjs --images` pour les contrôles sans accélération. Le script sans option enchaîne les deux. Les vérifications sont locales.
