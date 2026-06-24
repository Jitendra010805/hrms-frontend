'use client';

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { useSession } from "../../context/SessionContext";
import { GET_ANNOUNCEMENTS } from "../../graphql/query/announcement";
import { CREATE_ANNOUNCEMENT, ACKNOWLEDGE_ANNOUNCEMENT } from "../../graphql/mutation/announcement";
import { AnnouncementItem } from "../../lib/types/engagement";
import { AppRole } from "../../lib/types/leave";
import { 
	Megaphone, Plus, Calendar, User, Eye, Heart, CheckCircle2, 
	X, Sparkles, AlertTriangle, Shield, Check, Info, FileText 
} from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function AnnouncementsPage() {
	const { activeRole, setActiveRole } = useSession();
	const [composeOpen, setComposeOpen] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);

	// Form states
	const [title, setTitle] = useState("");
	const [content, setContent] = useState("");
	const [category, setCategory] = useState("general");
	const [priority, setPriority] = useState("medium");
	const [scope, setScope] = useState("global");
	const [targetAudience, setTargetAudience] = useState("All");
	const [expiryDate, setExpiryDate] = useState("");

	// Query
	const { data, refetch } = useQuery<{
		getAnnouncements: { success: boolean; data: { announcements: AnnouncementItem[] } };
	}>(GET_ANNOUNCEMENTS, {
		variables: { request: { requestParam: {} } }
	});

	// Mutations
	const [createAnnouncement] = useMutation(CREATE_ANNOUNCEMENT);
	const [acknowledgeAnnouncement] = useMutation(ACKNOWLEDGE_ANNOUNCEMENT);

	const announcements = data?.getAnnouncements?.data?.announcements ?? [];

	const handleCreate = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!title.trim() || !content.trim()) return;
		setIsSubmitting(true);

		try {
			await createAnnouncement({
				variables: {
					request: {
						requestParam: {
							title,
							content,
							category,
							priority,
							visibilityScope: scope,
							targetAudience,
							expiryDate: expiryDate ? new Date(expiryDate).toISOString() : null,
							createdBy: activeRole === "Admin" ? "System Admin" : "HR Specialist"
						}
					}
				}
			});
			refetch();
			setComposeOpen(false);
			setTitle("");
			setContent("");
			setCategory("general");
			setPriority("medium");
			setScope("global");
			setTargetAudience("All");
			setExpiryDate("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleAcknowledge = async (annId: string) => {
		try {
			await acknowledgeAnnouncement({
				variables: {
					request: {
						requestParam: {
							announcementId: annId,
							userId: DEMO_USER_ID
						}
					}
				}
			});
			refetch();
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	const canCreate = activeRole === "HR" || activeRole === "Admin";

	return (
		<main className="mx-auto max-w-3xl px-4 py-8 bg-zinc-50 dark:bg-black min-h-screen pb-24">
			{/* Top Header & Role Switcher */}
			<div className="mb-6 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-600/10 to-orange-600/10 p-4 border border-border/50 backdrop-blur-md">
				<div className="space-y-1">
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Megaphone className="h-5 w-5 text-teal-600 animate-bounce" />
						Announcements Portal
					</h1>
					<p className="text-xs text-muted-foreground">Keep up with the latest company news and compliance updates</p>
				</div>

				<div className="flex gap-2">
					<select
						value={activeRole}
						onChange={(e) => setActiveRole(e.target.value as AppRole)}
						className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground font-bold shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
					>
						{ROLES.map((r) => (
							<option key={r} value={r}>{r} View</option>
						))}
					</select>
					{canCreate && (
						<button
							onClick={() => setComposeOpen(true)}
							className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
						>
							<Plus className="h-4 w-4" /> Create
						</button>
					)}
				</div>
			</div>

			{/* Main Feed */}
			<div className="space-y-4">
				{announcements.length === 0 ? (
					<div className="text-center py-12 bg-card border rounded-2xl p-6">
						<Megaphone className="h-10 w-10 mx-auto text-muted-foreground opacity-50 mb-2" />
						<p className="text-sm text-muted-foreground font-semibold">No announcements found</p>
					</div>
				) : (
					announcements.map((ann) => {
						const isCritical = ann.priority === "critical" || ann.priority === "high";
						const isCompliance = ann.category === "compliance" || ann.category === "policy";
						
						// Check if current user acknowledged
						const acksList = ann.acknowledgedUserIds 
							? ann.acknowledgedUserIds.split(",").map(id => id.trim()) 
							: [];
						const isAcknowledged = acksList.includes(DEMO_USER_ID);

						return (
							<div 
								key={ann.id} 
								className={`rounded-2xl border bg-card p-5 shadow-sm transition-all relative overflow-hidden flex flex-col justify-between gap-4 hover:shadow-md ${
									isCritical ? "border-l-4 border-l-red-500" : ""
								}`}
							>
								{/* Top Badges */}
								<div className="flex justify-between items-start gap-2 flex-wrap">
									<div className="flex gap-2">
										<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase border ${
											ann.category === "compliance" ? "bg-red-500/10 text-red-600 border-red-500/20" :
											ann.category === "policy" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" :
											ann.category === "event" ? "bg-blue-500/10 text-blue-600 border-blue-500/20" :
											"bg-teal-500/10 text-teal-600 border-teal-500/20"
										}`}>
											{ann.category}
										</span>
										<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase border ${
											ann.priority === "critical" ? "bg-red-500/20 text-red-700 border-red-500/30" :
											ann.priority === "high" ? "bg-orange-500/10 text-orange-600 border-orange-500/20" :
											"bg-zinc-500/10 text-zinc-600 border-zinc-500/20"
										}`}>
											{ann.priority} Priority
										</span>
									</div>
									<div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-semibold">
										<User className="h-3 w-3" /> {ann.createdBy}
									</div>
								</div>

								{/* Content */}
								<div className="space-y-1">
									<h3 className="text-sm font-bold text-foreground">{ann.title}</h3>
									<p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">{ann.content}</p>
								</div>

								{/* Bottom bar: metrics and acknowledgments */}
								<div className="pt-3 border-t border-border/60 flex justify-between items-center text-[10px] text-muted-foreground font-semibold flex-wrap gap-2">
									<div className="flex items-center gap-4">
										<span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {ann.views} views</span>
										<span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-red-500" /> {ann.likes} likes</span>
										<span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(ann.createdOn).toLocaleDateString()}</span>
									</div>

									{isCompliance && (
										<div>
											{isAcknowledged ? (
												<span className="inline-flex items-center gap-1 bg-teal-500/10 text-teal-600 px-2 py-1 rounded text-[9px] uppercase font-black">
													<CheckCircle2 className="h-3 w-3" /> Acknowledged
												</span>
											) : (
												<button
													onClick={() => handleAcknowledge(ann.id!)}
													className="inline-flex items-center gap-1 bg-orange-600 hover:bg-orange-700 text-white px-2.5 py-1 rounded text-[9px] uppercase font-black transition-all shadow-sm"
												>
													Acknowledge Policy
												</button>
											)}
										</div>
									)}
								</div>
							</div>
						);
					})
				)}
			</div>

			{/* Compose Overlay Modal */}
			{composeOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
					<div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl space-y-4 animate-scale-up">
						<div className="flex items-center justify-between pb-3 border-b border-border">
							<h3 className="text-sm font-bold text-foreground flex items-center gap-1">
								<Megaphone className="h-4.5 w-4.5 text-teal-600" /> Publish Announcement
							</h3>
							<button onClick={() => setComposeOpen(false)} className="text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<form onSubmit={handleCreate} className="space-y-3">
							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Announcement Title</label>
								<input
									type="text"
									required
									placeholder="Enter title..."
									value={title}
									onChange={(e) => setTitle(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="grid grid-cols-2 gap-2">
								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Category</label>
									<select
										value={category}
										onChange={(e) => setCategory(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="general">General Update</option>
										<option value="hr-update">HR Update</option>
										<option value="event">Event</option>
										<option value="policy">Policy Change</option>
										<option value="compliance">Compliance</option>
										<option value="celebration">Celebration</option>
									</select>
								</div>

								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Priority</label>
									<select
										value={priority}
										onChange={(e) => setPriority(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="low">Low Priority</option>
										<option value="medium">Medium Priority</option>
										<option value="high">High Priority</option>
										<option value="critical">Critical Priority</option>
									</select>
								</div>
							</div>

							<div className="grid grid-cols-2 gap-2">
								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Visibility Scope</label>
									<select
										value={scope}
										onChange={(e) => setScope(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									>
										<option value="global">Global</option>
										<option value="department">Department</option>
										<option value="location">Location</option>
									</select>
								</div>

								<div className="space-y-1">
									<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Target Audience</label>
									<input
										type="text"
										placeholder="e.g. Engineering"
										value={targetAudience}
										onChange={(e) => setTargetAudience(e.target.value)}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							</div>

							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Expiry Date (Optional)</label>
								<input
									type="date"
									value={expiryDate}
									onChange={(e) => setExpiryDate(e.target.value)}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="space-y-1">
								<label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Content Body</label>
								<textarea
									rows={4}
									required
									placeholder="Write the announcement detail here..."
									value={content}
									onChange={(e) => setContent(e.target.value)}
									className="w-full rounded-lg border border-input bg-background p-2.5 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>

							<div className="pt-3 flex justify-end gap-2 border-t border-border">
								<button
									type="button"
									onClick={() => setComposeOpen(false)}
									className="rounded-lg border border-input bg-background hover:bg-muted px-4 py-2 text-xs font-bold text-foreground"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={isSubmitting}
									className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold"
								>
									{isSubmitting ? "Publishing..." : "Publish Announcement"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</main>
	);
}
