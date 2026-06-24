'use client';

import { useMemo, useState, useEffect } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_ONBOARDING_INFO } from "../../graphql/query/core";
import { GET_TRAINING_MODULES } from "../../graphql/query/engagement";
import { COMPLETE_ONBOARDING_TASK, COMPLETE_ONBOARDING } from "../../graphql/mutation/core";
import { UPDATE_TRAINING_PROGRESS } from "../../graphql/mutation/engagement";
import { OnboardingEmployeeData, OnboardingTaskItem, TaskPhase, TaskPriority } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { 
	CheckCircle, AlertCircle, MapPin, Compass, Users, CheckSquare, Square, Play, 
	Sparkles, Award, Calendar, Phone, Mail, FileText, Search, Filter, Plus, Check, 
	Clock, ChevronRight, GraduationCap, ChevronLeft, Ticket, Home, Plane, DollarSign, 
	Briefcase, Star, Info, Printer, X, Loader2
} from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

const AVATARS = {
	CEO: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=256",
	HR: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=256",
	Manager: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=256",
	Buddy: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&q=80&w=256",
	Team1: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256",
	Team2: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=256",
	Team3: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=256",
};

export default function OnboardingPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"overview" | "tasks" | "welcome" | "training" | "relocation" | "team">("overview");
	
	// Task Management States
	const [activePhaseTab, setActivePhaseTab] = useState<TaskPhase | "All">("All");
	const [taskSearch, setTaskSearch] = useState("");
	const [statusFilter, setStatusFilter] = useState("All");
	const [priorityFilter, setPriorityFilter] = useState("All");
	const [assigneeFilter, setAssigneeFilter] = useState("All");
	
	// Details Drawer / Upload States
	const [selectedTask, setSelectedTask] = useState<OnboardingTaskItem | null>(null);
	const [isUploading, setIsUploading] = useState(false);
	const [uploadProgress, setUploadProgress] = useState(0);
	const [uploadSuccess, setUploadSuccess] = useState(false);
	const [uploadedDocName, setUploadedDocName] = useState<string | null>(null);
	
	// In-memory Task Logs / Comments / Admin-Added Tasks
	const [localTasks, setLocalTasks] = useState<OnboardingTaskItem[]>([]);
	const [taskComments, setTaskComments] = useState<Record<string, Array<{ sender: string; senderRole: string; text: string; date: string }>>>({});
	const [newCommentText, setNewCommentText] = useState("");
	const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
	
	// HR Add Task form state
	const [newTaskTitle, setNewTaskTitle] = useState("");
	const [newTaskDesc, setNewTaskDesc] = useState("");
	const [newTaskPhase, setNewTaskPhase] = useState<TaskPhase>("PreJoining");
	const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>("Medium");
	const [newTaskAssignee, setNewTaskAssignee] = useState("Employee");
	const [newTaskDueDate, setNewTaskDueDate] = useState("");

	// Relocation Support Tickets
	const [localTickets, setLocalTickets] = useState<Array<{ id: string; subject: string; category: string; status: string; createdOn: string }>>([]);
	const [isAddTicketOpen, setIsAddTicketOpen] = useState(false);
	const [newTicketSubject, setNewTicketSubject] = useState("");
	const [newTicketCategory, setNewTicketCategory] = useState("Visa");

	// Team Introduction interaction tracker
	const [teamInteractions, setTeamInteractions] = useState<Record<string, { welcomed: boolean; connected: boolean; viewed: boolean }>>({});

	// Training States
	const [currentCourse, setCurrentCourse] = useState<{ id: string; courseName: string; videoUrl: string; progress: number } | null>(null);
	const [isCourseOpen, setIsCourseOpen] = useState(false);
	const [courseProgress, setCourseProgress] = useState(0);
	const [courseCompleting, setCourseCompleting] = useState(false);

	// Welcome center media
	const [playingVideo, setPlayingVideo] = useState<string | null>(null);
	const [currentIntroIndex, setCurrentIntroIndex] = useState(0);

	// Queries & Mutations
	const { data, loading, refetch } = useQuery<{ getOnboardingInfo: { success: boolean; data: OnboardingEmployeeData } }>(
		GET_ONBOARDING_INFO,
		{ variables: { request: { requestParam: { userId: DEMO_USER_ID } } } }
	);

	const { data: trainingData, refetch: refetchTraining } = useQuery<{ getTrainingModules: { success: boolean; data: { modules: any[] } } }>(
		GET_TRAINING_MODULES,
		{ variables: { request: { requestParam: { userId: DEMO_USER_ID } } } }
	);

	const [completeTask, { loading: taskCompleting }] = useMutation(COMPLETE_ONBOARDING_TASK);
	const [completeOnboarding, { loading: onboardingCompleting }] = useMutation(COMPLETE_ONBOARDING);
	const [updateTrainingProgress] = useMutation(UPDATE_TRAINING_PROGRESS);

	const onboardingData = data?.getOnboardingInfo?.data;
	const trainingModules = trainingData?.getTrainingModules?.data?.modules ?? [];

	// Sync database tasks to local state on initial load
	useEffect(() => {
		if (onboardingData?.tasks) {
			setLocalTasks(prev => {
				// Keep manager added tasks that are only in-memory
				const customTasks = prev.filter(t => t.id.startsWith("MOCK_"));
				const dbTasks = onboardingData.tasks;
				return [...dbTasks, ...customTasks];
			});
		}
	}, [onboardingData]);

	// Initialize relocation tickets from DB
	useEffect(() => {
		if (onboardingData?.relocationInfo?.tickets) {
			setLocalTickets(prev => {
				const customTickets = prev.filter(t => t.id.startsWith("MOCK_TKT_"));
				const dbTickets = onboardingData.relocationInfo.tickets.map(t => ({
					id: t.id,
					subject: t.subject,
					category: "General",
					status: t.status,
					createdOn: t.createdOn
				}));
				return [...dbTickets, ...customTickets];
			});
		}
	}, [onboardingData]);

	// Handle task completion toggle
	async function handleToggleTask(task: OnboardingTaskItem) {
		if (task.isCompleted) return;
		
		// If it's a backend task, call mutation
		if (!task.id.startsWith("MOCK_")) {
			await completeTask({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							taskId: task.id,
						},
					},
				},
			});
			refetch();
		} else {
			// In-memory update for mock tasks
			setLocalTasks(prev => prev.map(t => t.id === task.id ? { ...t, isCompleted: true, completedOn: new Date().toISOString() } : t));
		}
		
		// Toast or visual update
		if (selectedTask?.id === task.id) {
			setSelectedTask(prev => prev ? { ...prev, isCompleted: true, completedOn: new Date().toISOString() } : null);
		}
	}

	// Create a new task (Manager / HR view)
	function handleCreateTask(e: React.FormEvent) {
		e.preventDefault();
		if (!newTaskTitle.trim()) return;

		const createdTask: OnboardingTaskItem = {
			id: `MOCK_TASK_${Date.now()}`,
			title: newTaskTitle,
			description: newTaskDesc,
			phase: newTaskPhase,
			priority: newTaskPriority,
			dueDate: newTaskDueDate || new Date(Date.now() + 86400000 * 7).toISOString(),
			assignee: newTaskAssignee,
			isCompleted: false
		};

		setLocalTasks(prev => [createdTask, ...prev]);
		setIsAddTaskOpen(false);
		setNewTaskTitle("");
		setNewTaskDesc("");
		setNewTaskDueDate("");
	}

	// Create a relocation ticket
	function handleCreateTicket(e: React.FormEvent) {
		e.preventDefault();
		if (!newTicketSubject.trim()) return;

		const ticket = {
			id: `MOCK_TKT_${Date.now()}`,
			subject: newTicketSubject,
			category: newTicketCategory,
			status: "Open",
			createdOn: new Date().toISOString()
		};

		setLocalTickets(prev => [ticket, ...prev]);
		setIsAddTicketOpen(false);
		setNewTicketSubject("");
	}

	// Simulated document uploader
	function simulateUpload(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;

		setIsUploading(true);
		setUploadProgress(0);
		setUploadSuccess(false);
		setUploadedDocName(file.name);

		const interval = setInterval(() => {
			setUploadProgress(prev => {
				if (prev >= 100) {
					clearInterval(interval);
					setIsUploading(false);
					setUploadSuccess(true);
					return 100;
				}
				return prev + 10;
			});
		}, 120);
	}

	// Simulated course player completion
	async function handleCompleteCourse() {
		if (!currentCourse) return;
		setCourseCompleting(true);

		await updateTrainingProgress({
			variables: {
				request: {
					requestParam: {
						userId: DEMO_USER_ID,
						trainingModuleId: currentCourse.id,
						progressPercentage: 100,
						isCompleted: true
					}
				}
			}
		});

		refetchTraining();
		setCourseCompleting(false);
		setIsCourseOpen(false);
		setCurrentCourse(null);
	}

	// Final Handoff Complete Onboarding
	async function handleFinishOnboarding() {
		await completeOnboarding({
			variables: {
				request: {
					requestParam: {
						userId: DEMO_USER_ID,
					},
				},
			},
		});
		refetch();
	}

	// Add comments in-memory
	function handleAddComment() {
		if (!selectedTask || !newCommentText.trim()) return;

		const comment = {
			sender: activeRole === "Employee" ? onboardingData?.fullName || "Alex New Joiner" : `${activeRole} Support`,
			senderRole: activeRole,
			text: newCommentText,
			date: new Date().toLocaleString()
		};

		setTaskComments(prev => ({
			...prev,
			[selectedTask.id]: [...(prev[selectedTask.id] || []), comment]
		}));
		setNewCommentText("");
	}

	// Filters execution
	const filteredTasks = useMemo(() => {
		return localTasks.filter(task => {
			const matchesPhase = activePhaseTab === "All" || task.phase === activePhaseTab;
			const matchesSearch = task.title.toLowerCase().includes(taskSearch.toLowerCase()) || 
								  (task.description && task.description.toLowerCase().includes(taskSearch.toLowerCase()));
			
			const matchesStatus = statusFilter === "All" || 
								  (statusFilter === "Completed" && task.isCompleted) ||
								  (statusFilter === "Pending" && !task.isCompleted);
			
			const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;
			const matchesAssignee = assigneeFilter === "All" || task.assignee.toLowerCase() === assigneeFilter.toLowerCase();

			return matchesPhase && matchesSearch && matchesStatus && matchesPriority && matchesAssignee;
		});
	}, [localTasks, activePhaseTab, taskSearch, statusFilter, priorityFilter, assigneeFilter]);

	// Completion calculations
	const completedCount = useMemo(() => localTasks.filter(t => t.isCompleted).length, [localTasks]);
	const pendingCount = useMemo(() => localTasks.filter(t => !t.isCompleted).length, [localTasks]);
	
	// Phase status helper
	const getPhaseStatus = (phase: TaskPhase) => {
		const phaseTasks = localTasks.filter(t => t.phase === phase);
		if (phaseTasks.length === 0) return "Not Started";
		const completed = phaseTasks.filter(t => t.isCompleted).length;
		if (completed === phaseTasks.length) return "Completed";
		if (completed > 0) return "In Progress";
		return "Not Started";
	};

	// Milestones list configuration
	const milestones = [
		{ name: "Pre-Joining Checklist", date: "June 20, 2026", status: "Completed", owner: "HR", notes: "Forms & contracts signed." },
		{ name: "Day 1 Office Induction", date: "June 24, 2026", status: "Completed", owner: "Buddy", notes: "Laptops & workspace handover." },
		{ name: "First Week IT Setup", date: "July 01, 2026", status: "Due Soon", owner: "IT Team", notes: "VPC & security permissions check." },
		{ name: "First Month Check-In", date: "July 24, 2026", status: "Upcoming", owner: "Manager", notes: "Performance review expectations." },
		{ name: "Second Month Milestones Review", date: "August 24, 2026", status: "Upcoming", owner: "Manager", notes: "Goals check-in." },
		{ name: "Third Month Onboarding Evaluation", date: "September 24, 2026", status: "Upcoming", owner: "HR", notes: "Probation closure & sign-off." },
		{ name: "Onboarding Completion Celebration", date: "September 30, 2026", status: "Upcoming", owner: "HR", notes: "Awarding certificate." },
	];

	if (loading) {
		return (
			<div className="flex h-screen flex-col items-center justify-center bg-background text-foreground gap-3">
				<Loader2 className="h-10 w-10 animate-spin text-teal-600" />
				<span className="text-sm font-semibold tracking-wide text-muted-foreground">Loading onboarding dashboard...</span>
			</div>
		);
	}

	if (!onboardingData) {
		return (
			<div className="flex h-screen flex-col items-center justify-center p-6 bg-background text-foreground text-center">
				<AlertCircle className="h-14 w-14 text-destructive mb-3 animate-pulse" />
				<h1 className="text-xl font-bold">Failed to load onboarding info</h1>
				<p className="text-sm text-muted-foreground mt-1 max-w-sm">There was a problem pulling your onboarding configuration. Please check the backend connectivity.</p>
				<button onClick={() => refetch()} className="mt-6 rounded-xl bg-teal-600 hover:bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition-all shadow-md">Retry Handshake</button>
			</div>
		);
	}

	const isCompleted = onboardingData.status === "Completed" || onboardingData.progressPercentage === 100;
	const intros = onboardingData.teamIntroductions || [];
	const currentIntro = intros[currentIntroIndex];

	return (
		<main className="mx-auto max-w-6xl px-4 py-8 bg-background text-foreground flex flex-col min-h-screen">
			{/* Top Header Card */}
			<header className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-6 border border-border/50 shadow-soft gap-4">
				<div className="flex items-center gap-4">
					<img 
						src={onboardingData.profilePicture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256"} 
						alt="Profile" 
						className="h-14 w-14 rounded-full border-2 border-teal-500 object-cover"
					/>
					<div>
						<h1 className="text-2xl font-black bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
							<Sparkles className="h-6 w-6 text-teal-600 animate-pulse" />
							{onboardingData.fullName}
						</h1>
						<p className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5 mt-0.5">
							<Briefcase className="h-3.5 w-3.5" /> {onboardingData.designation} &bull; {onboardingData.department}
						</p>
					</div>
				</div>

				<div className="flex items-center gap-3">
					<span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Session Role:</span>
					<select
						value={activeRole}
						onChange={(e) => setActiveRole(e.target.value as AppRole)}
						className="rounded-xl border border-input bg-card/80 px-3.5 py-2 text-xs text-foreground font-bold shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
					>
						{ROLES.map((r) => (
							<option key={r} value={r}>{r} View</option>
						))}
					</select>
				</div>
			</header>

			{/* Main Workspace */}
			{isCompleted ? (
				<section className="flex-grow flex flex-col items-center justify-center py-12">
					<div className="rounded-3xl border border-teal-500/20 bg-gradient-to-b from-teal-500/5 to-transparent p-10 text-center shadow-lg max-w-2xl w-full animate-fade-in relative overflow-hidden">
						{/* Simulated Confetti particles */}
						<div className="absolute inset-0 pointer-events-none opacity-40">
							<div className="absolute top-10 left-10 w-2 h-2 bg-orange-500 rounded-full animate-ping"></div>
							<div className="absolute top-20 right-20 w-3 h-3 bg-teal-500 rounded-full animate-bounce"></div>
							<div className="absolute bottom-10 left-32 w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
							<div className="absolute top-32 left-1/2 w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>
						</div>

						<Award className="mx-auto h-20 w-20 text-teal-500 mb-4 animate-bounce" />
						<h2 className="text-3xl font-black text-foreground tracking-tight">Congratulations, Onboarding Complete!</h2>
						<p className="mt-3 text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
							You have completed all milestones, modules, and checklists for your first 90 days. You are now fully handed off to your team.
						</p>

						{/* Interactive SVG Certificate of Completion */}
						<div className="mt-8 border border-border/80 rounded-2xl p-6 bg-card text-left max-w-md mx-auto shadow-soft relative select-none">
							<div className="absolute top-4 right-4 text-teal-600/30 font-black text-4xl italic">100%</div>
							<div className="flex items-center gap-2 text-teal-600 font-extrabold text-xs uppercase tracking-widest mb-3">
								<CheckCircle className="h-4 w-4" /> Certificate of Accomplishment
							</div>
							<h3 className="font-bold text-foreground text-lg">{onboardingData.fullName}</h3>
							<p className="text-xs text-muted-foreground mt-1">Successfully completed the 90-day HRMS structured onboarding path for <strong>{onboardingData.designation}</strong>.</p>
							<div className="border-t border-border/60 mt-4 pt-3 flex items-center justify-between text-[10px] text-muted-foreground">
								<span>Buddy: {onboardingData.buddyName}</span>
								<span>Manager: {onboardingData.managerName}</span>
							</div>
						</div>

						<div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
							<button
								onClick={() => window.print()}
								className="flex items-center justify-center gap-1.5 rounded-xl border border-input bg-card hover:bg-muted px-6 py-3 text-xs font-semibold text-foreground transition-all shadow-sm"
							>
								<Printer className="h-4 w-4" /> Print Certificate
							</button>
							<button
								onClick={() => {
									// For demo resets status to InProgress
									refetch();
								}}
								className="rounded-xl bg-teal-600 hover:bg-teal-700 px-6 py-3 text-xs font-bold text-white transition-all shadow-md"
							>
								Go To Employee Dashboard
							</button>
						</div>
					</div>
				</section>
			) : (
				<div className="flex flex-col lg:flex-row gap-6 items-start flex-grow">
					{/* Navigation tabs Panel */}
					<nav className="w-full lg:w-56 flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 gap-1.5 border-b lg:border-b-0 lg:border-r border-border/60 flex-shrink-0">
						{([
							{ key: "overview", label: "Dashboard", icon: Home },
							{ key: "tasks", label: "Checklists", icon: CheckSquare },
							{ key: "welcome", label: "Welcome Board", icon: Compass },
							{ key: "training", label: "Training Hub", icon: GraduationCap },
							{ key: "relocation", label: "Relocation & Travel", icon: Plane },
							{ key: "team", label: "Meet the Team", icon: Users }
						] as const).map(tab => {
							const Icon = tab.icon;
							return (
								<button
									key={tab.key}
									onClick={() => setActiveTab(tab.key)}
									className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-bold transition-all border-b-2 lg:border-b-0 lg:border-l-2 text-left whitespace-nowrap ${
										activeTab === tab.key
											? "border-orange-500 text-orange-600 bg-orange-500/5 font-semibold"
											: "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
									}`}
								>
									<Icon className="h-4 w-4" /> {tab.label}
								</button>
							);
						})}
					</nav>

					{/* Active tab content container */}
					<div className="flex-grow w-full space-y-6">
						{/* Tab 1: Overview Dashboard */}
						{activeTab === "overview" && (
							<div className="space-y-6 animate-fade-in">
								{/* Employee Summary Card */}
								<div className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft flex flex-col md:flex-row">
									{/* Profile Accent Panel */}
									<div className="md:w-1/3 bg-gradient-to-br from-teal-500/10 to-orange-500/5 p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-border/60 text-center">
										<img 
											src={onboardingData.profilePicture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256"} 
											alt={onboardingData.fullName} 
											className="h-20 w-20 rounded-full border-4 border-white shadow-md object-cover mb-3"
										/>
										<h3 className="text-base font-bold text-foreground">{onboardingData.fullName}</h3>
										<p className="text-xs text-muted-foreground mt-0.5">{onboardingData.designation}</p>
										<span className="mt-2.5 rounded-full bg-teal-500/10 text-teal-600 px-3 py-1 text-[10px] font-black uppercase tracking-wider">
											{onboardingData.status === "Completed" ? "Active" : "Onboarding"}
										</span>
									</div>

									{/* Information Fields Grid */}
									<div className="flex-grow p-6 flex flex-col justify-center">
										<h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Employee Information Details</h4>
										<div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-4 text-xs">
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Employee ID</span>
												<span className="font-bold text-foreground">{onboardingData.userId}</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Department</span>
												<span className="font-bold text-foreground">{onboardingData.department}</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Reporting Manager</span>
												<span className="font-bold text-foreground flex items-center gap-1"><Star className="h-3.5 w-3.5 text-orange-500 fill-orange-500" /> {onboardingData.managerName}</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Assigned Buddy</span>
												<span className="font-bold text-foreground flex items-center gap-1"><HeartIcon className="h-3.5 w-3.5 text-red-500" /> {onboardingData.buddyName}</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Joining Date</span>
												<span className="font-bold text-foreground">{new Date(onboardingData.joiningDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Work Location</span>
												<span className="font-bold text-foreground flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-teal-600" /> New York Office</span>
											</div>
											<div>
												<span className="text-[10px] text-muted-foreground uppercase font-semibold tracking-wider block">Employment Type</span>
												<span className="font-bold text-foreground">Full-Time Regular</span>
											</div>
										</div>
									</div>
								</div>

								{/* Overall Progress Section */}
								<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft flex flex-col justify-between">
										<div>
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Completion rate</span>
											<h3 className="text-3xl font-black text-teal-600 tracking-tight mt-1">{onboardingData.progressPercentage}%</h3>
											<p className="text-xs text-muted-foreground mt-1">Structured 90-day progress track</p>
										</div>
										<div className="h-2 w-full rounded-full bg-muted overflow-hidden mt-4">
											<div 
												className="h-full bg-gradient-to-r from-teal-500 to-orange-500 transition-all duration-500"
												style={{ width: `${onboardingData.progressPercentage}%` }}
											></div>
										</div>
									</div>

									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft flex items-center justify-between">
										<div>
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Tasks Completed</span>
											<h3 className="text-2xl font-black text-foreground tracking-tight mt-1">{completedCount}</h3>
											<span className="text-xs text-muted-foreground font-semibold">{pendingCount} Tasks pending</span>
										</div>
										<div className="h-12 w-12 rounded-full border-4 border-teal-500/20 border-t-teal-600 flex items-center justify-center text-xs font-black text-teal-600">
											{completedCount}/{localTasks.length}
										</div>
									</div>

									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
										<span className="text-[10px] uppercase font-bold text-muted-foreground block">Onboarding Duration</span>
										<h3 className="text-2xl font-black text-foreground tracking-tight mt-1">90 Days</h3>
										<p className="text-xs text-muted-foreground mt-1">Next Review in: <strong className="text-foreground">7 days</strong></p>
										<div className="mt-3 flex items-center gap-1.5 text-xs text-orange-600 font-semibold bg-orange-500/10 rounded-lg p-2 border border-orange-500/20">
											<Info className="h-4 w-4" /> Laptops & access credentials active.
										</div>
									</div>
								</div>

								{/* Checkins feedback list */}
								<div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
									<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Check-ins & Feedback Reviews</h2>
									<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
										<div className="rounded-xl border border-border bg-muted/20 p-4">
											<div className="flex items-center justify-between mb-2">
												<strong className="text-xs font-bold text-foreground">Buddy Check-in</strong>
												<span className="rounded bg-teal-500/10 text-teal-600 px-1.5 py-0.5 text-[10px] font-bold">Completed</span>
											</div>
											<span className="text-[10px] text-muted-foreground block">June 25, 2026</span>
											<p className="text-xs text-muted-foreground leading-relaxed mt-1.5 italic">"Alex settled in well. Got development build running, database setup complete."</p>
										</div>
										<div className="rounded-xl border border-border bg-muted/20 p-4">
											<div className="flex items-center justify-between mb-2">
												<strong className="text-xs font-bold text-foreground">Manager Check-in</strong>
												<span className="rounded bg-teal-500/10 text-teal-600 px-1.5 py-0.5 text-[10px] font-bold">Completed</span>
											</div>
											<span className="text-[10px] text-muted-foreground block">June 26, 2026</span>
											<p className="text-xs text-muted-foreground leading-relaxed mt-1.5 italic">"High productivity. Completed pre-joining tasks ahead of schedule."</p>
										</div>
										<div className="rounded-xl border border-border bg-muted/20 p-4">
											<div className="flex items-center justify-between mb-2">
												<strong className="text-xs font-bold text-foreground">HR Check-in</strong>
												<span className="rounded bg-amber-500/10 text-amber-600 px-1.5 py-0.5 text-[10px] font-bold">Scheduled</span>
											</div>
											<span className="text-[10px] text-muted-foreground block">July 10, 2026</span>
											<p className="text-xs text-muted-foreground leading-relaxed mt-1.5 italic">Feedback summary will be compiled post week-2 meeting.</p>
										</div>
									</div>
								</div>

								{/* Timeline Milestones */}
								<div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
									<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Structured Onboarding Milestones</h2>
									<div className="relative border-l border-border pl-6 space-y-6">
										{milestones.map((m, idx) => (
											<div key={idx} className="relative">
												{/* Node */}
												<span className={`absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${
													m.status === "Completed" ? "bg-teal-600 border-teal-500" :
													m.status === "Due Soon" ? "bg-orange-500 border-orange-400" : "bg-card border-border"
												}`}>
													{m.status === "Completed" && <Check className="h-2 w-2 text-white" />}
												</span>
												<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
													<div>
														<h4 className="text-xs font-bold text-foreground">{m.name}</h4>
														<p className="text-xs text-muted-foreground mt-0.5">{m.notes}</p>
													</div>
													<div className="text-right sm:text-right flex items-center sm:flex-col gap-2 sm:gap-0 mt-1 sm:mt-0">
														<span className="text-[10px] font-bold text-foreground">{m.date}</span>
														<span className={`text-[10px] uppercase font-bold ${
															m.status === "Completed" ? "text-teal-600" :
															m.status === "Due Soon" ? "text-orange-600 animate-pulse" : "text-muted-foreground"
														}`}>{m.status}</span>
													</div>
												</div>
											</div>
										))}
									</div>
								</div>
							</div>
						)}

						{/* Tab 2: Tasks & Checklists */}
						{activeTab === "tasks" && (
							<div className="space-y-6 animate-fade-in">
								{/* Phased Timeline switcher */}
								<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
									<h3 className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-3.5">Onboarding Journey Timeline</h3>
									<div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
										{([
											{ key: "All", label: "All Phases" },
											{ key: "PreJoining", label: "Pre-Join" },
											{ key: "Day1", label: "Day 1" },
											{ key: "Week1", label: "Week 1" },
											{ key: "Week2", label: "Week 2" },
											{ key: "Month1", label: "Month 1" }
										] as const).map(phase => {
											const status = phase.key === "All" ? "Completed" : getPhaseStatus(phase.key);
											return (
												<button
													key={phase.key}
													onClick={() => setActivePhaseTab(phase.key)}
													className={`rounded-xl border p-3 text-center transition-all ${
														activePhaseTab === phase.key
															? "border-orange-500 bg-orange-500/5"
															: "border-border bg-muted/10 hover:bg-muted/40"
													}`}
												>
													<span className="text-[10px] block font-bold text-foreground truncate">{phase.label}</span>
													{phase.key !== "All" && (
														<span className={`text-[9px] uppercase font-black tracking-wide block mt-1 ${
															status === "Completed" ? "text-teal-600" :
															status === "In Progress" ? "text-amber-600" : "text-muted-foreground"
														}`}>
															{status}
														</span>
													)}
												</button>
											);
										})}
										{/* Lock milestones */}
										<div className="rounded-xl border border-border/40 bg-muted/5 opacity-50 p-3 text-center select-none">
											<span className="text-[10px] block font-bold text-muted-foreground">Month 2</span>
											<span className="text-[9px] uppercase font-black text-muted-foreground block mt-1">Locked</span>
										</div>
										<div className="rounded-xl border border-border/40 bg-muted/5 opacity-50 p-3 text-center select-none">
											<span className="text-[10px] block font-bold text-muted-foreground">Month 3</span>
											<span className="text-[9px] uppercase font-black text-muted-foreground block mt-1">Locked</span>
										</div>
									</div>
								</div>

								{/* Control Panel / Filter bar */}
								<div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card border border-border p-4 rounded-2xl shadow-soft">
									{/* Search bar */}
									<div className="w-full md:w-72 relative">
										<Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" />
										<input 
											type="text" 
											value={taskSearch}
											onChange={e => setTaskSearch(e.target.value)}
											placeholder="Search onboarding tasks..."
											className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
										/>
									</div>

									{/* Filters list */}
									<div className="w-full md:w-auto flex flex-wrap gap-2 items-center justify-end text-xs">
										<div className="flex items-center gap-1 bg-muted/20 border border-border rounded-xl px-2.5 py-1.5">
											<Filter className="h-3.5 w-3.5 text-muted-foreground" />
											<span className="text-[10px] font-bold text-muted-foreground">Filters:</span>
										</div>
										
										{/* Status filter */}
										<select 
											value={statusFilter}
											onChange={e => setStatusFilter(e.target.value)}
											className="rounded-xl border border-input bg-card px-2.5 py-1.5 text-[10px] font-bold focus:outline-none"
										>
											<option value="All">All Statuses</option>
											<option value="Completed">Completed</option>
											<option value="Pending">Pending</option>
										</select>

										{/* Priority filter */}
										<select 
											value={priorityFilter}
											onChange={e => setPriorityFilter(e.target.value)}
											className="rounded-xl border border-input bg-card px-2.5 py-1.5 text-[10px] font-bold focus:outline-none"
										>
											<option value="All">All Priorities</option>
											<option value="High">High</option>
											<option value="Medium">Medium</option>
											<option value="Low">Low</option>
										</select>

										{/* Manager Add Task Trigger */}
										{(activeRole === "Manager" || activeRole === "HR") && (
											<button
												onClick={() => setIsAddTaskOpen(true)}
												className="flex items-center gap-1 rounded-xl bg-teal-600 hover:bg-teal-700 px-3.5 py-1.5 text-[10px] font-black text-white transition-all shadow-sm"
											>
												<Plus className="h-3.5 w-3.5" /> Create Task
											</button>
										)}
									</div>
								</div>

								{/* Task List Grid */}
								<div className="space-y-3">
									{filteredTasks.length === 0 ? (
										<div className="text-center py-10 bg-card border border-border rounded-2xl">
											<CheckCircle className="mx-auto h-10 w-10 text-muted-foreground mb-2" />
											<h4 className="text-sm font-semibold text-foreground">No Onboarding Tasks Found</h4>
											<p className="text-xs text-muted-foreground mt-1">Adjust your filter options or search queries.</p>
										</div>
									) : (
										filteredTasks.map(task => (
											<div
												key={task.id}
												className={`flex items-start gap-4 rounded-2xl border p-5 transition-all text-left bg-card hover:shadow-soft ${
													task.isCompleted ? "border-teal-500/20 bg-teal-500/5" : "border-border"
												}`}
											>
												{/* Complete click checkbox */}
												<button 
													disabled={task.isCompleted || taskCompleting}
													onClick={() => handleToggleTask(task)}
													className="mt-0.5 flex-shrink-0 focus:outline-none"
												>
													{task.isCompleted ? (
														<CheckCircle className="h-5 w-5 text-teal-600 fill-teal-600/10 cursor-not-allowed" />
													) : (
														<Square className="h-5 w-5 text-muted-foreground hover:text-orange-500 transition-colors" />
													)}
												</button>

												<div className="flex-grow">
													<div className="flex items-center flex-wrap gap-2">
														<h4 
															onClick={() => setSelectedTask(task)}
															className={`text-sm font-bold text-foreground cursor-pointer hover:text-teal-600 transition-colors ${
																task.isCompleted ? "line-through text-muted-foreground" : ""
															}`}
														>
															{task.title}
														</h4>
														<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
															task.priority === "High" ? "bg-red-500/10 text-red-600" :
															task.priority === "Medium" ? "bg-amber-500/10 text-amber-600" : "bg-blue-500/10 text-blue-600"
														}`}>{task.priority}</span>
														<span className="rounded-full bg-muted/40 px-2 py-0.5 text-[9px] font-bold text-muted-foreground uppercase">{task.phase}</span>
													</div>
													
													<p className="mt-1 text-xs text-muted-foreground leading-relaxed max-w-2xl">{task.description}</p>
													
													<div className="mt-4 flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/40 pt-3">
														<span className="flex items-center gap-1 font-semibold">
															<Clock className="h-3 w-3" /> Due: {new Date(task.dueDate!).toLocaleDateString()}
														</span>
														<span>Assignee: <strong className="text-foreground">{task.assignee}</strong></span>
													</div>
												</div>

												{/* Right actions */}
												<div className="flex flex-col gap-1 items-end self-center">
													<button
														onClick={() => setSelectedTask(task)}
														className="text-xs font-bold text-orange-600 hover:text-orange-700 bg-orange-500/5 hover:bg-orange-500/10 px-2.5 py-1.5 rounded-xl border border-orange-500/10"
													>
														Details
													</button>
												</div>
											</div>
										))
									)}
								</div>
							</div>
						)}

						{/* Tab 3: Welcome Board */}
						{activeTab === "welcome" && (
							<div className="space-y-6 animate-fade-in">
								{/* Video Welcome Message (Prominent at top) */}
								{onboardingData.welcomeMessages?.some(m => m.videoUrl) && (
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft overflow-hidden">
										<h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider mb-4 flex items-center gap-1">
											<Play className="h-4 w-4 fill-muted-foreground" /> Video Welcome Message
										</h3>
										<div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
											<div className="space-y-3">
												<div className="flex items-center gap-3">
													<img src={AVATARS.CEO} className="h-10 w-10 rounded-full object-cover" />
													<div>
														<h4 className="font-bold text-foreground text-sm">Welcome from our CEO</h4>
														<p className="text-xs text-muted-foreground">John Doe &bull; Founder & CEO</p>
													</div>
												</div>
												<p className="text-xs text-muted-foreground leading-relaxed">
													Watch a short message from our Chief Executive Officer sharing our values, culture, and our excitement to have you build the future of people operations with us.
												</p>
												<button
													onClick={() => setPlayingVideo(playingVideo ? null : "https://www.w3schools.com/html/mov_bbb.mp4")}
													className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition-all shadow"
												>
													<Play className="h-3.5 w-3.5 fill-white" /> {playingVideo ? "Close Video" : "Start Video Message"}
												</button>
											</div>

											{/* Video cover */}
											<div className="rounded-xl overflow-hidden border border-border aspect-video bg-black flex items-center justify-center relative shadow-inner bg-black">
												{playingVideo ? (
													<video src={playingVideo} controls autoPlay className="w-full h-full object-cover" />
												) : (
													<div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-teal-500/20 to-orange-500/20 text-white cursor-pointer group" onClick={() => setPlayingVideo("https://www.w3schools.com/html/mov_bbb.mp4")}>
														<div className="h-12 w-12 rounded-full bg-orange-500 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
															<Play className="h-5 w-5 fill-white text-white translate-x-px" />
														</div>
														<span className="text-[10px] font-black uppercase tracking-wider mt-3.5 bg-black/40 px-2.5 py-1 rounded-full backdrop-blur-sm">Duration: 1:32 Min</span>
													</div>
												)}
											</div>
										</div>
									</div>
								)}

								{/* Welcome Messages Grid */}
								<div>
									<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Welcome Messages Feed</h2>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										{onboardingData.welcomeMessages?.map((msg, i) => {
											// Map Unsplash avatars based on role/sender
											const avatar = msg.senderRole.toLowerCase().includes("ceo") ? AVATARS.CEO :
														   msg.senderRole.toLowerCase().includes("hr") ? AVATARS.HR :
														   msg.senderRole.toLowerCase().includes("manager") ? AVATARS.Manager : AVATARS.Buddy;
											return (
												<div key={i} className="rounded-2xl border border-border bg-card p-5 shadow-soft flex flex-col justify-between hover:shadow-soft transition-shadow">
													<div>
														<div className="flex items-center gap-3 mb-4">
															<img src={avatar} className="h-10 w-10 rounded-full border object-cover" />
															<div>
																<h4 className="font-bold text-foreground text-sm">{msg.senderName}</h4>
																<p className="text-[10px] text-muted-foreground font-semibold">{msg.senderRole}</p>
															</div>
														</div>
														<p className="text-xs text-foreground/80 leading-relaxed italic">&ldquo;{msg.message}&rdquo;</p>
													</div>
													<div className="border-t border-border/40 mt-4 pt-3 flex items-center justify-between text-[9px] text-muted-foreground">
														<span>Posted: {new Date(onboardingData.joiningDate).toLocaleDateString()}</span>
														<span className="text-teal-600 font-extrabold uppercase flex items-center gap-0.5"><Check className="h-3.5 w-3.5" /> Read</span>
													</div>
												</div>
											);
										})}
									</div>
								</div>
							</div>
						)}

						{/* Tab 4: Training Hub */}
						{activeTab === "training" && (
							<div className="space-y-6 animate-fade-in">
								{/* Stats Panel */}
								<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
									<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
										<span className="text-[10px] uppercase font-bold text-muted-foreground block">Total Courses</span>
										<h3 className="text-2xl font-black text-foreground tracking-tight mt-1">{trainingModules.length}</h3>
									</div>
									<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
										<span className="text-[10px] uppercase font-bold text-muted-foreground block">Completed</span>
										<h3 className="text-2xl font-black text-teal-600 tracking-tight mt-1">
											{trainingModules.filter(m => m.isCompleted).length}
										</h3>
									</div>
									<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
										<span className="text-[10px] uppercase font-bold text-muted-foreground block">Pending</span>
										<h3 className="text-2xl font-black text-orange-600 tracking-tight mt-1">
											{trainingModules.filter(m => !m.isCompleted).length}
										</h3>
									</div>
									<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
										<span className="text-[10px] uppercase font-bold text-muted-foreground block">Credits Earned</span>
										<h3 className="text-2xl font-black text-purple-600 tracking-tight mt-1">
											{trainingModules.filter(m => m.isCompleted).length * 50} pts
										</h3>
									</div>
								</div>

								{/* Course list grid */}
								<div>
									<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">Assigned Training Courses</h2>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										{trainingModules.length === 0 ? (
											<p className="text-center text-xs py-10 bg-card border border-border rounded-2xl w-full col-span-2">No training courses registered. Please complete Phase 5 setup.</p>
										) : (
											trainingModules.map((course) => (
												<div key={course.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft flex flex-col justify-between hover:shadow-soft transition-shadow">
													<div>
														<div className="flex items-center justify-between mb-3">
															<span className="rounded-full bg-purple-500/10 text-purple-600 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">{course.category}</span>
															<span className="text-[10px] text-muted-foreground font-bold flex items-center gap-1"><Clock className="h-3 w-3" /> 45 Mins</span>
														</div>
														<h4 className="font-bold text-foreground text-sm">{course.courseName}</h4>
														<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
															Complete this compliance course to get fully familiar with workflow systems and unlock credentials.
														</p>
													</div>

													<div className="border-t border-border/40 mt-5 pt-4">
														<div className="flex items-center justify-between text-[10px] text-muted-foreground mb-2">
															<span>Progress</span>
															<span className="font-bold text-foreground">{course.progressPercentage}%</span>
														</div>
														<div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
															<div 
																className="h-full bg-purple-600" 
																style={{ width: `${course.progressPercentage}%` }}
															></div>
														</div>
														
														<div className="mt-4 flex items-center justify-between">
															<span className="text-[9px] text-muted-foreground font-bold flex items-center gap-0.5"><Award className="h-3.5 w-3.5 text-purple-600" /> Certificate available</span>
															{course.isCompleted ? (
																<span className="flex items-center gap-1 text-xs font-bold text-teal-600 bg-teal-500/10 px-2.5 py-1 rounded-xl">
																	<Check className="h-3.5 w-3.5" /> Completed
																</span>
															) : (
																<button
																	onClick={() => {
																		setCurrentCourse(course);
																		setIsCourseOpen(true);
																		setCourseProgress(course.progressPercentage);
																	}}
																	className="rounded-xl bg-purple-600 hover:bg-purple-700 px-4 py-1.5 text-xs font-black text-white transition-all shadow-sm"
																>
																	Start Course
																</button>
															)}
														</div>
													</div>
												</div>
											))
										)}
									</div>
								</div>
							</div>
						)}

						{/* Tab 5: Relocation & Travel */}
						{activeTab === "relocation" && (
							<div className="space-y-6 animate-fade-in">
								{/* Relocation Overview cards */}
								<div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
									<div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
										<span className="text-[9px] uppercase font-bold text-muted-foreground block">Relocation Status</span>
										<span className="text-xs font-bold text-teal-600 block mt-1">In Progress</span>
									</div>
									<div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
										<span className="text-[9px] uppercase font-bold text-muted-foreground block">Visa Status</span>
										<span className="text-xs font-bold text-teal-600 block mt-1">{onboardingData.relocationInfo?.visaStatus || "Issued"}</span>
									</div>
									<div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
										<span className="text-[9px] uppercase font-bold text-muted-foreground block">Housing Status</span>
										<span className="text-xs font-bold text-teal-600 block mt-1">Confirmed</span>
									</div>
									<div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
										<span className="text-[9px] uppercase font-bold text-muted-foreground block">Flight Booking</span>
										<span className="text-xs font-bold text-teal-600 block mt-1">Booked</span>
									</div>
									<div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
										<span className="text-[9px] uppercase font-bold text-muted-foreground block">Allowance</span>
										<span className="text-xs font-bold text-teal-600 block mt-1">${onboardingData.relocationInfo?.allowanceAmount || 5000}</span>
									</div>
								</div>

								{/* Accommodation & Travel Info grid */}
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									{/* Accommodation */}
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft flex flex-col justify-between">
										<div>
											<h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider mb-4 flex items-center gap-1.5">
												<Home className="h-4 w-4 text-teal-600" /> Temporary Accommodation Info
											</h3>
											<div className="space-y-3 text-xs">
												<div>
													<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Residence Name</span>
													<span className="font-semibold text-foreground">{onboardingData.relocationInfo?.accommodationDetails || "Oakwood Executive Apartments"}</span>
												</div>
												<div>
													<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Address</span>
													<span className="font-semibold text-foreground">125 West 31st Street, Midtown, New York, NY 10001</span>
												</div>
												<div className="grid grid-cols-2 gap-2">
													<div>
														<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Check-In Date</span>
														<span className="font-semibold text-foreground">June 20, 2026</span>
													</div>
													<div>
														<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Check-Out Date</span>
														<span className="font-semibold text-foreground">July 20, 2026</span>
													</div>
												</div>
											</div>
										</div>
										<div className="border-t border-border/40 mt-5 pt-3 text-[10px] text-muted-foreground">
											Reception Contact: <strong className="text-foreground">+1 (212) 555-0199</strong>
										</div>
									</div>

									{/* Travel Details */}
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft flex flex-col justify-between">
										<div>
											<h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider mb-4 flex items-center gap-1.5">
												<Plane className="h-4 w-4 text-teal-600" /> Travel & Flight Details
											</h3>
											<div className="space-y-3 text-xs">
												<div>
													<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Flight Booking</span>
													<span className="font-semibold text-foreground">{onboardingData.relocationInfo?.travelDetails || "Delta Air Lines DL102 - Confirmed"}</span>
												</div>
												<div>
													<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Arrival Date & Terminal</span>
													<span className="font-semibold text-foreground">June 20, 2026 (02:15 PM) &bull; JFK Terminal 4</span>
												</div>
												<div>
													<span className="text-[10px] text-muted-foreground uppercase font-black tracking-wide block">Pickup Information</span>
													<span className="font-semibold text-foreground">Driver from 'ExecTrans' holding a company sign board at passenger exit.</span>
												</div>
											</div>
										</div>
										<div className="border-t border-border/40 mt-5 pt-3 text-[10px] text-muted-foreground">
											Emergency Coordinator: <strong className="text-foreground">+1 (212) 555-0188</strong>
										</div>
									</div>
								</div>

								{/* Local Buddy & Support tickets grid */}
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									{/* Local Buddy Info */}
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
										<h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider mb-4">Local Transition Buddy</h3>
										<div className="flex items-center gap-4 mb-4">
											<img src={AVATARS.Buddy} className="h-12 w-12 rounded-full object-cover" />
											<div>
												<h4 className="font-bold text-foreground text-sm">{onboardingData.relocationInfo?.localBuddyName || "Michael Buddy"}</h4>
												<p className="text-xs text-muted-foreground">Designation Coordinator &bull; People Ops</p>
											</div>
										</div>
										<p className="text-xs text-muted-foreground leading-relaxed">
											Michael is your assigned local buddy. Feel free to reach out to ask any questions about local transport, housing, or neighborhood highlights!
										</p>
										
										<div className="border-t border-border/40 mt-4 pt-4 flex gap-3 text-xs">
											<a href={`mailto:${onboardingData.relocationInfo?.localBuddyContact || "buddy@company.com"}`} className="flex items-center gap-1 text-teal-600 hover:text-teal-700 bg-teal-500/5 px-3 py-2 rounded-xl border border-teal-500/10 font-bold">
												<Mail className="h-4 w-4" /> Email Buddy
											</a>
											<button className="flex items-center gap-1 text-orange-600 hover:text-orange-700 bg-orange-500/5 px-3 py-2 rounded-xl border border-orange-500/10 font-bold">
												<Phone className="h-4 w-4" /> Call Buddy
											</button>
										</div>
									</div>

									{/* Relocation Tickets logs */}
									<div className="rounded-2xl border border-border bg-card p-6 shadow-soft flex flex-col justify-between">
										<div>
											<div className="flex items-center justify-between mb-4">
												<h3 className="text-sm font-bold uppercase text-muted-foreground tracking-wider">Support Query Tickets</h3>
												<button
													onClick={() => setIsAddTicketOpen(true)}
													className="flex items-center gap-1 rounded-xl bg-orange-500 hover:bg-orange-600 px-2.5 py-1 text-[10px] font-black text-white transition-all shadow-sm"
												>
													<Plus className="h-3.5 w-3.5" /> Raise Ticket
												</button>
											</div>
											
											<div className="space-y-2 max-h-48 overflow-y-auto pr-1">
												{localTickets.length === 0 ? (
													<p className="text-center text-xs py-6 text-muted-foreground">No queries logged.</p>
												) : (
													localTickets.map(t => (
														<div key={t.id} className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3.5 py-2.5 text-xs">
															<div>
																<span className="font-bold text-foreground block">{t.subject}</span>
																<span className="text-[9px] text-muted-foreground block mt-0.5">Category: {t.category} &bull; ID: {t.id}</span>
															</div>
															<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
																t.status === "Resolved" ? "bg-teal-500/10 text-teal-600" : "bg-amber-500/10 text-amber-600"
															}`}>{t.status}</span>
														</div>
													))
												)}
											</div>
										</div>
									</div>
								</div>
							</div>
						)}

						{/* Tab 6: Meet the Team */}
						{activeTab === "team" && (
							<div className="space-y-6 animate-fade-in">
								{/* Team connectivity tracker */}
								<div className="rounded-2xl border border-border bg-card p-5 shadow-soft flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
									<div>
										<h3 className="text-sm font-bold text-foreground">Meet Your Team Roster</h3>
										<p className="text-xs text-muted-foreground mt-0.5">Connect with team members to unlock points and settle into your squad.</p>
									</div>

									{/* Progress bar tracker */}
									<div className="w-full sm:w-60">
										<div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
											<span>Connected Rate</span>
											<span className="font-bold text-foreground">
												{Math.round((Object.values(teamInteractions).filter(t => t.connected).length / intros.length) * 100 || 0)}%
											</span>
										</div>
										<div className="h-2 w-full rounded-full bg-muted overflow-hidden">
											<div 
												className="h-full bg-teal-600"
												style={{ width: `${(Object.values(teamInteractions).filter(t => t.connected).length / intros.length) * 100 || 0}%` }}
											></div>
										</div>
									</div>
								</div>

								{/* Team Grid */}
								<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
									{intros.map((member, idx) => {
										// Custom photo based on index
										const avatar = idx === 0 ? AVATARS.Team1 : idx === 1 ? AVATARS.Team2 : idx === 2 ? AVATARS.Team3 : AVATARS.CEO;
										const interact = teamInteractions[member.name] || { welcomed: false, connected: false, viewed: true };
										
										return (
											<div key={idx} className="rounded-2xl border border-border bg-card p-5 shadow-soft flex flex-col justify-between hover:shadow-soft transition-shadow">
												<div>
													<div className="flex items-center gap-3 mb-4">
														<img src={avatar} className="h-10 w-10 rounded-full border object-cover" />
														<div>
															<h4 className="font-bold text-foreground text-sm">{member.name}</h4>
															<p className="text-[10px] text-muted-foreground font-semibold">{member.role}</p>
														</div>
													</div>

													<div className="space-y-2 text-xs">
														<p className="text-foreground/80 leading-relaxed italic">&ldquo;{member.bio}&rdquo;</p>
														<div>
															<span className="text-[9px] uppercase font-black text-muted-foreground block">Key Expertise</span>
															<span className="font-semibold text-foreground text-[10px]">{member.expertise}</span>
														</div>
														<div className="rounded-lg bg-orange-500/5 border border-orange-500/10 p-2.5 mt-2">
															<span className="text-[8px] uppercase font-black text-orange-600 block">Fun Fact</span>
															<p className="text-[10px] text-foreground/90 mt-0.5">{member.funFact}</p>
														</div>
													</div>
												</div>

												{/* Action interactions */}
												<div className="border-t border-border/40 mt-5 pt-3.5 flex gap-2 justify-end">
													<button
														disabled={interact.welcomed}
														onClick={() => setTeamInteractions(prev => ({
															...prev,
															[member.name]: { ...(prev[member.name] || { connected: false, viewed: true }), welcomed: true }
														}))}
														className={`rounded-xl px-3 py-1.5 text-[10px] font-bold border transition-all ${
															interact.welcomed 
																? "bg-teal-500/10 text-teal-600 border-teal-500/20 cursor-not-allowed" 
																: "bg-orange-500/5 hover:bg-orange-500/10 text-orange-600 border-orange-500/10"
														}`}
													>
														{interact.welcomed ? "Welcomed!" : "Say Welcome"}
													</button>
													<button
														disabled={interact.connected}
														onClick={() => setTeamInteractions(prev => ({
															...prev,
															[member.name]: { ...(prev[member.name] || { welcomed: false, viewed: true }), connected: true }
														}))}
														className={`rounded-xl px-3 py-1.5 text-[10px] font-bold border transition-all ${
															interact.connected 
																? "bg-teal-500/10 text-teal-600 border-teal-500/20 cursor-not-allowed" 
																: "bg-teal-600 hover:bg-teal-700 text-white border-transparent"
														}`}
													>
														{interact.connected ? "Connected" : "Connect"}
													</button>
												</div>
											</div>
										);
									})}
								</div>
							</div>
						)}
					</div>
				</div>
			)}

			{/* Slide-over Task Details Drawer */}
			{selectedTask && (
				<div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-sm flex justify-end">
					<div className="w-full max-w-md bg-background h-full shadow-2xl border-l border-border flex flex-col justify-between animate-slide-in">
						{/* Drawer Header */}
						<div>
							<div className="flex items-center justify-between p-4 border-b border-border bg-gradient-to-r from-teal-500/10 to-orange-500/10">
								<div className="flex items-center gap-2">
									<CheckSquare className="h-5 w-5 text-teal-600" />
									<span className="font-black text-foreground text-sm uppercase">Task Details</span>
								</div>
								<button onClick={() => { setSelectedTask(null); setUploadedDocName(null); setUploadSuccess(false); }} className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground">
									<X className="h-4.5 w-4.5" />
								</button>
							</div>

							<div className="p-5 space-y-4">
								<div>
									<div className="flex items-center gap-2">
										<h3 className="font-bold text-foreground text-base leading-snug">{selectedTask.title}</h3>
										<span className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
											selectedTask.priority === "High" ? "bg-red-500/10 text-red-600" :
											selectedTask.priority === "Medium" ? "bg-amber-500/10 text-amber-600" : "bg-blue-500/10 text-blue-600"
										}`}>{selectedTask.priority}</span>
									</div>
									<p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{selectedTask.description}</p>
								</div>

								{/* Details Table */}
								<div className="rounded-xl border border-border/80 p-3.5 bg-muted/10 grid grid-cols-2 gap-3 text-xs">
									<div>
										<span className="text-[9px] text-muted-foreground font-black uppercase block">Phase</span>
										<span className="font-semibold text-foreground">{selectedTask.phase}</span>
									</div>
									<div>
										<span className="text-[9px] text-muted-foreground font-black uppercase block">Assignee</span>
										<span className="font-semibold text-foreground">{selectedTask.assignee}</span>
									</div>
									<div>
										<span className="text-[9px] text-muted-foreground font-black uppercase block">Due Date</span>
										<span className="font-semibold text-foreground">{new Date(selectedTask.dueDate!).toLocaleDateString()}</span>
									</div>
									<div>
										<span className="text-[9px] text-muted-foreground font-black uppercase block">Status</span>
										<span className={`font-bold uppercase ${selectedTask.isCompleted ? "text-teal-600" : "text-amber-600"}`}>
											{selectedTask.isCompleted ? "Completed" : "Pending"}
										</span>
									</div>
								</div>

								{/* Document Upload section */}
								<div className="border-t border-border/50 pt-4">
									<h4 className="text-xs font-bold text-foreground mb-2">Upload Reference / Signed Document</h4>
									
									{isUploading ? (
										<div className="space-y-2 py-2">
											<div className="flex justify-between text-[10px] text-muted-foreground">
												<span>Uploading '{uploadedDocName}'...</span>
												<span>{uploadProgress}%</span>
											</div>
											<div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
												<div className="h-full bg-teal-600 transition-all duration-150" style={{ width: `${uploadProgress}%` }}></div>
											</div>
										</div>
									) : uploadSuccess ? (
										<div className="rounded-xl bg-teal-500/5 border border-teal-500/10 p-3 flex items-center justify-between text-xs text-teal-600 font-semibold">
											<span className="truncate">File '{uploadedDocName}' uploaded successfully.</span>
											<CheckCircle className="h-4 w-4 text-teal-600 flex-shrink-0" />
										</div>
									) : (
										<div className="flex items-center justify-center w-full">
											<label className="flex flex-col items-center justify-center w-full h-24 border border-dashed border-input rounded-xl cursor-pointer hover:bg-muted/30 hover:border-teal-500/30 transition-all">
												<div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
													<FileText className="h-5 w-5 text-muted-foreground mb-1" />
													<p className="text-[10px] text-muted-foreground"><span className="font-bold text-teal-600">Click to upload</span> or drag and drop</p>
													<p className="text-[9px] text-muted-foreground/60">PDF, DOCX, PNG (Max 5MB)</p>
												</div>
												<input type="file" className="hidden" onChange={simulateUpload} />
											</label>
										</div>
									)}
								</div>

								{/* Comments logs */}
								<div className="border-t border-border/50 pt-4">
									<h4 className="text-xs font-bold text-foreground mb-2.5">Task Comments</h4>
									<div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
										{(!taskComments[selectedTask.id] || taskComments[selectedTask.id]?.length === 0) ? (
											<p className="text-[10px] text-muted-foreground italic">No comments posted yet.</p>
										) : (
											taskComments[selectedTask.id]?.map((c, i) => (
												<div key={i} className="bg-muted/30 border border-border/40 rounded-xl p-3 text-xs">
													<div className="flex items-center justify-between font-bold mb-1">
														<span className="text-foreground">{c.sender} <span className="text-[9px] text-muted-foreground font-medium">({c.senderRole})</span></span>
														<span className="text-[9px] text-muted-foreground font-medium">{c.date}</span>
													</div>
													<p className="text-muted-foreground leading-normal">{c.text}</p>
												</div>
											))
										)}
									</div>
								</div>
							</div>
						</div>

						{/* Comments Input Footer */}
						<div className="p-4 border-t border-border bg-card flex gap-2">
							<input 
								type="text" 
								value={newCommentText}
								onChange={e => setNewCommentText(e.target.value)}
								placeholder="Write a comment..."
								className="flex-grow rounded-xl border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary/20 focus:outline-none"
							/>
							<button 
								onClick={handleAddComment}
								className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all shadow-sm"
							>
								Post
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Create Task Modal */}
			{isAddTaskOpen && (
				<div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
					<div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
						<div className="p-4 border-b border-border bg-gradient-to-r from-teal-500/10 to-orange-500/10 flex items-center justify-between">
							<strong className="text-sm font-bold text-foreground">Create Onboarding Task</strong>
							<button onClick={() => setIsAddTaskOpen(false)} className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground">
								<X className="h-4.5 w-4.5" />
							</button>
						</div>

						<form onSubmit={handleCreateTask} className="p-5 space-y-4 text-xs">
							<div>
								<label className="font-bold text-muted-foreground block mb-1">Task Title *</label>
								<input 
									type="text" 
									required
									value={newTaskTitle}
									onChange={e => setNewTaskTitle(e.target.value)}
									placeholder="e.g., Submit Direct Deposit Form"
									className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary/20 focus:outline-none"
								/>
							</div>
							<div>
								<label className="font-bold text-muted-foreground block mb-1">Description</label>
								<textarea 
									rows={2}
									value={newTaskDesc}
									onChange={e => setNewTaskDesc(e.target.value)}
									placeholder="Provide summary of expectations..."
									className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary/20 focus:outline-none"
								/>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className="font-bold text-muted-foreground block mb-1">Phase *</label>
									<select
										value={newTaskPhase}
										onChange={e => setNewTaskPhase(e.target.value as TaskPhase)}
										className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none"
									>
										<option value="PreJoining">Pre-Joining</option>
										<option value="Day1">Day 1</option>
										<option value="Week1">Week 1</option>
										<option value="Week2">Week 2</option>
										<option value="Month1">Month 1</option>
									</select>
								</div>
								<div>
									<label className="font-bold text-muted-foreground block mb-1">Priority *</label>
									<select
										value={newTaskPriority}
										onChange={e => setNewTaskPriority(e.target.value as TaskPriority)}
										className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none"
									>
										<option value="High">High</option>
										<option value="Medium">Medium</option>
										<option value="Low">Low</option>
									</select>
								</div>
							</div>
							<div className="grid grid-cols-2 gap-3">
								<div>
									<label className="font-bold text-muted-foreground block mb-1">Assignee *</label>
									<input 
										type="text" 
										required
										value={newTaskAssignee}
										onChange={e => setNewTaskAssignee(e.target.value)}
										placeholder="e.g., Employee"
										className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary/20 focus:outline-none"
									/>
								</div>
								<div>
									<label className="font-bold text-muted-foreground block mb-1">Due Date</label>
									<input 
										type="date" 
										value={newTaskDueDate}
										onChange={e => setNewTaskDueDate(e.target.value)}
										className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none"
									/>
								</div>
							</div>

							<div className="border-t border-border pt-4 flex justify-end gap-2">
								<button 
									type="button" 
									onClick={() => setIsAddTaskOpen(false)}
									className="rounded-xl border border-input bg-card hover:bg-muted px-4 py-2 font-semibold text-foreground"
								>
									Cancel
								</button>
								<button 
									type="submit"
									className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 font-bold shadow-sm"
								>
									Create Task
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Create Support Ticket Modal */}
			{isAddTicketOpen && (
				<div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
					<div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
						<div className="p-4 border-b border-border bg-gradient-to-r from-teal-500/10 to-orange-500/10 flex items-center justify-between">
							<strong className="text-sm font-bold text-foreground">Raise Support Query Ticket</strong>
							<button onClick={() => setIsAddTicketOpen(false)} className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground">
								<X className="h-4.5 w-4.5" />
							</button>
						</div>

						<form onSubmit={handleCreateTicket} className="p-5 space-y-4 text-xs">
							<div>
								<label className="font-bold text-muted-foreground block mb-1">Query Issue / Subject *</label>
								<input 
									type="text" 
									required
									value={newTicketSubject}
									onChange={e => setNewTicketSubject(e.target.value)}
									placeholder="e.g., Delay in visa approval status"
									className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:ring-2 focus:ring-primary/20 focus:outline-none"
								/>
							</div>
							<div>
								<label className="font-bold text-muted-foreground block mb-1">Category *</label>
								<select
									value={newTicketCategory}
									onChange={e => setNewTicketCategory(e.target.value)}
									className="w-full rounded-xl border border-input bg-background px-3 py-2 text-xs focus:outline-none"
								>
									<option value="Visa">Visa & Paperwork</option>
									<option value="Accommodation">Housing / Accommodation</option>
									<option value="Flight">Travel & Flights</option>
									<option value="Allowance">Relocation Allowance</option>
									<option value="General">General / Others</option>
								</select>
							</div>

							<div className="border-t border-border pt-4 flex justify-end gap-2">
								<button 
									type="button" 
									onClick={() => setIsAddTicketOpen(false)}
									className="rounded-xl border border-input bg-card hover:bg-muted px-4 py-2 font-semibold text-foreground"
								>
									Cancel
								</button>
								<button 
									type="submit"
									className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 font-bold shadow-sm"
								>
									Raise Ticket
								</button>
							</div>
						</form>
					</div>
				</div>
			)}

			{/* Course Player Modal */}
			{isCourseOpen && currentCourse && (
				<div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
					<div className="w-full max-w-2xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-scale-in">
						<div className="p-4 border-b border-border bg-gradient-to-r from-teal-500/10 to-orange-500/10 flex items-center justify-between">
							<div>
								<span className="text-[10px] text-purple-600 font-extrabold uppercase tracking-widest block">Learning Hub</span>
								<h3 className="text-sm font-bold text-foreground">{currentCourse.courseName}</h3>
							</div>
							<button onClick={() => setIsCourseOpen(false)} className="rounded-lg p-1 hover:bg-muted text-muted-foreground hover:text-foreground">
								<X className="h-5 w-5" />
							</button>
						</div>

						<div className="p-6 space-y-6">
							{/* Simulated Video Player */}
							<div className="rounded-2xl border border-border aspect-video bg-black flex items-center justify-center relative shadow-inner overflow-hidden">
								<div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-purple-500/10 to-orange-500/10 text-white">
									<Play className="h-14 w-14 fill-white text-white animate-pulse" />
									<span className="text-xs font-semibold mt-4">Playing Course Material...</span>
								</div>
								<div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-sm p-3 rounded-xl flex items-center justify-between text-xs text-white">
									<span>Progress: {courseProgress}%</span>
									<input 
										type="range" 
										min="0" 
										max="100" 
										value={courseProgress} 
										onChange={e => setCourseProgress(Number(e.target.value))}
										className="w-1/2 accent-purple-600" 
									/>
									<span>15:30 / 45:00 Mins</span>
								</div>
							</div>

							<div className="text-xs text-muted-foreground leading-relaxed space-y-2">
								<h4 className="font-bold text-foreground text-sm">Course Overview</h4>
								<p>
									This training module covers the mandatory corporate induction guidelines, workplace safety rules, compliance frameworks, and people culture standards. Make sure to complete the review questions at the end to get your certification credits (50 pts).
								</p>
							</div>
						</div>

						<div className="p-4 border-t border-border bg-muted/10 flex justify-end gap-2">
							<button 
								onClick={() => setIsCourseOpen(false)}
								className="rounded-xl border border-input bg-card hover:bg-muted px-4 py-2.5 text-xs font-bold text-foreground"
							>
								Close Player
							</button>
							<button 
								onClick={handleCompleteCourse}
								disabled={courseCompleting}
								className="flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 text-xs font-bold shadow-sm"
							>
								{courseCompleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Complete & Exit Course"}
							</button>
						</div>
					</div>
				</div>
			)}
		</main>
	);
}

// Sub components / Icon fallbacks to ensure zero compile issues
function HeartIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			{...props}
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
		</svg>
	);
}
