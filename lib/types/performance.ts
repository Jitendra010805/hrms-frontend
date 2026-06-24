export type OKRGoalItem = {
	id: string;
	userId: string;
	fullName: string;
	title: string;
	description: string;
	targetValue: number;
	currentValue: number;
	quarter: string;
	status: string; // "OnTrack" | "AtRisk" | "Behind" | "Completed"
};

export type PerformanceReviewItem = {
	id: string;
	userId: string;
	employeeName: string;
	reviewerId: string;
	reviewerName: string;
	reviewPeriod: string;
	selfRating: number;
	managerRating: number;
	feedback: string;
	submittedAt: string;
};
