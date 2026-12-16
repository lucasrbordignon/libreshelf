# Theme colors

The [interactive mockup](mockups/index.html) and application share the same [CSS tokens](../../frontend/src/theme.css). Light uses a warm neutral background and muted green accent. Sepia keeps that accent family on a warmer reading surface. Dark derives its green hue family from Light, with darker surfaces and lighter text, accent and focus colors.

| Token | Light | Dark (derived) | Sepia |
|---|---|---|---|
| Background | `#F8F7F3` | `#171D19` | `#F5ECD9` |
| Surface | `#EEEEE7` | `#222C25` | `#EBE0C9` |
| Text | `#232A24` | `#EAF0E8` | `#382D22` |
| Muted | `#4D5B51` | `#AEBDB0` | `#625341` |
| Accent | `#385748` | `#AACBB4` | `#475B43` |
| On accent | `#FBF9F4` | `#172B20` | `#FAF2E2` |
| Focus | `#315D4A` | `#BCDDC6` | `#455B42` |
| Border | `#798679` | `#7B8D80` | `#83725B` |

The pixel extraction script verified 21 samples from the [Light](mockups/light.png), [Dark](mockups/dark.png) and [Sepia](mockups/sepia.png) screenshots. The sample coordinates are stored in [samples.csv](mockups/samples.csv). Focus colors were checked directly in CSS because the screenshots show the resting state. The [reader](mockups/reader.png) screenshot shows the Sepia theme.

## Contrast results

All 36 tested combinations met the WCAG AA contrast thresholds for their roles. This checks color pairs. Full accessibility conformance includes additional requirements and needs separate testing in the desktop app.

| Pair | Minimum | Light | Dark | Sepia |
|---|---:|---:|---:|---:|
| Text / background | 4.5:1 | 13.72 | 14.78 | 11.41 |
| Text / surface | 4.5:1 | 12.62 | 12.46 | 10.24 |
| Muted / background | 4.5:1 | 6.68 | 8.73 | 6.31 |
| Muted / surface | 4.5:1 | 6.15 | 7.36 | 5.66 |
| Accent text / background | 4.5:1 | 7.46 | 9.71 | 6.28 |
| Accent text / surface | 4.5:1 | 6.86 | 8.19 | 5.64 |
| On accent / accent | 4.5:1 | 7.60 | 8.49 | 6.63 |
| Focus / background | 3:1 | 7.01 | 11.66 | 6.32 |
| Focus / surface | 3:1 | 6.45 | 9.83 | 5.67 |
| Border / background | 3:1 | 3.56 | 4.86 | 3.95 |
| Border / surface | 3:1 | 3.28 | 4.10 | 3.55 |
| Progress indicator / track | 3:1 | 7.46 | 9.71 | 6.28 |

Run from the application repository:

```powershell
node scripts/check-theme-contrast.mjs
./scripts/Get-MockupTokens.ps1 -OutputPath (Join-Path ([IO.Path]::GetTempPath()) 'libreshelf-mockup-samples.md')
```
