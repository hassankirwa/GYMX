import colors from "@/constants/colors";

export function useColors() {
  const palette = colors.light;
  return {
    ...palette,
    radius: colors.radius,
    primaryForeground: palette.primaryForeground,
    mutedForeground: palette.mutedForeground,
    plum: palette.plum,
    ochre: palette.ochre,
    sage: palette.sage,
  };
}
