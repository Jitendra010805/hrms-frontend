export type ContributionItem = {
	id: string;
	userId: string;
	fullName: string;
	points: number;
	department: string;
	badgeName: string;
};

export type TrainingItem = {
	id: string;
	userId: string;
	courseName: string;
	category: string;
	videoUrl: string;
	progressPercentage: number;
	isCompleted: boolean;
	completedOn?: string | null;
};

export type RecognitionItem = {
	id: string;
	senderId: string;
	senderName: string;
	receiverId: string;
	receiverName: string;
	message: string;
	coreValue: string;
	dateSent: string;
};

export type ValueContributionItem = {
	id: string;
	userId: string;
	fullName: string;
	title: string;
	description: string;
	category: string;
	type: string;
	points: number;
	suggestedPoints: number;
	impactLevel: string;
	evidence: string;
	status: string;
	approverComments?: string | null;
	dateCreated: string;
	dateUpdated: string;
};

export type AnnouncementItem = {
	id: string;
	title: string;
	content: string;
	category: string;
	priority: string;
	visibilityScope: string;
	targetAudience: string;
	expiryDate?: string | null;
	views: number;
	likes: number;
	acknowledgedUserIds: string;
	createdBy: string;
	createdOn: string;
};
