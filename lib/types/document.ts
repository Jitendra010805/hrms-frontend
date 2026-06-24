export type DocumentItem = {
	id: string;
	userId: string;
	fullName: string;
	fileName: string;
	fileType: string;
	category: string; // "ID" | "WorkAuth" | "Tax" | "Other"
	fileUrl: string;
	uploadedAt: string;
	expiryDate?: string | null;
	status: string; // "Pending" | "Approved" | "Rejected"
	rejectionReason?: string | null;
	verifiedBy?: string | null;
	verifiedAt?: string | null;
};
