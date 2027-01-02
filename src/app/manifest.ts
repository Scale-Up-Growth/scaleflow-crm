import type { MetadataRoute } from "next";
import { DEFAULT_BRAND } from "@/lib/defaults";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${DEFAULT_BRAND.brandName} — AI Business Suite`,
    short_name: DEFAULT_BRAND.brandName,
    description:
      "Sales CRM, WhatsApp AI, QR Check-In, Smart Attendance, HRM & Tasks, Restaurant POS & Hotel PMS — one calm mobile-first workspace.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#ffffff",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Sales CRM",
        short_name: "CRM",
        url: "/app",
      },
      {
        name: "AI Sales Bot",
        short_name: "Sales Bot",
        url: "/bot-app",
      },
      {
        name: "QR Check-In",
        short_name: "QR Pass",
        url: "/qr-app",
      },
      {
        name: "Attendance",
        short_name: "Attendance",
        url: "/attendance-app",
      },
      {
        name: "HRM & Tasks",
        short_name: "HRM",
        url: "/hrm-app",
      },
      {
        name: "Restaurant POS",
        short_name: "Restaurant",
        url: "/restaurant-app",
      },
      {
        name: "Hotel PMS",
        short_name: "Hotel",
        url: "/hotel-app",
      },
    ],
  };
}
