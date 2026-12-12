import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Institut Français du Togo",
    short_name: "IFT",
    description: "Programmation culturelle, médiathèque, centre de langue et espaces de l’Institut Français du Togo.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F3EF",
    theme_color: "#0E0E0E",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
