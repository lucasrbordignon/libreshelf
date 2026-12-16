# Mockup color tokens

**Status: NOT TESTED.** The `docs/design/mockups/` directory was absent, so no source colors were sampled. The existing Light, Dark and Sepia CSS colors remain provisional.

Dark is a **derived palette**. The current Dark values are provisional pending extraction of the source palettes.

## Provisional CSS contrast

All tested pairs meet their respective WCAG AA thresholds. This is a token-pair check. The final mockup-derived colors and rendered controls still need validation.

| Pair | Threshold | Light | Dark (derived) | Sepia |
|---|---:|---:|---:|---:|
| Text / background | 4.5:1 | 14.46 | 14.40 | 11.72 |
| Text / surface | 4.5:1 | 13.25 | 12.44 | 10.49 |
| Accent text / background | 4.5:1 | 7.14 | 8.94 | 6.09 |
| Focus / background | 3:1 | 7.94 | 10.26 | 6.51 |
| Border / surface | 3:1 | 3.07 | 5.07 | 3.47 |

## Source sampling

When the mockups are available, create `docs/design/mockups/samples.csv` with the columns `Theme,Token,File,X,Y`. Choose opaque pixels in solid fills and away from antialiased edges. Use zero-based coordinates from the top-left corner. Include each theme and the roles visible in the mockups, such as `background`, `surface`, `accent`, `text` and `border`. Then run from the application repository:

```powershell
./scripts/Get-MockupTokens.ps1
```

The script records each exact RGB value with its source filename and pixel coordinates. Verify WCAG contrast separately before using the values in CSS.
