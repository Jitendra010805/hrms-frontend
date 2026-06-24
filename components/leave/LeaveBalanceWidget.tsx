'use client';

import { LeaveBalanceItem } from "../../lib/types/leave";
import { Coffee, ShieldAlert, HeartHandshake, UserCheck, Users, Ban, Milestone, CalendarDays } from "lucide-react";

const LEAVE_CONFIG: Record<string, { label: string; icon: any; colorClass: string; bgClass: string; borderClass: string; progressColor: string }> = {
	Casual: {
		label: "Casual Leave",
		icon: Coffee,
		colorClass: "text-teal-600",
		bgClass: "bg-teal-500/10",
		borderClass: "border-teal-500/20",
		progressColor: "bg-teal-600",
	},
	Sick: {
		label: "Sick Leave",
		icon: ShieldAlert,
		colorClass: "text-red-600",
		bgClass: "bg-red-500/10",
		borderClass: "border-red-500/20",
		progressColor: "bg-red-600",
	},
	Personal: {
		label: "Personal Leave",
		icon: HeartHandshake,
		colorClass: "text-purple-600",
		bgClass: "bg-purple-500/10",
		borderClass: "border-purple-500/20",
		progressColor: "bg-purple-600",
	},
	Maternity: {
		label: "Maternity Leave",
		icon: Users,
		colorClass: "text-pink-600",
		bgClass: "bg-pink-500/10",
		borderClass: "border-pink-500/20",
		progressColor: "bg-pink-600",
	},
	Paternity: {
		label: "Paternity Leave",
		icon: UserCheck,
		colorClass: "text-blue-600",
		bgClass: "bg-blue-500/10",
		borderClass: "border-blue-500/20",
		progressColor: "bg-blue-600",
	},
	LeaveWithoutPay: {
		label: "Leave Without Pay (LWP)",
		icon: Ban,
		colorClass: "text-slate-600",
		bgClass: "bg-slate-500/10",
		borderClass: "border-slate-500/20",
		progressColor: "bg-slate-600",
	},
	CompOff: {
		label: "Comp-off",
		icon: Milestone,
		colorClass: "text-amber-600",
		bgClass: "bg-amber-500/10",
		borderClass: "border-amber-500/20",
		progressColor: "bg-amber-600",
	},
};

function BalanceCard({ balance }: { balance: LeaveBalanceItem }) {
	const config = LEAVE_CONFIG[balance.leaveType] ?? {
		label: balance.leaveType,
		icon: CalendarDays,
		colorClass: "text-primary",
		bgClass: "bg-primary/10",
		borderClass: "border-primary/20",
		progressColor: "bg-primary",
	};

	const Icon = config.icon;
	const totalValue = balance.total > 0 ? balance.total : (balance.available + balance.used);
	
	const usedPct = totalValue > 0 ? Math.min(100, (balance.used / totalValue) * 100) : 0;
	const pendingPct = totalValue > 0 ? Math.min(100 - usedPct, (balance.pending / totalValue) * 100) : 0;

	return (
		<div className={`rounded-2xl border ${config.borderClass} bg-gradient-to-br from-card to-card/50 p-5 shadow-soft hover:shadow-md transition-all`}>
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-2.5">
					<div className={`rounded-lg ${config.bgClass} p-2`}>
						<Icon className={`h-5 w-5 ${config.colorClass}`} />
					</div>
					<div>
						<h4 className="text-xs font-bold text-foreground">{config.label}</h4>
						<span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
							Allotted: {balance.total} days
						</span>
					</div>
				</div>
				<div className="text-right">
					<span className="text-lg font-black text-foreground">{balance.available}</span>
					<span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Available</span>
				</div>
			</div>

			{/* Progress Bar */}
			<div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
				<div className="flex h-full rounded-full">
					<div className={`h-full ${config.progressColor} rounded-l-full`} style={{ width: `${usedPct}%` }} />
					<div className="h-full bg-orange-500" style={{ width: `${pendingPct}%` }} />
				</div>
			</div>

			{/* Detailed metrics grid */}
			<div className="mt-3.5 grid grid-cols-2 gap-y-1.5 gap-x-3 text-[11px] font-semibold text-muted-foreground border-t border-border/40 pt-3">
				<div className="flex justify-between">
					<span>Used:</span>
					<span className="text-foreground">{balance.used}d</span>
				</div>
				<div className="flex justify-between">
					<span>Pending:</span>
					<span className="text-orange-500">{balance.pending}d</span>
				</div>
				{balance.carriedForward > 0 && (
					<div className="flex justify-between col-span-2 border-t border-border/20 pt-1.5">
						<span>Carried Forward:</span>
						<span className="text-foreground">{balance.carriedForward}d</span>
					</div>
				)}
				{balance.encashed > 0 && (
					<div className="flex justify-between col-span-2">
						<span>Encashed:</span>
						<span className="text-foreground">{balance.encashed}d</span>
					</div>
				)}
			</div>
		</div>
	);
}

export function LeaveBalanceWidget({
	balances,
	loading,
}: {
	balances: LeaveBalanceItem[];
	loading?: boolean;
}) {
	if (loading) {
		return (
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
				{[0, 1, 2, 3].map((i) => (
					<div key={i} className="h-36 animate-pulse rounded-2xl border border-border bg-muted/45" />
				))}
			</div>
		);
	}

	if (!balances.length) {
		return (
			<div className="rounded-2xl border border-dashed border-border bg-muted/10 p-6 text-center">
				<CalendarDays className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
				<p className="text-sm font-semibold text-muted-foreground">No Balances Found</p>
				<p className="text-xs text-muted-foreground">No leave allotments have been assigned to your profile yet.</p>
			</div>
		);
	}

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{balances.map((balance) => (
				<BalanceCard key={balance.leaveType} balance={balance} />
			))}
		</div>
	);
}
