'use client';

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_JOB_POSTINGS, GET_JOB_CANDIDATES } from "../../graphql/query/recruitment";
import { CREATE_JOB_POSTING, CREATE_JOB_CANDIDATE, UPDATE_JOB_CANDIDATE_STAGE } from "../../graphql/mutation/recruitment";
import { JobPostingItem, JobCandidateItem } from "../../lib/types/recruitment";
import { AppRole } from "../../lib/types/leave";
import { Briefcase, Users, Plus, ArrowRight, FileText, Mail, ChevronRight, X, Sparkles, AlertCircle, FileSearch, ExternalLink } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];
const STAGES = ["Applied", "Screening", "Interview", "Offer", "Rejected"];

export default function RecruitmentPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"jobs" | "kanban">("jobs");
	
	// Openings Overlay
	const [postingOpen, setPostingOpen] = useState(false);
	const [jobTitle, setJobTitle] = useState("");
	const [jobDept, setJobDept] = useState("Engineering");
	const [jobLoc, setJobLoc] = useState("Remote");
	const [jobDesc, setJobDesc] = useState("");

	// Apply Overlay
	const [applyingJob, setApplyingJob] = useState<JobPostingItem | null>(null);
	const [candName, setCandName] = useState("");
	const [candEmail, setCandEmail] = useState("");
	const [candResume, setCandResume] = useState("");

	// Candidate Detail / Kanban Stage Overlay
	const [selectedCandidate, setSelectedCandidate] = useState<JobCandidateItem | null>(null);
	const [stageFeedback, setStageFeedback] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Queries & Mutations
	const { data: jobData, refetch: refetchJobs } = useQuery<{
		getJobPostings: { success: boolean; data: { jobs: JobPostingItem[] } };
	}>(GET_JOB_POSTINGS, {
		variables: { request: { requestParam: {} } }
	});

	const { data: candidateData, refetch: refetchCandidates } = useQuery<{
		getJobCandidates: { success: boolean; data: { candidates: JobCandidateItem[] } };
	}>(GET_JOB_CANDIDATES, {
		variables: { request: { requestParam: {} } }
	});

	const [createPostingMutation] = useMutation(CREATE_JOB_POSTING);
	const [createCandidateMutation] = useMutation(CREATE_JOB_CANDIDATE);
	const [updateStageMutation] = useMutation(UPDATE_JOB_CANDIDATE_STAGE);

	const jobs = jobData?.getJobPostings?.data?.jobs ?? [];
	const candidates = candidateData?.getJobCandidates?.data?.candidates ?? [];

	// Kanban Columns grouping
	const kanbanColumns = useMemo(() => {
		const cols: Record<string, JobCandidateItem[]> = {
			Applied: [],
			Screening: [],
			Interview: [],
			Offer: [],
			Rejected: []
		};
		candidates.forEach((c) => {
			if (cols[c.stage]) {
				cols[c.stage].push(c);
			}
		});
		return cols;
	}, [candidates]);

	const handleCreatePosting = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!jobTitle) return;
		setIsSubmitting(true);

		try {
			await createPostingMutation({
				variables: {
					request: {
						requestParam: {
							title: jobTitle,
							department: jobDept,
							location: jobLoc,
							description: jobDesc
						}
					}
				}
			});
			refetchJobs();
			setPostingOpen(false);
			setJobTitle("");
			setJobDesc("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleApplyJob = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!applyingJob || !candName) return;
		setIsSubmitting(true);

		try {
			await createCandidateMutation({
				variables: {
					request: {
						requestParam: {
							jobPostingId: applyingJob.id,
							candidateName: candName,
							email: candEmail,
							resumeUrl: candResume || "https://example.com/mock_resume.pdf"
						}
					}
				}
			});
			refetchCandidates();
			setApplyingJob(null);
			setCandName("");
			setCandEmail("");
			setCandResume("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleMoveStage = async (candId: string, newStage: string, feed?: string) => {
		try {
			await updateStageMutation({
				variables: {
					request: {
						requestParam: {
							candidateId: candId,
							stage: newStage,
							feedback: feed || ""
						}
					}
				}
			});
			refetchCandidates();
			setSelectedCandidate(null);
			setStageFeedback("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	return (
		<main className="mx-auto max-w-4xl px-4 py-8 bg-background">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Briefcase className="h-5 w-5 text-teal-600" />
						Recruitment Portal
					</h1>
					<p className="text-xs text-muted-foreground">Vacancies & Applicant Pipelines</p>
				</div>

				<select
					value={activeRole}
					onChange={(e) => {
						const newRole = e.target.value as AppRole;
						setActiveRole(newRole);
						if (newRole === "Employee") {
							setActiveTab("jobs");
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
					onClick={() => setActiveTab("jobs")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "jobs" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Briefcase className="h-4 w-4" /> Active Openings
				</button>
				{activeRole !== "Employee" && (
					<button
						onClick={() => setActiveTab("kanban")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
							activeTab === "kanban" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<Users className="h-4 w-4" /> Applicant Pipeline
					</button>
				)}
			</div>

			{/* Job Openings tab */}
			{activeTab === "jobs" && (
				<div className="space-y-4 animate-fade-in">
					<div className="flex items-center justify-between">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Strategic Job Openings</h2>
						{activeRole !== "Employee" && (
							<button
								onClick={() => setPostingOpen(true)}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Plus className="h-3.5 w-3.5" /> Post Job
							</button>
						)}
					</div>

					<div className="grid md:grid-cols-2 gap-4">
						{jobs.map((job) => (
							<div key={job.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft hover:shadow-md transition-all flex flex-col justify-between space-y-4">
								<div className="space-y-2">
									<div className="flex justify-between items-start gap-2">
										<div>
											<h3 className="text-sm font-bold text-foreground leading-snug">{job.title}</h3>
											<span className="text-[10px] text-muted-foreground">{job.department} &bull; {job.location}</span>
										</div>
										<span className="rounded bg-teal-500/10 px-2 py-0.5 text-[8px] font-black text-teal-600 uppercase">{job.status}</span>
									</div>
									<p className="text-xs text-muted-foreground leading-normal line-clamp-3">{job.description}</p>
								</div>

								<div className="flex items-center justify-between pt-2 border-t border-border/60">
									<span className="text-[10px] text-muted-foreground">Posted {new Date(job.postedDate).toLocaleDateString()}</span>
									{activeRole === "Employee" && (
										<button
											onClick={() => setApplyingJob(job)}
											className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3.5 py-1.5 text-xs font-bold transition-all flex items-center gap-1"
										>
											Apply Now <ChevronRight className="h-3.5 w-3.5" />
										</button>
									)}
								</div>
							</div>
						))}
					</div>
				</div>
			)}

			{/* Kanban Pipeline tab */}
			{activeTab === "kanban" && activeRole !== "Employee" && (
				<div className="space-y-4 animate-fade-in overflow-x-auto">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Recruitment Workspace Kanban</h2>
					
					<div className="flex gap-4 min-w-[900px] pb-4">
						{STAGES.map((stage) => {
							const list = kanbanColumns[stage] ?? [];
							return (
								<div key={stage} className="flex-1 rounded-xl bg-muted/30 border border-border p-3 space-y-3 min-h-[400px]">
									<div className="flex justify-between items-center pb-2 border-b border-border/80">
										<span className="text-xs font-bold text-foreground uppercase tracking-wider">{stage}</span>
										<span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{list.length}</span>
									</div>

									<div className="space-y-2">
										{list.map((cand) => (
											<div
												key={cand.id}
												onClick={() => setSelectedCandidate(cand)}
												className="rounded-lg border border-border bg-card p-3 shadow-soft hover:shadow-md cursor-pointer transition-shadow space-y-1.5"
											>
												<h4 className="text-xs font-bold text-foreground truncate">{cand.candidateName}</h4>
												<p className="text-[10px] text-muted-foreground truncate">{cand.email}</p>
												<div className="flex justify-between items-center pt-1 border-t border-border/50 text-[10px]">
													<span className="text-[9px] text-teal-600 font-bold hover:underline truncate">View Profile</span>
													<select
														value={cand.stage}
														onClick={(e) => e.stopPropagation()}
														onChange={(e) => handleMoveStage(cand.id, e.target.value)}
														className="rounded border border-input bg-background text-[9px] px-1 py-0.5 text-foreground cursor-pointer focus:ring-1 focus:ring-primary/20"
													>
														{STAGES.map((s) => (
															<option key={s} value={s}>{s}</option>
														))}
													</select>
												</div>
											</div>
										))}
									</div>
								</div>
							);
						})}
					</div>
				</div>
			)}

			{/* Create Vacancy Post Overlay */}
			{postingOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Post Strategic Job Vacancy</h3>
							<button onClick={() => setPostingOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreatePosting} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Job Title</label>
								<input
									type="text"
									required
									placeholder="e.g. Lead Devops Architect"
									value={jobTitle}
									onChange={(e) => setJobTitle(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Department</label>
									<select
										value={jobDept}
										onChange={(e) => setJobDept(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="Engineering">Engineering</option>
										<option value="Product Design">Product Design</option>
										<option value="People Operations">People Operations</option>
										<option value="Sales & Marketing">Sales & Marketing</option>
									</select>
								</div>
								<div className="space-y-1">
									<label className="text-xs font-bold text-muted-foreground uppercase">Location</label>
									<input
										type="text"
										required
										placeholder="e.g. Remote / Hybrid"
										value={jobLoc}
										onChange={(e) => setJobLoc(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Vacancy Description</label>
								<textarea
									rows={4}
									required
									placeholder="Provide responsibilities, requirements, and tech stack details..."
									value={jobDesc}
									onChange={(e) => setJobDesc(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setPostingOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Posting..." : "Publish Job Open"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Apply Job Form Overlay */}
			{applyingJob && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground">Apply for {applyingJob.title}</h3>
							<button onClick={() => setApplyingJob(null)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleApplyJob} className="space-y-4">
							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Candidate Full Name</label>
								<input
									type="text"
									required
									placeholder="Jonathan Doe"
									value={candName}
									onChange={(e) => setCandName(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Email Address</label>
								<input
									type="email"
									required
									placeholder="jonathan.doe@example.com"
									value={candEmail}
									onChange={(e) => setCandEmail(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-xs font-bold text-muted-foreground uppercase">Resume URL (Portfolio / Drive link)</label>
								<input
									type="text"
									placeholder="https://drive.google.com/resume.pdf"
									value={candResume}
									onChange={(e) => setCandResume(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-2 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setApplyingJob(null)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-2 text-xs font-bold text-foreground transition-all"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
								>
									{isSubmitting ? "Submitting..." : "Submit Application"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Candidate Detail Kanban Overlay */}
			{selectedCandidate && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-5 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<div>
								<h3 className="text-sm font-bold text-foreground">{selectedCandidate.candidateName}</h3>
								<p className="text-[10px] text-muted-foreground">Auditing Stage: <strong className="text-foreground">{selectedCandidate.stage}</strong></p>
							</div>
							<button onClick={() => setSelectedCandidate(null)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="space-y-4 text-xs">
							<div className="space-y-1 bg-muted/20 border border-border/50 rounded-xl p-3.5">
								<div className="flex items-center gap-1.5">
									<Mail className="h-3.5 w-3.5 text-teal-600" />
									<span className="font-semibold text-foreground">{selectedCandidate.email}</span>
								</div>
								<div className="flex items-center gap-1.5 mt-1.5">
									<FileText className="h-3.5 w-3.5 text-teal-600" />
									<a href={selectedCandidate.resumeUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-teal-600 hover:underline">
										Open Resume PDF File <ExternalLink className="h-3 w-3 inline" />
									</a>
								</div>
							</div>

							{selectedCandidate.feedback && (
								<div className="space-y-1">
									<span className="font-bold text-muted-foreground uppercase tracking-wide block">Auditor Assessment Notes</span>
									<p className="text-foreground leading-normal bg-orange-500/5 p-3 rounded-lg border border-orange-500/20 italic">
										&ldquo;{selectedCandidate.feedback}&rdquo;
									</p>
								</div>
							)}

							{/* Stage Changer form */}
							<div className="space-y-2 border-t border-border pt-4">
								<span className="font-bold text-muted-foreground uppercase tracking-wide block">Update Recruitment Stage</span>
								
								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1">
										<label className="text-[10px] font-bold text-muted-foreground uppercase">Target Stage</label>
										<select
											value={selectedCandidate.stage}
											onChange={(e) => handleMoveStage(selectedCandidate.id, e.target.value, stageFeedback)}
											className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
										>
											{STAGES.map((s) => (
												<option key={s} value={s}>{s}</option>
											))}
										</select>
									</div>
									<div className="space-y-1">
										<label className="text-[10px] font-bold text-muted-foreground uppercase">Evaluation Feedback</label>
										<input
											type="text"
											placeholder="e.g. Cleared technical rounds..."
											value={stageFeedback}
											onChange={(e) => setStageFeedback(e.target.value)}
											className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
										/>
									</div>
								</div>
							</div>
						</div>

						<div className="pt-2 flex justify-end gap-2 border-t border-border">
							<button
								onClick={() => setSelectedCandidate(null)}
								className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all"
							>
								Close Detail
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
