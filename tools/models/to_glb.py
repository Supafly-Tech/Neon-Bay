#!/usr/bin/env python3
"""Convert a 3D Builds assembled export to GLB: python3 to_glb.py <in.json> <out.glb>.

<in.json> is what the 3D Builds command writes with --built. Its --3mf is a
print layout of printed parts only, so it cannot give the assembled model.

Each placed part becomes one node named after it (its name in main.asm), with
its color. Z-up millimetres become Y-up metres, as glTF expects.
Needs trimesh and numpy.
"""
import base64
import json
import sys

import numpy as np
import trimesh
from trimesh.visual.material import PBRMaterial

MM_TO_M = 0.001


def decode(text, dtype):
    return np.frombuffer(base64.b64decode(text), dtype=dtype).reshape(-1, 3)


def linear_rgba(hex_color):
    """glTF base colors are linear; the export's #rrggbb colors are sRGB."""
    srgb = np.array([int(hex_color[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    linear = np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    return np.append(np.round(linear * 255), 255).astype(np.uint8)


def convert(built):
    if built.get("format") != "built 1" or built.get("up") != "z":
        raise ValueError(f"unexpected export: format={built.get('format')!r} up={built.get('up')!r}")
    scene = trimesh.Scene()
    materials = {}
    seen = set()
    for body in built["bodies"]:
        name = body["id"].split("#", 1)[1]
        if name in seen:
            raise ValueError(f"two parts are named {name}")
        seen.add(name)

        shape = built["shapes"][body["shape"]]
        vertices = decode(shape["positions"], "<f4").astype(np.float64)
        normals = decode(shape["normals"], "<f4").astype(np.float64)
        faces = decode(shape["indices"], "<u4").astype(np.int64)

        matrix = np.array(body["matrix"]).reshape(4, 4, order="F")  # column-major
        rotation = matrix[:3, :3]
        if np.linalg.det(rotation) < 0:
            faces = faces[:, ::-1]
        vertices = vertices @ rotation.T + matrix[:3, 3]
        normals = normals @ rotation.T
        # Z-up to Y-up: (x, y, z) -> (x, z, -y)
        vertices = np.column_stack([vertices[:, 0], vertices[:, 2], -vertices[:, 1]]) * MM_TO_M
        normals = np.column_stack([normals[:, 0], normals[:, 2], -normals[:, 1]])

        color = body["color"]
        if color not in materials:
            materials[color] = PBRMaterial(
                name=color, baseColorFactor=linear_rgba(color),
                metallicFactor=0.1, roughnessFactor=0.6)
        mesh = trimesh.Trimesh(vertices, faces, vertex_normals=normals, process=False)
        mesh.visual = trimesh.visual.TextureVisuals(material=materials[color])
        # The mesh name differs from the node name, so three.js never has to
        # rename a node to keep names unique.
        scene.add_geometry(mesh, node_name=name, geom_name=name + "_mesh")
    return scene


def main(argv):
    if len(argv) != 3:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    with open(argv[1], encoding="utf-8") as source:
        scene = convert(json.load(source))
    with open(argv[2], "wb") as target:
        target.write(scene.export(file_type="glb", include_normals=True))
    print(f"{argv[2]}: {len(scene.graph.nodes_geometry)} parts")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
