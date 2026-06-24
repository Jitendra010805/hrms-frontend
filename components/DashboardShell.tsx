'use client';

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "../context/SessionContext";
import { useTheme } from "../context/ThemeContext";
import { 
	Home, Clock, Target, BookOpen, ClipboardList, 
	Users, PlaneTakeoff, Briefcase, BarChart3, Megaphone,
	Menu, X, Sun, Moon, Monitor, Bell, Search, LogOut,
	ChevronLeft, ChevronRight, Compass, CreditCard, Folder, Receipt,
	Sparkles, Shield, User, Landmark, HelpCircle
} from "lucide-react";
import { AppRole } from "../lib/types/leave";

const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function DashboardShell({ children }: { children: React.ReactNode }) {
	const { activeRole, setActiveRole, user, logout } = useSession();
	const { theme, setTheme, resolvedTheme } = useTheme();
	const pathname = usePathname();
	const router = useRouter();

	const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
	const [notificationsOpen, setNotificationsOpen] = useState(false);
	const [profileMenuOpen, setProfileMenuOpen] = useState(false);

	// Navigation items mapped to modules
	const navItems = [
		{ name: "Command Center", path: "/", icon: Home, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Onboarding Portal", path: "/onboarding", icon: Compass, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Attendance logs", path: "/attendance", icon: Clock, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Leave Management", path: "/leave", icon: PlaneTakeoff, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Payroll & Payslips", path: "/payroll", icon: CreditCard, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Compliance Vault", path: "/documents", icon: Folder, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Expense Claims", path: "/expenses", icon: Receipt, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Performance & OKRs", path: "/performance", icon: Target, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Engagement Hub", path: "/engagement", icon: BookOpen, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Recruitment Workspace", path: "/recruitment", icon: Briefcase, roles: ["Manager", "HR", "Admin"] },
		{ name: "Manager Analytics", path: "/analytics", icon: BarChart3, roles: ["Manager", "HR", "Admin"] },
		{ name: "Announcements Feed", path: "/announcements", icon: Megaphone, roles: ["Employee", "Manager", "HR", "Admin"] },
		{ name: "Team Directory", path: "/team", icon: Users, roles: ["Employee", "Manager", "HR", "Admin"] }
	];

	// Filter based on role access
	const accessibleItems = navItems.filter(item => item.roles.includes(activeRole));

	// Notification list mock
	const notifications = [
		{ id: 1, text: "Leave request approved by Michael Manager", time: "2h ago", type: "success" },
		{ id: 2, text: "Mandatory Security Quiz due by end of week", time: "5h ago", type: "warning" },
		{ id: 3, text: "New announcements published by HR", time: "1d ago", type: "info" }
	];

	// Cycle theme helper
	const cycleTheme = () => {
		if (theme === "light") setTheme("dark");
		else if (theme === "dark") setTheme("system");
		else setTheme("light");
	};

	return (
		<div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 flex transition-colors duration-300">
			{/* Desktop Sidebar Navigation */}
			<aside 
				className={`hidden md:flex flex-col border-r border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-300 relative z-30 ${
					isSidebarExpanded ? "w-64" : "w-20"
				}`}
			>
				{/* Logo / Header Brand */}
				<div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-zinc-800">
					<div className="flex items-center gap-2 overflow-hidden">
						<div className="h-9 w-9 rounded-xl bg-gradient-to-br from-teal-500 to-orange-500 flex items-center justify-center text-white font-black shrink-0 shadow-md shadow-teal-500/10">
							W
						</div>
						{isSidebarExpanded && (
							<span className="font-extrabold text-sm tracking-tight bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent">
								WorkFlow HRMS
							</span>
						)}
					</div>
				</div>

				{/* Navigation Links Scroll Container */}
				<nav className="flex-1 py-4 px-3 overflow-y-auto space-y-1 select-none">
					{accessibleItems.map((item) => {
						const Icon = item.icon;
						const isActive = pathname === item.path;

						return (
							<Link
								key={item.name}
								href={item.path}
								className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
									isActive 
										? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/15" 
										: "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/50"
								}`}
								title={item.name}
							>
								<Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? "text-teal-600 dark:text-teal-400" : ""}`} />
								{isSidebarExpanded && <span className="truncate">{item.name}</span>}
							</Link>
						);
					})}
				</nav>

				{/* Expand/Collapse Toggle Footer Button */}
				<div className="p-3 border-t border-slate-200 dark:border-zinc-800">
					<button
						onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
						className="w-full flex items-center justify-center p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
					>
						{isSidebarExpanded ? <ChevronLeft className="h-4.5 w-4.5" /> : <ChevronRight className="h-4.5 w-4.5" />}
					</button>
				</div>
			</aside>

			{/* Main Layout Area */}
			<div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
				{/* Top Global Header Bar */}
				<header className="h-16 border-b border-slate-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-6 gap-4">
					{/* Search inputs */}
					<div className="flex items-center gap-4 flex-1">
						<div className="relative max-w-xs w-full hidden sm:block">
							<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500" />
							<input
								type="text"
								placeholder="Search directory or settings..."
								className="w-full pl-9 pr-4 py-1.5 bg-slate-100 dark:bg-zinc-800/50 border border-transparent focus:border-teal-500/20 focus:bg-background rounded-xl text-xs text-foreground focus:outline-none transition-all"
							/>
						</div>
					</div>

					{/* Switchers, Notifications, & Actions */}
					<div className="flex items-center gap-3">
						{/* Simulated Role selector */}
						<div className="bg-slate-100 dark:bg-zinc-800 rounded-xl p-1.5 flex items-center gap-2 border border-slate-200/50 dark:border-zinc-700/50">
							<span className="text-[10px] font-black uppercase text-slate-500 dark:text-zinc-400 px-1 hidden lg:inline">Simulate</span>
							<select
								value={activeRole}
								onChange={(e) => setActiveRole(e.target.value as AppRole)}
								className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer pr-1"
							>
								{ROLES.map(r => (
									<option key={r} value={r} className="text-black dark:text-white bg-white dark:bg-zinc-900">{r} view</option>
								))}
							</select>
						</div>

						{/* Theme Toggle Button */}
						<button 
							onClick={cycleTheme}
							className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 transition-all"
							title={`Theme: ${theme} (Click to cycle)`}
						>
							{theme === "light" ? <Sun className="h-4.5 w-4.5 text-amber-500" /> :
							 theme === "dark" ? <Moon className="h-4.5 w-4.5 text-indigo-400" /> :
							 <Monitor className="h-4.5 w-4.5 text-teal-500" />}
						</button>

						{/* Notification Panel Bell */}
						<div className="relative">
							<button
								onClick={() => {
									setNotificationsOpen(!notificationsOpen);
									setProfileMenuOpen(false);
								}}
								className="p-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 transition-all relative"
							>
								<Bell className="h-4.5 w-4.5" />
								<span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse"></span>
							</button>

							{/* Notification Dropdown panel */}
							{notificationsOpen && (
								<div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-xl space-y-2 z-50 animate-scale-up">
									<h4 className="text-[10px] font-black uppercase text-muted-foreground tracking-wider pb-1 border-b border-border">Notifications</h4>
									<div className="space-y-2">
										{notifications.map(n => (
											<div key={n.id} className="text-xs p-2 hover:bg-muted/40 rounded-lg transition-all border-b border-border/20 last:border-0">
												<p className="text-foreground leading-normal font-semibold">{n.text}</p>
												<span className="text-[9px] text-muted-foreground block pt-0.5">{n.time}</span>
											</div>
										))}
									</div>
								</div>
							)}
						</div>

						{/* Profile Dropdown avatar */}
						<div className="relative">
							<button
								onClick={() => {
									setProfileMenuOpen(!profileMenuOpen);
									setNotificationsOpen(false);
								}}
								className="h-9 w-9 rounded-xl bg-teal-600 text-white font-extrabold flex items-center justify-center text-xs overflow-hidden border border-border/50 shadow-sm cursor-pointer"
							>
								AJ
							</button>

							{profileMenuOpen && (
								<div className="absolute right-0 mt-2 w-48 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 shadow-xl space-y-1.5 z-50 animate-scale-up">
									<div className="px-2 py-1 text-xs border-b border-border/50 pb-2">
										<p className="font-bold text-foreground leading-tight">{user?.name ?? "Alex New Joiner"}</p>
										<span className="text-[10px] text-muted-foreground">{activeRole} Mode</span>
									</div>
									<button
										onClick={() => {
											setProfileMenuOpen(false);
											router.push("/onboarding");
										}}
										className="w-full text-left text-xs px-2 py-2 hover:bg-muted/40 rounded-lg transition-all font-semibold flex items-center gap-2"
									>
										<Compass className="h-4 w-4 text-teal-600" /> Onboarding flow
									</button>
									<button
										onClick={() => logout()}
										className="w-full text-left text-xs px-2 py-2 hover:bg-red-500/10 text-red-600 hover:text-red-700 rounded-lg transition-all font-bold flex items-center gap-2"
									>
										<LogOut className="h-4 w-4" /> Sign Out
									</button>
								</div>
							)}
						</div>
					</div>
				</header>

				{/* Main Route Content Scroller */}
				<div 
					className="flex-1 overflow-y-auto p-6 md:p-8"
					onClick={() => {
						setNotificationsOpen(false);
						setProfileMenuOpen(false);
					}}
				>
					{children}
				</div>
			</div>
		</div>
	);
}
