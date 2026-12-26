export type View = "exterior" | "interior" | "engine";

type Vec3 = [number, number, number];

const ENGINE_SUFFIX = "-engine.glb";

// Body and glass parts hidden in the interior view.
const PAIRED = [
  "door", "door_glass", "door_trim", "mirror_glass", "quarter_glass", "quarter_trim",
  "vent_backing", "headlight", "headlight_projectors", "indicator",
  "tail_lamp_outer", "tail_lamp_inner", "tail_lens_outer", "tail_lens_inner",
];

const INTERIOR_HIDDEN = new Set([
  "body_frame", "hood", "trunk_lid", "rear_wing", "brake_light", "front_bumper",
  "rear_bumper", "splitter", "grilles", "front_plate", "rear_plate", "rear_diffuser",
  "reverse_lamp", "fog_lamp", "windscreen", "windscreen_trim", "wipers",
  "rear_window", "rear_window_trim",
  ...PAIRED.flatMap((p) => [`${p}_left`, `${p}_right`]),
]);

// Car parts shown in the engine view when there is no engine file.
const ENGINE_FALLBACK = new Set([
  "engine_block", "cylinder_head", "head_gasket", "camshaft_a", "camshaft_b",
  "cam_cover_a", "cam_cover_b", "crankshaft", "flywheel",
  "piston_1", "piston_2", "piston_3", "piston_4", "piston_5", "piston_6",
  "oil_pan", "oil_pump", "oil_filter", "timing_belt", "timing_cover", "intake",
  "exhaust_manifold", "turbos", "accessories", "starter", "ac_compressor",
  "engine_mount_left", "engine_mount_right", "radiator", "intercooler",
]);

export function pickGlbLinks(
  attachments: { url?: string; filename?: string }[],
): { carUrl: string | null; engineUrl: string | null } {
  let carUrl: string | null = null;
  let engineUrl: string | null = null;
  for (const { url, filename } of attachments) {
    const name = filename?.toLowerCase();
    if (!url || !name) continue;
    if (name.endsWith(ENGINE_SUFFIX)) engineUrl ??= url;
    else if (name.endsWith(".glb")) carUrl ??= url;
  }
  return { carUrl, engineUrl };
}

// nameChain is the node's name followed by its ancestors' names.
export function isPartVisible(nameChain: string[], view: View, hasEngineFile: boolean): boolean {
  if (view === "interior") return !nameChain.some((n) => INTERIOR_HIDDEN.has(n));
  if (view === "engine" && !hasEngineFile) return nameChain.some((n) => ENGINE_FALLBACK.has(n));
  return true;
}

// False means the model has no known engine part, so the caller should show all of it.
export function canFilterEngine(allNames: string[]): boolean {
  return allNames.some((n) => ENGINE_FALLBACK.has(n));
}

// For each hotspot, the first part found in the model wins.
export const HOTSPOTS: Record<View, { id: string; label: string; parts: string[] }[]> = {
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
};

// Maps a point in model space to the viewer's centered, scaled and lowered space.
export function toViewerPosition(part: Vec3, modelCenter: Vec3, scale: number): Vec3 {
  return [
    (part[0] - modelCenter[0]) * scale,
    (part[1] - modelCenter[1]) * scale - 0.4,
    (part[2] - modelCenter[2]) * scale,
  ];
}
