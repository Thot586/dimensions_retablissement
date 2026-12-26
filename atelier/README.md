# Maquette Blender

Depuis la racine du projet, avec Blender 4.3 ou plus récent et DejaVu Serif Bold installés.

```sh
blender -b --factory-startup -t 6 --python-exit-code 1 --python atelier/boules.py
```

La commande régénère `public/boules.glb`, ignoré par Git. `pieces.py` contient les formes et les matières communes.

## Repères dans Three.js

| Nœud | Origine glTF | Rôle |
| --- | --- | --- |
| `Pied` | `(0, -1,30, 0)` | Socle rond et plaque « Rétablissement », fixes |
| `Plateau` | `(0, 0, 0)` | Tourne autour de son centre et descend |
| `Boule0` à `Boule3` | Centre de chaque boule | Personnelle, clinique, fonctionnelle, sociale |
| `Vide0` à `Vide3` | Centre de chaque boule | Contour en tirets de la boule absente |
| `Appui` | `(0, -1,92, 0)`, au sol | Quatre colonnettes, déployées par l’échelle Y |
