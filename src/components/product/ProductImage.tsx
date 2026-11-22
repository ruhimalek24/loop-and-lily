import Image from "next/image";
import type { ProductImage as ProductImageData } from "@/types/product";
import ProductArt from "./ProductArt";

interface ProductImageProps {
  image: ProductImageData;
  label: string;
  className?: string;
  /** `sizes` hint for real photos so the browser downloads the right resolution. */
  sizes?: string;
  priority?: boolean;
}

/**
 * Renders either kind of product image. The `switch` on `image.kind` narrows the union:
 * inside each `case`, TypeScript knows exactly which fields exist.
 */
export default function ProductImage({ image, label, className = "", sizes = "(min-width: 1024px) 25vw, 50vw", priority }: ProductImageProps) {
  switch (image.kind) {
    case "illustration":
      return <ProductArt motif={image.motif} palette={image.palette} label={label} className={`size-full ${className}`} />;
    case "photo":
      return <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />;
    default: {
      // If a new image kind is added to the union but not handled here, this line fails to compile.
      const unhandled: never = image;
      return unhandled;
    }
  }
}
