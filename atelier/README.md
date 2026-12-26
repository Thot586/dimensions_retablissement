# Maquette Blender

Depuis la racine du projet, avec Blender 4.3 et DejaVu Serif Bold installés.

```sh
blender -b --factory-startup -t 6 --python-exit-code 1 --python atelier/modele.py
```

La commande régénère `public/temple.glb`. Pour conserver une scène Blender, ajouter `-- --blend`. Un aperçu en trois quarts peut être produit avec `-- --preview atelier/apercu.png`. L’option `--font` prend le chemin de DejaVu Serif Bold si la police est installée ailleurs que dans `/usr/share/fonts/truetype/dejavu`.

## Repères dans Three.js

| Nœud | Origine glTF | Mouvement |
| --- | --- | --- |
| `Socle` | `(0, 0, 0)` | Plateau supérieur à `y = 0`, seuil des butées à `y = 0,73` |
| `Pilier0` à `Pilier3` | `x = -2,25 ; -0,75 ; 0,75 ; 2,25`, `y = 0,36`, `z = 0` | Une rotation locale de `+π/2` autour de X les couche vers `+Z` |
| `Fronton` | `(0, 2,76, 0)` | Translation verticale depuis le dessous du bloc |
| `Renfort` | `(0, 0, 0)` | Vérins à `z = -0,33`, hauteur nominale de `2,76`, déploiement par l’échelle Y |

Le GLB contient sept maillages et vingt-trois primitives de matériau. Gérer la visibilité du renfort et l’éclairage dans Three.js.
