import type { Metadata } from "next";
import { DirectBookClient } from "@/components/hotel/DirectBookClient";

export const metadata: Metadata = {
  title: "Direct Hotel Booking — Zero Commission",
  robots: { index: false, follow: false },
};

export default function BookRoomPage() {
  return <DirectBookClient />;
}
