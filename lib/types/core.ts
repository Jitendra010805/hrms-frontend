export type TaskPhase = "PreJoining" | "Day1" | "Week1" | "Week2" | "Month1";
export type TaskPriority = "Low" | "Medium" | "High";
export type OnboardingStatus = "InProgress" | "Completed";

export type OnboardingTaskItem = {
	id: string;
	title: string;
	description: string;
	phase: TaskPhase;
	priority: TaskPriority;
	dueDate?: string | null;
	assignee: string;
	isCompleted: boolean;
	completedOn?: string | null;
};

export type WelcomeMessageItem = {
	senderName: string;
	senderRole: string;
	message: string;
	videoUrl?: string | null;
};

export type RelocationTicketItem = {
	id: string;
	subject: string;
	status: string; // "Open" | "InProgress" | "Resolved"
	createdOn: string;
};

export type RelocationSupportItem = {
	visaStatus: string;
	accommodationDetails: string;
	travelDetails: string;
	allowanceAmount: number;
	localBuddyName: string;
	localBuddyContact: string;
	tickets: RelocationTicketItem[];
};

export type TeamIntroductionItem = {
	name: string;
	role: string;
	bio: string;
	expertise: string;
	funFact: string;
};

export type OnboardingEmployeeData = {
	userId: string;
	fullName: string;
	profilePicture?: string | null;
	designation: string;
	department: string;
	managerName: string;
	buddyName: string;
	joiningDate: string;
	progressPercentage: number;
	status: OnboardingStatus;
	tasks: OnboardingTaskItem[];
	welcomeMessages: WelcomeMessageItem[];
	relocationInfo: RelocationSupportItem;
	teamIntroductions: TeamIntroductionItem[];
};

export type EmployeeItem = {
	id: string;
	fullName: string;
	designation: string;
	department: string;
	employmentStatus: string; // "Active" | "Terminated" | "OnLeave" | "Onboarding"
	email: string;
	managerUserId?: string | null;
	managerName?: string | null;
	country: string;
};

export type AttendanceRecordItem = {
	id: string;
	userId: string;
	fullName: string;
	date: string;
	clockInTime?: string | null;
	clockOutTime?: string | null;
	selfieUrl?: string | null;
	clockInLatitude?: number | null;
	clockInLongitude?: number | null;
	clockInIpAddress?: string | null;
	isLocationVerified: boolean;
	isIpValidated: boolean;
	productiveHours: number;
	breakHours: number;
	overtimeHours: number;
	scheduledShift?: string | null;
	status: string; // "Present" | "Absent" | "Late" | "HalfDay" | "OnLeave"
	hasException: boolean;
	exceptionReason?: string | null;
};
