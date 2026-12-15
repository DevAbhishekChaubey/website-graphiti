import type { MetadataRoute } from "next";
import { BRAND_SHORT, ROUTES_SEO, SITE_NAME } from "@/lib/seo";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: BRAND_SHORT,
    description: ROUTES_SEO.home.description,
    start_url: "/",
    display: "standalone",
    background_color: "#EFE8DC",
    theme_color: "#2A1B1D",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/assets/img/graphiti-logo.png",
        sizes: "900x175",
        type: "image/png",
      },
    ],
  };
}
