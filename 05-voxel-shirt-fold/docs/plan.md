# 05 voxel shirt fold — plan

**Reference:** 32 s real-hands "fold a T-shirt in 2 seconds" reel (STT transcript in LEARNINGS journal).
**Style (user pick):** voxel world, shader-real — blocky arms + hands with jointed box fingers, pixel (16 px/block) shirt,
oak-plank table, sun + sky light, soft shadows. Original voxel designs (no copied game textures/characters).
**Voice:** Liam (life hack). Take 1, 31.0 s + 1.6 s outro = 32.7 s (982 f).

## Hard rule: nothing passes through anything
- Shirt = thick mesh (top/bottom layers + rim) deformed by a chain of **bend folds** (cylindrical crease, radius > stack
  thickness) → layers can never cross. Fold A (top half over, along the middle line), fold B (near strip under, in the air),
  fold C (loose sleeve strip under, on the table).
- Lift: the free end drags on the table until it hangs (tilt = asin(h/L)) → never below the table top.
- Hands are placed FROM cloth anchor points (P pinch, S shoulder, H hem) while holding; thumb goes under a lifted edge.
- Crossed arms: the crossing arm passes above the other with clearance.
- `scripts/check-collisions.ts`: every frame — cloth vs table, cloth layer self-distance, finger/palm boxes vs cloth vertices,
  forearm vs forearm, arm vs torso. Must pass before every render.

## Staging
Folder behind the table facing camera; shirt sideways (collar to folder's left), line B near the folder.
Camera across the table, eased continuous glides: wide → top-down lines → pinch close → cross → pull back for the
mid-air flip → follow the lay-down → top-down rectangle + "2 SECONDS" → loop to frame 0.

## Beats (from timeline.json)
hook 0–2 s · flat + line A (5.1 s) · line B (7.3 s) · pinch (11.3) · grip shoulder (12.9) · cross over → hem (14.1→16.4)
· lift (18.6) · uncross → folds in mid-air (19.6→22.7) · sleeve touches (25.2) · flip over → lay (26.4→27.4) · rectangle pat (28.8) · "two seconds" (30.0).
