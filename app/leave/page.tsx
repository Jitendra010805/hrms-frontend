'use client';

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_ALL_LEAVE_REQUESTS, GET_LEAVE_BALANCES } from "../../graphql/query/leave";
import { CREATE_LEAVE_REQUEST, ACT_ON_LEAVE_REQUEST, CANCEL_LEAVE_REQUEST } from "../../graphql/mutation/leave";
import { LeaveBalanceWidget } from "../../components/leave/LeaveBalanceWidget";
import { LeaveRequestForm, LeaveRequestFormValues } from "../../components/leave/LeaveRequestForm";
import { LeaveApprovalQueue } from "../../components/leave/LeaveApprovalQueue";
import { AppRole, LeaveBalanceItem, LeaveRequestItem, LeaveType, LeaveStatus } from "../../lib/types/leave";
import { 
	User, Calendar, TrendingUp, History, Sparkles, Clock, ClipboardList, MapPin, 
	AlertCircle, X, ChevronLeft, ChevronRight, Info, CheckCircle2, AlertTriangle, 
	FileText, Award, BarChart3, UserCheck, PlaneTakeoff, Phone 
} from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const DEMO_USER_NAME = "Demo User";

const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

const HOLIDAYS = [
	"2026-01-01", // New Year's Day
	"2026-01-26", // Republic Day
	"2026-05-25", // Memorial Day
	"2026-07-04", // Independence Day
	"2026-09-07", // Labor Day
	"2026-11-26", // Thanksgiving
	"2026-12-25", // Christmas Day
];

function roleToApprovalLevel(role: AppRole): "Manager" | "ReportingManager" | "HR" | null {
	if (role === "Manager") return "Manager";
	if (role === "Admin") return "ReportingManager";
	if (role === "HR") return "HR";
	return null;
}

function normalizeLeaveType(apiType: string): LeaveType {
	const mapping: Record<string, LeaveType> = {
		CASUAL: "Casual",
		SICK: "Sick",
		PERSONAL: "Personal",
		MATERNITY: "Maternity",
		PATERNITY: "Paternity",
		LEAVE_WITHOUT_PAY: "LeaveWithoutPay",
		COMP_OFF: "CompOff",
		Casual: "Casual",
		Sick: "Sick",
		Personal: "Personal",
		Maternity: "Maternity",
		Paternity: "Paternity",
		LeaveWithoutPay: "LeaveWithoutPay",
		CompOff: "CompOff",
	};
	return mapping[apiType] || (apiType as LeaveType);
}

function normalizeStatus(apiStatus: string): LeaveStatus {
	const mapping: Record<string, LeaveStatus> = {
		PENDING: "Pending",
		APPROVED: "Approved",
		REJECTED: "Rejected",
		CANCELLED: "Cancelled",
		Pending: "Pending",
		Approved: "Approved",
		Rejected: "Rejected",
		Cancelled: "Cancelled",
	};
	return mapping[apiStatus] || (apiStatus as LeaveStatus);
}

function toApiLeaveType(uiType: LeaveType): string {
	const mapping: Record<LeaveType, string> = {
		Casual: "CASUAL",
		Sick: "SICK",
		Personal: "PERSONAL",
		Maternity: "MATERNITY",
		Paternity: "PATERNITY",
		LeaveWithoutPay: "LEAVE_WITHOUT_PAY",
		CompOff: "COMP_OFF",
	};
	return mapping[uiType] || uiType;
}

type GetLeaveBalancesQueryResult = {
	getLeaveBalances: {
		success: boolean;
		message?: string | null;
		statusCode: number;
		data?: { balances: LeaveBalanceItem[] } | null;
	};
};

type GetAllLeaveRequestsQueryResult = {
	getAllLeaveRequests: {
		success: boolean;
		message?: string | null;
		statusCode: number;
		data?: { leaveRequests: LeaveRequestItem[] } | null;
	};
};

export default function LeavePage() {
	const [role, setRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"dashboard" | "request" | "history" | "calendar" | "approvals">("dashboard");
	const [calendarDate, setCalendarDate] = useState(new Date(2026, 5, 1)); // Default to June 2026 for demonstration
	const [selectedHistoryRequest, setSelectedHistoryRequest] = useState<LeaveRequestItem | null>(null);

	const approvalLevel = roleToApprovalLevel(role);

	const balancesQuery = useQuery<GetLeaveBalancesQueryResult>(GET_LEAVE_BALANCES, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
		fetchPolicy: "network-only",
	});

	const requestsQuery = useQuery<GetAllLeaveRequestsQueryResult>(GET_ALL_LEAVE_REQUESTS, {
		variables: {
			request: approvalLevel
				? { requestParam: {} } // Manager/HR/Admin: see team-wide pending requests
				: { requestParam: { userId: DEMO_USER_ID } }, // Employee: only my own requests
		},
		fetchPolicy: "network-only",
	});

	const [createLeaveRequest, { loading: creating }] = useMutation(CREATE_LEAVE_REQUEST);
	const [actOnLeaveRequest] = useMutation(ACT_ON_LEAVE_REQUEST);
	const [cancelLeaveRequest, { loading: cancelling }] = useMutation(CANCEL_LEAVE_REQUEST);

	const balances: LeaveBalanceItem[] = useMemo(() => {
		const raw = balancesQuery.data?.getLeaveBalances?.data?.balances ?? [];
		console.log("DEBUG BALANCES:", {
			loading: balancesQuery.loading,
			error: balancesQuery.error,
			raw,
			balancesQueryData: balancesQuery.data
		});
		return raw.map((b) => ({
			...b,
			leaveType: normalizeLeaveType(b.leaveType),
		}));
	}, [balancesQuery.data, balancesQuery.loading, balancesQuery.error]);

	const requests: LeaveRequestItem[] = useMemo(() => {
		const raw = requestsQuery.data?.getAllLeaveRequests?.data?.leaveRequests ?? [];
		return raw.map((r) => ({
			...r,
			leaveType: normalizeLeaveType(r.leaveType),
			status: normalizeStatus(r.status),
			approvalFlow: r.approvalFlow.map(step => ({
				...step,
				status: normalizeStatus(step.status)
			}))
		}));
	}, [requestsQuery.data]);

	const myRequests = useMemo(
		() => requests.filter((r) => r.userId === DEMO_USER_ID),
		[requests]
	);

	// Upcoming approved leaves count
	const upcomingLeaves = useMemo(() => {
		const today = new Date("2026-06-24"); // Grounded to current metadata date
		return myRequests.filter((r) => r.status === "Approved" && new Date(r.startDate) >= today);
	}, [myRequests]);

	// Calculate overall utilization statistics
	const utilizationStats = useMemo(() => {
		if (balances.length === 0) return { total: 0, used: 0, pending: 0, percentage: 0 };
		let total = 0;
		let used = 0;
		let pending = 0;
		balances.forEach(b => {
			total += b.total;
			used += b.used;
			pending += b.pending;
		});
		const percentage = total > 0 ? Math.round((used / total) * 100) : 0;
		return { total, used, pending, percentage };
	}, [balances]);

	async function handleCreate(values: LeaveRequestFormValues) {
		await createLeaveRequest({
			variables: {
				request: {
					requestParam: {
						userId: DEMO_USER_ID,
						leaveType: toApiLeaveType(values.leaveType),
						startDate: new Date(values.startDate).toISOString(),
						endDate: new Date(values.endDate).toISOString(),
						totalDays: values.totalDays,
						reason: values.reason,
					},
				},
			},
		});
		await Promise.all([balancesQuery.refetch(), requestsQuery.refetch()]);
		setActiveTab("history"); // Redirect to history tab to track approval
	}

	async function handleCancel(leaveRequestId: string) {
		await cancelLeaveRequest({
			variables: {
				request: {
					requestParam: {
						leaveRequestId,
					},
				},
			},
		});
		setSelectedHistoryRequest(null);
		await Promise.all([balancesQuery.refetch(), requestsQuery.refetch()]);
	}

	async function handleAct(args: { leaveRequestId: string; approve: boolean; comments?: string }) {
		if (!approvalLevel) return;
		await actOnLeaveRequest({
			variables: {
				request: {
					requestParam: {
						leaveRequestId: args.leaveRequestId,
						approverUserId: DEMO_USER_ID,
						approverName: DEMO_USER_NAME,
						level: approvalLevel,
						approve: args.approve,
						comments: args.comments,
					},
				},
			},
		});
		await Promise.all([balancesQuery.refetch(), requestsQuery.refetch()]);
	}

	// Calendar Cells Generation
	const calendarDays = useMemo(() => {
		const year = calendarDate.getFullYear();
		const month = calendarDate.getMonth();
		const firstDay = new Date(year, month, 1).getDay(); // 0 is Sunday
		const totalDays = new Date(year, month + 1, 0).getDate();

		const cells = [];
		for (let i = 0; i < firstDay; i++) {
			cells.push(null);
		}
		for (let i = 1; i <= totalDays; i++) {
			cells.push(new Date(year, month, i));
		}
		return cells;
	}, [calendarDate]);

	const handlePrevMonth = () => {
		setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1));
	};

	const handleNextMonth = () => {
		setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1));
	};

	return (
		<main className="mx-auto max-w-4xl px-4 py-8 bg-background">
			{/* Top bar & role switcher */}
			<div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-primary/10 to-teal-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-primary to-teal-600 bg-clip-text text-transparent flex items-center gap-2">
						<PlaneTakeoff className="h-5 w-5 text-primary" />
						Leave & Time-Off Management
					</h1>
					<p className="text-xs text-muted-foreground font-medium">Workday-style Leave Summary, Calendars & Analytics</p>
				</div>

				<div className="flex items-center gap-2.5">
					<span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Session Role:</span>
					<select
						value={role}
						onChange={(e) => {
							const newRole = e.target.value as AppRole;
							setRole(newRole);
							// Refresh query variables based on role permissions
							setTimeout(() => {
								requestsQuery.refetch();
							}, 50);
						}}
						className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground font-bold shadow-sm transition-all focus:ring-2 focus:ring-primary/20 cursor-pointer"
					>
						{ROLES.map((r) => (
							<option key={r} value={r}>{r} View</option>
						))}
					</select>
				</div>
			</div>

			{/* GraphQL Connection Error Banner */}
			{(balancesQuery.error || requestsQuery.error) && (
				<div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-xs font-semibold text-red-600 flex items-center gap-2">
					<AlertTriangle className="h-5 w-5 flex-shrink-0 animate-bounce" />
					<div>
						<span className="font-bold block">GraphQL Connection Error</span>
						<span className="text-red-500 font-medium">
							Failed to communicate with the HRMS API. Please verify that the backend server is running and database connection is active.
						</span>
					</div>
				</div>
			)}

			{/* Employee Profile Summary Section */}
			<div className="mb-6 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft flex flex-col md:flex-row items-center gap-5">
				<div className="relative">
					<img 
						src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256" 
						alt="Profile summary avatar" 
						className="h-16 w-16 rounded-full object-cover border-2 border-primary/20 shadow-inner"
					/>
					<span className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-card bg-teal-500"></span>
				</div>
				<div className="flex-1 text-center md:text-left space-y-1">
					<div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
						<h2 className="text-base font-bold text-foreground">Alex New Joiner</h2>
						<span className="inline-block text-[10px] font-black uppercase text-teal-600 bg-teal-500/10 px-2 py-0.5 rounded-full">
							Active
						</span>
					</div>
					<div className="grid grid-cols-2 md:grid-cols-3 gap-y-1 gap-x-4 text-xs text-muted-foreground font-medium">
						<div className="flex items-center gap-1">
							<Award className="h-3.5 w-3.5 text-muted-foreground/60" />
							<span>Software Engineer</span>
						</div>
						<div className="flex items-center gap-1">
							<User className="h-3.5 w-3.5 text-muted-foreground/60" />
							<span>ID: EMP-2026-0042</span>
						</div>
						<div className="flex items-center gap-1 col-span-2 md:col-span-1">
							<MapPin className="h-3.5 w-3.5 text-muted-foreground/60" />
							<span>Engineering &bull; New York HQ</span>
						</div>
					</div>
				</div>
				<div className="border-t md:border-t-0 md:border-l border-border/60 pt-4 md:pt-0 md:pl-5 text-center md:text-left text-xs font-semibold text-muted-foreground space-y-1 shrink-0">
					<div>Reporting Manager:</div>
					<div className="text-foreground font-bold text-sm">Michael Manager</div>
					<div className="text-[10px] text-muted-foreground">Engineering Manager</div>
				</div>
			</div>

			{/* Multi-Tab Workspace Navigation */}
			<div className="mb-6 flex gap-1 border-b border-border/60 pb-px overflow-x-auto">
				<button
					onClick={() => setActiveTab("dashboard")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "dashboard" ? "border-primary text-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<BarChart3 className="h-4 w-4" /> Dashboard
				</button>
				<button
					onClick={() => setActiveTab("request")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "request" ? "border-primary text-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Sparkles className="h-4 w-4" /> Request Off
				</button>
				<button
					onClick={() => setActiveTab("history")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "history" ? "border-primary text-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<History className="h-4 w-4" /> Request History
				</button>
				<button
					onClick={() => setActiveTab("calendar")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "calendar" ? "border-primary text-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Calendar className="h-4 w-4" /> Calendar
				</button>
				{approvalLevel && (
					<button
						onClick={() => setActiveTab("approvals")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
							activeTab === "approvals" ? "border-primary text-primary font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<Clock className="h-4 w-4" /> Approvals Queue
					</button>
				)}
			</div>

			{/* Tab Contents */}
			{activeTab === "dashboard" && (
				<div className="space-y-6">
					{/* Utilization Stats Circular / Analytics Widget */}
					<div className="grid grid-cols-1 md:grid-cols-3 gap-5">
						<div className="md:col-span-2 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft flex items-center justify-between">
							<div className="space-y-3">
								<h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Leave Utilization</h3>
								<div className="space-y-1">
									<p className="text-xs text-muted-foreground font-semibold">
										You have utilized <strong className="text-foreground">{utilizationStats.used} days</strong> of leaves out of <strong className="text-foreground">{utilizationStats.total} total allotted</strong> days.
									</p>
									<p className="text-[11px] text-orange-500 font-semibold">
										{utilizationStats.pending} days currently pending approval.
									</p>
								</div>
							</div>
							<div className="relative h-20 w-20 flex items-center justify-center shrink-0">
								<svg className="w-full h-full transform -rotate-90">
									<circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6.5" className="text-muted/20" fill="transparent" />
									<circle cx="40" cy="40" r="32" stroke="currentColor" strokeWidth="6.5" className="text-primary" fill="transparent"
										strokeDasharray={2 * Math.PI * 32}
										strokeDashoffset={2 * Math.PI * 32 * (1 - utilizationStats.percentage / 100)}
									/>
								</svg>
								<div className="absolute text-center">
									<span className="text-sm font-extrabold text-foreground">{utilizationStats.percentage}%</span>
								</div>
							</div>
						</div>

						{/* Quick metrics cards */}
						<div className="rounded-2xl border border-border bg-card p-5 shadow-soft flex flex-col justify-center gap-3">
							<div className="flex items-center gap-3">
								<div className="rounded-lg bg-primary/10 p-2.5">
									<UserCheck className="h-5 w-5 text-primary" />
								</div>
								<div>
									<span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Upcoming Leaves</span>
									<span className="text-base font-black text-foreground">{upcomingLeaves.length} scheduled</span>
								</div>
							</div>
						</div>
					</div>

					{/* Leave Balance center */}
					<div>
						<h3 className="mb-3.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">Leave Balance Center</h3>
						<LeaveBalanceWidget balances={balances} loading={balancesQuery.loading} />
					</div>
				</div>
			)}

			{activeTab === "request" && (
				<div className="max-w-2xl mx-auto">
					<LeaveRequestForm 
						balances={balances} 
						requests={requests}
						userId={DEMO_USER_ID}
						submitting={creating} 
						onSubmit={handleCreate} 
					/>
				</div>
			)}

			{activeTab === "history" && (
				<div className="space-y-5">
					<h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Your Time-Off Requests</h3>

					{myRequests.length === 0 ? (
						<div className="rounded-2xl border border-dashed border-border bg-muted/15 p-6 text-center">
							<History className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
							<p className="text-sm font-semibold text-muted-foreground">No requests found</p>
							<p className="text-xs text-muted-foreground">Submit a leave request from the "Request Off" tab.</p>
						</div>
					) : (
						<div className="grid grid-cols-1 md:grid-cols-3 gap-5">
							{/* Left: Requests list */}
							<div className="md:col-span-2 space-y-3">
								{myRequests.map((r) => {
									const reasonLines = r.reason.split("\n");
									const cleanReason = reasonLines.filter((l) => !l.startsWith("[Emergency") && !l.startsWith("[Attachment")).join("\n").trim();
									const isSelected = selectedHistoryRequest?.leaveRequestId === r.leaveRequestId;

									return (
										<div 
											key={r.leaveRequestId}
											onClick={() => setSelectedHistoryRequest(r)}
											className={`rounded-2xl border p-4 shadow-soft hover:shadow-md transition-all cursor-pointer text-left ${
												isSelected ? "border-primary bg-primary/5" : "border-border bg-card"
											}`}
										>
											<div className="flex items-center justify-between">
												<div>
													<p className="text-xs font-bold text-foreground">{r.leaveType} Leave</p>
													<p className="text-[11px] text-muted-foreground font-medium mt-0.5">
														{new Date(r.startDate).toLocaleDateString([], { month: 'short', day: 'numeric' })} &rarr; {new Date(r.endDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
														<strong className="text-foreground ml-1">({r.totalDays} day{r.totalDays !== 1 ? "s" : ""})</strong>
													</p>
												</div>
												<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
													r.status === "Approved" ? "bg-teal-500/10 text-teal-600 border border-teal-500/15" :
													r.status === "Pending" ? "bg-orange-500/10 text-orange-600 border border-orange-500/15" :
													r.status === "Rejected" ? "bg-red-500/10 text-red-600 border border-red-500/15" : "bg-muted text-muted-foreground border border-border"
												}`}>{r.status}</span>
											</div>
											{cleanReason && (
												<p className="mt-2 text-[11px] text-muted-foreground truncate italic">
													&ldquo;{cleanReason}&rdquo;
												</p>
											)}
										</div>
									);
								})}
							</div>

							{/* Right: Details drawer / Slide-over tracker */}
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft h-fit space-y-4">
								{selectedHistoryRequest ? (
									<div className="space-y-4 text-left">
										<div>
											<div className="flex items-center justify-between">
												<h4 className="text-sm font-black text-foreground">Request Details</h4>
												<button 
													onClick={() => setSelectedHistoryRequest(null)}
													className="rounded-full p-1 hover:bg-muted text-muted-foreground transition-colors"
												>
													<X className="h-4 w-4" />
												</button>
											</div>
											<p className="text-[10px] text-muted-foreground mt-0.5">ID: {selectedHistoryRequest.leaveRequestId}</p>
										</div>

										{/* Details table */}
										<div className="text-xs space-y-2 border-t border-border/40 pt-3">
											<div className="flex justify-between">
												<span className="text-muted-foreground">Leave Type:</span>
												<span className="font-bold text-foreground">{selectedHistoryRequest.leaveType}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-muted-foreground">Start Date:</span>
												<span className="font-medium text-foreground">{selectedHistoryRequest.startDate}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-muted-foreground">End Date:</span>
												<span className="font-medium text-foreground">{selectedHistoryRequest.endDate}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-muted-foreground">Duration:</span>
												<span className="font-bold text-primary">{selectedHistoryRequest.totalDays} days</span>
											</div>
										</div>

										{/* Attachment & Emergency contacts */}
										{(() => {
											const emergencyMatch = selectedHistoryRequest.reason.match(/\[Emergency Contact:\s*(.*?)\]/);
											const attachmentMatch = selectedHistoryRequest.reason.match(/\[Attachment:\s*(.*?)\]/);
											const cleanReason = selectedHistoryRequest.reason.split("\n").filter((l) => !l.startsWith("[Emergency") && !l.startsWith("[Attachment")).join("\n").trim();

											return (
												<div className="space-y-3.5 border-t border-border/40 pt-3 text-xs">
													<div>
														<span className="text-muted-foreground block mb-1">Reason:</span>
														<p className="bg-muted/20 border border-border/40 rounded-xl p-2.5 italic text-muted-foreground leading-normal">
															&ldquo;{cleanReason || "No details provided."}&rdquo;
														</p>
													</div>

													{emergencyMatch && (
														<div className="flex items-center gap-1.5">
															<Phone className="h-4 w-4 text-primary shrink-0" />
															<span className="text-muted-foreground">Emergency Contact: <strong className="text-foreground">{emergencyMatch[1]}</strong></span>
														</div>
													)}

													{attachmentMatch && (
														<div className="flex items-center gap-1.5">
															<FileText className="h-4 w-4 text-primary shrink-0" />
															<span className="text-muted-foreground">Attachment: <strong className="text-foreground">{attachmentMatch[1]}</strong></span>
														</div>
													)}
												</div>
											);
										})()}

										{/* Approval timeline progress */}
										<div className="border-t border-border/40 pt-3 space-y-3">
											<h5 className="text-xs font-bold text-foreground uppercase tracking-wide">Approval Workflow</h5>
											<div className="relative pl-4 space-y-4 text-xs font-medium">
												{/* Line connector */}
												<div className="absolute left-1.5 top-2 bottom-2 w-0.5 bg-muted"></div>
												
												{selectedHistoryRequest.approvalFlow.map((step, idx) => {
													const isDone = step.status === "Approved";
													const isPending = step.status === "Pending";
													const isRejected = step.status === "Rejected";

													return (
														<div key={idx} className="relative">
															{/* bullet indicator */}
															<span className={`absolute -left-4.5 top-0.5 h-3 w-3 rounded-full border-2 ${
																isDone ? "bg-teal-500 border-teal-500/20" :
																isRejected ? "bg-red-500 border-red-500/20" :
																isPending ? "bg-orange-500 border-orange-500/20 animate-pulse" : "bg-muted border-border"
															}`}></span>

															<div>
																<div className="flex items-center justify-between gap-2">
																	<span className="text-foreground font-bold">{step.level} Approval</span>
																	<span className={`text-[9px] font-black uppercase ${
																		isDone ? "text-teal-600" :
																		isRejected ? "text-red-600" : "text-orange-500"
																	}`}>{step.status}</span>
																</div>
																{step.approverName && (
																	<span className="text-[10px] text-muted-foreground block">
																		{isDone ? "Approved By: " : isRejected ? "Rejected By: " : "Assigned Approver: "}
																		<strong className="text-foreground">{step.approverName}</strong>
																	</span>
																)}
																{step.comments && (
																	<span className="text-[10px] text-muted-foreground block mt-0.5 italic">&ldquo;{step.comments}&rdquo;</span>
																)}
															</div>
														</div>
													);
												})}
											</div>
										</div>

										{/* Cancellation Actions */}
										{selectedHistoryRequest.status === "Pending" && (
											<button
												onClick={() => handleCancel(selectedHistoryRequest.leaveRequestId)}
												disabled={cancelling}
												className="w-full rounded-xl border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-bold py-2.5 transition-all cursor-pointer"
											>
												{cancelling ? "Cancelling..." : "Cancel Leave Request"}
											</button>
										)}
									</div>
								) : (
									<div className="py-6 text-center text-muted-foreground space-y-1">
										<Info className="mx-auto h-6 w-6 text-muted-foreground/50 mb-1" />
										<p className="text-xs font-bold">Details Panel</p>
										<p className="text-[10px]">Select a request from history to view approval tracking, files, and comments.</p>
									</div>
								)}
							</div>
						</div>
					)}
				</div>
			)}

			{activeTab === "calendar" && (
				<div className="space-y-4">
					{/* Calendar Header controls */}
					<div className="flex items-center justify-between rounded-xl bg-muted/20 border border-border/50 p-4">
						<h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
							<Calendar className="h-4 w-4 text-primary" />
							{calendarDate.toLocaleDateString([], { month: 'long', year: 'numeric' })}
						</h3>
						<div className="flex gap-2">
							<button 
								onClick={handlePrevMonth}
								className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground border border-border/50 cursor-pointer"
							>
								<ChevronLeft className="h-4 w-4" />
							</button>
							<button 
								onClick={handleNextMonth}
								className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground border border-border/50 cursor-pointer"
							>
								<ChevronRight className="h-4 w-4" />
							</button>
						</div>
					</div>

					{/* Calendar Grid */}
					<div className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft">
						{/* Weekday headers */}
						<div className="grid grid-cols-7 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground border-b border-border/50 py-3 bg-muted/10">
							{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
								<div key={day}>{day}</div>
							))}
						</div>

						{/* Month Cells Grid */}
						<div className="grid grid-cols-7 auto-rows-[90px] border-l border-t border-border/40">
							{calendarDays.map((cell, idx) => {
								if (!cell) {
									return <div key={idx} className="border-r border-b border-border/40 bg-muted/5"></div>;
								}

								// Format cell date YYYY-MM-DD
								const yyyy = cell.getFullYear();
								const mm = String(cell.getMonth() + 1).padStart(2, '0');
								const dd = String(cell.getDate()).padStart(2, '0');
								const dateString = `${yyyy}-${mm}-${dd}`;

								const isHoliday = HOLIDAYS.includes(dateString);
								const isWeekend = cell.getDay() === 0 || cell.getDay() === 6;

								// Check if this date has any leaves matching our employee
								const dayRequests = myRequests.filter((r) => {
									if (r.status === "Cancelled" || r.status === "Rejected") return false;
									const start = new Date(r.startDate);
									const end = new Date(r.endDate);
									return cell >= start && cell <= end;
								});

								// Check if team members have leaves (we mock this for visibility: e.g. Sarah has a leave on June 18th)
								const hasTeamLeave = dateString === "2026-06-18";

								return (
									<div 
										key={idx} 
										className={`border-r border-b border-border/40 p-2 text-left relative transition-colors ${
											isWeekend ? "bg-muted/15" : "bg-card"
										} hover:bg-muted/20`}
									>
										<span className={`text-xs font-bold ${
											isWeekend || isHoliday ? "text-muted-foreground" : "text-foreground"
										}`}>{cell.getDate()}</span>

										{/* Holiday label */}
										{isHoliday && (
											<span className="block mt-1 text-[8px] font-black uppercase text-red-500 leading-none">Holiday</span>
										)}

										{/* User leaves blocks */}
										{dayRequests.map((r, rIdx) => {
											const isApproved = r.status === "Approved";
											return (
												<div 
													key={rIdx}
													className={`mt-1 rounded px-1 py-0.5 text-[8px] font-extrabold uppercase tracking-wide truncate ${
														isApproved ? "bg-teal-500/10 text-teal-600 border border-teal-500/20" : "bg-orange-500/10 text-orange-600 border border-orange-500/20"
													}`}
												>
													{r.leaveType} {isApproved ? "" : "(P)"}
												</div>
											);
										})}

										{/* Team leaves blocks */}
										{hasTeamLeave && (
											<div className="mt-1 rounded bg-blue-500/10 text-blue-600 border border-blue-500/20 px-1 py-0.5 text-[8px] font-extrabold uppercase tracking-wide truncate">
												Sarah (Sick)
											</div>
										)}
									</div>
								);
							})}
						</div>
					</div>

					{/* Calendar Legend */}
					<div className="flex flex-wrap gap-4 text-xs font-semibold text-muted-foreground justify-center pt-2">
						<div className="flex items-center gap-1.5">
							<span className="h-2.5 w-2.5 rounded-full bg-teal-500"></span>
							<span>Approved Leave</span>
						</div>
						<div className="flex items-center gap-1.5">
							<span className="h-2.5 w-2.5 rounded-full bg-orange-500"></span>
							<span>Pending Approval</span>
						</div>
						<div className="flex items-center gap-1.5">
							<span className="h-2.5 w-2.5 rounded-full bg-blue-500"></span>
							<span>Team Leaves</span>
						</div>
						<div className="flex items-center gap-1.5">
							<span className="h-2.5 w-2.5 rounded bg-red-500/15 border border-red-500/20"></span>
							<span className="text-red-500">Company Holiday</span>
						</div>
					</div>
				</div>
			)}

			{activeTab === "approvals" && approvalLevel && (
				<div className="space-y-4">
					<div className="flex items-center justify-between">
						<h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Pending Approval Queue</h3>
						<span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-black text-primary uppercase tracking-wide">
							Role: {role}
						</span>
					</div>

					<LeaveApprovalQueue
						requests={requests}
						balances={balances}
						approverLevel={approvalLevel}
						approverUserId={DEMO_USER_ID}
						approverName={DEMO_USER_NAME}
						loading={requestsQuery.loading}
						onAct={handleAct}
					/>
				</div>
			)}
		</main>
	);
}
