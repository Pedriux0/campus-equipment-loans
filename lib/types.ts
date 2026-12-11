// Shared data shapes for the whole app. Every page, component, server action
// and API route imports from here, so each field is defined exactly once.
// Safe to import from client components (no server code in this file).

/**
 * Lifecycle of a request. Replaces the spreadsheet's free-text "Status" column
 * (approved / APPROVED / "approved - picked up" / "Returned late" ...) and its
 * "Picked Up?" / "Returned?" Y columns with one controlled value:
 *
 *   pending ──► approved ──► picked_up ──► returned
 *          └──► denied
 *
 * "Overdue" and "returned late" are NOT statuses: they are worked out from
 * endDate vs. today / returnedAt, so they can never be out of date.
 */
export const LOAN_STATUSES = ["pending", "approved", "denied", "picked_up", "returned"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

/** Departments seen in the spreadsheet's "Dept" column, plus a catch-all. */
export const DEPARTMENTS = [
  "Athletics",
  "Business",
  "Engineering Technology",
  "Liberal Arts",
  "Media Studies",
  "Nursing",
  "Student Services",
  "Other",
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export type Role = "coordinator" | "depot";

/** A borrowable item (or kit, e.g. "Tripod + DSLR Camera Kit"). */
export interface Equipment {
  id: number;
  name: string;
  category: string;
  description: string;
  totalUnits: number; // how many of this item the depot owns
  isActive: boolean; // false = set aside (e.g. maintenance), hidden from the public catalog
}

/** An item as shown in the public catalog: how many units are out today. */
export interface EquipmentAvailability extends Equipment {
  unitsOut: number; // picked up, or approved for a period that includes today
  unitsAvailable: number; // totalUnits - unitsOut (never below 0)
}

/** A loan request: THE single definition of what a request is. */
export type LoanRequest = {
  id: number;
  trackingCode: string; // random public lookup code, never the sequential id
  requesterName: string;
  requesterEmail: string; // private: never shown on the public status page
  department: Department;
  equipmentId: number;
  equipmentName: string; // joined from equipment for display
  quantity: number;
  purpose: string; // spreadsheet "Reason / Event"
  startDate: string; // YYYY-MM-DD, spreadsheet "Needed From"
  endDate: string; // YYYY-MM-DD, spreadsheet "Needed Until"
  status: LoanStatus;
  decisionNote: string | null; // Coordinator's reason; required when denying
  decidedBy: string | null;
  decidedAt: string | null; // ISO timestamp
  pickedUpBy: string | null;
  pickedUpAt: string | null;
  returnedBy: string | null;
  returnedAt: string | null;
  depotNote: string | null; // internal remark from Depot staff
  createdAt: string; // spreadsheet "Date Requested"
};

/** What a requester fills in on the public form (a subset of LoanRequest). */
export type NewLoanRequest = Pick<
  LoanRequest,
  "requesterName" | "requesterEmail" | "department" | "equipmentId" | "quantity" | "purpose" | "startDate" | "endDate"
>;

/** What the public status page may show: no email or internal notes. */
export type PublicLoanStatus = Pick<
  LoanRequest,
  | "trackingCode" | "equipmentName" | "quantity" | "startDate" | "endDate" | "status" | "decisionNote"
  | "createdAt" | "decidedAt" | "pickedUpAt" | "returnedAt"
>;

/** Another request that holds the same item on overlapping dates. */
export interface OverlappingRequest {
  trackingCode: string;
  status: LoanStatus;
  quantity: number;
  department: Department;
  startDate: string;
  endDate: string;
}

/** A pending request plus the facts that help the Coordinator decide. Flags inform; they never decide. */
export interface CoordinatorQueueItem {
  request: LoanRequest;
  totalUnits: number;
  unitsAlreadyOut: number; // approved / picked up, overlapping these dates
  hasConflict: boolean; // unitsAlreadyOut + request.quantity > totalUnits
  conflicts: OverlappingRequest[]; // the approved / picked-up requests that overlap
  competing: OverlappingRequest[]; // other PENDING requests for the same item and dates
  loanDays: number;
  isLongLoan: boolean;
  departmentActiveLoans: number; // the department's approved + picked-up requests right now
  startHasPassed: boolean;
}

/**
 * A request on the Depot's lists. Lateness is DERIVED from the dates each
 * time the page loads, never stored (the spreadsheet's "Returned late" status
 * went stale because someone had to type it).
 */
export interface DepotItem {
  request: LoanRequest;
  canPickUpToday: boolean; // approved and the pickup date has arrived
  daysLate: number; // pickup list: days past the pickup date; out list: days past the return date (0 = on time)
}

/** The single-row app settings table. */
export interface Settings {
  apiEnabled: boolean;
}

/** Business rules shared by the client form and the server (decided from the spreadsheet). */
export const LOAN_RULES = {
  maxLoanDays: 30, // hard limit: form + server reject longer loans
  longLoanDays: 7, // soft limit: Coordinator sees a "long loan" flag, still decides
} as const;
