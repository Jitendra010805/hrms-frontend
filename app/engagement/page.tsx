'use client';

import { useState, useEffect, Suspense } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { useSearchParams } from "next/navigation";
import { GET_CONTRIBUTIONS, GET_TRAINING_MODULES, GET_SOCIAL_RECOGNITIONS } from "../../graphql/query/engagement";
import { UPDATE_TRAINING_PROGRESS, CREATE_SOCIAL_RECOGNITION } from "../../graphql/mutation/engagement";
import { GET_TEAM_MEMBERS } from "../../graphql/query/core";
import { GET_VALUE_CONTRIBUTIONS } from "../../graphql/query/contributions";
import { CREATE_VALUE_CONTRIBUTION, CLAIM_CONTRIBUTION_ITEM, ACT_ON_VALUE_CONTRIBUTION } from "../../graphql/mutation/contributions";
import { ContributionItem, TrainingItem, RecognitionItem, ValueContributionItem } from "../../lib/types/engagement";
import { EmployeeItem } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { useSession } from "../../context/SessionContext";
import { 
	Trophy, BookOpen, Heart, Send, Play, CheckCircle, User, Users, Check,
	X, Award, Shield, Sparkles, Plus, ClipboardList, CheckCircle2, 
	Flame, AlertCircle, Info, Landmark
} from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

// Predefined catalog of contribution items
const CATALOG_ITEMS = [
	{
		title: "Optimize Postgres DB Queries",
		desc: "Refactor index structures and optimize slow queries on the attendance/leave tables.",
		category: "Innovation",
		points: 80
	},
	{
		title: "Document API Endpoints",
		desc: "Create OpenAPI/Swagger documentation for recruitment workspace endpoints.",
		category: "Process Improvement",
		points: 50
	},
	{
		title: "Organize Teambuilding Trivia",
		desc: "Host a fun trivia night for the engineering team to build morale and connections.",
		category: "Team Building",
		points: 40
	},
	{
		title: "Write QA Automation Suite",
		desc: "Implement End-to-End test specs for the leave approval and clock-in flows.",
		category: "Quality",
		points: 75
	},
	{
		title: "Develop Payroll Localization Prototype",
		desc: "Design and implement India statutory tax deduction algorithms in payroll.",
		category: "Innovation",
		points: 95
	}
];

function EngagementPageContent() {
	const { activeRole, setActiveRole } = useSession();
	const [activeTab, setActiveTab] = useState<"leaderboard" | "learning" | "kudos" | "contributions">("leaderboard");
	
	const searchParams = useSearchParams();
	const tabParam = searchParams.get("tab");

	useEffect(() => {
		if (tabParam === "learning" || tabParam === "kudos" || tabParam === "contributions" || tabParam === "leaderboard") {
			setActiveTab(tabParam as any);
		}
	}, [tabParam]);
	
	// Learning Player Overlay
	const [playingModule, setPlayingModule] = useState<TrainingItem | null>(null);
	const [progressVal, setProgressVal] = useState<number>(0);

	// Kudos Overlay
	const [kudosOpen, setKudosOpen] = useState(false);
	const [targetUserId, setTargetUserId] = useState("");
	const [coreValue, setCoreValue] = useState("Collaboration");
	const [kudoMessage, setKudoMessage] = useState("");
	const [isSubmittingKudos, setIsSubmittingKudos] = useState(false);

	// Contributions overlays & states
	const [proposalOpen, setProposalOpen] = useState(false);
	const [isSubmittingProposal, setIsSubmittingProposal] = useState(false);
	const [proposalTitle, setProposalTitle] = useState("");
	const [proposalDesc, setProposalDesc] = useState("");
	const [proposalCat, setProposalCat] = useState("Innovation");
	const [proposalPoints, setProposalPoints] = useState(50);
	const [proposalImpact, setProposalImpact] = useState("Medium");
	const [proposalEvidence, setProposalEvidence] = useState("");

	// Manager action states
	const [actioningItem, setActioningItem] = useState<ValueContributionItem | null>(null);
	const [approverComments, setApproverComments] = useState("");
	const [approvedPoints, setApprovedPoints] = useState(0);
	const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);

	// Queries & Mutations
	const { data: contribData, refetch: refetchContribs } = useQuery<{
		getContributions: { success: boolean; data: { leaderboard: ContributionItem[] } };
	}>(GET_CONTRIBUTIONS, {
		variables: { request: { requestParam: {} } }
	});

	const { data: trainingData, refetch: refetchTraining } = useQuery<{
		getTrainingModules: { success: boolean; data: { modules: TrainingItem[] } };
	}>(GET_TRAINING_MODULES, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } }
	});

	const { data: kudosData, refetch: refetchKudos } = useQuery<{
		getSocialRecognitions: { success: boolean; data: { feed: RecognitionItem[] } };
	}>(GET_SOCIAL_RECOGNITIONS, {
		variables: { request: { requestParam: {} } }
	});

	const { data: teamData } = useQuery<{
		getTeamMembers: { data: { teamMembers: EmployeeItem[] } };
	}>(GET_TEAM_MEMBERS, {
		variables: { request: { requestParam: {} } }
	});

	// Value Contributions queries
	const { data: valueContribData, refetch: refetchValueContribs } = useQuery<{
		getValueContributions: { success: boolean; data: { valueContributions: ValueContributionItem[] } };
	}>(GET_VALUE_CONTRIBUTIONS, {
		variables: { request: { requestParam: {} } }
	});

	const [updateProgressMutation] = useMutation(UPDATE_TRAINING_PROGRESS);
	const [createKudosMutation] = useMutation(CREATE_SOCIAL_RECOGNITION);

	// Value Contributions mutations
	const [createValueContribution] = useMutation(CREATE_VALUE_CONTRIBUTION);
	const [claimContributionItem] = useMutation(CLAIM_CONTRIBUTION_ITEM);
	const [actOnValueContribution] = useMutation(ACT_ON_VALUE_CONTRIBUTION);

	const leaderboard = contribData?.getContributions?.data?.leaderboard ?? [];
	const trainingModules = trainingData?.getTrainingModules?.data?.modules ?? [];
	const kudosFeed = kudosData?.getSocialRecognitions?.data?.feed ?? [];
	const teamMembers = teamData?.getTeamMembers?.data?.teamMembers ?? [];
	const valueContributions = valueContribData?.getValueContributions?.data?.valueContributions ?? [];

	// Automatically update progress when course playing simulates progress
	const handleUpdateProgress = async (mId: string, percentage: number) => {
		try {
			await updateProgressMutation({
				variables: {
					request: {
						requestParam: {
							trainingModuleId: mId,
							progressPercentage: percentage
						}
					}
				}
			});
			refetchTraining();
			refetchContribs(); // Reload leaderboard points
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	const handleSendKudos = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!targetUserId) return;
		setIsSubmittingKudos(true);

		try {
			await createKudosMutation({
				variables: {
					request: {
						requestParam: {
							senderId: DEMO_USER_ID,
							receiverId: targetUserId,
							message: kudoMessage,
							coreValue: coreValue
						}
					}
				}
			});
			refetchKudos();
			refetchContribs(); // Update points immediately
			setKudosOpen(false);
			setTargetUserId("");
			setKudoMessage("");
			setCoreValue("Collaboration");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmittingKudos(false);
		}
	};

	// Claim catalog item
	const handleClaimItem = async (catalogItem: typeof CATALOG_ITEMS[0]) => {
		try {
			await claimContributionItem({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							fullName: "Alex New Joiner",
							title: catalogItem.title,
							description: catalogItem.desc,
							category: catalogItem.category,
							suggestedPoints: catalogItem.points
						}
					}
				}
			});
			refetchValueContribs();
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	// Propose a custom self-initiated contribution
	const handleProposeContribution = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!proposalTitle.trim() || !proposalDesc.trim()) return;
		setIsSubmittingProposal(true);

		try {
			await createValueContribution({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							fullName: "Alex New Joiner",
							title: proposalTitle,
							description: proposalDesc,
							category: proposalCat,
							type: "self-initiated",
							suggestedPoints: Number(proposalPoints),
							impactLevel: proposalImpact,
							evidence: proposalEvidence
						}
					}
				}
			});
			refetchValueContribs();
			setProposalOpen(false);
			setProposalTitle("");
			setProposalDesc("");
			setProposalCat("Innovation");
			setProposalPoints(50);
			setProposalImpact("Medium");
			setProposalEvidence("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmittingProposal(false);
		}
	};

	// Approve/Reject Value Contribution
	const handleActOnContribution = async (status: "Completed" | "Rejected") => {
		if (!actioningItem) return;
		setIsSubmittingApproval(true);

		try {
			await actOnValueContribution({
				variables: {
					request: {
						requestParam: {
							contributionId: actioningItem.id,
							status,
							points: approvedPoints > 0 ? Number(approvedPoints) : actioningItem.suggestedPoints,
							approverComments
						}
					}
				}
			});
			refetchValueContribs();
			refetchContribs(); // Refresh leaderboard
			setActioningItem(null);
			setApproverComments("");
			setApprovedPoints(0);
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmittingApproval(false);
		}
	};

	const canApprove = activeRole === "Manager" || activeRole === "HR" || activeRole === "Admin";
	const myContributions = valueContributions.filter(c => c.userId === DEMO_USER_ID);
	const pendingApprovals = valueContributions.filter(c => c.status === "ProposalPending" || c.status === "InProgress" || c.status === "UnderReview");

	return (
		<main className="mx-auto max-w-3xl px-4 py-8 bg-zinc-50 dark:bg-black min-h-screen pb-24">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50 backdrop-blur-md">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Trophy className="h-5 w-5 text-teal-600" />
						Engagement Hub
					</h1>
					<p className="text-xs text-muted-foreground">Contributions, Learning, & Peer Kudos</p>
				</div>

				<select
					value={activeRole}
					onChange={(e) => setActiveRole(e.target.value as AppRole)}
					className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground font-bold shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
				>
					{ROLES.map((r) => (
						<option key={r} value={r}>{r} view</option>
					))}
				</select>
			</div>

			{/* Sub Navigation Tabs */}
			<div className="mb-6 flex gap-2 border-b border-border/60 pb-px flex-wrap">
				<button
					onClick={() => setActiveTab("leaderboard")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "leaderboard" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Trophy className="h-4 w-4" /> Leaderboard
				</button>
				<button
					onClick={() => setActiveTab("learning")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "learning" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<BookOpen className="h-4 w-4" /> Learning Hub
				</button>
				<button
					onClick={() => setActiveTab("kudos")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "kudos" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Heart className="h-4 w-4" /> Social Kudos
				</button>
				<button
					onClick={() => setActiveTab("contributions")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "contributions" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<ClipboardList className="h-4 w-4" /> Value Contributions
				</button>
			</div>

			{/* Leaderboard Tab */}
			{activeTab === "leaderboard" && (
				<div className="space-y-4 animate-fade-in">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Points Leaderboard</h2>
					<div className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft">
						<table className="w-full text-left border-collapse text-xs md:text-sm">
							<thead>
								<tr className="bg-muted/40 border-b border-border text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
									<th className="p-4 w-12 text-center">Rank</th>
									<th className="p-4">Name</th>
									<th className="p-4">Department</th>
									<th className="p-4">Badges</th>
									<th className="p-4 text-right">Points</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border">
								{leaderboard.map((item, idx) => {
									const rank = idx + 1;
									return (
										<tr key={item.id} className={`hover:bg-muted/10 transition-colors ${item.userId === DEMO_USER_ID ? "bg-teal-500/5 font-semibold" : ""}`}>
											<td className="p-4 text-center">
												{rank === 1 ? <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-yellow-500/20 text-yellow-600 font-black">🥇</span> :
												 rank === 2 ? <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-400/20 text-slate-600 font-black">🥈</span> :
												 rank === 3 ? <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-600/20 text-amber-700 font-black">🥉</span> :
												 <span className="text-muted-foreground font-bold">{rank}</span>}
											</td>
											<td className="p-4 font-bold text-foreground">{item.fullName} {item.userId === DEMO_USER_ID && <span className="text-[9px] uppercase bg-teal-500/20 text-teal-700 px-1 rounded ml-1 font-black">You</span>}</td>
											<td className="p-4 text-muted-foreground">{item.department}</td>
											<td className="p-4">
												<span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
													item.badgeName === "Top Innovator" ? "bg-yellow-500/10 text-yellow-600 border border-yellow-500/20" :
													item.badgeName === "Gold Collaborator" ? "bg-teal-500/10 text-teal-600 border border-teal-500/20" :
													"bg-blue-500/10 text-blue-600"
												}`}>
													<Award className="h-3 w-3" /> {item.badgeName}
												</span>
											</td>
											<td className="p-4 text-right font-black text-foreground">{item.points} pts</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				</div>
			)}

			{/* Learning Hub Tab */}
			{activeTab === "learning" && (
				<div className="space-y-4 animate-fade-in">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">My Training Modules</h2>
					<div className="grid gap-4">
						{trainingModules.map((course) => (
							<div key={course.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
								<div className="space-y-1.5 flex-grow">
									<div className="flex items-center gap-2">
										<h3 className="text-sm font-bold text-foreground">{course.courseName}</h3>
										<span className="rounded bg-teal-500/10 px-2 py-0.5 text-[9px] font-black text-teal-600 uppercase tracking-wide">
											{course.category}
										</span>
									</div>
									<div className="space-y-1">
										<div className="flex justify-between text-[10px] font-bold text-muted-foreground">
											<span>Progress</span>
											<span>{Math.round(course.progressPercentage)}%</span>
										</div>
										<div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
											<div style={{ width: `${course.progressPercentage}%` }} className="h-full rounded-full bg-teal-500"></div>
										</div>
									</div>
								</div>

								<div className="flex items-center gap-2 shrink-0 justify-end">
									{course.isCompleted ? (
										<span className="inline-flex items-center gap-1 rounded bg-teal-500/10 px-3 py-1 text-xs font-black text-teal-600 uppercase">
											<CheckCircle className="h-3.5 w-3.5" /> Completed
										</span>
									) : (
										<button
											onClick={() => {
												setPlayingModule(course);
												setProgressVal(course.progressPercentage);
											}}
											className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 transition-all flex items-center gap-1.5 text-xs font-bold"
										>
											<Play className="h-3.5 w-3.5 fill-white" /> Continue
										</button>
									)}
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Social Kudos Tab */}
			{activeTab === "kudos" && (
				<div className="space-y-4 animate-fade-in">
					<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Peer Recognitions Feed</h2>
						<button
							onClick={() => setKudosOpen(true)}
							className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
						>
							<Send className="h-3.5 w-3.5" /> Send Kudos
						</button>
					</div>

					<div className="grid gap-3">
						{kudosFeed.map((kudos) => (
							<div key={kudos.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-3">
								<div className="flex justify-between items-start border-b border-border/60 pb-2.5 gap-2 flex-wrap">
									<div className="flex items-center gap-1.5 text-xs text-muted-foreground">
										<User className="h-4 w-4 text-teal-600" />
										<strong>{kudos.senderName}</strong> sent appreciation to <strong>{kudos.receiverName}</strong>
									</div>
									<span className="rounded bg-yellow-500/10 px-2 py-0.5 text-[9px] font-black text-yellow-600 uppercase tracking-wide border border-yellow-500/20">
										{kudos.coreValue}
									</span>
								</div>
								<p className="text-xs text-foreground leading-normal bg-muted/20 p-3 rounded-lg border border-border/50 italic">
									&ldquo;{kudos.message}&rdquo;
								</p>
								<div className="text-[10px] text-muted-foreground text-right">
									{new Date(kudos.dateSent).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Value Contributions Tab */}
			{activeTab === "contributions" && (
				<div className="space-y-6 animate-fade-in">
					{/* Header Actions */}
					<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Contributions Dashboard</h2>
						<button
							onClick={() => setProposalOpen(true)}
							className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
						>
							<Plus className="h-3.5 w-3.5" /> Propose Custom
						</button>
					</div>

					{/* Manager approvals queue */}
					{canApprove && pendingApprovals.length > 0 && (
						<div className="space-y-3 bg-gradient-to-r from-teal-500/5 to-orange-500/5 border border-teal-500/20 rounded-2xl p-5 shadow-inner">
							<h3 className="text-xs font-black uppercase text-teal-800 tracking-wider flex items-center gap-1">
								<Shield className="h-4 w-4 text-teal-600" /> Pending Approvals Queue
							</h3>
							<div className="space-y-3">
								{pendingApprovals.map((claim) => (
									<div key={claim.id} className="bg-card border border-border rounded-xl p-4 space-y-2.5 shadow-sm">
										<div className="flex justify-between items-start gap-2 flex-wrap">
											<div>
												<h4 className="text-xs font-bold text-foreground">{claim.title}</h4>
												<span className="text-[10px] text-muted-foreground">Proposed by <strong>{claim.fullName}</strong></span>
											</div>
											<span className="rounded bg-teal-500/10 px-2 py-0.5 text-[9px] font-black text-teal-600 uppercase border border-teal-500/20">
												{claim.category}
											</span>
										</div>
										<p className="text-xs text-muted-foreground leading-relaxed">{claim.description}</p>
										<div className="flex justify-between items-center text-[10px] font-semibold text-muted-foreground flex-wrap gap-2">
											<span>Suggested Points: <strong className="text-foreground">{claim.suggestedPoints} pts</strong></span>
											<span>Impact: <strong className="text-foreground">{claim.impactLevel}</strong></span>
											{claim.evidence && <span>Evidence: <em className="text-teal-600">{claim.evidence}</em></span>}
										</div>
										<div className="pt-2 border-t border-border/60 flex justify-end gap-2">
											<button
												onClick={() => {
													setActioningItem(claim);
													setApprovedPoints(claim.suggestedPoints);
													setApproverComments("");
												}}
												className="rounded bg-teal-600 hover:bg-teal-700 text-white px-3 py-1 text-[10px] font-bold shadow-sm transition-all"
											>
												Approve/Act
											</button>
										</div>
									</div>
								))}
							</div>
						</div>
					)}

					{/* Catalog & My Contributions Grid */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{/* Claim Opportunities Catalog */}
						<div className="space-y-3">
							<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
								<Sparkles className="h-4 w-4 text-orange-500" /> Opportunities Catalog
							</h3>
							<div className="space-y-3">
								{CATALOG_ITEMS.map((item) => {
									// Determine if already claimed
									const isClaimed = valueContributions.some(c => c.title === item.title && c.userId === DEMO_USER_ID);

									return (
										<div key={item.title} className="bg-card border rounded-xl p-4 flex flex-col justify-between gap-3 shadow-sm hover:shadow-md transition-all">
											<div className="space-y-1">
												<div className="flex justify-between items-start gap-1 flex-wrap">
													<h4 className="text-xs font-bold text-foreground leading-normal">{item.title}</h4>
													<span className="rounded bg-orange-500/10 px-1.5 py-0.5 text-[8px] font-black text-orange-600 uppercase border border-orange-500/20">
														{item.points} pts
													</span>
												</div>
												<p className="text-[11px] text-muted-foreground leading-relaxed">{item.desc}</p>
											</div>

											<div className="flex justify-between items-center text-[9px] font-bold">
												<span className="text-muted-foreground uppercase">{item.category}</span>
												{isClaimed ? (
													<span className="text-teal-600 inline-flex items-center gap-0.5">
														<Check className="h-3 w-3" /> Claimed
													</span>
												) : (
													<button
														onClick={() => handleClaimItem(item)}
														className="text-teal-600 hover:text-teal-700 uppercase"
													>
														Claim Item &rarr;
													</button>
												)}
											</div>
										</div>
									);
								})}
							</div>
						</div>

						{/* My Contributions tracker */}
						<div className="space-y-3">
							<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
								<ClipboardList className="h-4 w-4 text-teal-600" /> My Claims & Proposals
							</h3>
							<div className="space-y-3">
								{myContributions.length === 0 ? (
									<div className="text-center py-8 border border-dashed rounded-xl bg-card">
										<p className="text-xs text-muted-foreground">You haven&apos;t claimed or proposed any contributions yet.</p>
									</div>
								) : (
									myContributions.map((contrib) => (
										<div key={contrib.id} className="bg-card border rounded-xl p-4 space-y-2.5 shadow-sm">
											<div className="flex justify-between items-start gap-2 flex-wrap">
												<h4 className="text-xs font-bold text-foreground leading-normal">{contrib.title}</h4>
												<span className={`rounded px-2 py-0.5 text-[8px] font-black uppercase border ${
													contrib.status === "Completed" ? "bg-teal-500/10 text-teal-600 border-teal-500/20" :
													contrib.status === "Rejected" ? "bg-red-500/10 text-red-600 border-red-500/20" :
													contrib.status === "ProposalPending" ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" :
													"bg-blue-500/10 text-blue-600 border-blue-500/20"
												}`}>
													{contrib.status === "ProposalPending" ? "Pending Approval" : contrib.status}
												</span>
											</div>

											<p className="text-[11px] text-muted-foreground leading-relaxed">{contrib.description}</p>

											<div className="flex justify-between items-center text-[10px] font-semibold text-muted-foreground flex-wrap gap-2 pt-2 border-t border-border/60">
												<span>Points: <strong className="text-foreground">{contrib.points > 0 ? contrib.points : `${contrib.suggestedPoints} (Est)`}</strong></span>
												<span>Category: <strong className="text-foreground uppercase text-[9px]">{contrib.category}</strong></span>
											</div>

											{contrib.approverComments && (
												<div className="bg-muted/30 border p-2 rounded text-[10px] text-muted-foreground italic leading-normal">
													<strong>Approver feedback:</strong> &ldquo;{contrib.approverComments}&rdquo;
												</div>
											)}
										</div>
									))
								)}
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Course Player Overlay */}
			{playingModule && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
					<div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
						<div className="flex items-center justify-between pb-2 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">{playingModule.courseName}</h3>
							<button onClick={() => { setPlayingModule(null); }} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="rounded-xl overflow-hidden border border-border bg-black aspect-video flex flex-col items-center justify-center text-white relative">
							<span className="text-xs animate-pulse text-muted-foreground">Playing course lecture...</span>
							<video controls className="w-full h-full object-cover">
								<source src={playingModule.videoUrl} type="video/mp4" />
							</video>
						</div>

						<div className="space-y-3 pt-2">
							<div className="flex justify-between text-xs font-bold text-muted-foreground">
								<span>Watch duration progress</span>
								<span className="text-teal-600">{Math.round(progressVal)}% Complete</span>
							</div>
							<input
								type="range"
								min="0"
								max="100"
								value={progressVal}
								onChange={(e) => setProgressVal(Number(e.target.value))}
								className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-teal-600"
							/>
							<span className="text-[10px] text-muted-foreground block font-medium">
								Adjust slider to simulate watching course modules. Reaching 100% awards **50 contribution points** to your leaderboard ranking!
							</span>
						</div>

						<div className="flex justify-end pt-2 border-t border-border gap-2">
							<button
								onClick={() => setPlayingModule(null)}
								className="rounded-lg border border-input bg-background hover:bg-muted px-4 py-2 text-xs font-bold text-foreground"
							>
								Close Player
							</button>
							<button
								onClick={() => {
									handleUpdateProgress(playingModule.id, progressVal);
									if (progressVal >= 100) setPlayingModule(null);
								}}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold"
							>
								Save & Sync Progress
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Send Kudos Form overlay */}
			{kudosOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground flex items-center gap-1"><Heart className="h-4 w-4 text-red-500 fill-red-500" /> Send Kudos</h3>
							<button onClick={() => setKudosOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleSendKudos} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Recipient Colleague</label>
								<select
									value={targetUserId}
									onChange={(e) => setTargetUserId(e.target.value)}
									required
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								>
									<option value="">Select Colleague...</option>
									{teamMembers.filter(e => e.id !== DEMO_USER_ID).map((member) => (
										<option key={member.id} value={member.id}>{member.fullName} ({member.designation})</option>
									))}
								</select>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Core Value Spotlight</label>
								<select
									value={coreValue}
									onChange={(e) => setCoreValue(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								>
									<option value="Collaboration">Collaboration</option>
									<option value="Innovation">Innovation</option>
									<option value="Integrity">Integrity</option>
									<option value="Excellence">Excellence</option>
								</select>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Kudos Message</label>
								<textarea
									rows={4}
									required
									placeholder="Write a message celebrating their work..."
									value={kudoMessage}
									onChange={(e) => setKudoMessage(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
								<span className="text-[10px] text-muted-foreground block">
									Sending kudos awards **15 contribution points** to the receiver!
								</span>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setKudosOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmittingKudos}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmittingKudos ? "Sending..." : "Send Appreciation"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Propose Custom Value Contribution Form Overlay */}
			{proposalOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
								<ClipboardList className="h-4.5 w-4.5 text-teal-600" /> Propose Custom Contribution
							</h3>
							<button onClick={() => setProposalOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleProposeContribution} className="space-y-3">
							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Contribution Title</label>
								<input
									type="text"
									required
									placeholder="Describe what you plan to accomplish..."
									value={proposalTitle}
									onChange={(e) => setProposalTitle(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="grid grid-cols-2 gap-2">
								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Category</label>
									<select
										value={proposalCat}
										onChange={(e) => setProposalCat(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Innovation">Innovation</option>
										<option value="Process Improvement">Process Improvement</option>
										<option value="Cost Saving">Cost Saving</option>
										<option value="Revenue Generation">Revenue Generation</option>
										<option value="Quality">Quality</option>
										<option value="Customer Satisfaction">Customer Satisfaction</option>
										<option value="Team Building">Team Building</option>
										<option value="Other">Other</option>
									</select>
								</div>

								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Impact Level</label>
									<select
										value={proposalImpact}
										onChange={(e) => setProposalImpact(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Low">Low Impact</option>
										<option value="Medium">Medium Impact</option>
										<option value="High">High Impact</option>
									</select>
								</div>
							</div>

							<div className="grid grid-cols-2 gap-2">
								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Suggested Points</label>
									<input
										type="number"
										required
										min="10"
										max="200"
										value={proposalPoints}
										onChange={(e) => setProposalPoints(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>

								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Evidence Link/Ref</label>
									<input
										type="text"
										placeholder="e.g. PR link or doc name"
										value={proposalEvidence}
										onChange={(e) => setProposalEvidence(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							</div>

							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Description</label>
								<textarea
									rows={3}
									required
									placeholder="Describe the details and impact of your proposed value contribution..."
									value={proposalDesc}
									onChange={(e) => setProposalDesc(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-3 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setProposalOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-4 py-2 text-xs font-bold text-foreground"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmittingProposal}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold"
								>
									{isSubmittingProposal ? "Submitting..." : "Submit Proposal"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Manager Approval/Action Dialog */}
			{actioningItem && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground flex items-center gap-1">
								<Shield className="h-4.5 w-4.5 text-teal-600" /> Review Value Proposal
							</h3>
							<button onClick={() => setActioningItem(null)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="space-y-2 bg-muted/40 p-3 rounded-lg border text-xs text-muted-foreground leading-normal">
							<div><strong>Employee:</strong> {actioningItem.fullName}</div>
							<div><strong>Title:</strong> {actioningItem.title}</div>
							<div><strong>Description:</strong> {actioningItem.description}</div>
							<div><strong>Category:</strong> {actioningItem.category}</div>
							<div><strong>Suggested Points:</strong> {actioningItem.suggestedPoints} pts</div>
						</div>

						<div className="space-y-3">
							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Approved Points Awarded</label>
								<input
									type="number"
									required
									value={approvedPoints}
									onChange={(e) => setApprovedPoints(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Approver Comments</label>
								<textarea
									rows={3}
									placeholder="Provide review feedback..."
									value={approverComments}
									onChange={(e) => setApproverComments(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>
						</div>

						<div className="pt-3 flex justify-end gap-2 border-t border-border">
							<button
								onClick={() => handleActOnContribution("Rejected")}
								disabled={isSubmittingApproval}
								className="rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2 text-xs font-bold text-red-600 transition-all"
							>
								Reject
							</button>
							<button
								onClick={() => handleActOnContribution("Completed")}
								disabled={isSubmittingApproval}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all shadow-sm"
							>
								Approve & Complete
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}

export default function EngagementPage() {
	return (
		<Suspense fallback={<div className="p-4 text-center text-xs">Loading Engagement Hub...</div>}>
			<EngagementPageContent />
		</Suspense>
	);
}
