// Mirrors LeaveFeature.Domain enums (C# enums serialize as their string names over GraphQL
// when the API uses JsonStringEnumConverter, which Startup.cs already configures globally).

export type LeaveType =
	| "Casual"
	| "Sick"
	| "Personal"
	| "Maternity"
	| "Paternity"
	| "LeaveWithoutPay"
	| "CompOff";

export type LeaveStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";

export type ApprovalLevel = "Manager" | "ReportingManager" | "HR";

export type LeaveApprovalStep = {
	level: ApprovalLevel | string;
	status: LeaveStatus;
	approverName?: string | null;
	comments?: string | null;
	actionedOn?: string | null;
};

export type LeaveRequestItem = {
	leaveRequestId: string;
	userId: string;
	leaveType: LeaveType;
	startDate: string;
	endDate: string;
	totalDays: number;
	reason: string;
	status: LeaveStatus;
	approvalFlow: LeaveApprovalStep[];
};

export type LeaveBalanceItem = {
	leaveType: LeaveType;
	total: number;
	used: number;
	pending: number;
	available: number;
	carriedForward: number;
	encashed: number;
};

// The four roles from the spec (Section 3). Used here for a simple local role switcher
// since the boilerplate's SessionContext doesn't carry a role yet.
export type AppRole = "Employee" | "Manager" | "HR" | "Admin";
