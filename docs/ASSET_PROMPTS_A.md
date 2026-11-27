# Approved character assets — generation prompts A

These assets preserve the user-approved art direction in `public/art/design-approved.png`: flat pastel 2D illustration, warm cocoa outlines, and the original character identities. They were generated with the built-in `image_gen.imagegen` tool using `referenced_image_paths` and `transparent_background: true`. Original generated PNG files were copied without cropping or pixel modification.

## Files

| Project asset | Dimensions | Original generated PNG |
| --- | --- | --- |
| `public/art/rabbit.png` | 1312 × 1199 | `/workspace/scratch/c90ae07562e0/generated_images/exec-300c850d-64d2-4e93-bc09-8ea6d397de41.png` |
| `public/art/bear.png` | 1312 × 1199 | `/workspace/scratch/c90ae07562e0/generated_images/exec-61b8831b-6bb1-48fe-860c-5aa84dd3a34b.png` |
| `public/art/marquee.png` | 1902 × 827 | `/workspace/scratch/c90ae07562e0/generated_images/exec-6bbb9e21-b78d-428a-8abe-aaef0e0a44f8.png` |

## Visual checks

All three delivered files use RGBA with transparent exterior pixels. The strawberry rabbit and pudding bear retain their approved costumes and faces. The marquee reads 「ぽこぽこキャッチャー」, with the cloud sign, two stars, scalloped awning and gingham bows. Generated characters have generous transparent margins: size and position them using their visible silhouettes, not their entire PNG canvas. No baked checkerboard or floor shadow was observed in these three outputs.

## Prompts

### rabbit.png

```text
Use case: identity-preserve. Asset type: transparent game character sprite. Edit/extract the exact ORIGINAL strawberry-milk rabbit shown in the upper-right character lineup of the supplied approved design board. Preserve its exact recognizable design and flat 2D illustration style: dark cocoa-brown bold outlines; ivory/pale pink body; tall upright ear on viewer's left and floppy ear on viewer's right; strawberry beret on top; rosy cheeks; tiny brown dot eyes and happy open mouth; coral gingham bow; cream scalloped bib; short tiny paws and feet. ONE rabbit only, full body, front-facing neutral standing pose, all ears and feet visible, centered with a modest transparent margin. Remove everything else: no other characters, no labels, no text, no machine, no badge, no confetti, no ground shadow. The background must be truly transparent alpha, not white, cream, or a checkerboard drawing. Match the approved line weight, proportions, colors, costume and smile closely. Do not reinterpret into 3D, plush fur, generic emoji, or a different character. Large clean game-ready illustration.
```

### bear.png

```text
Use case: identity-preserve. Asset type: transparent game character sprite. Edit/extract the exact ORIGINAL pudding baker bear shown at the upper-right corner of the supplied approved design board. Preserve its precise character identity and flat 2D style: cocoa-brown thick outlines; warm caramel squat bear; small ears; distinctive yellow pudding base with caramel drip below a little white chef hat; mint overalls, two round clasps and front pocket with pink spoon peeking out; cream muzzle, rosy cheeks, gentle sideways smile, cheerful closed curved eyes, small paws and short feet. ONE bear only, complete full body centered, front-facing neutral standing pose, all hat and feet visible with modest transparent margin. No other characters, lettering, labels, confetti, badge, background, machine or floor shadow. Genuine transparent alpha background with clean anti-aliased edges, not cream/white or a painted checkerboard. Preserve the design rather than creating a new bear. No 3D lighting, plush fur or photoreal texture; use the same warm flat illustrated fills and minimal cel highlights as the reference.
```

### marquee.png

```text
Use case: precise-object-edit. Asset type: transparent game cabinet title/header illustration. Extract and carefully reconstruct ONLY the TOP SIGN AND AWNING from the left side of the supplied approved game design board, as a standalone wide horizontal illustration for a landscape tablet game. Preserve the approved Japanese lettering EXACTLY as 「ぽこぽこキャッチャー」 in two lines, the warm cloud-shaped cream title sign with bold cocoa outline, pink upper text and mint lower text, a yellow star to each side, and the pastel mint/cream/pink scalloped candy-shop canopy below with a coral gingham ribbon bow at each edge. Make the entire sign+awning fit a wide horizontal asset, about 2.3:1 composition; it can have the same layered, rounded cloud/sign silhouette. Full design visible with transparent margin. Remove the rest of the cabinet: NO glass box, characters, crane, interior, controls, buttons, collection shelf, background or floor shadow. Do not include any right-side character sheet. This is ONE isolated marquee graphic with true transparent alpha around the irregular exterior. Preserve flat hand-drawn 2D pastel style and thick cocoa lines; do not turn it into 3D or realistic materials. Japanese text must be correct and very legible.
```

