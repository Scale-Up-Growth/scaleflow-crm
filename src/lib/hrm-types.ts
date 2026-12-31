export type TaskPriority = "High" | "Medium" | "Low";

export type TaskStatus = "Pending" | "In Progress" | "Completed";

export type TaskRecurrence = "One-Time" | "Daily" | "Weekly" | "Monthly";

export type ExpenseCategory =
  | "Travel / Fuel"
  | "Client Meal"
  | "Office Supplies"
  | "Hotel / Stay"
  | "Other";

export type HrLetterType =
  | "Offer Letter"
  | "Appointment Letter"
  | "Experience Letter"
  | "Warning Notice";

export interface HrmStaffMember {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  department: string;
  monthlySalary: number;
  joiningDate: string; // YYYY-MM-DD
}

export interface HrmTask {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  assigneeName: string;
  assigneePhone: string;
  priority: TaskPriority;
  status: TaskStatus;
  recurrence: TaskRecurrence;
  dueDate: string; // YYYY-MM-DD
  completedAt: string | null;
  createdAt: string;
  whatsappNudgedCount: number;
}

export interface EmployeeAsset {
  id: string;
  employeeId: string;
  itemName: string;
  serialOrNote: string;
  issuedOn: string;
  status: "Issued" | "Returned";
}

export interface OnboardingProfile {
  employeeId: string;
  aadhaarVerified: boolean;
  panVerified: boolean;
  bankDetailsAdded: boolean;
  offerSigned: boolean;
  policyAck: boolean;
  exitInitiated: boolean;
}

export interface ExpenseClaim {
  id: string;
  employeeId: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  note: string;
  status: "Pending" | "Approved" | "Rejected";
}

export interface HrLetter {
  id: string;
  type: HrLetterType;
  employeeId: string;
  employeeName: string;
  employeePhone: string;
  role: string;
  department: string;
  monthlySalary: number;
  joiningDate: string;
  customNote: string;
  createdAt: string;
}

export interface AccountabilityScore {
  staff: HrmStaffMember;
  totalTasks: number;
  completedTasks: number;
  onTimeTasks: number;
  overdueTasks: number;
  score: number; // 0-100
}

export interface HrmAppState {
  staff: HrmStaffMember[];
  tasks: HrmTask[];
  assets: EmployeeAsset[];
  onboarding: OnboardingProfile[];
  expenses: ExpenseClaim[];
  letters: HrLetter[];
}
