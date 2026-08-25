/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#0a0a0a',
    tint: '#c8f542',

    // Core surfaces
    background: '#f4f1eb',
    foreground: '#171916',

    // Cards / elevated surfaces
    card: '#fbfaf7',
    cardForeground: '#171916',
    surface: '#fbfaf7',
    surfaceMuted: '#ebe9e2',

    // Primary action color (buttons, links, active states)
    primary: '#d8ef4f',
    primaryForeground: '#171916',
    primarySoft: '#e8f3ac',
    primaryText: '#71840d',

    // Secondary / less-emphasis interactive surfaces
    secondary: '#ebe9e2',
    secondaryForeground: '#171916',

    // Muted / subdued elements (dividers, timestamps, placeholders)
    muted: '#ebe9e2',
    mutedForeground: '#74786f',
    foregroundMuted: '#a5aa9f',
    foregroundSoft: '#464b44',

    // Accent highlights (badges, selected items, focus rings)
    accent: '#e6f7a5',
    accentForeground: '#151816',
    blue: '#cad6b7',
    gold: '#e3c77c',
    plum: '#d8bdc1',
    ochre: '#e3c77c',
    sage: '#cad6b7',

    // Destructive actions (delete, error states)
    destructive: '#ef4444',
    destructiveForeground: '#ffffff',

    // Borders and input outlines
    border: '#dedad1',
    input: '#dedad1',
  },

  // Border radius (in px). Sync from the sibling web artifact's --radius
  // CSS variable. This value applies to cards, buttons, inputs, and modals.
  radius: 8,
};

export default colors;
