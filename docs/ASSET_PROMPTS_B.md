# Approved character assets — set B

Created on 2026-11-26 using the built-in image generation tool.

## Reference and constraints

Approved reference: `public/art/design-approved.png` (original: `/workspace/scratch/c90ae07562e0/generated_images/exec-d7874c2f-2194-4ce4-a1ad-7ce91e55cef3.png`).

Every asset was generated with `referenced_image_paths` and `transparent_background: true`. Each image is a separate request. The PNGs were copied unchanged from the tool output; no Python cropping, raster editing, tracing or background removal was performed. Python/Pillow was used only to read dimensions and alpha metadata for verification.

Identity targets: flat pastel 2D character illustration, thick warm cocoa outline, approved facial expressions and accessories, no 3D rendering. The whale is the catcher body only. Cable, arms, claw joints and mittens are intentionally omitted so game code can animate them independently.

## Transparency verification

All files have a real alpha channel and fully transparent background pixels. Their anti-aliased silhouettes are clean at alpha ≥ 16. Some invisible background RGB values contain brown even where alpha is zero; the raw image preview may show this color, but a standard browser/texture compositor respects the alpha channel. Sheep and dragon body alpha peaks at 254/255 (approximately 99.6% opacity), with most interior pixels at 253–254; whale reaches 255. Very faint generated alpha noise outside the visible outline is below 16. Use the visible bounding boxes below for layout rather than treating any nonzero alpha pixel as solid geometry.

## sheep.png

- Final file: `public/art/sheep.png`
- Generation source: `/workspace/scratch/c90ae07562e0/generated_images/exec-41f8a2b8-685b-44f1-9459-85f2e876eafb.png`
- Canvas: 1536 × 1024 pixels, RGBA
- Alpha range: 0–254
- Visible character bounding box at alpha ≥ 128: (208, 81, 1317, 963); right/bottom exclusive.
- Initial generation: `/workspace/scratch/c90ae07562e0/generated_images/exec-69cd81e2-6284-464f-a894-73b498c05548.png`

### Initial prompt

```text
Use case: identity-preserve. Production game sprite extraction from the approved design reference. Produce ONLY the lavender cloud lamb character shown in the middle-right character lineup, named くもひつじ. Preserve its EXACT identity: wide fluffy irregular cream-lavender cloud wool silhouette, darker muted lilac face, inward curled lilac side locks, golden-yellow crescent moon hair clip above its upper right side, small closed happy eyes, tiny shy w-shaped smile, coral pink cheeks, dark lilac tiny hooves. Copy the approved proportions, cocoa-brown thick rounded contour, flat pastel 2D fill and very minimal hand-painted cel shading. Full body frontal view, same pose, centered and large occupying about 85% of the frame with adequate edge clearance. Isolate the character on a genuinely transparent alpha background. No name label, no speech, no scenery, no ground shadow, no confetti, no dots, no sticker white border, no surrounding circular shape, no baked checkerboard. This is a production sprite of the existing approved character, not a redesign. No 3D, no photorealistic fur, no new accessories.
```

### Refinement prompt

Reference: `/workspace/scratch/c90ae07562e0/generated_images/exec-69cd81e2-6284-464f-a894-73b498c05548.png`

```text
Edit this provided production sprite. Preserve the existing lavender lamb character completely, including exact facial expression, crescent clip, silhouette, curls, hooves, thick cocoa contour and existing pastel colors. Remove ALL of the brown outer glow, shadow, haze and background beyond the solid dark brown outline. The finished image must have a crisp anti-aliased silhouette and FULLY TRANSPARENT alpha outside the brown contour, like a professional isolated game sprite. The character itself must be FULLY OPAQUE; do not make the body translucent. Keep whole body centered with generous transparent margin. Do not add new shadows, glow, backlight, cast shadow, ground, sticker border, text or other objects. Background removal only: preserve the existing approved drawing.
```

## dragon.png

- Final file: `public/art/dragon.png`
- Generation source: `/workspace/scratch/c90ae07562e0/generated_images/exec-50172786-8650-43cc-acc6-057fe74ac56a.png`
- Canvas: 1536 × 1024 pixels, RGBA
- Alpha range: 0–254
- Visible character bounding box at alpha ≥ 128: (146, 149, 1389, 882); right/bottom exclusive.
- Initial generation: `/workspace/scratch/c90ae07562e0/generated_images/exec-31d6b81b-0ee3-490e-9f43-44fd21c73a50.png`

### Initial prompt

```text
Use case: identity-preserve. Production game sprite extraction from the approved design reference. Produce ONLY the mint baby dragon character shown in the middle-right character lineup, named ほしドラゴン. Preserve its EXACT identity and same side-facing pose from the reference: head looking left, happily open smile with one tiny tooth, rosy coral cheeks, pale mint bean-shaped body, cream belly with small curved stripe marks, coral pink scalloped dorsal plates, two little cream wings near upper back, two little feet, long curled tail ending in the pale golden five-point star outlined brown. Preserve original silhouette, proportions, cocoa-brown thick rounded contours, flat pastel 2D fill with restrained warm cel shading. Full body visible including tail star and wings, centered and large occupying about 88% of a landscape frame, adequate margin. Isolate on genuinely transparent alpha background. No label, no text, no scenery, no ground shadow, no confetti/sparkles outside the character, no sticker border, no baked checkerboard. This is the existing approved character as a production sprite, not a redesign; no 3D, no realistic materials.
```

### Refinement prompt

Reference: `/workspace/scratch/c90ae07562e0/generated_images/exec-31d6b81b-0ee3-490e-9f43-44fd21c73a50.png`

```text
Edit this provided production sprite. Preserve this existing mint baby dragon completely, including exact facial expression with tiny tooth, coral back plates, cream wing and belly, star tail, full silhouette, thick cocoa contour and existing pastel colors. Remove ALL of the brown outer glow, shadow, haze and background beyond the solid dark brown outline. The finished image must have a crisp anti-aliased silhouette and FULLY TRANSPARENT alpha outside the brown contour, like a professional isolated game sprite. The dragon itself must be FULLY OPAQUE; do not make the body translucent. Keep whole body and tail star centered with generous transparent margin. Do not add new shadows, glow, backlight, cast shadow, ground, sticker border, text or other objects. Background removal only: preserve the existing approved drawing.
```

## whale.png

- Final file: `public/art/whale.png`
- Generation source: `/workspace/scratch/c90ae07562e0/generated_images/exec-fbbeefdc-c095-4af6-81bb-bdab3c9c33d0.png`
- Canvas: 1752 × 897 pixels, RGBA
- Alpha range: 0–255
- Visible character bounding box at alpha ≥ 128: (269, 125, 1557, 805); right/bottom exclusive.

### Initial prompt

```text
Use case: identity-preserve with precise-object-edit. Extract the smiling cream-and-apricot BABY WHALE CATCHER BODY from the lower-right large catcher drawing in the approved design reference. Keep EXACT approved whale silhouette, tail, two fins, face, rosy cheeks, pale cream striped belly, small golden star antenna on a short stalk above the right of its head, thick cocoa-brown smooth outline, flat pastel 2D illustration and minimal warm shading. Use its smiling open-eyes happy open-mouth expression from the large lower-right drawing. IMPORTANT: the requested sprite includes ONLY the whale BODY + tail + fins + star antenna. REMOVE the hanging vertical striped cable completely. REMOVE both long curved claw arms, purple circular arm joints, mitten tips, and the rabbit underneath. Do not retain any detached mechanical parts. The clean lower whale belly silhouette should be continuous so separately animated arm graphics can be placed underneath it in game code. Full whale and star antenna uncropped, large centered with a little margin. GENUINELY TRANSPARENT alpha background, no label or text, no scenery, no floor/ground shadow, no confetti, no round backing plate, no white sticker border, no checkerboard baked in. Preserve the approved character, no redesign, no 3D render.
```


