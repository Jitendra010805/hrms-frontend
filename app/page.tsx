'use client';

import { useState, useEffect, useMemo, Suspense } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import Link from "next/link";
import { useSession } from "../context/SessionContext";
import { GET_ATTENDANCE_LOGS, GET_TEAM_MEMBERS } from "../graphql/query/core";
import { GET_LEAVE_BALANCES } from "../graphql/query/leave";
import { GET_PAYSLIPS } from "../graphql/query/payroll";
import { GET_TRAINING_MODULES, GET_CONTRIBUTIONS } from "../graphql/query/engagement";
import { GET_ANNOUNCEMENTS } from "../graphql/query/announcement";
import { CLOCK_IN, CLOCK_OUT } from "../graphql/mutation/core";
import { 
	Sparkles, Clock, Calendar, PlaneTakeoff, CreditCard, Folder, 
	Receipt, Target, BookOpen, Briefcase, BarChart3, Users, Megaphone,
	ChevronRight, Shield, Award, CheckCircle, ArrowRight, Heart, User,
	MapPin, Play, TrendingUp, DollarSign, Wallet, CheckCircle2, UserCheck
} from "lucide-react";
import { AppRole, LeaveBalanceItem } from "../lib/types/leave";

const DEMO_USER_ID = "DEMO_USER_ID";

function DashboardContent() {
	const { user, activeRole } = useSession();
	const [currentTime, setCurrentTime] = useState("");
	const [activeSeconds, setActiveSeconds] = useState(0);

	// Fetch Queries
	const { data: attendanceData, refetch: refetchAttendance } = useQuery<{
		getAttendanceLogs: { success: boolean; data: { logs: any[] } };
	}>(GET_ATTENDANCE_LOGS, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
		fetchPolicy: "network-only"
	});

	const { data: leaveData } = useQuery<{
		getLeaveBalances: { success: boolean; data: { balances: LeaveBalanceItem[] } };
	}>(GET_LEAVE_BALANCES, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
		fetchPolicy: "network-only"
	});

	const { data: payrollData } = useQuery<{
		getPayslips: { success: boolean; data: { payslips: any[] } };
	}>(GET_PAYSLIPS, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
		fetchPolicy: "network-only"
	});

	const { data: trainingData } = useQuery<{
		getTrainingModules: { success: boolean; data: { modules: any[] } };
	}>(GET_TRAINING_MODULES, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
		fetchPolicy: "network-only"
	});

	const { data: announcementsData } = useQuery<{
		getAnnouncements: { success: boolean; data: { announcements: any[] } };
	}>(GET_ANNOUNCEMENTS, {
		variables: { request: { requestParam: {} } },
		fetchPolicy: "network-only"
	});

	const { data: leaderboardData } = useQuery<{
		getContributions: { success: boolean; data: { leaderboard: any[] } };
	}>(GET_CONTRIBUTIONS, {
		variables: { request: { requestParam: {} } },
		fetchPolicy: "network-only"
	});

	// Mutations
	const [clockInMutation] = useMutation(CLOCK_IN);
	const [clockOutMutation] = useMutation(CLOCK_OUT);

	// Parse Clock In State
	const logs = attendanceData?.getAttendanceLogs?.data?.logs ?? [];
	const todayRecord = useMemo(() => {
		const todayStr = new Date().toISOString().split('T')[0];
		return logs.find(log => {
			if (!log.date) return false;
			return new Date(log.date).toISOString().split('T')[0] === todayStr;
		});
	}, [logs]);

	const isClockedIn = todayRecord && todayRecord.clockInTime && !todayRecord.clockOutTime;

	// Timer effect when clocked in
	useEffect(() => {
		let interval: NodeJS.Timeout;
		if (isClockedIn && todayRecord?.clockInTime) {
			const start = new Date(todayRecord.clockInTime).getTime();
			const updateTimer = () => {
				const diff = Math.floor((Date.now() - start) / 1000);
				setActiveSeconds(diff > 0 ? diff : 0);
			};
			updateTimer();
			interval = setInterval(updateTimer, 1000);
		} else {
			setActiveSeconds(0);
		}
		return () => clearInterval(interval);
	}, [isClockedIn, todayRecord]);

	// Time of day greeting
	useEffect(() => {
		const updateTime = () => {
			const now = new Date();
			setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
		};
		updateTime();
		const interval = setInterval(updateTime, 60000);
		return () => clearInterval(interval);
	}, []);

	const greeting = useMemo(() => {
		const hr = new Date().getHours();
		if (hr < 12) return "Good morning";
		if (hr < 17) return "Good afternoon";
		return "Good evening";
	}, []);

	// Handle Clock Action
	const handleClockAction = async () => {
		try {
			if (isClockedIn) {
				await clockOutMutation({
					variables: {
						request: {
							requestParam: {
								attendanceId: todayRecord.id
							}
						}
					}
				});
			} else {
				await clockInMutation({
					variables: {
						request: {
							requestParam: {
								userId: DEMO_USER_ID,
								method: "Selfie",
								latitude: 40.7128,
								longitude: -74.0060,
								ipAddress: "192.168.1.108",
								selfieUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
							}
						}
					}
				});
			}
			refetchAttendance();
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		}
	};

	// Format active working time
	const formatDuration = (totalSeconds: number) => {
		const hrs = Math.floor(totalSeconds / 3600);
		const mins = Math.floor((totalSeconds % 3600) / 60);
		const secs = totalSeconds % 60;
		return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	};

	// Parse leaves
	const leaveBalances: LeaveBalanceItem[] = leaveData?.getLeaveBalances?.data?.balances ?? [];
	const leaveSummary = useMemo(() => {
		const total = leaveBalances.reduce((sum, b) => sum + b.total, 0);
		const used = leaveBalances.reduce((sum, b) => sum + b.used, 0);
		const pending = leaveBalances.reduce((sum, b) => sum + b.pending, 0);
		const available = leaveBalances.reduce((sum, b) => sum + b.available, 0);
		return { total, used, pending, available, percent: total > 0 ? Math.round((used / total) * 100) : 0 };
	}, [leaveBalances]);

	// Parse payroll
	const payslips = payrollData?.getPayslips?.data?.payslips ?? [];
	const lastPayslip = payslips[0];

	// Parse training
	const trainingList = trainingData?.getTrainingModules?.data?.modules ?? [];
	const completedModules = trainingList.filter(m => m.isCompleted).length;
	const trainingProgress = trainingList.length > 0 
		? Math.round((completedModules / trainingList.length) * 100) 
		: 0;

	// Parse announcements
	const announcementsList = announcementsData?.getAnnouncements?.data?.announcements ?? [];
	const latestAnnouncement = announcementsList[0];

	// Parse leaderboard
	const leaderboardList = leaderboardData?.getContributions?.data?.leaderboard ?? [];
	const myLeaderboard = leaderboardList.find(x => x.userId === DEMO_USER_ID);

	// Quick action buttons based on active simulated role
	const quickActions = {
		Employee: [
			{ name: "Apply Leave", path: "/leave", icon: PlaneTakeoff, color: "bg-teal-600" },
			{ name: "Submit Expense", path: "/expenses", icon: Receipt, color: "bg-orange-500" },
			{ name: "Continue Training", path: "/engagement?tab=learning", icon: BookOpen, color: "bg-indigo-600" },
			{ name: "View Payslip", path: "/payroll", icon: CreditCard, color: "bg-rose-500" }
		],
		Manager: [
			{ name: "Approve Leaves", path: "/leave", icon: PlaneTakeoff, color: "bg-teal-600" },
			{ name: "Review Expenses", path: "/expenses", icon: Receipt, color: "bg-orange-500" },
			{ name: "Team Directory", path: "/team", icon: Users, color: "bg-indigo-600" },
			{ name: "Analytics Dashboard", path: "/analytics", icon: BarChart3, color: "bg-violet-500" }
		],
		HR: [
			{ name: "Publish News", path: "/announcements", icon: Megaphone, color: "bg-teal-600" },
			{ name: "Recruitment Pipeline", path: "/recruitment", icon: Briefcase, color: "bg-orange-500" },
			{ name: "Compliance Documents", path: "/documents", icon: Folder, color: "bg-indigo-600" },
			{ name: "Analytics Dashboard", path: "/analytics", icon: BarChart3, color: "bg-violet-500" }
		],
		Admin: [
			{ name: "Manage Team", path: "/team", icon: Users, color: "bg-teal-600" },
			{ name: "Org Analytics", path: "/analytics", icon: BarChart3, color: "bg-orange-500" },
			{ name: "System Settings", path: "/documents", icon: Folder, color: "bg-indigo-600" },
			{ name: "Post Job Openings", path: "/recruitment", icon: Briefcase, color: "bg-violet-500" }
		]
	};

	const currentActions = quickActions[activeRole] || quickActions.Employee;

	return (
		<div className="space-y-8 max-w-5xl mx-auto animate-fade-in pb-16">
			{/* Top Hero Greeting Banner */}
			<section className="bg-gradient-to-r from-teal-600/10 to-orange-600/10 dark:from-teal-500/5 dark:to-orange-500/5 border border-border/60 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden shadow-soft">
				<div className="flex items-center gap-4">
					<div className="h-16 w-16 rounded-2xl bg-teal-600 text-white font-extrabold flex items-center justify-center text-xl shadow-md border-2 border-white dark:border-zinc-800">
						AJ
					</div>
					<div className="space-y-1">
						<h1 className="text-xl md:text-2xl font-black text-foreground tracking-tight flex items-center gap-2">
							{greeting}, {user?.name ?? "Alex"} 👋
						</h1>
						<p className="text-xs text-muted-foreground font-semibold flex items-center gap-1.5">
							<span>Active • Software Engineer</span>
							<span className="h-1 w-1 bg-border rounded-full"></span>
							<span>Engineering Department</span>
						</p>
					</div>
				</div>

				<div className="text-left md:text-right shrink-0">
					<span className="text-[10px] uppercase tracking-widest font-black text-teal-600 dark:text-teal-400 block">Today&apos;s Clock</span>
					<span className="text-xl font-black text-foreground tabular-nums block">{currentTime}</span>
					<span className="text-[10px] text-muted-foreground font-bold block">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</span>
				</div>
			</section>

			{/* Role Quick Actions Grid */}
			<section className="space-y-3">
				<h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
					<Sparkles className="h-4 w-4 text-teal-600" /> Quick Actions
				</h2>
				<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
					{currentActions.map((act) => {
						const ActIcon = act.icon;
						return (
							<Link
								key={act.name}
								href={act.path}
								className="group rounded-2xl border bg-card p-4 shadow-soft hover:shadow-md transition-all flex items-center gap-3 hover:-translate-y-0.5"
							>
								<div className={`h-10 w-10 rounded-xl ${act.color} text-white flex items-center justify-center shadow-md`}>
									<ActIcon className="h-5 w-5" />
								</div>
								<div>
									<span className="text-xs font-bold text-foreground block group-hover:text-teal-600 transition-colors">{act.name}</span>
									<span className="text-[9px] text-muted-foreground uppercase font-black">Go &rarr;</span>
								</div>
							</Link>
						);
					})}
				</div>
			</section>

			{/* Core Dashboard Widgets */}
			<section className="grid grid-cols-1 md:grid-cols-3 gap-6">
				{/* Attendance Punch widget */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4 flex flex-col justify-between">
					<div className="space-y-1.5">
						<div className="flex justify-between items-center">
							<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
								<Clock className="h-4 w-4 text-teal-600" /> Attendance Snap
							</h3>
							{isClockedIn && (
								<span className="inline-flex h-2.5 w-2.5 rounded-full bg-teal-500 animate-ping"></span>
							)}
						</div>
						<p className="text-xs text-muted-foreground leading-normal">
							{isClockedIn ? "Currently on shift. Keep track of your productive working hours." : "You are currently clocked out. Punch in to begin shift."}
						</p>
					</div>

					<div className="bg-muted/40 border border-border/50 rounded-xl p-4 flex justify-between items-center">
						<div>
							<span className="text-[9px] uppercase tracking-wider text-muted-foreground font-black">Duration</span>
							<span className="text-lg font-black text-foreground block tabular-nums">
								{isClockedIn ? formatDuration(activeSeconds) : todayRecord?.productiveHours ? `${todayRecord.productiveHours.toFixed(2)}h` : "00:00:00"}
							</span>
						</div>
						<div className="text-right">
							<span className="text-[9px] uppercase tracking-wider text-muted-foreground font-black">Status</span>
							<span className="text-xs font-black block text-foreground uppercase">{isClockedIn ? "Clocked In" : "Clocked Out"}</span>
						</div>
					</div>

					{isClockedIn ? (
						<button
							onClick={handleClockAction}
							className="w-full py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm bg-red-500/10 text-red-600 hover:bg-red-500/25 border border-red-500/20 cursor-pointer"
						>
							Punch Out Now
						</button>
					) : (
						<Link
							href="/attendance"
							className="w-full text-center py-2.5 rounded-xl font-bold text-xs transition-all shadow-sm bg-teal-600 hover:bg-teal-700 text-white block"
						>
							Punch In Selfie
						</Link>
					)}
				</div>

				{/* Leave Balance widget */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4 flex flex-col justify-between">
					<div className="space-y-1">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
							<PlaneTakeoff className="h-4 w-4 text-teal-600" /> Leave Balance
						</h3>
						<p className="text-xs text-muted-foreground leading-normal">
							Check remaining casual and sick leave availability.
						</p>
					</div>

					<div className="flex items-center gap-4">
						<div className="relative h-18 w-18 shrink-0 flex items-center justify-center">
							<svg className="absolute inset-0 h-full w-full -rotate-95" viewBox="0 0 36 36">
								<path
									className="text-muted"
									strokeWidth="3.5"
									stroke="currentColor"
									fill="none"
									d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
								/>
								<path
									className="text-teal-600"
									strokeWidth="3.5"
									strokeDasharray={`${leaveSummary.percent}, 100`}
									strokeLinecap="round"
									stroke="currentColor"
									fill="none"
									d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
								/>
							</svg>
							<span className="text-xs font-black text-foreground">{leaveSummary.percent}%</span>
						</div>

						<div className="space-y-1.5 flex-1 text-xs">
							<div className="flex justify-between font-semibold">
								<span className="text-muted-foreground">Available Leaves</span>
								<span className="text-foreground">{leaveSummary.available} days</span>
							</div>
							<div className="flex justify-between font-semibold">
								<span className="text-muted-foreground">Used Allotments</span>
								<span className="text-foreground">{leaveSummary.used} days</span>
							</div>
							<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
								<div style={{ width: `${leaveSummary.percent}%` }} className="bg-teal-600 h-full rounded-full"></div>
							</div>
						</div>
					</div>

					<Link
						href="/leave"
						className="w-full text-center py-2.5 rounded-xl border border-input hover:bg-muted text-foreground font-bold text-xs transition-all block"
					>
						Request Time Off
					</Link>
				</div>

				{/* Payroll Snapshot widget */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4 flex flex-col justify-between">
					<div className="space-y-1">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
							<CreditCard className="h-4 w-4 text-teal-600" /> Payroll Snapshot
						</h3>
						<p className="text-xs text-muted-foreground leading-normal">
							Latest payslip summary and statutory tax deduction parsing.
						</p>
					</div>

					<div className="bg-muted/40 border border-border/50 rounded-xl p-4 space-y-2">
						<div className="flex justify-between items-center border-b border-border/60 pb-1.5">
							<span className="text-[9px] uppercase tracking-wider text-muted-foreground font-black">Net Salary</span>
							<span className="text-sm font-black text-foreground">
								{lastPayslip ? `${lastPayslip.currency} ${lastPayslip.netSalary.toLocaleString()}` : "$0.00"}
							</span>
						</div>
						<div className="grid grid-cols-2 text-[10px] font-semibold text-muted-foreground">
							<div>Gross: {lastPayslip ? `${lastPayslip.currency} ${lastPayslip.grossSalary.toLocaleString()}` : "$0.00"}</div>
							<div className="text-right">Deductions: {lastPayslip ? `${lastPayslip.currency} ${lastPayslip.taxDeductions.toLocaleString()}` : "$0.00"}</div>
						</div>
					</div>

					<Link
						href="/payroll"
						className="w-full text-center py-2.5 rounded-xl border border-input hover:bg-muted text-foreground font-bold text-xs transition-all block"
					>
						View Payslips History
					</Link>
				</div>
			</section>

			{/* Insights Section with SVG Trends Charts */}
			<section className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{/* Weekly worked hours SVG Bar Chart */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4">
					<div className="space-y-0.5">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
							<TrendingUp className="h-4 w-4 text-teal-600" /> Working Hours Trend
						</h3>
						<p className="text-[10px] text-muted-foreground">Cumulative logged times for the current week</p>
					</div>

					{/* SVG Bar Chart element */}
					<div className="h-44 w-full flex items-end justify-between pt-4 px-2 bg-muted/20 border border-border/40 rounded-xl select-none relative">
						{/* Grid Lines */}
						<div className="absolute inset-y-4 inset-x-2 border-b border-border/50 flex flex-col justify-between pointer-events-none w-full">
							<div className="w-full border-t border-border/30"></div>
							<div className="w-full border-t border-border/30"></div>
							<div className="w-full border-t border-border/30"></div>
						</div>
						{[
							{ day: "Mon", hours: 8.5, height: "70%" },
							{ day: "Tue", hours: 9.0, height: "78%" },
							{ day: "Wed", hours: 7.8, height: "65%" },
							{ day: "Thu", hours: 8.2, height: "68%" },
							{ day: "Fri", hours: 5.5, height: "45%" }
						].map((item) => (
							<div key={item.day} className="flex flex-col items-center gap-1.5 w-10 z-10">
								<div 
									style={{ height: item.height }} 
									className="w-6 bg-gradient-to-t from-teal-600 to-teal-400 rounded-t-lg transition-all duration-500 shadow-sm relative group"
								>
									<span className="absolute -top-6 left-1/2 -translate-x-1/2 bg-zinc-950 text-white text-[9px] font-bold px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
										{item.hours}h
									</span>
								</div>
								<span className="text-[10px] text-muted-foreground font-bold">{item.day}</span>
							</div>
						))}
					</div>
				</div>

				{/* OKRs & Training Overview */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4 flex flex-col justify-between">
					<div className="space-y-3">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
							<Target className="h-4 w-4 text-teal-600" /> Goals & Training Logs
						</h3>

						{/* OKR progress */}
						<div className="space-y-1 text-xs">
							<div className="flex justify-between font-semibold">
								<span className="text-muted-foreground">Individual Goals (OKR)</span>
								<span className="text-foreground">75% Complete</span>
							</div>
							<div className="h-2 w-full bg-muted rounded-full overflow-hidden">
								<div className="bg-orange-500 h-full rounded-full w-[75%] transition-all"></div>
							</div>
						</div>

						{/* Training module progress */}
						<div className="space-y-1 text-xs">
							<div className="flex justify-between font-semibold">
								<span className="text-muted-foreground">Training Course Completion</span>
								<span className="text-foreground">{trainingProgress}% ({completedModules} Courses)</span>
							</div>
							<div className="h-2 w-full bg-muted rounded-full overflow-hidden">
								<div className="bg-indigo-600 h-full rounded-full" style={{ width: `${trainingProgress}%` }}></div>
							</div>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-3 pt-2">
						<Link
							href="/performance"
							className="text-center py-2 rounded-xl border hover:bg-muted text-foreground text-xs font-bold transition-all block"
						>
							View Goals
						</Link>
						<Link
							href="/engagement?tab=learning"
							className="text-center py-2 rounded-xl border hover:bg-muted text-foreground text-xs font-bold transition-all block"
						>
							Continue Learning
						</Link>
					</div>
				</div>
			</section>

			{/* Announcements & Activity Feed Group */}
			<section className="grid grid-cols-1 md:grid-cols-3 gap-6">
				{/* Recent Announcements Board */}
				<div className="md:col-span-2 rounded-2xl border bg-card p-5 shadow-soft space-y-4">
					<div className="flex justify-between items-center">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1.5">
							<Megaphone className="h-4 w-4 text-teal-600" /> Bulletins Board
						</h3>
						<Link href="/announcements" className="text-[10px] uppercase font-black text-teal-600 dark:text-teal-400 hover:underline">
							View all &rarr;
						</Link>
					</div>

					{latestAnnouncement ? (
						<div className="bg-muted/30 border border-border/50 rounded-xl p-4 space-y-2">
							<div className="flex justify-between items-center gap-1.5 flex-wrap">
								<span className="text-[9px] uppercase font-black bg-red-500/15 text-red-600 px-2 py-0.5 rounded border border-red-500/20">
									{latestAnnouncement.priority} Priority
								</span>
								<span className="text-[9px] text-muted-foreground font-semibold">
									Published {new Date(latestAnnouncement.createdOn).toLocaleDateString()}
								</span>
							</div>
							<h4 className="text-xs font-bold text-foreground">{latestAnnouncement.title}</h4>
							<p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{latestAnnouncement.content}</p>
							<div className="pt-1 flex justify-end">
								<Link href="/announcements" className="text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase">
									Read Detail &rarr;
								</Link>
							</div>
						</div>
					) : (
						<div className="text-center py-6 text-xs text-muted-foreground">No bulletins published recently.</div>
					)}
				</div>

				{/* Gamification Badge Status */}
				<div className="rounded-2xl border bg-card p-5 shadow-soft space-y-4 flex flex-col justify-between">
					<div className="space-y-1">
						<h3 className="text-xs font-black uppercase text-muted-foreground tracking-wider flex items-center gap-1">
							<Award className="h-4 w-4 text-teal-600" /> Leaderboard Status
						</h3>
						<p className="text-xs text-muted-foreground leading-normal">
							Your current contribution standing and active gamified points.
						</p>
					</div>

					<div className="flex items-center gap-3 bg-muted/40 border border-border/50 rounded-xl p-4">
						<div className="text-3xl">🏆</div>
						<div>
							<span className="text-[9px] uppercase tracking-wider text-muted-foreground font-black">Standing Badge</span>
							<span className="text-xs font-black text-foreground block">{myLeaderboard?.badgeName ?? "Community Star"}</span>
							<span className="text-[10px] text-teal-600 font-bold block">{myLeaderboard?.points ?? 140} Points total</span>
						</div>
					</div>

					<Link
						href="/engagement"
						className="w-full text-center py-2.5 rounded-xl border border-input hover:bg-muted text-foreground font-bold text-xs transition-all block"
					>
						Leaderboard Standings
					</Link>
				</div>
			</section>
		</div>
	);
}

export default function Home() {
	return (
		<Suspense fallback={<div className="p-12 text-center text-xs">Loading Command Center...</div>}>
			<DashboardContent />
		</Suspense>
	);
}
