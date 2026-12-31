export type RoomCategory =
  | "Deluxe"
  | "Super Deluxe"
  | "Heritage Suite"
  | "Pool Cottage";

export type RoomStatus =
  | "Available"
  | "Occupied"
  | "Dirty"
  | "Cleaning"
  | "Maintenance";

export type StayType = "Nightly" | "Hourly (3h)" | "Hourly (6h)";

export type BookingSource =
  | "Direct WhatsApp"
  | "Walk-In"
  | "Direct Website"
  | "Wedding Group"
  | "MakeMyTrip"
  | "Booking.com"
  | "Agent / Driver";

export type RateSeason = "Regular" | "Weekend +20%" | "Peak +35%";

export interface HotelRoom {
  id: string;
  number: string;
  name: string;
  category: RoomCategory;
  baseTariff: number;
  hourly3Rate: number;
  hourly6Rate: number;
  status: RoomStatus;
  housekeeper: string;
  maintenanceNote: string;
}

export interface FolioCharge {
  id: string;
  label: string;
  amount: number;
  date: string;
}

export interface HotelReservation {
  id: string;
  bookingCode: string;
  roomId: string;
  roomNumber: string;
  guestName: string;
  phone: string;
  nationality: "Indian" | "Foreign";
  idType: "Aadhaar" | "Passport" | "Driving License";
  idNumber: string;
  guestGstin: string;
  stayType: StayType;
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  nightlyRate: number;
  source: BookingSource;
  status: "Reserved" | "Checked In" | "Checked Out" | "Cancelled";
  advancePaid: number;
  extraCharges: FolioCharge[];
  groupName: string;
  agentName: string;
  agentCommissionPct: number;
  agentPaid: boolean;
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  roomNumber: string;
  guestName: string;
  phone: string;
  itemDesc: string;
  foundDate: string;
  status: "Found" | "Returned";
}

export interface HotelReviewFeedback {
  id: string;
  folioId: string;
  guestName: string;
  roomNumber: string;
  rating: number;
  comment: string;
  at: string;
}

export interface HotelSettings {
  propertyName: string;
  city: string;
  upiId: string;
  gstin: string;
  otaCommissionPct: number;
  rateSeason: RateSeason;
  googleReviewUrl: string;
  icalImportUrl: string;
}

export interface HotelAppState {
  settings: HotelSettings;
  rooms: HotelRoom[];
  reservations: HotelReservation[];
  lostFound: LostFoundItem[];
  privateReviews: HotelReviewFeedback[];
}
