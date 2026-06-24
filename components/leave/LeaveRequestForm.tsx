'use client';

import { useMemo, useState } from "react";
import { LeaveBalanceItem, LeaveRequestItem, LeaveType } from "../../lib/types/leave";
import { Calendar, AlertCircle, FileText, Phone, Paperclip, CheckCircle } from "lucide-react";

const LEAVE_TYPES: { value: LeaveType; label: string }[] = [
	{ value: "Casual", label: "Casual Leave" },
	{ value: "Sick", label: "Sick Leave" },
	{ value: "Personal", label: "Personal Leave" },
	{ value: "Maternity", label: "Maternity Leave" },
	{ value: "Paternity", label: "Paternity Leave" },
	{ value: "LeaveWithoutPay", label: "Leave Without Pay" },
	{ value: "CompOff", label: "Comp-off" },
];

const HOLIDAYS = [
	"2026-01-01", // New Year's Day
	"2026-01-26", // Republic Day
	"2026-05-25", // Memorial Day
	"2026-07-04", // Independence Day
	"2026-09-07", // Labor Day
	"2026-11-26", // Thanksgiving
	"2026-12-25", // Christmas Day
];

function calculateWorkingDays(startStr: string, endStr: string, isHalfDay: boolean): { total: number; working: number; weekends: number; holidays: number } {
	if (!startStr || !endStr) return { total: 0, working: 0, weekends: 0, holidays: 0 };
	const start = new Date(startStr);
	const end = new Date(endStr);
	if (end < start) return { total: 0, working: 0, weekends: 0, holidays: 0 };

	let current = new Date(start);
	let total = 0;
	let working = 0;
	let weekends = 0;
	let holidays = 0;

	while (current <= end) {
		total++;
		const dayOfWeek = current.getDay();
		// Format current date as YYYY-MM-DD
		const yyyy = current.getFullYear();
		const mm = String(current.getMonth() + 1).padStart(2, '0');
		const dd = String(current.getDate()).padStart(2, '0');
		const dateString = `${yyyy}-${mm}-${dd}`;

		if (dayOfWeek === 0 || dayOfWeek === 6) {
			weekends++;
		} else if (HOLIDAYS.includes(dateString)) {
			holidays++;
		} else {
			working++;
		}
		current.setDate(current.getDate() + 1);
	}

	if (isHalfDay) {
		const baseWorking = working > 0 ? 0.5 : 0;
		return { total: 1, working: baseWorking, weekends: total > 1 ? weekends : (total - working - holidays), holidays: total - working - weekends };
	}

	return { total, working, weekends, holidays };
}

export type LeaveRequestFormValues = {
	leaveType: LeaveType;
	startDate: string;
	endDate: string;
	totalDays: number;
	reason: string;
};

export function LeaveRequestForm({
	balances,
	requests = [],
	userId = "demo-employee-1",
	submitting,
	onSubmit,
}: {
	balances: LeaveBalanceItem[];
	requests?: LeaveRequestItem[];
	userId?: string;
	submitting?: boolean;
	onSubmit: (values: LeaveRequestFormValues) => Promise<void> | void;
}) {
	const [leaveType, setLeaveType] = useState<LeaveType>("Casual");
	const [startDate, setStartDate] = useState("");
	const [endDate, setEndDate] = useState("");
	const [isHalfDay, setIsHalfDay] = useState(false);
	const [reason, setReason] = useState("");
	const [emergencyContact, setEmergencyContact] = useState("");
	const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
	const [uploadingProgress, setUploadingProgress] = useState<number | null>(null);
	const [error, setError] = useState<string | null>(null);

	const availableForType = useMemo(
		() => balances.find((b) => b.leaveType === leaveType)?.available ?? 0,
		[balances, leaveType]
	);

	const calculations = useMemo(
		() => calculateWorkingDays(startDate, endDate, isHalfDay),
		[startDate, endDate, isHalfDay]
	);

	const remainingBalance = useMemo(
		() => Math.max(0, availableForType - calculations.working),
		[availableForType, calculations.working]
	);

	// Overlapping dates validation
	const hasOverlap = useMemo(() => {
		if (!startDate || !endDate) return false;
		const newStart = new Date(startDate);
		const newEnd = new Date(endDate);
		return requests.some((r) => {
			if (r.userId !== userId || r.status === "Cancelled" || r.status === "Rejected") return false;
			const existStart = new Date(r.startDate);
			const existEnd = new Date(r.endDate);
			return newStart <= existEnd && newEnd >= existStart;
		});
	}, [requests, startDate, endDate, userId]);

	const handleHalfDayChange = (checked: boolean) => {
		setIsHalfDay(checked);
		if (checked && startDate) {
			setEndDate(startDate);
		}
	};

	const handleStartDateChange = (val: string) => {
		setStartDate(val);
		if (isHalfDay || !endDate) {
			setEndDate(val);
		}
	};

	const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		setUploadedFileName(null);
		setUploadingProgress(10);

		let progress = 10;
		const interval = setInterval(() => {
			progress += 30;
			if (progress >= 100) {
				clearInterval(interval);
				setUploadingProgress(null);
				setUploadedFileName(file.name);
			} else {
				setUploadingProgress(progress);
			}
		}, 150);
	};

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setError(null);

		if (!startDate || !endDate) {
			setError("Please select both a start and end date.");
			return;
		}
		if (new Date(endDate) < new Date(startDate)) {
			setError("End date cannot be earlier than the start date.");
			return;
		}
		if (calculations.working <= 0) {
			setError("The selected range does not contain any working days (weekends/holidays excluded).");
			return;
		}
		if (!reason.trim()) {
			setError("Please provide a reason for this leave request.");
			return;
		}
		if (calculations.working > availableForType) {
			setError(`Requested leave (${calculations.working} days) exceeds your available balance (${availableForType} days).`);
			return;
		}
		if (hasOverlap) {
			setError("You already have an active leave request overlapping with these dates.");
			return;
		}

		// Package metadata inside the reason field to keep API contracts perfectly clean
		let finalReason = reason.trim();
		if (emergencyContact.trim()) {
			finalReason += `\n\n[Emergency Contact: ${emergencyContact.trim()}]`;
		}
		if (uploadedFileName) {
			finalReason += `\n[Attachment: ${uploadedFileName}]`;
		}

		await onSubmit({
			leaveType,
			startDate,
			endDate,
			totalDays: calculations.working,
			reason: finalReason,
		});

		setStartDate("");
		setEndDate("");
		setIsHalfDay(false);
		setReason("");
		setEmergencyContact("");
		setUploadedFileName(null);
		setUploadingProgress(null);
	}

	return (
		<form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-6 shadow-md">
			<div className="flex items-center gap-2 mb-1">
				<Calendar className="h-5 w-5 text-primary" />
				<h3 className="text-sm font-bold text-foreground uppercase tracking-wide">Request Time Off</h3>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				{/* Leave Type Select */}
				<div>
					<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Leave Type</label>
					<select
						value={leaveType}
						onChange={(e) => setLeaveType(e.target.value as LeaveType)}
						className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
					>
						{LEAVE_TYPES.map((t) => (
							<option key={t.value} value={t.value}>
								{t.label}
							</option>
						))}
					</select>
					<div className="mt-2 flex items-center justify-between text-xs font-medium px-1">
						<span className="text-muted-foreground">Available Balance:</span>
						<span className="font-bold text-teal-600">{availableForType} days</span>
					</div>
				</div>

				{/* Half Day Option */}
				<div className="flex flex-col justify-end pb-2">
					<label className="flex items-center gap-2.5 rounded-xl border border-border/80 bg-muted/20 px-4 py-3 cursor-pointer hover:bg-muted/40 transition-colors select-none">
						<input
							type="checkbox"
							checked={isHalfDay}
							onChange={(e) => handleHalfDayChange(e.target.checked)}
							className="h-4.5 w-4.5 rounded border-input bg-background text-primary focus:ring-primary/20 accent-primary"
						/>
						<div className="text-left">
							<span className="block text-xs font-bold text-foreground">Apply for Half Day</span>
							<span className="text-[10px] text-muted-foreground">Calculates as 0.5 days of leave</span>
						</div>
					</label>
				</div>
			</div>

			{/* Dates Section */}
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div>
					<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Start Date</label>
					<input
						type="date"
						value={startDate}
						onChange={(e) => handleStartDateChange(e.target.value)}
						className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
					/>
				</div>
				<div>
					<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">End Date</label>
					<input
						type="date"
						value={endDate}
						disabled={isHalfDay}
						onChange={(e) => setEndDate(e.target.value)}
						className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed"
					/>
				</div>
			</div>

			{/* Real-time Calculations widget */}
			{startDate && endDate && (
				<div className="rounded-xl border border-border/60 bg-muted/25 p-4 space-y-2 text-xs">
					<div className="flex justify-between border-b border-border/40 pb-1.5 font-semibold text-muted-foreground">
						<span>Duration Summary</span>
						<span>Working Days Excluded</span>
					</div>
					<div className="grid grid-cols-2 gap-2 text-foreground font-medium">
						<div className="flex justify-between">
							<span className="text-muted-foreground">Calendar Days:</span>
							<span>{calculations.total}</span>
						</div>
						<div className="flex justify-between">
							<span className="text-muted-foreground">Weekends Excluded:</span>
							<span>{calculations.weekends}</span>
						</div>
						<div className="flex justify-between">
							<span className="text-muted-foreground">Holidays Excluded:</span>
							<span>{calculations.holidays}</span>
						</div>
						<div className="flex justify-between border-t border-border/30 pt-1.5 font-bold">
							<span className="text-primary">Net Leave Days:</span>
							<span className="text-primary">{calculations.working} days</span>
						</div>
					</div>

					{/* Remaining Balance estimation */}
					<div className="mt-2.5 pt-2 border-t border-border/40 flex justify-between items-center text-xs font-bold">
						<span className="text-muted-foreground">Balance After Leave:</span>
						<span className={remainingBalance < 0 ? "text-red-600" : "text-teal-600"}>
							{remainingBalance} days
						</span>
					</div>
				</div>
			)}

			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				{/* Emergency Contact */}
				<div>
					<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Emergency Contact (Optional)</label>
					<div className="relative">
						<input
							type="text"
							value={emergencyContact}
							onChange={(e) => setEmergencyContact(e.target.value)}
							placeholder="Name or Phone Number"
							className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
						/>
						<Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
					</div>
				</div>

				{/* File Attachment Uploader */}
				<div>
					<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Attachment (Optional)</label>
					<div className="flex items-center gap-3">
						<label className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-input bg-background px-4 py-2.5 text-sm font-semibold text-muted-foreground cursor-pointer hover:bg-muted/30 transition-colors">
							<Paperclip className="h-4 w-4" />
							<span>Attach Document</span>
							<input
								type="file"
								onChange={handleFileUpload}
								className="hidden"
								accept=".pdf,.doc,.docx,.jpg,.png"
							/>
						</label>

						{uploadingProgress !== null && (
							<div className="w-24 text-center">
								<span className="text-xs font-medium text-muted-foreground">Uploading...</span>
								<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden mt-1">
									<div className="h-full bg-primary" style={{ width: `${uploadingProgress}%` }} />
								</div>
							</div>
						)}

						{uploadedFileName && (
							<div className="flex items-center gap-1.5 rounded-xl bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-600 border border-teal-500/15 max-w-[150px] truncate">
								<CheckCircle className="h-3.5 w-3.5 shrink-0" />
								<span className="truncate">{uploadedFileName}</span>
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Leave Reason */}
			<div>
				<label className="mb-1 block text-xs font-bold uppercase text-muted-foreground">Reason for Leave</label>
				<div className="relative">
					<textarea
						value={reason}
						onChange={(e) => setReason(e.target.value)}
						rows={3}
						className="w-full rounded-xl border border-input bg-background pl-9 pr-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none transition-all"
						placeholder="Please provide details about your leave request"
					/>
					<FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
				</div>
			</div>

			{error && (
				<div className="flex items-center gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-600 border border-red-500/15">
					<AlertCircle className="h-4 w-4 shrink-0" />
					<span>{error}</span>
				</div>
			)}

			<button
				type="submit"
				disabled={submitting || uploadingProgress !== null}
				className="w-full rounded-xl bg-gradient-to-r from-primary to-primary/95 text-white hover:shadow-lg disabled:opacity-50 py-3 text-sm font-bold transition-all shadow-md cursor-pointer"
			>
				{submitting ? "Submitting Request..." : "Submit Leave Request"}
			</button>
		</form>
	);
}
