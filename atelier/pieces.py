"""Formes et matières communes de la maquette, dans le repère glTF."""

import math
from pathlib import Path

import bpy
from mathutils import Vector


ATELIER = Path(__file__).resolve().parent
PROJECT = ATELIER.parent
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
