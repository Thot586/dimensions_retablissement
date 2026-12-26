"""Construit la maquette et exporte les pièces animables dans le repère glTF."""

import argparse
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector


ATELIER = Path(__file__).resolve().parent
PROJECT = ATELIER.parent
COLUMN_X = (-2.25, -0.75, 0.75, 2.25)
FONT = Path("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf")


def blender_coordinates(position):
    x, y, z = position
    return (x, -z, y)


def linear_channel(value):
    ratio = value / 255
    return ratio / 12.92 if ratio <= 0.04045 else ((ratio + 0.055) / 1.055) ** 2.4


def material(name, color, metallic=0, roughness=0.36):
    rgb = tuple(linear_channel(int(color[i:i + 2], 16)) for i in (0, 2, 4))
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*rgb, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Roughness"].default_value = roughness
    return result


class Piece:
    """Géométrie locale en Y vertical et Z vers l'avant."""

    def __init__(self, name, origin=(0, 0, 0)):
        self.name = name
        self.origin = origin
        self.points = []
        self.faces = []
        self.face_materials = []
        self.smoothing = []
        self.materials = []

    def add(self, points, faces, finish, smooth=False):
        first = len(self.points)
        self.points.extend(points)
        self.faces.extend(tuple(first + index for index in face) for face in faces)
        if finish not in self.materials:
            self.materials.append(finish)
        self.face_materials.extend([self.materials.index(finish)] * len(faces))
        if isinstance(smooth, list):
            self.smoothing.extend(smooth)
        else:
            self.smoothing.extend([smooth] * len(faces))

    def loft(self, rings, finish, smooth=True):
        count = len(rings[0])
        last = (len(rings) - 1) * count
        faces = [tuple(range(count))]
        for start in range(0, last, count):
            for index in range(count):
                current = start + index
                following = start + (index + 1) % count
                faces.append((current, current + count, following + count, following))
        faces.append(tuple(reversed(range(last, last + count))))
        self.add(
            [point for ring in rings for point in ring],
            faces,
            finish,
            [False] + [smooth] * (len(faces) - 2) + [False],
        )

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([blender_coordinates(point) for point in self.points], [], self.faces)
        for finish in self.materials:
            mesh.materials.append(finish)
        for polygon, finish_index, smooth in zip(
            mesh.polygons, self.face_materials, self.smoothing
        ):
            polygon.material_index = finish_index
            polygon.use_smooth = smooth
        mesh.update()
        result = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(result)
        result.location = blender_coordinates(self.origin)
        return result


def rounded_rectangle(width, depth, radius, elevation, x, z, subdivisions):
    half_width = width / 2 - radius
    half_depth = depth / 2 - radius
    centers = ((1, 1), (-1, 1), (-1, -1), (1, -1))
    return [
        (
            x + sx * half_width + radius * math.cos(angle),
            elevation,
            z + sz * half_depth + radius * math.sin(angle),
        )
        for quadrant, (sx, sz) in enumerate(centers)
        for subdivision in range(subdivisions + 1)
        for angle in ((quadrant + subdivision / subdivisions) * math.pi / 2,)
    ]


def slab(piece, finish, width, depth, lower, upper, radius, bevel, x=0, z=0):
    bevel = min(bevel, (upper - lower) / 2 - 0.0001)
    inset = [(bevel, 0), (0, bevel)]
    if bevel > 0.011:
        inset.insert(1, (0.292893 * bevel, 0.292893 * bevel))
    subdivisions = 4 if radius > 0.16 else 3
    layers = (
        [(lower + dy, offset) for offset, dy in inset]
        + [(upper - dy, offset) for offset, dy in reversed(inset)]
    )
    piece.loft([
        rounded_rectangle(width - 2 * offset, depth - 2 * offset, radius - offset, y, x, z, subdivisions)
        for y, offset in layers
    ], finish)


def turned(piece, finish, profile, x=0, z=0, segments=24, axle_y=None):
    """Empile des sections circulaires. Un axe horizontal court selon X."""
    rings = []
    for elevation, radius in profile:
        ring = []
        for index in range(segments):
            angle = math.tau * index / segments
            first = radius * math.cos(angle)
            second = radius * math.sin(angle)
            if axle_y is not None:
                ring.append((x + elevation, axle_y + first, z - second))
            else:
                ring.append((x + first, elevation, z + second))
        rings.append(ring)
    piece.loft(rings, finish)


def cylinder(piece, finish, lower, upper, radius, bevel, x=0, z=0, segments=16):
    turned(piece, finish, [
        (lower, radius - bevel),
        (lower + 0.4 * bevel, radius - 0.3 * bevel),
        (lower + bevel, radius),
        (upper - bevel, radius),
        (upper - 0.4 * bevel, radius - 0.3 * bevel),
        (upper, radius - bevel),
    ], x, z, segments)


def axle(piece, finish, left, right, y, z, radius, bevel):
    turned(piece, finish, [
        (left, radius - bevel),
        (left + 0.4 * bevel, radius - 0.3 * bevel),
        (left + bevel, radius),
        (right - bevel, radius),
        (right - 0.4 * bevel, radius - 0.3 * bevel),
        (right, radius - bevel),
    ], z=z, segments=14, axle_y=y)


def plate(piece, finish, outline, rear, front):
    """Extrude un contour antihoraire dessiné dans le plan frontal."""
    count = len(outline)
    points = [(x, y, z) for z in (rear, front) for x, y in outline]
    faces = [tuple(reversed(range(count)))]
    for index in range(count):
        following = (index + 1) % count
        faces.append((index, following, following + count, index + count))
    faces.append(tuple(range(count, 2 * count)))
    piece.add(points, faces, finish)


def lettering(piece, finish, font, body, position, width, height, relief, horizontal=False):
    curve = bpy.data.curves.new("Lettres sculptées", "FONT")
    curve.body = body
    curve.font = font
    curve.space_character = 1.04
    curve.resolution_u = 3
    curve.extrude = 0.011
    curve.bevel_depth = 0.0040
    curve.bevel_resolution = 0
    obj = bpy.data.objects.new("Gabarit typographique", curve)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    corners = [tuple(vertex.co) for vertex in mesh.vertices]
    minima = [min(point[i] for point in corners) for i in range(3)]
    maxima = [max(point[i] for point in corners) for i in range(3)]
    span_x, span_y, span_z = (high - low for low, high in zip(minima, maxima))
    scale = min(height / span_y, width / span_x)
    center_x = (minima[0] + maxima[0]) / 2
    center_y = (minima[1] + maxima[1]) / 2
    x, y, z = position
    points = []
    for px, py, pz in corners:
        tx = (px - center_x) * scale
        ty = (py - center_y) * scale
        tz = (pz - minima[2]) * relief / span_z
        points.append((x + tx, y + tz, z - ty) if horizontal else (x + tx, y + ty, z + tz))
    piece.add(points, [tuple(face.vertices) for face in mesh.polygons], finish)
    obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def build_base(palette, font):
    gold, petrol, deep, stone, pearl = palette
    base = Piece("Socle")
    for finish, width, depth, lower, upper, radius, bevel in [
        (deep, 6.60, 3.84, -0.65, -0.57, 0.28, 0.022),
        (petrol, 6.72, 3.95, -0.57, -0.49, 0.28, 0.025),
        (gold, 6.74, 3.97, -0.49, -0.466, 0.28, 0.008),
        (deep, 6.72, 3.95, -0.466, -0.245, 0.28, 0.027),
        (gold, 6.74, 3.97, -0.247, -0.222, 0.28, 0.007),
        (petrol, 6.80, 4.03, -0.221, -0.145, 0.30, 0.024),
        (gold, 6.75, 3.98, -0.147, -0.120, 0.29, 0.009),
        (stone, 6.73, 3.96, -0.124, 0, 0.28, 0.048),
    ]:
        slab(base, finish, width, depth, lower, upper, radius, bevel, z=0.965)

    slab(base, gold, 6.20, 0.365, -0.002, 0.013, 0.129, 0.006, z=2.65)
    slab(base, petrol, 6.146, 0.313, 0.009, 0.025, 0.105, 0.006, z=2.65)
    for index, x in enumerate(COLUMN_X):
        slab(base, gold, 0.036, 1.50, -0.003, 0.006, 0.016, 0.002, x, z=1.378)
        # Les paliers fixes restent de part et d'autre du volume de rotation.
        for wing in (-1, 1):
            wing_x = x + wing * 0.420
            slab(base, gold, 0.123, 0.410, -0.005, 0.034, 0.047, 0.011, wing_x, z=-0.024)
            slab(base, petrol, 0.110, 0.205, 0.025, 0.263, 0.036, 0.012, wing_x, z=0)
            slab(base, gold, 0.111, 0.197, 0.222, 0.361, 0.038, 0.013, wing_x, z=0)
            axle(base, gold, wing_x - 0.060, wing_x + 0.060, 0.36, 0, 0.104, 0.014)
            cylinder(base, gold, 0.031, 0.049, 0.023, 0.005, wing_x, 0.117, 12)
        axle(base, gold, x - 0.470, x + 0.470, 0.36, 0, 0.048, 0.010)
        slab(base, gold, 0.374, 0.224, 0.025, 0.032, 0.064, 0.003, x, z=2.65)
        slab(base, pearl, 0.342, 0.194, 0.030, 0.039, 0.057, 0.003, x, z=2.65)
        lettering(
            base, deep, font, ("I", "II", "III", "IV")[index],
            (x, 0.038, 2.65), 0.245, 0.109, 0.009, horizontal=True,
        )

    for left, right in zip(COLUMN_X, COLUMN_X[1:]):
        axle(base, gold, left + 0.462, right - 0.462, 0.36, 0, 0.031, 0.008)
        middle = (left + right) / 2
        axle(base, petrol, middle - 0.079, middle + 0.079, 0.36, 0, 0.043, 0.006)
        for center in (middle - 0.074, middle + 0.074):
            axle(base, gold, center - 0.011, center + 0.011, 0.36, 0, 0.047, 0.004)

    for x in (-2.87, 2.87):
        slab(base, gold, 0.277, 0.329, 0, 0.054, 0.076, 0.013, x, z=0)
        slab(base, petrol, 0.181, 0.225, 0.044, 0.645, 0.049, 0.029, x, z=0)
        slab(base, gold, 0.203, 0.257, 0.620, 0.690, 0.055, 0.015, x, z=0)
        slab(base, deep, 0.204, 0.260, 0.684, 0.730, 0.053, 0.011, x, z=0)

    return base.build()


def build_column(index, enamel, gold, deep):
    column = Piece(f"Pilier{index}", (COLUMN_X[index], 0.36, 0))
    turned(column, gold, [
        (0.000, 0.178), (0.018, 0.250), (0.037, 0.330),
        (0.057, 0.356), (0.085, 0.356), (0.103, 0.334),
        (0.110, 0.319),
    ])
    turned(column, deep, [(0.108, 0.319), (0.124, 0.319), (0.132, 0.312)])
    turned(column, gold, [
        (0.130, 0.312), (0.145, 0.327), (0.157, 0.327),
        (0.180, 0.302), (0.205, 0.282), (0.231, 0.278),
        (0.255, 0.302), (0.275, 0.312), (0.294, 0.310),
        (0.311, 0.293), (0.320, 0.283),
    ])
    turned(column, enamel, [(0.313, 0.281), (0.335, 0.289), (0.366, 0.289)])

    flutes = 16
    samples = 6
    ring_profile = [
        (0.354, 0.289, 0.00),
        (0.380, 0.293, 0.11),
        (0.438, 0.296, 0.95),
        (0.515, 0.295, 1.00),
        (1.145, 0.288, 1.00),
        (1.910, 0.267, 1.00),
        (1.993, 0.265, 0.93),
        (2.062, 0.261, 0.12),
        (2.080, 0.261, 0.00),
    ]
    rings = []
    for y, rim, flute_strength in ring_profile:
        ring = []
        for index_around in range(flutes * samples):
            angle = math.tau * index_around / (flutes * samples) + math.pi / 2
            groove = (0.039, 0.021, 0.003, 0, 0.003, 0.021)[index_around % samples]
            radius = rim - groove * flute_strength
            ring.append((radius * math.cos(angle), y, radius * math.sin(angle)))
        rings.append(ring)
    column.loft(rings, enamel)

    turned(column, gold, [
        (2.069, 0.263), (2.085, 0.282), (2.105, 0.285),
        (2.126, 0.268), (2.146, 0.264), (2.180, 0.280),
        (2.209, 0.312), (2.229, 0.328), (2.243, 0.328),
        (2.254, 0.317),
    ])
    turned(column, deep, [(2.252, 0.318), (2.273, 0.318), (2.282, 0.335)])
    turned(column, gold, [
        (2.278, 0.334), (2.302, 0.357), (2.336, 0.357),
        (2.352, 0.343), (2.363, 0.331), (2.375, 0.334),
        (2.388, 0.348), (2.400, 0.340), (2.400, 0.268), (2.384, 0.256),
    ])
    # Le lit d'attente, visible quand le pilier est couché : une pastille d'émail
    # et, au centre, la mortaise du goujon. Rien ne dépasse 2.400, où pose le toit.
    turned(column, enamel, [(2.380, 0.246), (2.392, 0.246), (2.396, 0.240)])
    turned(column, gold, [(2.392, 0.090), (2.398, 0.086)])
    turned(column, deep, [(2.394, 0.062), (2.399, 0.060)])
    return column.build()


def build_fronton(palette, font):
    gold, petrol, deep, _, _ = palette
    fronton = Piece("Fronton", (0, 2.76, 0))
    for finish, width, depth, low, high, radius, bevel in [
        (deep, 5.94, 0.875, 0.000, 0.082, 0.086, 0.020),
        (gold, 6.035, 0.951, 0.076, 0.109, 0.089, 0.010),
        (petrol, 6.06, 0.969, 0.108, 0.143, 0.089, 0.010),
        (petrol, 6.08, 0.949, 0.140, 0.432, 0.080, 0.019),
        (gold, 6.105, 0.994, 0.431, 0.454, 0.089, 0.006),
        (deep, 6.17, 1.008, 0.453, 0.493, 0.095, 0.014),
        (petrol, 6.25, 1.04, 0.490, 0.541, 0.098, 0.015),
        (gold, 6.215, 1.017, 0.537, 0.562, 0.091, 0.007),
    ]:
        slab(fronton, finish, width, depth, low, high, radius, bevel)

    slab(fronton, deep, 4.98, 0.07, 0.145, 0.411, 0.024, 0.011, z=0.457)
    lettering(fronton, gold, font, "Rétablissement", (0, 0.276, 0.487), 4.77, 0.239, 0.024)
    for direction in (-1, 1):
        center = direction * 2.746
        center_y = 0.276
        plate(fronton, gold, [
            (center - 0.175, center_y),
            (center, center_y - 0.045),
            (center + 0.175, center_y),
            (center, center_y + 0.045),
        ], 0.474, 0.494)

    for finish, half_width, bottom, ridge, rear, front in [
        (petrol, 3.125, 0.554, 1.131, -0.484, 0.457),
        (gold, 3.102, 0.563, 1.121, 0.455, 0.488),
        (deep, 2.878, 0.587, 1.079, 0.486, 0.496),
        (gold, 2.749, 0.601, 1.051, 0.492, 0.501),
        (petrol, 2.668, 0.611, 1.034, 0.499, 0.509),
    ]:
        plate(fronton, finish, [(-half_width, bottom), (half_width, bottom), (0, ridge)], rear, front)

    sun_y = 0.652
    radius = 0.111
    semicircle = [
        (radius * math.cos(index * math.pi / 24), sun_y + radius * math.sin(index * math.pi / 24))
        for index in range(25)
    ]
    plate(fronton, gold, semicircle, 0.508, 0.520)
    plate(fronton, gold, [(-0.219, 0.640), (0.219, 0.640), (0.219, 0.650), (-0.219, 0.650)],
          0.509, 0.518)
    for degree in (15, 34, 52, 70, 90, 110, 128, 146, 165):
        angle = math.radians(degree)
        dx, dy = math.cos(angle), math.sin(angle)
        outer = 0.242 if degree in (15, 52, 90, 128, 165) else 0.209
        inner = 0.140
        half_width = 0.0086
        outline = [
            (inner * dx + half_width * dy, sun_y + inner * dy - half_width * dx),
            (outer * dx, sun_y + outer * dy),
            (inner * dx - half_width * dy, sun_y + inner * dy + half_width * dx),
        ]
        plate(fronton, gold, outline, 0.508, 0.520)

    return fronton.build()


def build_braces(gold, petrol, deep):
    braces = Piece("Renfort")
    for x in (-1.50, 1.50):
        z = -0.33
        for finish, lower, upper, radius, bevel in [
            (gold, 0.000, 0.080, 0.140, 0.015),
            (deep, 0.066, 0.149, 0.116, 0.013),
            (gold, 0.138, 0.198, 0.095, 0.009),
            (petrol, 0.174, 1.282, 0.071, 0.021),
            (gold, 1.194, 1.291, 0.085, 0.014),
            (gold, 1.274, 2.611, 0.044, 0.010),
            (deep, 2.570, 2.658, 0.067, 0.013),
            (gold, 2.642, 2.760, 0.113, 0.016),
        ]:
            cylinder(braces, finish, lower, upper, radius, bevel, x, z)
    return braces.build()


def build_model(font_path):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    gold = material("Laiton satiné", "D6AB61", 0.75, 0.30)
    petrol = material("Laque pétrole", "133F43", 0.09, 0.30)
    deep = material("Pétrole sombre", "0D292D", 0.06, 0.32)
    stone = material("Pierre ivoire", "E4D9C1", 0.00, 0.40)
    pearl = material("Ivoire poli", "F2E6C9", 0.00, 0.32)
    enamels = [
        material(name, color, 0.06, 0.30)
        for name, color in [
            ("Émail jade", "4A8273"), ("Émail terre cuite", "B96F5B"),
            ("Émail paille", "D3B46E"), ("Émail bleu ardoise", "587C98"),
        ]
    ]
    font = bpy.data.fonts.load(str(font_path))
    palette = (gold, petrol, deep, stone, pearl)
    build_base(palette, font)
    for index, enamel in enumerate(enamels):
        build_column(index, enamel, gold, deep)
    build_fronton(palette, font)
    return build_braces(gold, petrol, deep)


def aim(obj, point):
    destination = Vector(blender_coordinates(point))
    obj.rotation_euler = (destination - obj.location).to_track_quat("-Z", "Y").to_euler()


def preview(braces, output):
    bpy.data.objects.remove(braces, do_unlink=True)
    stage = Piece("Studio de contrôle")
    slab(stage, material("Fond chaud", "D5D0C6", roughness=0.74), 200, 200,
         -0.702, -0.653, 1, 0.015)
    stage.build()

    shot = bpy.context.scene
    camera_data = bpy.data.cameras.new("Trois quarts")
    camera = bpy.data.objects.new("Trois quarts", camera_data)
    shot.collection.objects.link(camera)
    camera.location = blender_coordinates((4.8, 6.5, 14.8))
    aim(camera, (0, 1.35, 0.62))
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 8.60
    shot.camera = camera

    for name, position, power, size, tint in [
        ("Diffuseur principal", (-3.8, 7.3, 5.9), 1150, 5.8, (1.0, 0.90, 0.79)),
        ("Réflecteur frontal", (4.8, 3.7, 7.9), 670, 5.2, (0.79, 0.88, 1.0)),
        ("Contre-jour", (1.5, 6.6, -3.4), 1400, 4.2, (1.0, 0.92, 0.82)),
    ]:
        data = bpy.data.lights.new(name, "AREA")
        light = bpy.data.objects.new(name, data)
        shot.collection.objects.link(light)
        light.location = blender_coordinates(position)
        data.energy = power
        data.shape = "DISK"
        data.size = size
        data.color = tint
        aim(light, (0, 1.3, 0))

    shot.world.use_nodes = True
    background = shot.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.52, 0.55, 0.61, 1)
    background.inputs["Strength"].default_value = 0.45
    shot.render.engine = "CYCLES"
    shot.cycles.samples = 64
    shot.cycles.use_denoising = False
    shot.render.resolution_x = 1024
    shot.render.resolution_y = 768
    shot.render.resolution_percentage = 100
    shot.render.image_settings.file_format = "PNG"
    shot.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--font", type=Path, default=FONT)
    parser.add_argument("--blend", action="store_true", help="Enregistre aussi atelier/modele.blend.")
    parser.add_argument("--preview", type=Path, help="Enregistre un rendu de contrôle au format PNG.")
    arguments = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    options = parser.parse_args(arguments)

    braces = build_model(options.font)
    target = PROJECT / "public" / "temple.glb"
    target.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(target),
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_extras=False,
    )
    if options.blend:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(ATELIER / "modele.blend"))
    if options.preview:
        preview(braces, options.preview)


if __name__ == "__main__":
    main()
