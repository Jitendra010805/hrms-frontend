'use client';

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_OKR_GOALS, GET_PERFORMANCE_REVIEWS } from "../../graphql/query/performance";
import { CREATE_OKR_GOAL, UPDATE_OKR_GOAL, CREATE_PERFORMANCE_REVIEW } from "../../graphql/mutation/performance";
import { GET_TEAM_MEMBERS } from "../../graphql/query/core";
import { OKRGoalItem, PerformanceReviewItem } from "../../lib/types/performance";
import { EmployeeItem } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { Target, Award, Plus, Calendar, Star, TrendingUp, Edit2, ShieldAlert, Sparkles, X, ChevronRight, Clipboard } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function PerformancePage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"okr" | "reviews">("okr");
	
	// OKR overlays
	const [goalFormOpen, setGoalFormOpen] = useState(false);
	const [updatingGoal, setUpdatingGoal] = useState<OKRGoalItem | null>(null);
	const [updateProgressVal, setUpdateProgressVal] = useState<number>(0);

	// Review overlays
	const [reviewFormOpen, setReviewFormOpen] = useState(false);

	// OKR Goal Form State
	const [goalTitle, setGoalTitle] = useState("");
	const [goalDescription, setGoalDescription] = useState("");
	const [goalTarget, setGoalTarget] = useState(100);
	const [goalQuarter, setGoalQuarter] = useState("Q2 2026");

	// Review Form State
	const [targetUserId, setTargetUserId] = useState("");
	const [reviewPeriod, setReviewPeriod] = useState("Annual 2025");
	const [selfRating, setSelfRating] = useState(4.0);
	const [managerRating, setManagerRating] = useState(4.0);
	const [feedback, setFeedback] = useState("");

	const [isSubmitting, setIsSubmitting] = useState(false);

	// GraphQL queries & mutations
	const { data: okrData, refetch: refetchOkrs } = useQuery<{
		getOKRGoals: { success: boolean; data: { goals: OKRGoalItem[] } };
	}>(GET_OKR_GOALS, {
		variables: {
			request: {
				requestParam: {
					userId: activeRole === "Employee" ? DEMO_USER_ID : undefined
				}
			}
		}
	});

	const { data: reviewData, refetch: refetchReviews } = useQuery<{
		getPerformanceReviews: { success: boolean; data: { reviews: PerformanceReviewItem[] } };
	}>(GET_PERFORMANCE_REVIEWS, {
		variables: {
			request: {
				requestParam: {
					userId: activeRole === "Employee" ? DEMO_USER_ID : undefined
				}
			}
		}
	});

	const { data: teamData } = useQuery<{
		getTeamMembers: { data: { teamMembers: EmployeeItem[] } };
	}>(GET_TEAM_MEMBERS, {
		variables: { request: { requestParam: {} } }
	});

	const [createOkrGoalMutation] = useMutation(CREATE_OKR_GOAL);
	const [updateOkrGoalMutation] = useMutation(UPDATE_OKR_GOAL);
	const [createReviewMutation] = useMutation(CREATE_PERFORMANCE_REVIEW);

	const okrs = okrData?.getOKRGoals?.data?.goals ?? [];
	const reviews = reviewData?.getPerformanceReviews?.data?.reviews ?? [];
	const teamMembers = teamData?.getTeamMembers?.data?.teamMembers ?? [];

	const handleCreateGoal = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!goalTitle) return;
		setIsSubmitting(true);

		try {
			await createOkrGoalMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							title: goalTitle,
							description: goalDescription,
							targetValue: Number(goalTarget),
							quarter: goalQuarter
						}
					}
				}
			});
			refetchOkrs();
			setGoalFormOpen(false);
			setGoalTitle("");
			setGoalDescription("");
			setGoalTarget(100);
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleUpdateGoalProgress = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!updatingGoal) return;
		setIsSubmitting(true);

		try {
			await updateOkrGoalMutation({
				variables: {
					request: {
						requestParam: {
							goalId: updatingGoal.id,
							currentValue: Number(updateProgressVal)
						}
					}
				}
			});
			refetchOkrs();
			setUpdatingGoal(null);
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleCreateReview = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!targetUserId) return;
		setIsSubmitting(true);

		try {
			await createReviewMutation({
				variables: {
					request: {
						requestParam: {
							userId: targetUserId,
							reviewerId: DEMO_USER_ID, // Manager submitting
							reviewPeriod: reviewPeriod,
							selfRating: Number(selfRating),
							managerRating: Number(managerRating),
							feedback: feedback
						}
					}
				}
			});
			refetchReviews();
			setReviewFormOpen(false);
			setTargetUserId("");
			setFeedback("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<main className="mx-auto max-w-3xl px-4 py-8 bg-background">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Target className="h-5 w-5 text-teal-600" />
						OKR & Performance
					</h1>
					<p className="text-xs text-muted-foreground">Manage Strategic Objectives & Assessments</p>
				</div>

				<select
					value={activeRole}
					onChange={(e) => {
						setActiveRole(e.target.value as AppRole);
						refetchOkrs();
						refetchReviews();
					}}
					className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground font-medium shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
				>
					{ROLES.map((r) => (
						<option key={r} value={r}>{r} view</option>
					))}
				</select>
			</div>

			{/* Sub Navigation Tabs */}
			<div className="mb-6 flex gap-2 border-b border-border/60 pb-px">
				<button
					onClick={() => setActiveTab("okr")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "okr" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Target className="h-4 w-4" /> OKR Goals
				</button>
				<button
					onClick={() => setActiveTab("reviews")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "reviews" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Award className="h-4 w-4" /> Performance Reviews
				</button>
			</div>

			{/* OKR goals section */}
			{activeTab === "okr" && (
				<div className="space-y-4 animate-fade-in">
					<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">My Strategic OKRs</h2>
						<button
							onClick={() => setGoalFormOpen(true)}
							className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
						>
							<Plus className="h-3.5 w-3.5" /> Add Objective
						</button>
					</div>

					{okrs.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No OKRs seeded for this period.</p>
					) : (
						<div className="grid gap-4">
							{okrs.map((okr) => {
								const percentage = Math.min(100, Math.round((okr.currentValue / okr.targetValue) * 100));
								return (
									<div key={okr.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft hover:shadow-md transition-all space-y-3">
										<div className="flex justify-between items-start">
											<div className="space-y-0.5">
												<div className="flex items-center gap-2 flex-wrap">
													<h3 className="text-sm font-bold text-foreground">{okr.title}</h3>
													<span className={`rounded-full px-2 py-0.2 text-[8px] font-black uppercase ${
														okr.status === "Completed" ? "bg-teal-500/10 text-teal-600" :
														okr.status === "Behind" ? "bg-red-500/10 text-red-600" :
														okr.status === "AtRisk" ? "bg-orange-500/10 text-orange-600" : "bg-teal-500/10 text-teal-600"
													}`}>{okr.status}</span>
												</div>
												<p className="text-xs text-muted-foreground leading-normal">{okr.description}</p>
											</div>
											<span className="rounded bg-muted/60 px-2 py-0.5 text-[9px] font-bold text-muted-foreground uppercase">{okr.quarter}</span>
										</div>

										{/* Progress Bar */}
										<div className="space-y-1 pt-1">
											<div className="flex justify-between text-[10px] font-bold">
												<span className="text-muted-foreground">Progress: {okr.currentValue} / {okr.targetValue}</span>
												<span className="text-foreground">{percentage}%</span>
											</div>
											<div className="h-2 w-full rounded-full bg-muted overflow-hidden">
												<div
													style={{ width: `${percentage}%` }}
													className={`h-full rounded-full transition-all ${
														okr.status === "Completed" ? "bg-teal-500" :
														okr.status === "Behind" ? "bg-red-500" :
														okr.status === "AtRisk" ? "bg-orange-500" : "bg-teal-500"
													}`}
												></div>
											</div>
										</div>

										<div className="pt-2 flex justify-between items-center text-xs">
											<span className="text-[10px] text-muted-foreground">Owner: <strong>{okr.fullName}</strong></span>
											<button
												onClick={() => {
													setUpdatingGoal(okr);
													setUpdateProgressVal(okr.currentValue);
												}}
												className="inline-flex items-center gap-1 font-bold text-teal-600 hover:text-teal-700 transition-colors"
											>
												<Edit2 className="h-3 w-3" /> Update Progress
											</button>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</div>
			)}

			{/* Reviews Section */}
			{activeTab === "reviews" && (
				<div className="space-y-4 animate-fade-in">
					<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Assessments History</h2>
						{activeRole !== "Employee" && (
							<button
								onClick={() => setReviewFormOpen(true)}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Plus className="h-3.5 w-3.5" /> Conduct Review
							</button>
						)}
					</div>

					{reviews.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No performance reviews archived.</p>
					) : (
						<div className="grid gap-4">
							{reviews.map((rev) => (
								<div key={rev.id} className="rounded-2xl border border-border bg-card p-6 shadow-soft space-y-4">
									<div className="flex justify-between items-start border-b border-border/60 pb-3 gap-2 flex-wrap">
										<div>
											<h3 className="text-sm font-bold text-foreground">{rev.reviewPeriod} Evaluation</h3>
											<p className="text-xs text-muted-foreground">
												Employee: <strong>{rev.employeeName}</strong> &bull; Auditor: <strong>{rev.reviewerName}</strong>
											</p>
										</div>
										<span className="text-[10px] font-bold text-muted-foreground bg-muted/60 px-2 py-0.5 rounded uppercase">
											Submitted {new Date(rev.submittedAt).toLocaleDateString()}
										</span>
									</div>

									{/* Rating score boards */}
									<div className="grid grid-cols-2 gap-4">
										<div className="rounded-xl bg-teal-500/5 border border-teal-500/20 p-3 text-center">
											<span className="text-xs font-bold text-teal-800 uppercase block tracking-wider">Self Rating</span>
											<div className="flex items-center justify-center gap-1 mt-1">
												<Star className="h-4 w-4 fill-teal-600 text-teal-600" />
												<span className="text-xl font-black text-teal-800">{rev.selfRating}</span>
												<span className="text-xs text-teal-800/80 font-bold">/ 5.0</span>
											</div>
										</div>
										<div className="rounded-xl bg-orange-500/5 border border-orange-500/20 p-3 text-center">
											<span className="text-xs font-bold text-orange-800 uppercase block tracking-wider">Manager Rating</span>
											<div className="flex items-center justify-center gap-1 mt-1">
												<Star className="h-4 w-4 fill-orange-600 text-orange-600" />
												<span className="text-xl font-black text-orange-800">{rev.managerRating}</span>
												<span className="text-xs text-orange-800/80 font-bold">/ 5.0</span>
											</div>
										</div>
									</div>

									{/* Feedback */}
									<div className="space-y-1 text-xs">
										<span className="font-bold text-muted-foreground uppercase tracking-wide block">Auditor Feedback Narrative</span>
										<p className="text-foreground leading-normal bg-muted/30 p-3 rounded-lg border border-border/50 italic">
											&ldquo;{rev.feedback}&rdquo;
										</p>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			)}

			{/* Create Goal Drawer overlay */}
			{goalFormOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Add New OKR Goal</h3>
							<button onClick={() => setGoalFormOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreateGoal} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Goal Title</label>
								<input
									type="text"
									required
									placeholder="e.g. Optimize API query delays"
									value={goalTitle}
									onChange={(e) => setGoalTitle(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Key Results / Description</label>
								<textarea
									rows={3}
									required
									placeholder="Describe how success is measured..."
									value={goalDescription}
									onChange={(e) => setGoalDescription(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Target Value</label>
									<input
										type="number"
										required
										min="1"
										value={goalTarget}
										onChange={(e) => setGoalTarget(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Quarter</label>
									<select
										value={goalQuarter}
										onChange={(e) => setGoalQuarter(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Q1 2026">Q1 2026</option>
										<option value="Q2 2026">Q2 2026</option>
										<option value="Q3 2026">Q3 2026</option>
										<option value="Q4 2026">Q4 2026</option>
									</select>
								</div>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setGoalFormOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Saving..." : "Create Goal"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Update Progress modal overlay */}
			{updatingGoal && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
						<div className="pb-2 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Update OKR Progress</h3>
							<p className="text-xs text-muted-foreground mt-0.5">Objective: {updatingGoal.title}</p>
						</div>

						<form onSubmit={handleUpdateGoalProgress} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Current Progress Score</label>
								<input
									type="number"
									required
									min="0"
									max={updatingGoal.targetValue}
									value={updateProgressVal}
									onChange={(e) => setUpdateProgressVal(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
								<span className="text-[10px] text-muted-foreground font-semibold">
									Target limit is {updatingGoal.targetValue}. Reaching this automatically completes the OKR.
								</span>
							</div>

							<div className="flex justify-end gap-2 pt-2 border-t border-border">
								<button
									type="button"
									onClick={() => setUpdatingGoal(null)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-1.5 text-xs font-bold text-foreground"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-bold"
								>
									Save Progress
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Conduct Review Overlay Form */}
			{reviewFormOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Submit Performance Evaluation</h3>
							<button onClick={() => setReviewFormOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreateReview} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Employee</label>
								<select
									value={targetUserId}
									onChange={(e) => setTargetUserId(e.target.value)}
									required
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								>
									<option value="">Select Employee...</option>
									{teamMembers.map((member) => (
										<option key={member.id} value={member.id}>{member.fullName} ({member.designation})</option>
									))}
								</select>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Review Period</label>
									<select
										value={reviewPeriod}
										onChange={(e) => setReviewPeriod(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Annual 2025">Annual 2025</option>
										<option value="Mid-Year 2026">Mid-Year 2026</option>
									</select>
								</div>
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Manager Rating (1-5)</label>
									<input
										type="number"
										required
										min="1"
										max="5"
										step="0.1"
										value={managerRating}
										onChange={(e) => setManagerRating(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Self Rating (Employee's Self Score)</label>
								<input
									type="number"
									required
									min="1"
									max="5"
									step="0.1"
									value={selfRating}
									onChange={(e) => setSelfRating(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Qualitative Feedback & Notes</label>
								<textarea
									rows={4}
									required
									placeholder="Write detailed assessment notes regarding objectives, key strengths, and growth recommendations..."
									value={feedback}
									onChange={(e) => setFeedback(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setReviewFormOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Submitting..." : "Submit Review"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</main>
	);
}
