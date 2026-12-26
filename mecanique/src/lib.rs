#![deny(unsafe_code)]

use std::f64::consts::FRAC_PI_2;

pub use exports::{angle, hauteur, pente, renfort};

const FRONTON_HAUT: f64 = 2.76;
const FRONTON_BAS: f64 = 0.73;
const FRONTON_DEMI_LARGEUR: f64 = 6.25 / 2.0;
const PIVOT_Y: f64 = 0.36;
const COLONNE_LONGUEUR: f64 = 2.40;
const CHAPITEAU_RAYON: f64 = 0.36;
const SOULEVEMENT: f64 = 0.028;

const DEBUT_CASCADE: f64 = 0.035;
const RETARD_VOISINE: f64 = 0.087;
const DUREE_PIVOT: f64 = 0.370;
const RENFORT_DEBUT: f64 = 0.020;
const RENFORT_FIN: f64 = 0.240;
const DEBUT_PIVOT_APPUYE: f64 = 0.285;
const FIN_PIVOT_APPUYE: f64 = 0.850;
const DUREE_CHUTE: f64 = 0.365;
const DUREE_PREMIER_REBOND: f64 = 0.105;
const DUREE_SECOND_REBOND: f64 = 0.021;
const DUREE_REDRESSEMENT: f64 = 0.155;

fn temps(t: f64) -> f64 {
    if t.is_nan() { 0.0 } else { t.clamp(0.0, 1.0) }
}

fn progression(t: f64, debut: f64, fin: f64) -> f64 {
    ((t - debut) / (fin - debut)).clamp(0.0, 1.0)
}

fn adoucir(p: f64) -> f64 {
    // Pentes et accélérations nulles aux extrémités de la course.
    (p.powi(3) * (p * (6.0 * p - 15.0) + 10.0)).clamp(0.0, 1.0)
}

fn debut_chute(choix: i32) -> f64 {
    let distance = choix.max(3 - choix);
    DEBUT_CASCADE + f64::from(distance) * RETARD_VOISINE + 0.4 * DUREE_PIVOT
}

fn pente_contact(choix: i32) -> f64 {
    // Une rotation positive abaisse le bord gauche (X négatif).
    0.065 * (1.0 - 2.0 * f64::from(choix) / 3.0)
}

fn pente_fronton(choix: i32, t: f64) -> f64 {
    let depart = debut_chute(choix);
    let contact = depart + DUREE_CHUTE;
    let pente = pente_contact(choix);
    if t < contact {
        let p = progression(t, depart, contact);
        return pente * p * p * (2.0 - p);
    }

    let p = progression(t, contact, contact + DUREE_REDRESSEMENT);
    pente * (1.0 - adoucir(p))
}

fn remontee_bord(pente: f64) -> f64 {
    FRONTON_DEMI_LARGEUR * pente.sin().abs()
}

fn rebond(temps_depuis_contact: f64, duree: f64, acceleration: f64) -> f64 {
    let t = temps_depuis_contact.clamp(0.0, duree);
    0.5 * acceleration * t * (duree - t)
}

mod exports {
    use super::*;

    // Le nom de symbole est l’unique exception au lint unsafe_code pour chaque export.
    // Ces fonctions ne contiennent ni blocs unsafe ni accès mémoire à travers l’ABI.
    #[allow(unsafe_code, reason = "nom de symbole stable pour WebAssembly")]
    #[cfg_attr(target_arch = "wasm32", unsafe(no_mangle))]
    pub extern "C" fn angle(index: i32, choix: i32, appui: i32, t: f64) -> f64 {
        let index = index.clamp(0, 3);
        let choix = choix.clamp(0, 3);
        let t = temps(t);
        if appui == 1 {
            if index != choix {
                return 0.0;
            }
            return FRAC_PI_2 * adoucir(progression(t, DEBUT_PIVOT_APPUYE, FIN_PIVOT_APPUYE));
        }

        let debut = DEBUT_CASCADE + f64::from((index - choix).abs()) * RETARD_VOISINE;
        FRAC_PI_2 * adoucir(progression(t, debut, debut + DUREE_PIVOT))
    }

    #[allow(unsafe_code, reason = "nom de symbole stable pour WebAssembly")]
    #[cfg_attr(target_arch = "wasm32", unsafe(no_mangle))]
    pub extern "C" fn hauteur(choix: i32, appui: i32, t: f64) -> f64 {
        let choix = choix.clamp(0, 3);
        let t = temps(t);
        if appui == 1 {
            let angle = angle(choix, choix, appui, t);
            let sommet = PIVOT_Y + COLONNE_LONGUEUR * angle.cos() + CHAPITEAU_RAYON * angle.sin();
            return FRONTON_HAUT.max(sommet);
        }

        let depart = debut_chute(choix);
        if t < depart {
            return FRONTON_HAUT + SOULEVEMENT * adoucir(progression(t, 0.0, DEBUT_CASCADE));
        }

        let contact = depart + DUREE_CHUTE;
        let hauteur_depart = FRONTON_HAUT + SOULEVEMENT;
        let hauteur_contact = FRONTON_BAS + remontee_bord(pente_contact(choix));
        let hauteur_chute = hauteur_depart - hauteur_contact;
        if t < contact {
            let p = progression(t, depart, contact);
            return hauteur_depart - hauteur_chute * p * p;
        }

        let duree = t - contact;
        let acceleration = 2.0 * hauteur_chute / DUREE_CHUTE.powi(2);
        FRONTON_BAS
            + remontee_bord(pente_fronton(choix, t))
            + rebond(duree, DUREE_PREMIER_REBOND, acceleration)
            + rebond(
                duree - DUREE_PREMIER_REBOND,
                DUREE_SECOND_REBOND,
                acceleration,
            )
    }

    #[allow(unsafe_code, reason = "nom de symbole stable pour WebAssembly")]
    #[cfg_attr(target_arch = "wasm32", unsafe(no_mangle))]
    pub extern "C" fn pente(choix: i32, appui: i32, t: f64) -> f64 {
        if appui == 1 {
            return 0.0;
        }
        pente_fronton(choix.clamp(0, 3), temps(t))
    }

    #[allow(unsafe_code, reason = "nom de symbole stable pour WebAssembly")]
    #[cfg_attr(target_arch = "wasm32", unsafe(no_mangle))]
    pub extern "C" fn renfort(appui: i32, t: f64) -> f64 {
        if appui != 1 {
            return 0.0;
        }
        adoucir(progression(temps(t), RENFORT_DEBUT, RENFORT_FIN))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const TOLERANCE: f64 = 1e-10;

    fn voisin(a: f64, b: f64) {
        assert!((a - b).abs() <= TOLERANCE, "{a} et {b}");
    }

    #[test]
    fn positions_aux_extremes() {
        for choix in 0..4 {
            for appui in 0..=1 {
                for t in [f64::NAN, f64::NEG_INFINITY, -2.0, 0.0] {
                    voisin(hauteur(choix, appui, t), FRONTON_HAUT);
                    voisin(pente(choix, appui, t), 0.0);
                    voisin(renfort(appui, t), 0.0);
                    for index in 0..4 {
                        voisin(angle(index, choix, appui, t), 0.0);
                    }
                }
                for t in [1.0, 2.0, f64::INFINITY] {
                    voisin(pente(choix, appui, t), 0.0);
                    voisin(renfort(appui, t), f64::from(appui));
                    for index in 0..4 {
                        let final_attendu = if appui == 0 || index == choix {
                            FRAC_PI_2
                        } else {
                            0.0
                        };
                        voisin(angle(index, choix, appui, t), final_attendu);
                    }
                    let hauteur_finale = if appui == 0 {
                        FRONTON_BAS
                    } else {
                        FRONTON_HAUT
                    };
                    voisin(hauteur(choix, appui, t), hauteur_finale);
                }
            }
        }
    }

    #[test]
    fn ordre_de_cascade_et_deploiement_du_renfort() {
        for choix in 0_i32..4 {
            for index in 0..4 {
                let debut = DEBUT_CASCADE + f64::from((index - choix).abs()) * RETARD_VOISINE;
                voisin(angle(index, choix, 0, debut), 0.0);
                assert!(angle(index, choix, 0, debut + 0.025) > 0.0);
                voisin(angle(index, choix, 0, debut + DUREE_PIVOT), FRAC_PI_2);
            }

            voisin(renfort(1, RENFORT_FIN), 1.0);
            voisin(angle(choix, choix, 1, DEBUT_PIVOT_APPUYE), 0.0);
            assert!(angle(choix, choix, 1, DEBUT_PIVOT_APPUYE + 0.025) > 0.0);
        }
    }

    #[test]
    fn degagement_des_colonnes_sous_la_face_inferieure() {
        const COLONNES_X: [f64; 4] = [-2.25, -0.75, 0.75, 2.25];
        const FRONTON_DEMI_PROFONDEUR: f64 = 1.04 / 2.0;

        for appui in 0..=1 {
            for choix in 0..4 {
                for pas in 0..=5000 {
                    let t = f64::from(pas) / 5000.0;
                    let y = hauteur(choix, appui, t);
                    let beta = pente(choix, appui, t);
                    let pente_plan = beta.tan();
                    assert!(y - remontee_bord(beta) >= FRONTON_BAS - TOLERANCE);

                    for (index, x) in COLONNES_X.into_iter().enumerate() {
                        let a = angle(index as i32, choix, appui, t);
                        let (sin, cos) = a.sin_cos();
                        let sommet = COLONNE_LONGUEUR * cos + CHAPITEAU_RAYON * sin;
                        // Dans la tranche Z du fronton, Y sin(a) - Z cos(a) <= rayon.
                        let sommet_dans_tranche =
                            (FRONTON_DEMI_PROFONDEUR * cos + CHAPITEAU_RAYON) / sin;
                        let plafond_colonne = PIVOT_Y + sommet.min(sommet_dans_tranche);
                        let plan_minimum = y + x * pente_plan - CHAPITEAU_RAYON * pente_plan.abs();
                        assert!(
                            plafond_colonne <= plan_minimum + TOLERANCE,
                            "choix {choix}, appui {appui}, t {t}, colonne {index}, \
                             Y maximal {plafond_colonne}, plan {plan_minimum}"
                        );
                    }
                }
            }
        }
    }

    #[test]
    fn premier_contact_du_cote_choisi_puis_rebond() {
        for choix in 0..4 {
            let contact = debut_chute(choix) + DUREE_CHUTE;
            let pente = pente(choix, 0, contact);
            assert_eq!(pente.is_sign_positive(), choix < 2);
            voisin(
                hauteur(choix, 0, contact) - remontee_bord(pente),
                FRONTON_BAS,
            );
            let pointe = contact + DUREE_PREMIER_REBOND / 2.0;
            assert!(hauteur(choix, 0, pointe) - remontee_bord(pente_fronton(choix, pointe)) > 0.76);
            voisin(hauteur(choix, 0, contact + DUREE_REDRESSEMENT), FRONTON_BAS);
        }
    }
}
