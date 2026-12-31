export type QrEventType =
  | "Party / Event"
  | "Wedding"
  | "Workshop"
  | "Hotel / Resort"
  | "Office / Venue";

export type PassTier = "VIP" | "General" | "Couple" | "Family" | "Staff";

export interface QrEvent {
  id: string;
  name: string;
  type: QrEventType;
  date: string;
  venue: string;
  capacity: number;
}

export interface QrPass {
  id: string;
  code: string;
  eventId: string;
  guestName: string;
  phone: string;
  tier: PassTier;
  guestsCount: number;
  seatNote: string;
  status: "Pending" | "Checked In" | "Checked Out";
  checkedInAt: string | null;
  checkedOutAt: string | null;
  scanCount: number;
  createdAt: string;
  paymentStatus?: "Paid" | "Unsettled";
  totalAmount?: number;
  advancePaid?: number;
}

export interface HotelGuestRequest {
  id: string;
  text: string;
  at: string;
  resolved: boolean;
}

export interface HotelBooking {
  id: string;
  code: string;
  guestName: string;
  phone: string;
  roomNo: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  idType: "Aadhaar" | "Passport" | "Driving License";
  idLast4: string;
  status: "Pre-Arrival" | "Checked In" | "Checked Out";
  requests: HotelGuestRequest[];
  createdAt: string;
}

export interface VisitorEntry {
  id: string;
  name: string;
  phone: string;
  company: string;
  purpose: string;
  hostName: string;
  status: "Inside" | "Exited";
  enteredAt: string;
  exitedAt: string | null;
}

export interface PrivateFeedbackItem {
  id: string;
  rating: number;
  guestName: string;
  phone: string;
  comment: string;
  at: string;
}

export interface ReviewConfig {
  code: string;
  businessName: string;
  googleReviewUrl: string;
  positiveRedirects: number;
  privateFeedbacks: PrivateFeedbackItem[];
}

export interface ScanLog {
  id: string;
  code: string;
  guestName: string;
  result: "verified" | "duplicate" | "checked_out" | "invalid" | "payment_pending";
  message: string;
  at: string;
}

export interface QrAppState {
  events: QrEvent[];
  activeEventId: string;
  passes: QrPass[];
  hotelBookings: HotelBooking[];
  visitors: VisitorEntry[];
  reviewConfig: ReviewConfig;
  scanLogs: ScanLog[];
}

export interface ScanOutcome {
  result: "verified" | "duplicate" | "checked_out" | "invalid" | "payment_pending";
  message: string;
  pass?: QrPass;
  pendingAmount?: number;
}
