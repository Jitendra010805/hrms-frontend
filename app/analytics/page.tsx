'use client';

import { useState } from "react";
import { useQuery } from "@apollo/client/react";
import { GET_ANALYTICS_METRICS } from "../../graphql/query/analytics";
import { AnalyticsMetrics } from "../../lib/types/analytics";
import { AppRole } from "../../lib/types/leave";
import { BarChart3, Users, Clock, CreditCard, Target, Award, Sparkles, TrendingUp, Briefcase, RefreshCw, Lock } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function AnalyticsPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Manager");

	const { data, loading, refetch, error } = useQuery<{
		getAnalyticsMetrics: { success: boolean; data: AnalyticsMetrics };
	}>(GET_ANALYTICS_METRICS, {
		variables: {
			request: { requestParam: { userId: DEMO_USER_ID } }
		}
	});

	const metrics = data?.getAnalyticsMetrics?.data;

	if (loading) {
		return (
			<div className="flex h-screen items-center justify-center bg-background">
				<div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-500 border-t-transparent"></div>
			</div>
		);
	}

	// 1. Role-based restriction: Employees shouldn't view Manager Analytics. Show a pretty restriction wall.
	if (activeRole === "Employee") {
		return (
			<main className="mx-auto max-w-2xl px-4 py-8 bg-background">
				{/* Top Bar / Role Switcher */}
				<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
					<div>
						<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
							<BarChart3 className="h-5 w-5 text-teal-600" />
							Organization Analytics
						</h1>
						<p className="text-xs text-muted-foreground">Admin & Manager Insights</p>
					</div>

					<select
						value={activeRole}
						onChange={(e) => setActiveRole(e.target.value as AppRole)}
						className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground font-medium shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
					>
						{ROLES.map((r) => (
							<option key={r} value={r}>{r} view</option>
						))}
					</select>
				</div>

				<div className="rounded-3xl border border-border/60 bg-gradient-to-br from-card to-card/50 p-12 text-center shadow-lg space-y-6">
					<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
						<Lock className="h-8 w-8 text-red-600" />
					</div>
					<div className="space-y-2">
						<h3 className="text-lg font-bold text-foreground">Access Restricted</h3>
						<p className="text-sm text-muted-foreground max-w-md mx-auto">
							Organization-wide analytics and financial reports are only accessible to Manager, HR, and Admin roles.
						</p>
					</div>
					<div className="pt-2">
						<p className="text-xs text-muted-foreground">
							Use the selector in the top-right to switch your simulation role.
						</p>
					</div>
				</div>
			</main>
		);
	}

	// Default fallback values if no database records are found
	const totalEmployees = metrics?.totalEmployees ?? 6;
	const avgAttendance = metrics?.averageAttendanceRate ?? 94.2;
	const okrCompletion = metrics?.okrCompletionRate ?? 65.5;
	const deptCounts = metrics?.departmentCounts ?? [
		{ department: "Engineering", count: 3 },
		{ department: "Sales", count: 2 },
		{ department: "HR", count: 1 }
	];
	const payrollSpend = metrics?.payrollMonthlySpend ?? [
		{ month: "Mar 2026", amount: 125000 },
		{ month: "Apr 2026", amount: 128500 },
		{ month: "May 2026", amount: 132000 }
	];
	const okrStatusCounts = metrics?.okrStatusCounts ?? [
		{ status: "Completed", count: 3 },
		{ status: "InProgress", count: 5 },
		{ status: "NotStarted", count: 2 }
	];
	const pipelineCounts = metrics?.pipelineCounts ?? [
		{ stage: "Applied", count: 8 },
		{ stage: "Screening", count: 4 },
		{ stage: "Interview", count: 3 },
		{ stage: "Offer", count: 1 }
	];
	const leaderboard = metrics?.engagementLeaderboard ?? [];

	// Max values for chart scaling
	const maxDeptCount = Math.max(...deptCounts.map(d => d.count), 1);
	const maxPayrollSpend = Math.max(...payrollSpend.map(p => p.amount), 1);
	const maxPipelineCount = Math.max(...pipelineCounts.map(p => p.count), 1);

	return (
		<main className="mx-auto max-w-2xl px-4 py-8 bg-background">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<BarChart3 className="h-5 w-5 text-teal-600" />
						Manager Analytics
					</h1>
					<p className="text-xs text-muted-foreground">Global HR & Operations Metrics</p>
				</div>

				<div className="flex items-center gap-2">
					<button
						onClick={() => refetch()}
						className="p-2 rounded-lg border border-border hover:bg-muted text-muted-foreground transition-all"
						title="Refresh Metrics"
					>
						<RefreshCw className="h-3.5 w-3.5" />
					</button>
					<select
						value={activeRole}
						onChange={(e) => setActiveRole(e.target.value as AppRole)}
						className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs text-foreground font-medium shadow-sm transition-all focus:ring-2 focus:ring-primary/20"
					>
						{ROLES.map((r) => (
							<option key={r} value={r}>{r} view</option>
						))}
					</select>
				</div>
			</div>

			{/* Executive Summary Cards */}
			<div className="mb-8 grid grid-cols-2 gap-4">
				{/* Card 1: Headcount */}
				<div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card to-card/50 p-4 shadow-sm relative overflow-hidden group">
					<div className="absolute right-2 top-2 h-12 w-12 rounded-full bg-teal-500/10 flex items-center justify-center text-teal-600 transition-all group-hover:scale-110">
						<Users className="h-5 w-5" />
					</div>
					<span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Headcount</span>
					<h3 className="text-2xl font-black text-foreground mt-1">{totalEmployees}</h3>
					<span className="text-[10px] text-teal-600 font-semibold flex items-center gap-0.5 mt-2">
						<TrendingUp className="h-3 w-3" /> Active Members
					</span>
				</div>

				{/* Card 2: Attendance Rate */}
				<div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card to-card/50 p-4 shadow-sm relative overflow-hidden group">
					<div className="absolute right-2 top-2 h-12 w-12 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600 transition-all group-hover:scale-110">
						<Clock className="h-5 w-5" />
					</div>
					<span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Avg Attendance</span>
					<h3 className="text-2xl font-black text-foreground mt-1">{avgAttendance}%</h3>
					<span className="text-[10px] text-muted-foreground mt-2 block">Monthly Average</span>
				</div>

				{/* Card 3: OKR Completion */}
				<div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card to-card/50 p-4 shadow-sm relative overflow-hidden group">
					<div className="absolute right-2 top-2 h-12 w-12 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-600 transition-all group-hover:scale-110">
						<Target className="h-5 w-5" />
					</div>
					<span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">OKR Goal Comp</span>
					<h3 className="text-2xl font-black text-foreground mt-1">{okrCompletion}%</h3>
					<span className="text-[10px] text-purple-600 font-semibold mt-2 block">Quarterly Progress</span>
				</div>

				{/* Card 4: Monthly Spend */}
				<div className="rounded-2xl border border-border/60 bg-gradient-to-br from-card to-card/50 p-4 shadow-sm relative overflow-hidden group">
					<div className="absolute right-2 top-2 h-12 w-12 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-600 transition-all group-hover:scale-110">
						<CreditCard className="h-5 w-5" />
					</div>
					<span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Payroll Net Spend</span>
					<h3 className="text-2xl font-black text-foreground mt-1">
						₹{payrollSpend[payrollSpend.length - 1]?.amount.toLocaleString() ?? "0"}
					</h3>
					<span className="text-[10px] text-muted-foreground mt-2 block">Latest month spend</span>
				</div>
			</div>

			{/* Charts Section */}
			<div className="space-y-6">
				{/* 1. Department Distribution */}
				<div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
					<h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider flex items-center gap-1.5">
						<Users className="h-4 w-4 text-teal-600" />
						Department Distribution
					</h3>
					<div className="space-y-3">
						{deptCounts.map((dept) => {
							const pct = Math.round((dept.count / maxDeptCount) * 100);
							return (
								<div key={dept.department} className="space-y-1">
									<div className="flex justify-between text-xs font-semibold">
										<span className="text-foreground">{dept.department}</span>
										<span className="text-muted-foreground">{dept.count} ({Math.round((dept.count / totalEmployees) * 100)}%)</span>
									</div>
									<div className="h-2 w-full rounded-full bg-muted overflow-hidden">
										<div
											className="h-full bg-gradient-to-r from-teal-500 to-teal-600 rounded-full transition-all duration-500"
											style={{ width: `${pct}%` }}
										></div>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				{/* 2. Payroll Monthly Trend */}
				<div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
					<h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider flex items-center gap-1.5">
						<TrendingUp className="h-4 w-4 text-orange-600" />
						Payroll Expenditure Trend
					</h3>
					<div className="relative pt-2">
						{/* Custom SVG Line Chart */}
						<svg className="w-full h-32 overflow-visible" viewBox="0 0 300 100">
							{/* Grid lines */}
							<line x1="0" y1="20" x2="300" y2="20" stroke="#f1f5f9" strokeWidth="0.5" />
							<line x1="0" y1="50" x2="300" y2="50" stroke="#f1f5f9" strokeWidth="0.5" />
							<line x1="0" y1="80" x2="300" y2="80" stroke="#f1f5f9" strokeWidth="0.5" />

							{/* Curve */}
							{payrollSpend.length > 1 && (
								<path
									d={payrollSpend.reduce((acc, p, idx) => {
										const x = (idx / (payrollSpend.length - 1)) * 300;
										const y = 80 - (p.amount / maxPayrollSpend) * 60;
										return acc + (idx === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
									}, "")}
									fill="none"
									stroke="url(#orange-gradient)"
									strokeWidth="2.5"
									strokeLinecap="round"
									strokeLinejoin="round"
								/>
							)}

							{/* Points */}
							{payrollSpend.map((p, idx) => {
								const x = (idx / (payrollSpend.length - 1)) * 300;
								const y = 80 - (p.amount / maxPayrollSpend) * 60;
								return (
									<g key={p.month}>
										<circle cx={x} cy={y} r="4" className="fill-orange-500 stroke-background stroke-2 cursor-pointer" />
										<text x={x} y={y - 8} fontSize="7" textAnchor="middle" fontWeight="bold" className="fill-foreground font-sans">
											₹{Math.round(p.amount / 1000)}k
										</text>
									</g>
								);
							})}

							{/* Gradients */}
							<defs>
								<linearGradient id="orange-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
									<stop offset="0%" stopColor="#f97316" />
									<stop offset="100%" stopColor="#f43f5e" />
								</linearGradient>
							</defs>
						</svg>

						{/* Labels */}
						<div className="flex justify-between text-[10px] text-muted-foreground font-bold mt-2 px-1">
							{payrollSpend.map(p => (
								<span key={p.month}>{p.month}</span>
							))}
						</div>
					</div>
				</div>

				{/* 3. OKR Status Distribution & Recruitment Pipeline */}
				<div className="grid grid-cols-2 gap-4">
					{/* OKR Status Distribution */}
					<div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
						<h3 className="text-[11px] font-bold text-foreground mb-3 uppercase tracking-wider flex items-center gap-1">
							<Target className="h-3.5 w-3.5 text-purple-600" />
							OKR Status Goals
						</h3>
						<div className="space-y-3">
							{okrStatusCounts.map(item => {
								const total = okrStatusCounts.reduce((acc, x) => acc + x.count, 0);
								const pct = Math.max(Math.round((item.count / (total || 1)) * 100), 2);
								const color = item.status === "Completed" ? "bg-teal-500" :
											  item.status === "InProgress" ? "bg-purple-500" : "bg-zinc-400";
								return (
									<div key={item.status} className="space-y-1">
										<div className="flex justify-between text-[10px] font-bold">
											<span className="text-foreground">{item.status}</span>
											<span className="text-muted-foreground">{item.count}</span>
										</div>
										<div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
											<div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }}></div>
										</div>
									</div>
								);
							})}
						</div>
					</div>

					{/* Recruitment Pipeline */}
					<div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
						<h3 className="text-[11px] font-bold text-foreground mb-3 uppercase tracking-wider flex items-center gap-1">
							<Briefcase className="h-3.5 w-3.5 text-blue-600" />
							Recruit Funnel
						</h3>
						<div className="space-y-2">
							{pipelineCounts.map(c => {
								const pct = Math.round((c.count / maxPipelineCount) * 100);
								return (
									<div key={c.stage} className="flex items-center gap-2 text-[10px]">
										<span className="w-14 text-muted-foreground font-semibold truncate text-right">{c.stage}</span>
										<div className="flex-grow h-3 bg-muted rounded overflow-hidden relative">
											<div
												className="h-full bg-blue-500/80 rounded transition-all duration-300"
												style={{ width: `${Math.max(pct, 5)}%` }}
											></div>
											<span className="absolute inset-y-0 left-1.5 flex items-center font-bold text-foreground">{c.count}</span>
										</div>
									</div>
								);
							})}
						</div>
					</div>
				</div>

				{/* 4. Gamification Engagement Leaderboard */}
				{leaderboard.length > 0 && (
					<div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
						<h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider flex items-center gap-1.5">
							<Award className="h-4 w-4 text-orange-500" />
							Engagement Leaderboard
						</h3>
						<div className="divide-y divide-border/60">
							{leaderboard.map((item, idx) => (
								<div key={item.id} className="flex items-center justify-between py-2.5">
									<div className="flex items-center gap-2">
										<span className={`w-5 text-center text-xs font-bold ${
											idx === 0 ? "text-yellow-500 font-extrabold" :
											idx === 1 ? "text-zinc-400 font-extrabold" :
											idx === 2 ? "text-amber-600 font-extrabold" : "text-muted-foreground"
										}`}>
											#{idx + 1}
										</span>
										<div>
											<span className="text-xs font-bold text-foreground block">{item.fullName}</span>
											<span className="text-[9px] text-muted-foreground font-medium">{item.department} &bull; {item.badgeName}</span>
										</div>
									</div>
									<div className="flex items-center gap-1 text-orange-500 font-black text-xs">
										<Sparkles className="h-3 w-3 fill-orange-500" />
										{item.points} pts
									</div>
								</div>
							))}
						</div>
					</div>
				)}
			</div>
		</main>
	);
}
