'use client';

import { useState } from "react";
import { LeaveRequestItem, LeaveBalanceItem } from "../../lib/types/leave";
import { CheckCircle, XCircle, AlertTriangle, MessageSquare, ShieldAlert, Sparkles, Phone, Paperclip } from "lucide-react";

function StatusBadge({ status }: { status: string }) {
	const styles: Record<string, string> = {
		Pending: "bg-orange-500/15 text-orange-600 border border-orange-500/20",
		Approved: "bg-teal-500/15 text-teal-600 border border-teal-500/20",
		Rejected: "bg-red-500/15 text-red-600 border border-red-500/20",
		Cancelled: "bg-muted text-muted-foreground border border-border",
	};
	return (
		<span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[status] ?? "bg-muted text-muted-foreground"}`}>
			{status}
		</span>
	);
}

export function LeaveApprovalQueue({
	requests,
	balances = [],
	approverLevel,
	approverUserId,
	approverName,
	loading,
	onAct,
}: {
	requests: LeaveRequestItem[];
	balances?: LeaveBalanceItem[];
	approverLevel: "Manager" | "ReportingManager" | "HR";
	approverUserId: string;
	approverName: string;
	loading?: boolean;
	onAct: (args: { leaveRequestId: string; approve: boolean; comments?: string }) => Promise<void> | void;
}) {
	const [actingId, setActingId] = useState<string | null>(null);
	const [comments, setComments] = useState<Record<string, string>>({});
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [bulkProcessing, setBulkProcessing] = useState(false);

	// Only show requests that are still pending AND awaiting this approver's level
	const pendingForThisLevel = requests.filter(
		(r) =>
			r.status === "Pending" &&
			r.approvalFlow.some((step) => step.level === approverLevel && step.status === "Pending")
	);

	async function handleAct(leaveRequestId: string, approve: boolean) {
		setErrors((prev) => ({ ...prev, [leaveRequestId]: "" }));
		const commentText = comments[leaveRequestId]?.trim() ?? "";

		// Rejection requires comment validation
		if (!approve && !commentText) {
			setErrors((prev) => ({
				...prev,
				[leaveRequestId]: "Comment is required when rejecting a leave request.",
			}));
			return;
		}

		setActingId(leaveRequestId);
		try {
			await onAct({ leaveRequestId, approve, comments: commentText });
			setComments((prev) => {
				const copy = { ...prev };
				delete copy[leaveRequestId];
				return copy;
			});
		} finally {
			setActingId(null);
		}
	}

	async function handleBulkAction(approve: boolean) {
		if (pendingForThisLevel.length === 0) return;

		// If bulk rejecting, check if all have comments
		if (!approve) {
			const missingComments: Record<string, string> = {};
			let hasError = false;
			pendingForThisLevel.forEach((r) => {
				if (!comments[r.leaveRequestId]?.trim()) {
					missingComments[r.leaveRequestId] = "Comment is required for rejection.";
					hasError = true;
				}
			});
			if (hasError) {
				setErrors(missingComments);
				return;
			}
		}

		setBulkProcessing(true);
		try {
			// Process sequentially
			for (const request of pendingForThisLevel) {
				await onAct({
					leaveRequestId: request.leaveRequestId,
					approve,
					comments: comments[request.leaveRequestId]?.trim() ?? "",
				});
			}
			setComments({});
			setErrors({});
		} finally {
			setBulkProcessing(false);
		}
	}

	if (loading) {
		return (
			<div className="space-y-3">
				{[0, 1].map((i) => (
					<div key={i} className="h-32 animate-pulse rounded-2xl border border-border bg-muted/40" />
				))}
			</div>
		);
	}

	if (!pendingForThisLevel.length) {
		return (
			<div className="rounded-2xl border border-dashed border-border bg-muted/10 p-6 text-center">
				<ShieldAlert className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
				<p className="text-sm font-semibold text-muted-foreground">Queue Clear!</p>
				<p className="text-xs text-muted-foreground">No leave requests are waiting on your approval right now.</p>
			</div>
		);
	}

	return (
		<div className="space-y-4">
			{/* Bulk Actions header */}
			{pendingForThisLevel.length >= 2 && (
				<div className="flex items-center justify-between rounded-xl bg-muted/30 border border-border/60 p-3.5">
					<div className="flex items-center gap-1.5">
						<Sparkles className="h-4 w-4 text-orange-500" />
						<span className="text-xs font-bold text-foreground">
							{pendingForThisLevel.length} Pending requests
						</span>
					</div>
					<div className="flex gap-2">
						<button
							type="button"
							disabled={bulkProcessing}
							onClick={() => handleBulkAction(true)}
							className="rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white transition-all shadow-sm cursor-pointer"
						>
							{bulkProcessing ? "Processing..." : "Approve All"}
						</button>
						<button
							type="button"
							disabled={bulkProcessing}
							onClick={() => handleBulkAction(false)}
							className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white transition-all shadow-sm cursor-pointer"
						>
							{bulkProcessing ? "Processing..." : "Reject All"}
						</button>
					</div>
				</div>
			)}

			{/* Queue items */}
			<div className="space-y-3.5">
				{pendingForThisLevel.map((request) => {
					// Parse emergency contact and attachment from reason if formatted
					const reasonLines = request.reason.split("\n");
					const cleanReason = reasonLines.filter((l) => !l.startsWith("[Emergency") && !l.startsWith("[Attachment")).join("\n").trim();
					const emergencyMatch = request.reason.match(/\[Emergency Contact:\s*(.*?)\]/);
					const attachmentMatch = request.reason.match(/\[Attachment:\s*(.*?)\]/);
					const emergencyVal = emergencyMatch ? emergencyMatch[1] : null;
					const attachmentVal = attachmentMatch ? attachmentMatch[1] : null;

					// Balance impact
					const userBalance = balances.find((b) => b.leaveType === request.leaveType);
					const currentAvail = userBalance ? userBalance.available : 0;
					const postAvail = Math.max(0, currentAvail - request.totalDays);

					return (
						<div key={request.leaveRequestId} className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft hover:shadow-md transition-shadow">
							<div className="flex items-center justify-between border-b border-border/40 pb-3 mb-3">
								<div>
									<div className="flex items-center gap-2">
										<p className="text-sm font-black text-foreground">{request.leaveType} Leave</p>
										<span className="text-[10px] text-muted-foreground font-semibold px-2 py-0.5 rounded-md bg-muted/65">
											Level: {approverLevel}
										</span>
									</div>
									<p className="text-xs text-muted-foreground mt-0.5 font-medium">
										{new Date(request.startDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })} &rarr; {new Date(request.endDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
										<strong className="text-foreground ml-1">({request.totalDays} day{request.totalDays !== 1 ? "s" : ""})</strong>
									</p>
								</div>
								<StatusBadge status={request.status} />
							</div>

							<div className="space-y-3 text-sm text-foreground">
								{/* Reason */}
								<p className="leading-relaxed bg-muted/10 border border-border/40 rounded-xl p-3 text-xs italic text-muted-foreground">
									&ldquo;{cleanReason || "No reason provided."}&rdquo;
								</p>

								{/* Details Metadata */}
								{(emergencyVal || attachmentVal) && (
									<div className="grid grid-cols-2 gap-2 text-xs bg-muted/20 border border-border/40 rounded-xl p-3">
										{emergencyVal && (
											<div className="flex items-center gap-1.5">
												<Phone className="h-3.5 w-3.5 text-primary" />
												<span className="text-muted-foreground truncate">Contact: <strong className="text-foreground">{emergencyVal}</strong></span>
											</div>
										)}
										{attachmentVal && (
											<div className="flex items-center gap-1.5">
												<Paperclip className="h-3.5 w-3.5 text-primary" />
												<span className="text-muted-foreground truncate">File: <strong className="text-foreground">{attachmentVal}</strong></span>
											</div>
										)}
									</div>
								)}

								{/* Balance impact estimation */}
								{userBalance && (
									<div className="flex items-center justify-between text-xs border border-border/40 rounded-xl px-3 py-2 bg-muted/15 font-semibold text-muted-foreground">
										<span>Balance Impact:</span>
										<span className="text-foreground">
											{currentAvail} days &rarr; <strong className="text-teal-600 font-extrabold">{postAvail} days</strong>
										</span>
									</div>
								)}

								{/* Comment Textarea */}
								<div>
									<div className="relative">
										<textarea
											value={comments[request.leaveRequestId] ?? ""}
											onChange={(e) => {
												const id = request.leaveRequestId;
												const val = e.target.value;
												setComments((prev) => ({ ...prev, [id]: val }));
												if (val.trim()) {
													setErrors((prev) => ({ ...prev, [id]: "" }));
												}
											}}
											placeholder="Add decision comments... (Required for Rejection)"
											rows={2}
											className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all placeholder:text-muted-foreground/60"
										/>
										<MessageSquare className="absolute left-3 top-3 h-4 w-4 text-muted-foreground/70" />
									</div>
									{errors[request.leaveRequestId] && (
										<p className="flex items-center gap-1 text-[10px] text-destructive font-semibold mt-1 px-1">
											<AlertTriangle className="h-3.5 w-3.5" />
											{errors[request.leaveRequestId]}
										</p>
									)}
								</div>

								{/* Action Buttons */}
								<div className="flex gap-2.5 pt-1">
									<button
										type="button"
										disabled={actingId === request.leaveRequestId || bulkProcessing}
										onClick={() => handleAct(request.leaveRequestId, true)}
										className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white transition-all shadow-sm hover:shadow-md cursor-pointer"
									>
										<CheckCircle className="h-4 w-4" /> Approve
									</button>
									<button
										type="button"
										disabled={actingId === request.leaveRequestId || bulkProcessing}
										onClick={() => handleAct(request.leaveRequestId, false)}
										className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white transition-all shadow-sm hover:shadow-md cursor-pointer"
									>
										<XCircle className="h-4 w-4" /> Reject
									</button>
								</div>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}
