"""Construit le plateau aux quatre boules. Chaque boule est faite de trois tranches."""

import math
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from modele import FONT, PROJECT, Piece, axle, cylinder, lettering, material, slab, turned  # noqa: E402

RAYON = 0.76
COUPES = (-0.14, 0.30)
JEU = 0.018
CENTRE = 0.90
# Le vécu personnel est au centre, comme dans la figure de Franck et Gilliot (2017).
PLACES = ((0, -0.1, 0.50), (-2.12, -1.12, 0), (0, 2.28, 0), (2.12, -1.12, 0))


def tranche(bas, haut):
    """Profil d'une tranche de sphère aux arêtes adoucies."""
    rayon = lambda y: math.sqrt(max(RAYON**2 - y * y, 0))
    arete = 0.02
    points = []
    if bas > -RAYON:
        points.append((bas, rayon(bas) - arete))
    debut = bas + arete if bas > -RAYON else -RAYON
    fin = haut - arete if haut < RAYON else RAYON
    for i in range(13):
        part = i / 12
        if bas <= -RAYON or haut >= RAYON:
            a, b = math.asin(debut / RAYON), math.asin(fin / RAYON)
            y = RAYON * math.sin(a + (b - a) * part)
        else:
            y = debut + (fin - debut) * part
        points.append((y, max(rayon(y), 0.004)))
    if haut < RAYON:
        points.append((haut, rayon(haut) - arete))
    return points


TRANCHES = ((-RAYON, COUPES[0] - JEU), (COUPES[0] + JEU, COUPES[1] - JEU), (COUPES[1] + JEU, RAYON))


def tirets(piece, finish, y, rayon, x, z, nombre=22):
    """Un cercle en tirets : la place d'une tranche absente."""
    fil = 0.017
    for tiret in range(nombre):
        depart = math.tau * tiret / nombre
        anneaux = []
        for pas in range(5):
            angle = depart + math.tau / nombre * 0.6 * pas / 4
            anneaux.append([
                (x + (rayon + fil * math.cos(t)) * math.cos(angle), y + fil * math.sin(t),
                 z + (rayon + fil * math.cos(t)) * math.sin(angle))
                for t in (math.tau * k / 8 for k in range(8))
            ])
        piece.loft(anneaux, finish)


def anneau(piece, finish, y, rayon, fil=0.013, pas=64):
    """Un jonc fermé, sans fond : il ne cache pas la tranche."""
    points = [
        ((rayon + fil * math.cos(t)) * math.cos(a), y + fil * math.sin(t),
         (rayon + fil * math.cos(t)) * math.sin(a))
        for a in (math.tau * i / pas for i in range(pas)) for t in (math.tau * k / 8 for k in range(8))
    ]
    faces = [
        (i * 8 + k, i * 8 + (k + 1) % 8, (i + 1) % pas * 8 + (k + 1) % 8, (i + 1) % pas * 8 + k)
        for i in range(pas) for k in range(8)
    ]
    piece.add(points, faces, finish, True)


def meridiens(piece, finish, bas, haut, x, z, nombre=8):
    fil = 0.013
    for meridien in range(nombre):
        angle = math.tau * (meridien + 0.5) / nombre
        a = math.asin(max(bas, -RAYON * 0.97) / RAYON)
        b = math.asin(min(haut, RAYON * 0.97) / RAYON)
        compte = max(2, round((b - a) * RAYON / 0.13))
        for k in range(compte):
            anneaux = []
            for pas in range(4):
                latitude = a + (b - a) * (k + 0.2 + 0.6 * pas / 3) / compte
                r, y = RAYON * math.cos(latitude), RAYON * math.sin(latitude)
                ring = []
                for t in (math.tau * q / 6 for q in range(6)):
                    hors, cote = fil * math.cos(t), fil * math.sin(t)
                    ring.append((
                        x + (r + hors) * math.cos(angle) - cote * math.sin(angle), y,
                        z + (r + hors) * math.sin(angle) + cote * math.cos(angle),
                    ))
                anneaux.append(ring)
            piece.loft(anneaux, finish)


def construire():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    gold = material("Laiton satiné", "D6AB61", 0.75, 0.30)
    petrol = material("Laque pétrole", "133F43", 0.09, 0.30)
    deep = material("Pétrole sombre", "0D292D", 0.06, 0.32)
    pearl = material("Ivoire poli", "EFE4CB", 0.00, 0.36)
    emaux = [material(n, c, 0.04, 0.42) for n, c in (
        ("Émail jade", "4A8273"), ("Émail terre cuite", "AD6B5A"),
        ("Émail paille", "D3B46E"), ("Émail bleu ardoise", "587C98"))]
    encres = [material("Encre " + str(i), c, 0, 0.5) for i, c in enumerate(
        ("166552", "9C412D", "7E5113", "295F8A"))]
    verres = [material("Verre " + str(i), c, 0, 0.15) for i, c in enumerate(
        ("4A8273", "AD6B5A", "D3B46E", "587C98"))]

    font = bpy.data.fonts.load(str(FONT))
    pied = Piece("Pied", (0, -1.30, 0))
    turned(pied, deep, [(-0.62, 2.50), (-0.60, 2.54), (-0.55, 2.54)], segments=96)
    turned(pied, gold, [(-0.555, 2.55), (-0.54, 2.565), (-0.525, 2.55)], segments=96)
    turned(pied, petrol, [(-0.53, 2.52), (-0.50, 2.54), (-0.14, 2.54), (-0.11, 2.52)], segments=96)
    turned(pied, gold, [(-0.115, 2.54), (-0.095, 2.555), (-0.075, 2.54)], segments=96)
    turned(pied, petrol, [(-0.08, 2.50), (-0.04, 2.48), (0.0, 2.40)], segments=96)
    slab(pied, petrol, 3.58, 1.00, -0.575, -0.055, 0.10, 0.014, z=2.13)
    slab(pied, gold, 3.60, 0.06, -0.575, -0.045, 0.028, 0.012, z=2.59)
    slab(pied, deep, 3.54, 0.10, -0.545, -0.075, 0.030, 0.012, z=2.615)
    lettering(pied, gold, font, "Rétablissement", (0, -0.310, 2.668), 3.10, 0.215, 0.022)
    turned(pied, gold, [(-0.01, 0.92), (0.03, 0.95), (0.06, 0.92), (0.09, 0.72), (0.12, 0.70)], segments=48)
    turned(pied, petrol, [(0.11, 0.70), (0.22, 0.58), (0.45, 0.36), (0.66, 0.27)], segments=48)
    turned(pied, gold, [(0.64, 0.27), (0.68, 0.31), (0.73, 0.31), (0.77, 0.27)], segments=48)
    turned(pied, gold, [(0.76, 0.20), (0.84, 0.235), (0.93, 0.24), (1.02, 0.22)], segments=32)
    pied.build()

    # Le plateau tourne autour de la rotule, à l'origine.
    plateau = Piece("Plateau", (0, 0, 0))
    turned(plateau, gold, [(-0.31, 0.38), (-0.27, 0.42), (-0.22, 0.42)], segments=48)
    turned(plateau, deep, [(-0.24, 3.18), (-0.20, 3.32), (-0.16, 3.36)], segments=120)
    turned(plateau, gold, [(-0.165, 3.38), (-0.150, 3.392), (-0.135, 3.38)], segments=120)
    turned(plateau, petrol, [(-0.14, 3.37), (-0.12, 3.39), (-0.045, 3.39), (-0.03, 3.375)], segments=120)
    turned(plateau, gold, [(-0.035, 3.35), (-0.012, 3.365), (0.006, 3.35), (0.002, 3.32)], segments=120)
    turned(plateau, pearl, [(-0.01, 3.30), (0.012, 3.30), (0.016, 3.285)], segments=120)
    for x, z, _ in PLACES[1:]:
        longueur = math.hypot(x, z)
        nx, nz = -z / longueur * 0.026, x / longueur * 0.026
        bas = [(nx, 0.012, nz), (x + nx, 0.012, z + nz), (x - nx, 0.012, z - nz), (-nx, 0.012, -nz)]
        plateau.loft([bas, [(a, 0.024, c) for a, _, c in bas]], gold, smooth=False)
    for x, z, h in PLACES:
        if h:
            turned(plateau, petrol, [(0.0, 0.62), (0.03, 0.65), (h - 0.03, 0.55), (h, 0.53)], x, z, 48)
        turned(plateau, gold, [
            (h - 0.01, 0.46), (h + 0.03, 0.50), (h + 0.06, 0.50), (h + 0.09, 0.44),
            (h + 0.13, 0.36), (h + 0.17, 0.37), (h + 0.205, 0.40), (h + 0.22, 0.39), (h + 0.21, 0.34),
            (h + 0.16, 0.22)], x, z, 48)
    plateau.build()

    for i, (x, z, h) in enumerate(PLACES):
        y = h + CENTRE
        axe = Piece(f"Axe{i}", (x, y, z))
        cylinder(axe, gold, -RAYON - 0.02, RAYON - 0.12, 0.055, 0.010, segments=20)
        for coupe in COUPES:
            anneau(axe, gold, coupe, math.sqrt(RAYON**2 - coupe**2) - 0.013)
        axe.build()
        for k, (bas, haut) in enumerate(TRANCHES):
            pleine = Piece(f"Pleine{i}{k}", (x, y, z))
            turned(pleine, emaux[i], tranche(bas, haut), segments=64)
            # La coupe est claire, comme celle d'un fruit : on voit qu'un morceau est parti.
            for face, sens in ((bas, -1), (haut, 1)):
                if abs(face) < RAYON:
                    r = math.sqrt(RAYON**2 - face * face) - 0.05
                    turned(pleine, pearl, sorted([(face - sens * 0.004, r), (face + sens * 0.005, r - 0.006)]), segments=56)
            pleine.build()
            vide = Piece(f"Vide{i}{k}", (x, y, z))
            turned(vide, verres[i], tranche(bas, haut), segments=48)
            for bord in (bas, haut):
                if abs(bord) < RAYON:
                    tirets(vide, encres[i], bord, math.sqrt(RAYON**2 - bord**2), 0, 0)
            meridiens(vide, encres[i], bas, haut, 0, 0)
            vide.build()


if __name__ == "__main__":
    construire()
    bpy.ops.export_scene.gltf(
        filepath=str(PROJECT / "public" / "boules.glb"), export_format="GLB", export_yup=True,
        export_animations=False, export_cameras=False, export_lights=False)
