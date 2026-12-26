import { test } from "node:test";
import assert from "node:assert/strict";
import {
  HOTSPOTS,
  canFilterEngine,
  isPartVisible,
  pickGlbLinks,
  toViewerPosition,
} from "../lovable/viewerParts.ts";

const car = { url: "https://x/car", filename: "skyline-car.glb" };
const engine = { url: "https://x/engine", filename: "skyline-engine.glb" };

test("picks car and engine files", () => {
  const other = { url: "https://x/jpg", filename: "photo.jpg" };
  assert.deepEqual(pickGlbLinks([other, engine, car]), {
    carUrl: "https://x/car",
    engineUrl: "https://x/engine",
  });
});

test("engine suffix ignores case", () => {
  const upper = { url: "https://x/E", filename: "Skyline-ENGINE.GLB" };
  assert.deepEqual(pickGlbLinks([upper, car]), {
    carUrl: "https://x/car",
    engineUrl: "https://x/E",
  });
});

test("car only gives null engine", () => {
  assert.deepEqual(pickGlbLinks([car]), { carUrl: "https://x/car", engineUrl: null });
});

test("engine only gives null car", () => {
  assert.deepEqual(pickGlbLinks([engine]), { carUrl: null, engineUrl: "https://x/engine" });
});

test("attachments without a url or filename are skipped", () => {
  assert.deepEqual(pickGlbLinks([{ filename: "a.glb" }, { url: "https://x/n" }, car]), {
    carUrl: "https://x/car",
    engineUrl: null,
  });
});

test("interior hides body_frame and door_left", () => {
  assert.equal(isPartVisible(["body_frame"], "interior", true), false);
  assert.equal(isPartVisible(["door_left"], "interior", true), false);
});

test("interior hides every listed part, both sides where paired", () => {
  const single = [
    "body_frame", "hood", "trunk_lid", "rear_wing", "brake_light", "front_bumper",
    "rear_bumper", "splitter", "grilles", "front_plate", "rear_plate", "rear_diffuser",
    "reverse_lamp", "fog_lamp", "windscreen", "windscreen_trim", "wipers",
    "rear_window", "rear_window_trim",
  ];
  const paired = [
    "door", "door_glass", "door_trim", "mirror_glass", "quarter_glass", "quarter_trim",
    "vent_backing", "headlight", "headlight_projectors", "indicator",
    "tail_lamp_outer", "tail_lamp_inner", "tail_lens_outer", "tail_lens_inner",
  ].flatMap((p) => [`${p}_left`, `${p}_right`]);
  const shown = [...single, ...paired].filter((n) => isPartVisible([n], "interior", false));
  assert.deepEqual(shown, []);
});

test("interior keeps driver_seat", () => {
  assert.equal(isPartVisible(["driver_seat"], "interior", true), true);
});

test("child of a hidden part is hidden", () => {
  assert.equal(isPartVisible(["mesh_0", "hood"], "interior", true), false);
});

test("unknown names stay visible in exterior and interior", () => {
  assert.equal(isPartVisible(["mesh_0"], "exterior", false), true);
  assert.equal(isPartVisible(["mesh_0"], "interior", false), true);
});

test("exterior shows parts that interior hides", () => {
  assert.equal(isPartVisible(["body_frame"], "exterior", true), true);
});

test("engine view with an engine file shows everything", () => {
  assert.equal(isPartVisible(["door_left"], "engine", true), true);
  assert.equal(isPartVisible(["mesh_0"], "engine", true), true);
});

test("engine fallback shows turbos, hides door_left", () => {
  assert.equal(isPartVisible(["turbos"], "engine", false), true);
  assert.equal(isPartVisible(["mesh_0", "turbos"], "engine", false), true);
  assert.equal(isPartVisible(["door_left"], "engine", false), false);
});

test("engine fallback shows exactly the listed parts", () => {
  const listed = [
    "engine_block", "cylinder_head", "head_gasket", "camshaft_a", "camshaft_b",
    "cam_cover_a", "cam_cover_b", "crankshaft", "flywheel",
    "piston_1", "piston_2", "piston_3", "piston_4", "piston_5", "piston_6",
    "oil_pan", "oil_pump", "oil_filter", "timing_belt", "timing_cover", "intake",
    "exhaust_manifold", "turbos", "accessories", "starter", "ac_compressor",
    "engine_mount_left", "engine_mount_right", "radiator", "intercooler",
  ];
  assert.deepEqual(listed.filter((n) => !isPartVisible([n], "engine", false)), []);
});

test("canFilterEngine needs at least one fallback name", () => {
  assert.equal(canFilterEngine(["mesh_0"]), false);
  assert.equal(canFilterEngine([]), false);
  assert.equal(canFilterEngine(["mesh_0", "radiator"]), true);
});

test("hotspots keep ids and labels, with parts in priority order", () => {
  assert.deepEqual(HOTSPOTS, {
    exterior: [
      { id: "wheels", label: "Wheels & Tires", parts: ["wheel_fl"] },
      { id: "aero", label: "Aero & Body", parts: ["rear_wing"] },
      { id: "lights", label: "Lighting", parts: ["headlight_left"] },
    ],
    interior: [
      { id: "seats", label: "Seats", parts: ["driver_seat"] },
      { id: "wheel", label: "Steering", parts: ["steering_wheel"] },
      { id: "dash", label: "Dash & Electronics", parts: ["dashboard"] },
    ],
    engine: [
      { id: "turbo", label: "Turbo", parts: ["front_turbine_housing", "turbos"] },
      { id: "intake", label: "Intake", parts: ["plenum", "intake"] },
      { id: "block", label: "Block", parts: ["block", "engine_block"] },
    ],
  });
});

test("toViewerPosition centers, scales and drops by 0.4", () => {
  assert.deepEqual(toViewerPosition([2, 2, 2], [1, 1, 1], 2), [2, 1.6, 2]);
});
