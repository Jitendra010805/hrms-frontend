'use client';

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_USER_DOCUMENTS } from "../../graphql/query/document";
import { UPLOAD_DOCUMENT, VERIFY_DOCUMENT } from "../../graphql/mutation/document";
import { DocumentItem } from "../../lib/types/document";
import { AppRole } from "../../lib/types/leave";
import { Folder, FileText, Upload, Calendar, ShieldCheck, ShieldAlert, AlertTriangle, Eye, Check, X, ExternalLink, RefreshCw } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function DocumentsPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"my-docs" | "verification">("my-docs");
	const [uploadOpen, setUploadOpen] = useState(false);
	const [selectedDocUrl, setSelectedDocUrl] = useState<string | null>(null);

	// Rejection modal state
	const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
	const [rejectionReason, setRejectionReason] = useState("");

	// Upload Form State
	const [fileName, setFileName] = useState("");
	const [category, setCategory] = useState("ID");
	const [expiryDate, setExpiryDate] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Queries & Mutations
	const { data, loading, refetch } = useQuery<{
		getUserDocuments: { success: boolean; data: { documents: DocumentItem[] } };
	}>(GET_USER_DOCUMENTS, {
		variables: {
			request: {
				requestParam: {
					// HR/Admin view gets all documents, Employee gets their own
					userId: activeRole === "Employee" ? DEMO_USER_ID : undefined
				}
			}
		}
	});

	const [uploadDocumentMutation] = useMutation(UPLOAD_DOCUMENT);
	const [verifyDocumentMutation] = useMutation(VERIFY_DOCUMENT);

	const documents = data?.getUserDocuments?.data?.documents ?? [];

	// Filter documents for Verification Queue (only Pending ones)
	const pendingDocuments = useMemo(() => {
		return documents.filter((doc) => doc.status === "Pending");
	}, [documents]);

	// Expiry alerts checker (warn if expiring within 30 days)
	const expiryAlerts = useMemo(() => {
		const alertThreshold = 30 * 24 * 60 * 60 * 1000; // 30 Days in ms
		const now = new Date().getTime();

		return documents.filter((doc) => {
			if (!doc.expiryDate || doc.status !== "Approved") return false;
			const expiryTime = new Date(doc.expiryDate).getTime();
			return expiryTime - now > 0 && expiryTime - now < alertThreshold;
		});
	}, [documents]);

	const REQUIRED_CATEGORIES = [
		{ key: "ID", label: "Identity Proof (Passport, National ID)", desc: "Verify official photo identification" },
		{ key: "WorkAuth", label: "Work Authorization (Visa, I-9, Work Permit)", desc: "Confirm legal authorization to work" },
		{ key: "Tax", label: "Tax Compliance (W-4, Form 12BB)", desc: "Statutory tax declarations" },
	];

	const complianceChecklist = useMemo(() => {
		return REQUIRED_CATEGORIES.map((cat) => {
			const doc = documents.find((d) => d.category === cat.key);
			let status: "Missing" | "Uploaded" | "Verified" | "Rejected" = "Missing";
			let docDetails: DocumentItem | null = null;
			
			if (doc) {
				docDetails = doc;
				if (doc.status === "Approved") status = "Verified";
				else if (doc.status === "Rejected") status = "Rejected";
				else status = "Uploaded";
			}
			
			return {
				...cat,
				status,
				docDetails
			};
		});
	}, [documents]);

	const handleUploadSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!fileName) return;
		setIsSubmitting(true);

		try {
			await uploadDocumentMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							fileName: fileName,
							fileType: "application/pdf",
							category: category,
							fileUrl: "https://example.com/uploaded_docs/" + encodeURIComponent(fileName),
							expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null
						}
					}
				}
			});
			refetch();
			setUploadOpen(false);
			// Reset Form
			setFileName("");
			setCategory("ID");
			setExpiryDate("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleVerify = async (docId: string, status: "Approved" | "Rejected", reason?: string) => {
		try {
			await verifyDocumentMutation({
				variables: {
					request: {
						requestParam: {
							documentId: docId,
							status: status,
							rejectionReason: reason,
							verifiedBy: "HR Director"
						}
					}
				}
			});
			refetch();
			setRejectingDocId(null);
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
						<Folder className="h-5 w-5 text-teal-600" />
						Document Vault
					</h1>
					<p className="text-xs text-muted-foreground">Compliance Verification & Storage</p>
				</div>

				<select
					value={activeRole}
					onChange={(e) => {
						const newRole = e.target.value as AppRole;
						setActiveRole(newRole);
						if (newRole === "Employee") {
							setActiveTab("my-docs");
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
					onClick={() => setActiveTab("my-docs")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "my-docs" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<FileText className="h-4 w-4" /> {activeRole === "Employee" ? "My Documents" : "All Documents"}
				</button>
				{activeRole !== "Employee" && (
					<button
						onClick={() => setActiveTab("verification")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 relative ${
							activeTab === "verification" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<ShieldCheck className="h-4 w-4" /> Verification Queue
						{pendingDocuments.length > 0 && (
							<span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
								{pendingDocuments.length}
							</span>
						)}
					</button>
				)}
			</div>

			{/* Expiry Alerts Header Widget (Employee view only) */}
			{activeRole === "Employee" && expiryAlerts.length > 0 && (
				<div className="mb-6 rounded-xl bg-orange-500/10 border border-orange-500/30 p-4 space-y-2">
					<div className="flex items-center gap-2 text-orange-700 font-bold text-xs">
						<AlertTriangle className="h-4 w-4" /> Expiry Alert: Action Required
					</div>
					<p className="text-xs text-orange-900/80 leading-normal">
						The following document(s) are expiring soon. Please re-upload updated compliance documentation to avoid account auditing anomalies.
					</p>
					<ul className="text-xs text-orange-950 font-bold list-disc pl-5">
						{expiryAlerts.map((doc) => (
							<li key={doc.id}>
								{doc.fileName} ({doc.category}) — expires on {new Date(doc.expiryDate!).toLocaleDateString()}
							</li>
						))}
					</ul>
				</div>
			)}

			{/* Documents List Tab */}
			{activeTab === "my-docs" && (
				<div className="space-y-6">
					{/* Compliance Status Checklist */}
					{activeRole === "Employee" && (
						<div className="space-y-3">
							<h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Verification Checklist</h2>
							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								{complianceChecklist.map((item) => {
									const isClickable = item.status === "Missing" || item.status === "Rejected";
									return (
										<div
											key={item.key}
											onClick={() => {
												if (isClickable) {
													setCategory(item.key);
													setUploadOpen(true);
												}
											}}
											className={`rounded-2xl border p-4 transition-all flex flex-col justify-between h-32 text-left ${
												item.status === "Verified" ? "border-teal-500/30 bg-teal-500/5" :
												item.status === "Uploaded" ? "border-orange-500/30 bg-orange-500/5" :
												item.status === "Rejected" ? "border-red-500/30 bg-red-500/5 cursor-pointer hover:border-red-500/50" :
												"border-dashed border-border bg-muted/10 cursor-pointer hover:border-teal-500/40 hover:bg-muted/15"
											}`}
										>
											<div className="space-y-1">
												<div className="flex items-center justify-between">
													<span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{item.key} Requirement</span>
													<span className={`rounded-full px-1.5 py-0.2 text-[8px] font-black uppercase ${
														item.status === "Verified" ? "bg-teal-500/10 text-teal-600" :
														item.status === "Uploaded" ? "bg-orange-500/10 text-orange-600" :
														item.status === "Rejected" ? "bg-red-500/10 text-red-600" : "bg-zinc-500/10 text-zinc-500"
													}`}>{item.status}</span>
												</div>
												<h4 className="font-bold text-xs text-foreground truncate">{item.label}</h4>
												<p className="text-[10px] text-muted-foreground leading-snug">{item.desc}</p>
											</div>

											{isClickable && (
												<span className="text-[9px] font-bold text-teal-600 flex items-center gap-0.5 mt-2 hover:underline">
													<Upload className="h-3 w-3" /> Click to Upload
												</span>
											)}
										</div>
									);
								})}
							</div>
						</div>
					)}

					<div className="space-y-4">
						<div className="flex items-center justify-between">
							<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Compliance Files</h2>
							{activeRole === "Employee" && (
								<button
									onClick={() => setUploadOpen(true)}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
								>
									<Upload className="h-3.5 w-3.5" /> Upload File
								</button>
							)}
						</div>

					{loading ? (
						<p className="text-sm text-muted-foreground text-center py-8">Loading files...</p>
					) : documents.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No documents found in vault.</p>
					) : (
						<div className="grid gap-3">
							{documents.map((doc) => {
								const isNearExpiry = doc.expiryDate && new Date(doc.expiryDate).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000 && doc.status === "Approved";
								return (
									<div
										key={doc.id}
										className={`rounded-2xl border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between ${
											isNearExpiry ? "border-orange-500/50 bg-orange-500/5" : "border-border"
										}`}
									>
										<div className="flex items-center gap-3">
											<div className={`rounded-xl p-2.5 ${
												doc.status === "Approved" ? "bg-teal-500/10 text-teal-600" :
												doc.status === "Rejected" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"
											}`}>
												<FileText className="h-5 w-5" />
											</div>
											<div className="space-y-0.5">
												<div className="flex items-center gap-2">
													<h3 className="text-sm font-bold text-foreground">{doc.fileName}</h3>
													<span className={`rounded-full px-2 py-0.2 text-[8px] font-black uppercase ${
														doc.status === "Approved" ? "bg-teal-500/10 text-teal-600" :
														doc.status === "Rejected" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"
													}`}>{doc.status}</span>
												</div>
												<p className="text-[10px] text-muted-foreground">
													Category: <strong className="text-foreground">{doc.category}</strong> &bull; Uploaded: <strong className="text-foreground">{new Date(doc.uploadedAt).toLocaleDateString()}</strong>
													{doc.expiryDate && <> &bull; Expiry: <strong className={isNearExpiry ? "text-orange-600 font-bold" : "text-foreground"}>{new Date(doc.expiryDate).toLocaleDateString()}</strong></>}
												</p>
												{activeRole !== "Employee" && (
													<p className="text-[10px] text-muted-foreground">Owner: <strong className="text-foreground">{doc.fullName} (ID: {doc.userId})</strong></p>
												)}
												{doc.status === "Rejected" && doc.rejectionReason && (
													<p className="text-xs text-red-600 font-medium">Rejection Feedback: &ldquo;{doc.rejectionReason}&rdquo;</p>
												)}
												{doc.status === "Approved" && doc.verifiedBy && (
													<p className="text-[10px] text-teal-600">Verified by {doc.verifiedBy} on {new Date(doc.verifiedAt!).toLocaleDateString()}</p>
												)}
											</div>
										</div>

										<div className="flex gap-2">
											<button
												onClick={() => setSelectedDocUrl(doc.fileUrl)}
												className="rounded-lg border border-input bg-background hover:bg-muted p-2 text-foreground transition-all"
												title="Open Link"
											>
												<ExternalLink className="h-4 w-4" />
											</button>
										</div>
									</div>
								);
							})}
						</div>
					)}
					</div>
				</div>
			)}

			{/* Verification Queue Tab */}
			{activeTab === "verification" && activeRole !== "Employee" && (
				<div className="space-y-4">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
						<ShieldAlert className="h-4 w-4 text-orange-600" /> Pending Approvals Queue
					</h2>

					{pendingDocuments.length === 0 ? (
						<p className="text-sm text-muted-foreground text-center py-8">No documents awaiting HR audits.</p>
					) : (
						<div className="grid gap-3">
							{pendingDocuments.map((doc) => (
								<div
									key={doc.id}
									className="rounded-2xl border border-border bg-card p-4 shadow-soft hover:shadow-md transition-shadow flex items-start justify-between"
								>
									<div className="space-y-1 max-w-[70%]">
										<div className="flex items-center gap-2 flex-wrap">
											<h3 className="text-sm font-bold text-foreground">{doc.fileName}</h3>
											<span className="rounded bg-orange-500/10 px-2 py-0.5 text-[9px] font-black text-orange-600 uppercase tracking-wide">
												{doc.category}
											</span>
										</div>
										<p className="text-xs text-muted-foreground">
											Uploaded by: <strong>{doc.fullName}</strong> (ID: {doc.userId})
										</p>
										<p className="text-[10px] text-muted-foreground">
											Upload Date: {new Date(doc.uploadedAt).toLocaleDateString()}
											{doc.expiryDate && <> &bull; Expiry Date: {new Date(doc.expiryDate).toLocaleDateString()}</>}
										</p>
										<button
											onClick={() => setSelectedDocUrl(doc.fileUrl)}
											className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700 mt-2"
										>
											<Eye className="h-3.5 w-3.5" /> View file preview
										</button>
									</div>

									<div className="flex gap-1.5">
										<button
											onClick={() => handleVerify(doc.id, "Approved")}
											className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white p-2 transition-all"
											title="Approve Document"
										>
											<Check className="h-4 w-4" />
										</button>
										<button
											onClick={() => setRejectingDocId(doc.id)}
											className="rounded-lg bg-red-600 hover:bg-red-700 text-white p-2 transition-all"
											title="Reject Document"
										>
											<X className="h-4 w-4" />
										</button>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			)}

			{/* Upload Document Drawer/Overlay */}
			{uploadOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Upload Compliance Document</h3>
							<button onClick={() => setUploadOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleUploadSubmit} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">File Name</label>
								<input
									type="text"
									required
									placeholder="e.g. Visa_Extension_2026.pdf"
									value={fileName}
									onChange={(e) => setFileName(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Document Category</label>
								<select
									value={category}
									onChange={(e) => setCategory(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								>
									<option value="ID">Identity Proof (Passport, National ID)</option>
									<option value="WorkAuth">Work Authorization (Visa, I-9, Work Permit)</option>
									<option value="Tax">Tax Compliance (W-4, Form 12BB)</option>
									<option value="Other">Other Certificate / Agreement</option>
								</select>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Expiry Date (Optional)</label>
								<input
									type="date"
									value={expiryDate}
									onChange={(e) => setExpiryDate(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setUploadOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Uploading..." : "Save and Submit"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Rejection Dialog Modal */}
			{rejectingDocId && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
						<div className="pb-2 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Reject Compliance Document</h3>
							<p className="text-xs text-muted-foreground mt-0.5">State the reason for rejecting this document.</p>
						</div>

						<textarea
							rows={3}
							placeholder="e.g. Expired date visible, file scan is blurry..."
							value={rejectionReason}
							onChange={(e) => setRejectionReason(e.target.value)}
							className="w-full rounded-lg border border-input bg-background p-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
						/>

						<div className="flex justify-end gap-2 pt-2 border-t border-border">
							<button
								onClick={() => setRejectingDocId(null)}
								className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-1.5 text-xs font-bold text-foreground"
							>
								Cancel
							</button>
							<button
								onClick={() => handleVerify(rejectingDocId, "Rejected", rejectionReason)}
								className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-bold"
							>
								Reject
							</button>
						</div>
					</div>
				</div>
			)}

			{/* File URL preview modal (Simulated viewer) */}
			{selectedDocUrl && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
					<div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4">
						<div className="flex items-center justify-between pb-2 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Document File Viewer</h3>
							<button onClick={() => setSelectedDocUrl(null)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						{/* Mock Preview Content */}
						<div className="rounded-xl border border-border/80 bg-muted/30 aspect-video flex flex-col items-center justify-center p-6 text-center space-y-3">
							<FileText className="h-10 w-10 text-teal-600" />
							<div>
								<h4 className="text-sm font-bold text-foreground">Simulated Document Viewer</h4>
								<p className="text-xs text-muted-foreground mt-0.5">File target URI: {selectedDocUrl}</p>
							</div>
							<a
								href={selectedDocUrl}
								target="_blank"
								rel="noopener noreferrer"
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 text-xs font-bold transition-all inline-flex items-center gap-1"
							>
								<ExternalLink className="h-3 w-3" /> Open in New Tab
							</a>
						</div>

						<div className="flex justify-end pt-2 border-t border-border">
							<button
								onClick={() => setSelectedDocUrl(null)}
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
