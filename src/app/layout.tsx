import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/lib/store";
import { QrStoreProvider } from "@/lib/qr-store";
import { AttendanceStoreProvider } from "@/lib/attendance-store";
import { HrmStoreProvider } from "@/lib/hrm-store";
import { RestaurantStoreProvider } from "@/lib/restaurant-store";
import { HotelStoreProvider } from "@/lib/hotel-store";
import { BotStoreProvider } from "@/lib/bot-store";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { AiSupportChatbot } from "@/components/AiSupportChatbot";
import { DEFAULT_BRAND } from "@/lib/defaults";

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(DEFAULT_BRAND.siteUrl),
  title: {
    default: `${DEFAULT_BRAND.brandName} — AI Business Software Suite for Indian MSMEs`,
    template: `%s | ${DEFAULT_BRAND.brandName}`,
  },
  description:
    "Modern, unlimited-user Sales CRM, Hinglish Voice-to-CRM, WhatsApp Auto Follow-up, QR Check-In, HRM, Restaurant & Hotel software suite built for Indian businesses.",
  robots: { index: true, follow: true },
  appleWebApp: {
    capable: true,
    title: DEFAULT_BRAND.brandName,
    statusBarStyle: "default",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: DEFAULT_BRAND.brandName,
    title: `${DEFAULT_BRAND.brandName} — AI Business Software Suite`,
    description:
      "Replace WhatsApp chaos, Excel sheets, and per-seat CRM taxes with one calm, AI-powered workspace.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <AppStoreProvider>
          <QrStoreProvider>
            <AttendanceStoreProvider>
              <HrmStoreProvider>
                <RestaurantStoreProvider>
                  <HotelStoreProvider>
                    <BotStoreProvider>
                      {children}
                      <PwaInstallBanner />
                      <AiSupportChatbot />
                    </BotStoreProvider>
                  </HotelStoreProvider>
                </RestaurantStoreProvider>
              </HrmStoreProvider>
            </AttendanceStoreProvider>
          </QrStoreProvider>
        </AppStoreProvider>
      </body>
    </html>
  );
}
