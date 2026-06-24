export type JobPostingItem = {
	id: string;
	title: string;
	department: string;
	location: string;
	description: string;
	status: string;
	postedDate: string;
};

export type JobCandidateItem = {
	id: string;
	jobPostingId: string;
	candidateName: string;
	email: string;
	resumeUrl: string;
	stage: string; // "Applied" | "Screening" | "Interview" | "Offer" | "Rejected"
	feedback?: string | null;
};
