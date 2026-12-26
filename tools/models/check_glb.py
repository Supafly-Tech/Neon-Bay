#!/usr/bin/env python3
"""Check a converted model: python3 check_glb.py <file.glb> <car|engine>.

Exits 1 and lists every rule that fails. Needs trimesh and numpy.
"""
import os
import sys

import trimesh

REQUIRED = {
    "car": [
        "body_frame", "driver_seat", "steering_wheel", "dashboard",
        "wheel_fl", "rear_wing", "headlight_left", "engine_block",
    ],
    "engine": ["block", "plenum", "front_turbine_housing", "piston1"],
}
MAX_BYTES = 25 * 1024 * 1024  # our own limit, for fast loading


def main(argv):
    if len(argv) != 3 or argv[2] not in REQUIRED:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    path, kind = argv[1], argv[2]
    scene = trimesh.load(path, file_type="glb", force="scene")

    names = set(scene.graph.nodes_geometry)
    colors = set()
    for mesh in scene.geometry.values():
        material = getattr(mesh.visual, "material", None)
        color = getattr(material, "baseColorFactor", None)
        if color is not None:
            colors.add(tuple(int(c) for c in color))
    size = scene.extents  # x, y, z
    bytes_ = os.path.getsize(path)

    failures = []
    missing = [n for n in REQUIRED[kind] if n not in names]
    if missing:
        failures.append("missing nodes: " + ", ".join(missing))
    if len(colors) < 2:
        failures.append(f"only {len(colors)} material color(s)")
    if kind == "car" and not (size[1] < size[0] and size[1] < size[2]):
        failures.append("Y is not up: the car's height on Y is not its smallest size")
    if bytes_ >= MAX_BYTES:
        failures.append(f"file is {bytes_} bytes, limit is under {MAX_BYTES}")

    print(f"{path}: {len(names)} nodes, {len(colors)} colors, "
          f"size x={size[0]:.3f} y={size[1]:.3f} z={size[2]:.3f}, {bytes_} bytes")
    for failure in failures:
        print("FAIL " + failure)
    if not failures:
        print(f"OK {kind}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
