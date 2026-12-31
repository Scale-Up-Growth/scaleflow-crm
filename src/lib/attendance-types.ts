export type WorkMode = "Office" | "Field" | "Hybrid";

export type AttendanceStatus =
  | "Present"
  | "Late"
  | "Half Day"
  | "Absent"
  | "On Leave";

export type PunchMode = "Selfie+GPS" | "Kiosk PIN" | "Field Visit" | "Manual";

export type LeaveType = "Casual Leave" | "Sick Leave" | "Work From Home" | "Paid Leave";

export interface BranchLocation {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  shiftStart: string; // "09:30"
  shiftEnd: string;   // "18:30"
  graceMinutes: number;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  phone: string;
  role: string;
  department: string;
  branchId: string;
  pin: string; // 4-digit PIN for Reception Kiosk
  monthlySalary: number;
  workMode: WorkMode;
  active: boolean;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD (IST)
  punchInAt: string | null;
  punchOutAt: string | null;
  status: AttendanceStatus;
  lateMinutes: number;
  workHours: number;
  overtimeHours: number;
  mode: PunchMode;
  branchName: string;
  locationNote: string;
  distanceMeters: number | null;
  selfieDataUrl: string;
  fieldClientNote: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  fromDate: string;
  toDate: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
  createdAt: string;
}

export interface SalaryAdvance {
  id: string;
  employeeId: string;
  amount: number;
  date: string;
  note: string;
  deducted: boolean;
}

export interface PayrollSummary {
  employee: Employee;
  baseSalary: number;
  workingDays: number;
  presentDays: number;
  lateCount: number;
  halfDays: number;
  leaveDays: number;
  absentDays: number;
  overtimeHours: number;
  overtimePay: number;
  lateDeductionDays: number;
  lateDeductionAmount: number;
  absentDeductionAmount: number;
  advanceDeduction: number;
  grossEarned: number;
  netPayable: number;
}

export interface AttendanceAppState {
  branches: BranchLocation[];
  employees: Employee[];
  records: AttendanceRecord[];
  leaves: LeaveRequest[];
  advances: SalaryAdvance[];
  applyLateRule: boolean;
}
