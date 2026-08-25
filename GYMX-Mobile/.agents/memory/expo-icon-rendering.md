---
name: Expo icon rendering
description: Native Expo font icons can render as missing-glyph boxes in this project.
---

Use SVG paths for shared customer-facing icons instead of relying on icon-font glyphs.

**Why:** On-device Expo rendering showed all Feather-based icons as fallback boxes even though web preview and glyph names were valid. Explicit font preloading did not resolve the native result.

**How to apply:** Use the shared SVG icon component for app cards, buttons, headers, and classic tab icons. Treat icon-font rendering as a regression risk when adding a new mobile icon.