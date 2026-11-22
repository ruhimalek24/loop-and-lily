import type { Category } from "@/types/product";
import { backdrop, palette, yarn } from "./palettes";

/** Demo category data. `satisfies` checks the shape without widening the literal types. */
export const categories = [
  {
    slug: "bags",
    name: "Crochet Bags",
    tagline: "Totes, shoulder bags & clutches",
    description:
      "Sturdy cotton bags hooked stitch by stitch, made for market mornings, beach days and everything in between.",
    image: { kind: "illustration", motif: "tote", palette: palette(yarn.rose, yarn.cocoa, backdrop.blush) },
  },
  {
    slug: "flowers",
    name: "Flowers & Bouquets",
    tagline: "Blooms that never wilt",
    description:
      "Everlasting crochet tulips, roses and sunflowers. Gift them once and they stay fresh on the shelf for years.",
    image: { kind: "illustration", motif: "bouquet", palette: palette(yarn.blush, yarn.sage, backdrop.sage) },
  },
  {
    slug: "plushies",
    name: "Plushies & Toys",
    tagline: "Soft friends, safely made",
    description:
      "Huggable amigurumi friends with safety eyes and tightly worked stitches, ready for little hands and big hearts.",
    image: { kind: "illustration", motif: "bear", palette: palette(yarn.oat, yarn.cocoa, backdrop.oat) },
  },
  {
    slug: "accessories",
    name: "Accessories",
    tagline: "Hats, scrunchies & small joys",
    description:
      "Everyday pieces with a handmade twist: bucket hats, hair scrunchies and pouches in soft, breathable yarns.",
    image: { kind: "illustration", motif: "bucket-hat", palette: palette(yarn.sage, yarn.cream, backdrop.sage) },
  },
  {
    slug: "home-decor",
    name: "Home Decor",
    tagline: "Texture for slow living",
    description:
      "Baskets, coasters and cushion covers that bring warmth and calm texture to every corner of your home.",
    image: { kind: "illustration", motif: "basket", palette: palette(yarn.oat, yarn.moss, backdrop.butter) },
  },
] satisfies Category[];
