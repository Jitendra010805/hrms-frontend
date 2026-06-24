export type ExpenseItem = {
	id: string;
	userId: string;
	fullName: string;
	title: string;
	amount: number;
	category: string;
	claimDate: string;
	receiptUrl?: string | null;
	isMileageClaim: boolean;
	mileageDistance?: number | null;
	status: string; // "Pending" | "Approved" | "Rejected"
	rejectionReason?: string | null;
	approvedBy?: string | null;
	approvedAt?: string | null;
};
