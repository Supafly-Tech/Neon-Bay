# Skyline models in the 3D viewer: design

Status: built in Lovable (commit f6e1f95). Not yet checked on screen; upload pending.

## Why
Show the two Skyline R34 models in Neon Bay's 3D Viewer, so Exterior, Interior
and Engine each show something real instead of placeholder shapes.

## Goals
- Exterior: the whole car.
- Interior: the car with the outer body and glass hidden.
- Engine: the detailed engine model on its own.
- Clickable dots sit on the real parts.

## Not included
- Paint, wheel or part swapping.
- Models for other cars.
- Writing to Airtable from the app.

## Approaches
- **A (chosen):** two GLB files, and the viewer shows or hides parts per view.
- **B:** add the car file only, no code. Interior and Engine would look wrong.
- **C:** link the Claude models directly. They are private, so this fails.

## How it works
- App code is in the Lovable project "Neon Garage", not in this repo.
  Code changes go through Lovable and use its credits.
- Models: "1999 Skyline GT-R R34 exploded model" (car) and
  "Nissan Skyline GT-R R34 engine, exploded" (engine). Use them assembled.
- Both are converted to GLB, keeping colors and part names (not yet proven).
- Airtable "3D Viewer" base, table `GLB`, one row: make, model and year equal
  to the app's vehicle (2001 Nissan Skyline). Attach `skyline-car.glb` and
  `skyline-engine.glb` to `GLB File`. The owner uploads them.
- `airtable.server.ts`: return the file ending `-engine.glb` as the engine
  link, and the other `.glb` as the car link.
- `garage.$vehicleId.viewer.tsx`: hide parts by name for Interior; load the
  engine file for Engine; place dots from the named parts.
- If there is no engine file, Engine shows the car's engine parts. If there is
  no car file, keep today's placeholder.

## Decided by the owner
- The car is a 2001, so the Airtable row uses 2001. The model's own label says
  1999; that does not affect matching.

## Order of work
1. Convert both models and check colors, part names, direction and file size.
   If part names are lost, stop and rethink before changing the app.
2. Owner uploads the two files.
3. Change the viewer in Lovable.
4. Check all three views in the Lovable preview.

## Left to the builder
Exact list of hidden parts, camera framing and conversion tool.
