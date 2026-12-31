import type { Metadata } from "next";
import { ReviewShieldClient } from "@/components/qr/ReviewShieldClient";

export const metadata: Metadata = {
  title: "Rate Your Experience",
  robots: { index: false, follow: false },
};

export default function ReviewPage() {
  return <ReviewShieldClient />;
}
