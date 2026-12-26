# Mouvement de la miniature

Le module Rust fournit des positions absolues pour une séquence de 2,4 secondes. Il suffit de lui passer `t` entre 0 et 1 pour lire une pose. Le même appel restitue la même pose pendant la lecture, la pause ou le déplacement du curseur dans les deux sens.

## Exports WebAssembly

| Export | Signature | Valeur |
| --- | --- | --- |
| `angle` | `(index: i32, choix: i32, appui: i32, t: f64) -> f64` | Rotation de la colonne autour de X, de 0 à π/2 radians vers +Z. |
| `hauteur` | `(choix: i32, appui: i32, t: f64) -> f64` | Coordonnée Y du centre de la face inférieure du fronton, avec le dessus du socle à Y = 0. |
| `pente` | `(choix: i32, appui: i32, t: f64) -> f64` | Rotation du fronton autour de Z, en radians, appliquée autour du centre de sa face inférieure. |
| `renfort` | `(appui: i32, t: f64) -> f64` | Fraction de course du renfort télescopique arrière, entre 0 et 1. |

Les quatre index suivent l’axe X croissant de la scène, de −2,25 à +2,25. `choix` désigne la colonne actionnée en premier. `appui = 1` déploie le renfort. Les index sont bornés entre 0 et 3, le temps entre 0 et 1. Une valeur de temps `NaN` donne la pose initiale.

## Jalons

| Séquence | Événement | t | Temps écoulé |
| --- | --- | ---: | ---: |
| Sans appui | Début du pivot de la colonne choisie | 0,035 | 0,08 s |
| Sans appui | Retard de départ par intervalle entre colonnes | 0,087 | 0,21 s |
| Sans appui | Durée du pivot d’une colonne | 0,370 | 0,89 s |
| Sans appui | Début de chute, choix intérieur / extérieur | 0,357 / 0,444 | 0,86 / 1,07 s |
| Sans appui | Premier contact, choix intérieur / extérieur | 0,722 / 0,809 | 1,73 / 1,94 s |
| Sans appui | Repos à Y = 0,73, choix intérieur / extérieur | 0,877 / 0,964 | 2,10 / 2,31 s |
| Avec appui | Déploiement du renfort | 0,020–0,240 | 0,05–0,58 s |
| Avec appui | Pivot de la colonne choisie | 0,285–0,850 | 0,68–2,04 s |

Les colonnes à égale distance démarrent ensemble. Sans appui, le fronton se soulève de 0,028 unité pour dégager les chapiteaux, puis descend suivant une parabole. Le bord du côté choisi touche en premier. Deux courts rebonds et un redressement amorti précèdent l’arrêt. Avec appui, le fronton est maintenu à Y = 2,76 et se soulève légèrement pendant le passage du chapiteau, d’environ 0,027 unité au maximum.

Le module prescrit les poses par des courbes cinématiques. La pesanteur effective, la mise en rotation et les rebonds donnent une chorégraphie lisible sans simulation des forces de la tringlerie. Le test de dégagement borne le haut des colonnes à l’intérieur de la profondeur du fronton, pour un pivot à Y = 0,36, une longueur de 2,40 et un rayon maximal de 0,36. Il vérifie 5 001 poses par combinaison de choix et d’appui. Les pieds de réception doivent être placés hors des enveloppes balayées par les colonnes.

## Recompiler

Depuis la racine du projet, avec Rust 1.85 ou ultérieur.

```sh
rustup target add wasm32-unknown-unknown
cargo test --locked --manifest-path mecanique/Cargo.toml
cargo build --locked --release --target wasm32-unknown-unknown --manifest-path mecanique/Cargo.toml
cp mecanique/target/wasm32-unknown-unknown/release/mouvement.wasm public/mouvement.wasm
```

Le module est un `cdylib` sans dépendance Cargo. Les quatre attributs d’export déclarent des noms de symboles stables pour JavaScript. Le code de calcul est en Rust sûr.
