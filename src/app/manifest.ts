import type { MetadataRoute } from "next";
import { clinic } from "@/content/clinic";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: clinic.name,
    short_name: "Craft Labs",
    description: clinic.description,
    start_url: "/",
    display: "minimal-ui",
    background_color: "#e7e7ea",
    theme_color: "#002440",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
