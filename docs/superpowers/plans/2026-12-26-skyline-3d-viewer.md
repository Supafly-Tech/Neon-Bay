# Skyline Models in the 3D Viewer: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the two Skyline models in Neon Bay's viewer, with real Exterior, Interior and Engine views.

**Architecture:** Convert both models to GLB and attach them to one Airtable row. The view rules live in one small pure module, tested in this repo and then copied into the Lovable app.

**Tech Stack:** Python (`trimesh`) for conversion; TypeScript, `three`, `@react-three/drei` in the app; Node's test runner here.

**Spec:** `docs/superpowers/specs/2026-12-26-skyline-3d-viewer-design.md`

## Global Constraints

- App: Lovable project `ea18269e-5552-47a5-8ee8-d91b25b9a6a9`. Changes go through Lovable `send_message` and use the owner's credits.
- This repo: branch `neon-bay-claude`.
- Car artifact `c16deb7b-752a-4be7-86b4-d65f8f33d921`; engine artifact `1ffe6b25-61d5-4d8b-b8b1-7477129047a0`. Read them, never change them.
- File names exactly: `skyline-car.glb`, `skyline-engine.glb`.
- Airtable base `appXovMNefuu0bRCu`, table `GLB`: make `Nissan`, model `Skyline`, year `2001`.
- No new app dependencies. No writes to Airtable from the app.

## Review Focus

- A GLB with renamed or merged parts: the whole model stays visible, no crash (Task 2 tests unknown names).
- Switching Interior back to Exterior: every hidden part returns (Task 3, step 3).
- A row with only one of the two files (Task 2 tests).
- Attachment names in capitals, such as `Skyline-ENGINE.GLB` (Task 2 tests).
- Another car with its own GLB and unknown part names: shows whole, dots use old positions (Task 3, step 3).

---

### Task 1: Convert the two models

**Files:**
- Create: `tools/models/to_glb.py`, `tools/models/check_glb.py`

**Interfaces:**
- Produces: the two GLB files (in the scratchpad, sent to the owner, not committed), whose node names equal the placed part names in each model's `main.asm`.

- [ ] **Step 1: Export each model assembled, as 3MF.** Follow the car artifact's `SKILL.md` step 4 and `--help options`. If the export tool cannot run here, ask the owner to use Share > Export > 3MF on each model and attach both files.
- [ ] **Step 2: Write `check_glb.py <file> <car|engine>`.** It exits non-zero unless all hold:
  - car has nodes `body_frame`, `driver_seat`, `steering_wheel`, `dashboard`, `wheel_fl`, `rear_wing`, `headlight_left`, `engine_block`
  - engine has nodes `block`, `plenum`, `front_turbine_housing`, `piston1`
  - more than one material color
  - Y is up (car height on Y is its smallest size)
  - file is under 25 MB (our own limit, for fast loading)
- [ ] **Step 3: Write `to_glb.py <in.3mf> <out.glb>`**, keeping part names and colors and turning Z-up into Y-up.
- [ ] **Step 4: Convert both and run the check.** Expected: both exit 0. **If names or colors are lost and cannot be kept, stop and tell the owner.**
- [ ] **Step 5: Commit** the two scripts and push. Send both GLB files to the owner.

### Task 2: View rules

**Files:**
- Create: `lovable/viewerParts.ts` (source for the app's `src/lib/viewerParts.ts`)
- Test: `tests/viewerParts.test.ts`

**Interfaces:**
- Produces:
  - `type View = "exterior" | "interior" | "engine"`
  - `pickGlbLinks(a: {url?: string; filename?: string}[]): {carUrl: string | null; engineUrl: string | null}`
  - `isPartVisible(nameChain: string[], view: View, hasEngineFile: boolean): boolean` (`nameChain` = node name and its ancestors' names)
  - `HOTSPOTS: Record<View, {id: string; label: string; parts: string[]}[]>`
  - `toViewerPosition(part: [number,number,number], modelCenter: [number,number,number], scale: number): [number,number,number]`, equal to `(part - modelCenter) * scale`, then y minus 0.4

**Rules:**
- Engine file: name ends `-engine.glb`, any case. Car file: first other `.glb`.
- Interior hides: `body_frame`, `hood`, `trunk_lid`, `rear_wing`, `brake_light`, `front_bumper`, `rear_bumper`, `splitter`, `grilles`, `front_plate`, `rear_plate`, `rear_diffuser`, `reverse_lamp`, `fog_lamp`, `windscreen`, `windscreen_trim`, `wipers`, `rear_window`, `rear_window_trim`, and both sides of `door`, `door_glass`, `door_trim`, `mirror_glass`, `quarter_glass`, `quarter_trim`, `vent_backing`, `headlight`, `headlight_projectors`, `indicator`, `tail_lamp_outer`, `tail_lamp_inner`, `tail_lens_outer`, `tail_lens_inner`.
- Engine view with an engine file shows everything in that file. Without one, the car shows only: `engine_block`, `cylinder_head`, `head_gasket`, `camshaft_a`, `camshaft_b`, `cam_cover_a`, `cam_cover_b`, `crankshaft`, `flywheel`, `piston_1`..`piston_6`, `oil_pan`, `oil_pump`, `oil_filter`, `timing_belt`, `timing_cover`, `intake`, `exhaust_manifold`, `turbos`, `accessories`, `starter`, `ac_compressor`, `engine_mount_left`, `engine_mount_right`, `radiator`, `intercooler`.
- If no name in a model is on that fallback list, show the whole model.
- Hotspots keep today's ids and labels. Parts, first found wins: wheels `wheel_fl`; aero `rear_wing`; lights `headlight_left`; seats `driver_seat`; wheel `steering_wheel`; dash `dashboard`; turbo `front_turbine_housing`, `turbos`; intake `plenum`, `intake`; block `block`, `engine_block`.

The "show the whole model" rule needs the model's names, so also produce `canFilterEngine(allNames: string[]): boolean`.

- [ ] **Step 1: Write failing tests:**
  - `picks car and engine files`, `engine suffix ignores case`, `car only gives null engine`, `engine only gives null car`
  - `interior hides body_frame and door_left`, `interior keeps driver_seat`
  - `child of a hidden part is hidden` (`["mesh_0","hood"]` is false)
  - `unknown names stay visible in exterior and interior`
  - `engine fallback shows turbos, hides door_left`, `canFilterEngine(["mesh_0"])` is false
  - `toViewerPosition([2,2,2],[1,1,1],2)` equals `[2,1.6,2]`
- [ ] **Step 2: Run** `node --experimental-strip-types --test tests/viewerParts.test.ts`. Expected: FAIL.
- [ ] **Step 3: Write `lovable/viewerParts.ts`** to the signatures above, with no imports.
- [ ] **Step 4: Run again.** Expected: all pass.
- [ ] **Step 5: Commit** and push.

### Task 3: Change the app in Lovable

**Files (in Lovable):**
- Create: `src/lib/viewerParts.ts`
- Modify: `src/lib/airtable.server.ts` (`fetchGlbForVehicle`), `src/routes/garage.$vehicleId.viewer.tsx`

**Interfaces:**
- Consumes: everything Task 2 produces.
- Produces: `fetchGlbForVehicle` returns `{glbUrl, engineUrl, thumbnailUrl, sketchfabUrl}`; `glbUrl` is the car file.

- [ ] **Step 1: Send one Lovable message** that:
  - adds `src/lib/viewerParts.ts` with the exact contents of `lovable/viewerParts.ts`
  - uses `pickGlbLinks` in `fetchGlbForVehicle`
  - in the viewer, loads `engineUrl` for Engine when present, else `glbUrl`
  - sets every node's `visible` from `isPartVisible` on each view change, so hidden parts come back
  - places each dot at the center of its named part using `toViewerPosition`; if none is found, or there is no model, keeps today's fixed position
  - changes nothing else
- [ ] **Step 2: Read the three files back.** Expected: the module is identical to the repo copy, and only the changes above were made.
- [ ] **Step 3: Check the preview build**, then with the owner: switch Exterior → Interior → Exterior and see all parts return; open a car with no GLB and see the placeholder.

### Task 4: Upload and final check (with the owner)

- [ ] **Step 1: Owner adds the row** from Global Constraints and attaches both GLB files to `GLB File`.
- [ ] **Step 2: Open the 2001 Skyline's viewer.** Expected: "Airtable GLB" badge. If the placeholder shows, compare the app's make, model and year with the row.
- [ ] **Step 3: Check all three views.** Exterior shows the whole car, Interior shows seats and dash, Engine shows the detailed engine, and each dot sits on its part.
- [ ] **Step 4: Update the spec's status line**, commit and push.
