import type { ArtPalette } from "@/types/product";

/** Yarn colours used across the illustrations, so every product shot feels like one collection. */
export const yarn = {
  rose: "#D99AAB",
  blush: "#EFC3CD",
  sage: "#A8B5A0",
  moss: "#7F9178",
  cocoa: "#705548",
  oat: "#E6D6C2",
  cream: "#FBF3E8",
  butter: "#E9C46A",
  lavender: "#B9A8D3",
  terracotta: "#C98467",
  sky: "#A7C1CC",
} as const;

/** Soft studio backdrops behind each illustration. */
export const backdrop = {
  blush: "#F6E3E5",
  sage: "#E6EBE0",
  oat: "#F1E5D8",
  lavender: "#ECE6F3",
  butter: "#F7EDD5",
  sky: "#E3ECEF",
} as const;

/** Helper with a typed signature: three strings in, one ArtPalette out. */
export const palette = (yarnColour: string, accent: string, backdropColour: string): ArtPalette => ({
  yarn: yarnColour,
  accent,
  backdrop: backdropColour,
});
