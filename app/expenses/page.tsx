'use client';

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_EXPENSES } from "../../graphql/query/expenses";
import { CREATE_EXPENSE, APPROVE_EXPENSE } from "../../graphql/mutation/expenses";
import { ExpenseItem } from "../../lib/types/expenses";
import { AppRole } from "../../lib/types/leave";
import { DollarSign, Plus, Calendar, User, Eye, Check, X, ExternalLink, RefreshCw, Landmark, AlertCircle, HelpCircle } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function ExpensesPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"history" | "approvals">("history");
	const [formOpen, setFormOpen] = useState(false);
	const [selectedReceiptUrl, setSelectedReceiptUrl] = useState<string | null>(null);

	// Rejection modal state
	const [rejectingClaimId, setRejectingClaimId] = useState<string | null>(null);
	const [rejectionReason, setRejectionReason] = useState("");

	// Form State
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("Travel");
	const [amount, setAmount] = useState<number>(0);
	const [isMileage, setIsMileage] = useState(false);
	const [mileageDistance, setMileageDistance] = useState<number>(0);
	const [receiptFile, setReceiptFile] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Queries & Mutations
	const { data, loading, refetch } = useQuery<{
		getExpenses: { success: boolean; data: { expenses: ExpenseItem[] } };
	}>(GET_EXPENSES, {
		variables: {
			request: {
				requestParam: {
					userId: activeRole === "Employee" ? DEMO_USER_ID : undefined
				}
			}
		}
	});

	const [createExpenseMutation] = useMutation(CREATE_EXPENSE);
	const [approveExpenseMutation] = useMutation(APPROVE_EXPENSE);

	const expenses = data?.getExpenses?.data?.expenses ?? [];

	const pendingClaims = useMemo(() => {
		return expenses.filter(x => x.status === "Pending");
	}, [expenses]);

	const claimStats = useMemo(() => {
		let total = 0;
		let approved = 0;
		let pending = 0;
		expenses.forEach((claim) => {
			if (claim.status === "Approved") {
				approved += claim.amount;
			} else if (claim.status === "Pending") {
				pending += claim.amount;
			}
			total += claim.amount;
		});
		return { total, approved, pending };
	}, [expenses]);

	// Auto-compute mileage amount based on $0.60 per mile rate
	const computedAmount = useMemo(() => {
		if (isMileage) {
			return Math.round(mileageDistance * 0.60 * 100) / 100;
		}
		return amount;
	}, [isMileage, mileageDistance, amount]);

	const handleCreateClaim = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!title) return;
		setIsSubmitting(true);

		try {
			await createExpenseMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							title: title,
							category: category,
							amount: Number(computedAmount),
							isMileageClaim: isMileage,
							mileageDistance: isMileage ? Number(mileageDistance) : null,
							receiptUrl: receiptFile ? "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23" : ""
						}
					}
				}
			});
			refetch();
			setFormOpen(false);
			// Reset Form
			setTitle("");
			setCategory("Travel");
			setAmount(0);
			setIsMileage(false);
			setMileageDistance(0);
			setReceiptFile("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleVerify = async (claimId: string, status: "Approved" | "Rejected", reason?: string) => {
		try {
			await approveExpenseMutation({
				variables: {
					request: {
						requestParam: {
							expenseId: claimId,
							status: status,
							rejectionReason: reason,
							approvedBy: "Michael Manager"
						}
					}
				}
			});
			refetch();
			setRejectingClaimId(null);
			setRejectionReason("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	return (
		<main className="mx-auto max-w-3xl px-4 py-8 bg-background">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<DollarSign className="h-5 w-5 text-teal-600" />
						Expenses & Claims
					</h1>
					<p className="text-xs text-muted-foreground">Submit Reimbursements & Manage Approvals</p>
				</div>

				<select
					value={activeRole}
					onChange={(e) => {
						const newRole = e.target.value as AppRole;
						setActiveRole(newRole);
						if (newRole === "Employee") {
							setActiveTab("history");
						}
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
					onClick={() => setActiveTab("history")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "history" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Landmark className="h-4 w-4" /> {activeRole === "Employee" ? "My Claims" : "All Claims"}
				</button>
				{activeRole !== "Employee" && (
					<button
						onClick={() => setActiveTab("approvals")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 relative ${
							activeTab === "approvals" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<Check className="h-4 w-4" /> Approval Queue
						{pendingClaims.length > 0 && (
							<span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
								{pendingClaims.length}
							</span>
						)}
					</button>
				)}
			</div>

			{/* Claims List Tab */}
			{activeTab === "history" && (
				<div className="space-y-6">
					{/* KPI Summary Cards */}
					{expenses.length > 0 && (
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-1">Total Filed Amount</span>
								<span className="text-xl font-black text-foreground">
									${claimStats.total.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-teal-800 block mb-1">Approved Reimbursed</span>
								<span className="text-xl font-black text-teal-600">
									${claimStats.approved.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-orange-800 block mb-1">Pending Approval</span>
								<span className="text-xl font-black text-orange-600">
									${claimStats.pending.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
						</div>
					)}

					<div className="space-y-4">
						<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Reimbursement Logs</h2>
						{activeRole === "Employee" && (
							<button
								onClick={() => setFormOpen(true)}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Plus className="h-3.5 w-3.5" /> File Claim
							</button>
						)}
					</div>

					{loading ? (
						<p className="text-sm text-muted-foreground text-center py-8">Loading claims...</p>
					) : expenses.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No expense claims found.</p>
					) : (
						<div className="grid gap-3">
							{expenses.map((claim) => (
								<div
									key={claim.id}
									className="rounded-2xl border border-border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between"
								>
									<div className="flex items-center gap-3">
										<div className={`rounded-xl p-2.5 ${
											claim.status === "Approved" ? "bg-teal-500/10 text-teal-600" :
											claim.status === "Rejected" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"
										}`}>
											<DollarSign className="h-5 w-5" />
										</div>
										<div className="space-y-0.5">
											<div className="flex items-center gap-2">
												<h3 className="text-sm font-bold text-foreground">{claim.title}</h3>
												<span className={`rounded-full px-2 py-0.2 text-[8px] font-black uppercase ${
													claim.status === "Approved" ? "bg-teal-500/10 text-teal-600" :
													claim.status === "Rejected" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"
												}`}>{claim.status}</span>
											</div>
											<p className="text-[10px] text-muted-foreground">
												Category: <strong className="text-foreground">{claim.category}</strong> &bull; Filed: <strong className="text-foreground">{new Date(claim.claimDate).toLocaleDateString()}</strong>
												{claim.isMileageClaim && <> &bull; Distance: <strong className="text-foreground">{claim.mileageDistance} mi</strong></>}
											</p>
											{activeRole !== "Employee" && (
												<p className="text-[10px] text-muted-foreground">Submitted by: <strong className="text-foreground">{claim.fullName} (ID: {claim.userId})</strong></p>
											)}
											{claim.status === "Rejected" && claim.rejectionReason && (
												<p className="text-xs text-red-600 font-medium">Reason: &ldquo;{claim.rejectionReason}&rdquo;</p>
											)}
											{claim.status === "Approved" && claim.approvedBy && (
												<p className="text-[10px] text-teal-600">Approved by {claim.approvedBy} on {new Date(claim.approvedAt!).toLocaleDateString()}</p>
											)}
										</div>
									</div>

									<div className="flex items-center gap-3">
										<div className="text-right">
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Amount</span>
											<span className="text-base font-black text-foreground">${claim.amount.toLocaleString([], { minimumFractionDigits: 2 })}</span>
										</div>
										{claim.receiptUrl && (
											<button
												onClick={() => setSelectedReceiptUrl(claim.receiptUrl ?? null)}
												className="rounded-lg border border-input bg-background hover:bg-muted p-2 text-foreground transition-all"
												title="View Receipt"
											>
												<ExternalLink className="h-4 w-4" />
											</button>
										)}
									</div>
								</div>
							))}
						</div>
					)}
					</div>
				</div>
			)}

			{/* Approval Queue Tab */}
			{activeTab === "approvals" && activeRole !== "Employee" && (
				<div className="space-y-4">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
						<AlertCircle className="h-4 w-4 text-orange-600" /> Claims Awaiting Action
					</h2>

					{pendingClaims.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No expense claims pending approval.</p>
					) : (
						<div className="grid gap-3">
							{pendingClaims.map((claim) => (
								<div
									key={claim.id}
									className="rounded-2xl border border-border bg-card p-4 shadow-soft hover:shadow-md transition-shadow flex items-start justify-between"
								>
									<div className="space-y-1 max-w-[70%]">
										<div className="flex items-center gap-2 flex-wrap">
											<h3 className="text-sm font-bold text-foreground">{claim.title}</h3>
											<span className="rounded bg-orange-500/10 px-2 py-0.5 text-[9px] font-black text-orange-600 uppercase tracking-wide">
												{claim.category}
											</span>
										</div>
										<p className="text-xs text-muted-foreground">
											Submitted by: <strong>{claim.fullName}</strong> (ID: {claim.userId})
										</p>
										<p className="text-[10px] text-muted-foreground">
											Claim Date: {new Date(claim.claimDate).toLocaleDateString()}
											{claim.isMileageClaim && <> &bull; Mileage: {claim.mileageDistance} miles @ $0.60/mi</>}
										</p>
										{claim.receiptUrl && (
											<button
												onClick={() => setSelectedReceiptUrl(claim.receiptUrl ?? null)}
												className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700 mt-2"
											>
												<Eye className="h-3.5 w-3.5" /> View Receipt
											</button>
										)}
									</div>

									<div className="flex items-center gap-4">
										<div className="text-right">
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Amount</span>
											<span className="text-sm font-black text-foreground">${claim.amount.toLocaleString([], { minimumFractionDigits: 2 })}</span>
										</div>
										<div className="flex gap-1">
											<button
												onClick={() => handleVerify(claim.id, "Approved")}
												className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white p-2 transition-all"
												title="Approve Claim"
											>
												<Check className="h-4 w-4" />
											</button>
											<button
												onClick={() => setRejectingClaimId(claim.id)}
												className="rounded-lg bg-red-600 hover:bg-red-700 text-white p-2 transition-all"
												title="Reject Claim"
											>
												<X className="h-4 w-4" />
											</button>
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			)}

			{/* File Claim Drawer/Overlay */}
			{formOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">File Reimbursement Claim</h3>
							<button onClick={() => setFormOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreateClaim} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Expense Description</label>
								<input
									type="text"
									required
									placeholder="e.g. Flight to Seattle HQ"
									value={title}
									onChange={(e) => setTitle(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Category</label>
									<select
										value={category}
										onChange={(e) => setCategory(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Travel">Travel</option>
										<option value="Meals">Meals</option>
										<option value="Equipment">Equipment / Hardware</option>
										<option value="Other">Other Office Expenses</option>
									</select>
								</div>

								{/* Mileage Toggle */}
								<div className="flex items-center gap-2 pt-5">
									<input
										type="checkbox"
										id="is-mileage"
										checked={isMileage}
										onChange={(e) => setIsMileage(e.target.checked)}
										className="h-4 w-4 rounded border-input focus:ring-2 focus:ring-primary/20 text-teal-600"
									/>
									<label htmlFor="is-mileage" className="text-xs font-bold text-muted-foreground uppercase cursor-pointer">Mileage Claim</label>
								</div>
							</div>

							{isMileage ? (
								<div className="space-y-1 rounded-xl bg-teal-500/10 border border-teal-500/20 p-3 space-y-2">
									<label className="text-xs font-bold text-teal-800 uppercase block">Distance (Miles / KM)</label>
									<input
										type="number"
										required
										min="0.1"
										step="0.1"
										placeholder="e.g. 45"
										value={mileageDistance}
										onChange={(e) => setMileageDistance(Number(e.target.value))}
										className="w-full rounded-lg border border-teal-500/30 bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
									<span className="text-[10px] text-teal-800 font-bold block">
										Calculated Cost: ${computedAmount.toFixed(2)} (Standard rate: $0.60/mi)
									</span>
								</div>
							) : (
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Receipt Amount ($)</label>
									<input
										type="number"
										required
										min="0.01"
										step="0.01"
										placeholder="e.g. 120.50"
										value={amount || ""}
										onChange={(e) => setAmount(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							)}

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Attach Receipt File</label>
								<input
									type="file"
									accept="image/*,application/pdf"
									value={receiptFile}
									onChange={(e) => setReceiptFile(e.target.value)}
									className="w-full text-xs text-muted-foreground file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-input file:text-xs file:font-semibold file:bg-background file:text-foreground hover:file:bg-muted"
								/>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setFormOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Submitting..." : "Submit Claim"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Rejection Dialog Modal */}
			{rejectingClaimId && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
						<div className="pb-2 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Reject Expense Claim</h3>
							<p className="text-xs text-muted-foreground mt-0.5">Please provide a reason for rejecting this claim.</p>
						</div>

						<textarea
							rows={3}
							placeholder="e.g. Receipt is missing or blur scan..."
							value={rejectionReason}
							onChange={(e) => setRejectionReason(e.target.value)}
							className="w-full rounded-lg border border-input bg-background p-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
						/>

						<div className="flex justify-end gap-2 pt-2 border-t border-border">
							<button
								onClick={() => setRejectingClaimId(null)}
								className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-1.5 text-xs font-bold text-foreground"
							>
								Cancel
							</button>
							<button
								onClick={() => handleVerify(rejectingClaimId, "Rejected", rejectionReason)}
								className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-bold"
							>
								Reject Claim
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Receipt Viewer Overlay */}
			{selectedReceiptUrl && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 relative">
						<button
							onClick={() => setSelectedReceiptUrl(null)}
							className="absolute top-4 right-4 rounded-lg bg-muted p-1.5 text-muted-foreground hover:text-foreground"
						>
							<X className="h-4 w-4" />
						</button>
						<h3 className="text-sm font-bold text-foreground pb-2 border-b border-border">Receipt File Attachment</h3>
						<div className="rounded-xl overflow-hidden border border-border bg-muted/20 aspect-square flex items-center justify-center">
							<img src={selectedReceiptUrl} alt="Receipt preview" className="max-h-full max-w-full object-contain" />
						</div>
						<div className="flex justify-end pt-2 border-t border-border">
							<button
								onClick={() => setSelectedReceiptUrl(null)}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-1.5 text-xs font-bold"
							>
								Close Preview
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
