'use client';

import { useMemo, useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_ATTENDANCE_LOGS } from "../../graphql/query/core";
import { CLOCK_IN, CLOCK_OUT, RESET_TODAY_ATTENDANCE } from "../../graphql/mutation/core";
import { AttendanceRecordItem } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { Clock, Camera, MapPin, Monitor, CheckCircle, AlertTriangle, Shield, User, Calendar, BarChart2, Sparkles, LogIn, LogOut, ShieldAlert, X } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function AttendancePage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [cameraStream, setCameraStream] = useState<boolean>(false);
	const [selfieCaptured, setSelfieCaptured] = useState<string | null>(null);
	const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
	const [ipAddress, setIpAddress] = useState("192.168.1.108");
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [activeTab, setActiveTab] = useState<"clock" | "history" | "team">("clock");
	const [cameraError, setCameraError] = useState<string | null>(null);

	const videoRef = useRef<HTMLVideoElement>(null);
	const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);

	// Active working timer state
	const [todayActiveSeconds, setTodayActiveSeconds] = useState(0);

	const { data, loading, refetch } = useQuery<{ getAttendanceLogs: { success: boolean; data: { logs: AttendanceRecordItem[] } } }>(
		GET_ATTENDANCE_LOGS,
		{ 
			variables: { request: { requestParam: { userId: DEMO_USER_ID } } },
			fetchPolicy: "network-only"
		}
	);

	const [clockInMutation] = useMutation(CLOCK_IN);
	const [clockOutMutation] = useMutation(CLOCK_OUT);
	const [resetTodayAttendanceMutation] = useMutation(RESET_TODAY_ATTENDANCE);

	const logs = data?.getAttendanceLogs?.data?.logs ?? [];

	// Determine if currently clocked in using UTC date comparison to match backend's DateTime.UtcNow.Date behavior
	const activeRecord = useMemo(() => {
		try {
			const todayUtc = new Date().toISOString().split('T')[0];
			return logs.find(log => {
				if (!log.date) return false;
				const logUtc = new Date(log.date).toISOString().split('T')[0];
				return logUtc === todayUtc;
			});
		} catch (e) {
			return undefined;
		}
	}, [logs]);

	const isClockedIn = activeRecord && activeRecord.clockInTime && !activeRecord.clockOutTime;

	// Timer effect when clocked in
	useEffect(() => {
		let interval: NodeJS.Timeout;
		if (isClockedIn && activeRecord?.clockInTime) {
			const clockInDate = new Date(activeRecord.clockInTime);
			interval = setInterval(() => {
				const diffSeconds = Math.floor((new Date().getTime() - clockInDate.getTime()) / 1000);
				setTodayActiveSeconds(diffSeconds);
			}, 1000);
		} else {
			setTodayActiveSeconds(0);
		}
		return () => clearInterval(interval);
	}, [isClockedIn, activeRecord]);

	// Fetch location data on mount
	useEffect(() => {
		if (typeof window !== "undefined" && navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(
				(pos) => {
					setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
				},
				() => {
					// Fallback coordinates (office location)
					setCoords({ lat: 12.9716, lng: 77.5946 });
				}
			);
		}
	}, []);

	// Real camera stream lifecycle handler
	useEffect(() => {
		let activeStream: MediaStream | null = null;
		if (cameraStream) {
			setCameraError(null);

			// Guard: mediaDevices requires a secure context (HTTPS or localhost)
			if (typeof navigator === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
				setCameraError(
					"Camera unavailable — browser requires HTTPS to allow camera access.\n" +
					"Stop the dev server and restart with: npm run dev:https\n" +
					"Then open https://192.168.23.1:3000 and click \"Advanced → Proceed\" to bypass the self-signed cert warning."
				);
				setCameraStream(false);
				return;
			}

			navigator.mediaDevices.getUserMedia({
				video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } }
			})
			.then((stream) => {
				activeStream = stream;
				setMediaStream(stream);
				if (videoRef.current) {
					videoRef.current.srcObject = stream;
				}
			})
			.catch((err) => {
				// eslint-disable-next-line no-console
				console.error("Camera access error:", err);
				const msg = (err instanceof Error ? err.message : String(err)) || "Permission denied";
				setCameraError(`Camera permission denied. ${msg}. Please allow camera in your browser settings.`);
				setCameraStream(false);
			});
		} else {
			if (mediaStream) {
				mediaStream.getTracks().forEach(track => track.stop());
				setMediaStream(null);
			}
		}
		return () => {
			if (activeStream) {
				activeStream.getTracks().forEach(track => track.stop());
			}
		};
	}, [cameraStream]);

	const handleCapture = () => {
		if (videoRef.current) {
			const video = videoRef.current;
			const canvas = document.createElement("canvas");
			canvas.width = video.videoWidth || 320;
			canvas.height = video.videoHeight || 320;
			const ctx = canvas.getContext("2d");
			if (ctx) {
				ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
				const dataUrl = canvas.toDataURL("image/jpeg");
				setSelfieCaptured(dataUrl);
				setCameraStream(false);
			}
		}
	};

	const handleRetake = () => {
		setSelfieCaptured(null);
		setCameraStream(true);
	};

	async function handleClockIn() {
		setIsSubmitting(true);
		try {
			await clockInMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							selfieUrl: selfieCaptured || "https://images.unsplash.com/photo-1534528741775-53994a69daeb",
							latitude: coords?.lat ?? 12.9716,
							longitude: coords?.lng ?? 77.5946,
							ipAddress: ipAddress
						}
					}
				}
			});
			setSelfieCaptured(null);
			setCameraStream(false);
			refetch();
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error(e);
		} finally {
			setIsSubmitting(false);
		}
	}

	async function handleClockOut() {
		setIsSubmitting(true);
		try {
			await clockOutMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID,
							attendanceId: activeRecord?.id
						}
					}
				}
			});
			refetch();
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error(e);
		} finally {
			setIsSubmitting(false);
		}
	}

	async function handleResetTodayAttendance() {
		setIsSubmitting(true);
		try {
			await resetTodayAttendanceMutation({
				variables: {
					request: {
						requestParam: {
							userId: DEMO_USER_ID
						}
					}
				}
			});
			refetch();
		} catch (e) {
			// eslint-disable-next-line no-console
			console.error(e);
		} finally {
			setIsSubmitting(false);
		}
	}

	// Format active seconds to HH:MM:SS
	const formattedTimer = useMemo(() => {
		const hrs = Math.floor(todayActiveSeconds / 3600);
		const mins = Math.floor((todayActiveSeconds % 3600) / 60);
		const secs = todayActiveSeconds % 60;
		return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
	}, [todayActiveSeconds]);

	// Team Exceptions calculations (Section 4.14 Manager Dashboard Mock data)
	const teamStats = useMemo(() => {
		return {
			present: 12,
			late: 3,
			absent: 1,
			onLeave: 2,
			exceptions: [
				{ name: "John Doe", type: "Late", detail: "Clocked in at 09:42 AM (after 09:30 AM)", time: "09:42 AM" },
				{ name: "Sarah Smith", type: "Late", detail: "Clocked in at 09:51 AM (after 09:30 AM)", time: "09:51 AM" },
				{ name: "David Miller", type: "Absent", detail: "No check-in detected", time: "-" },
				{ name: "Emily Davis", type: "HalfDay", detail: "Worked less than 4.5 hours", time: "02:15 PM" }
			]
		};
	}, []);

	return (
		<main className="mx-auto max-w-2xl px-4 py-8 bg-background">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Clock className="h-5 w-5 text-teal-600" />
						Attendance Capture
					</h1>
					<p className="text-xs text-muted-foreground">Selfie Verification & Geolocation</p>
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

			{/* Sub Navigation Tabs */}
			<div className="mb-6 flex gap-2 border-b border-border/60 pb-px">
				<button
					onClick={() => setActiveTab("clock")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "clock" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Clock className="h-4 w-4" /> Clock In/Out
				</button>
				<button
					onClick={() => setActiveTab("history")}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
						activeTab === "history" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Calendar className="h-4 w-4" /> Attendance Logs
				</button>
				{activeRole !== "Employee" && (
					<button
						onClick={() => setActiveTab("team")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 ${
							activeTab === "team" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<BarChart2 className="h-4 w-4" /> Team Exceptions
					</button>
				)}
			</div>

			{activeTab === "clock" && (
				<div className="space-y-6">
					{/* Active Working State Card */}
					<div className="rounded-2xl bg-gradient-to-br from-card to-card/50 border border-border p-6 shadow-md text-center">
						{isClockedIn ? (
							<div className="space-y-3">
								<div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/10 px-3 py-1 text-xs font-black text-teal-600">
									<span className="h-2 w-2 animate-ping rounded-full bg-teal-500"></span>
									Active Working Session
								</div>
								<h2 className="text-4xl font-black text-foreground tracking-tight tabular-nums">{formattedTimer}</h2>
								<p className="text-xs text-muted-foreground">Clocked In at: {new Date(activeRecord?.clockInTime!).toLocaleTimeString()}</p>
								<div className="pt-4 flex justify-center">
									<button
										onClick={handleClockOut}
										disabled={isSubmitting}
										className="flex items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-6 py-3 text-sm font-bold text-white transition-all shadow-md hover:shadow-lg"
									>
										<LogOut className="h-4 w-4" /> Clock Out
									</button>
								</div>
							</div>
						) : activeRecord?.clockOutTime ? (
							<div className="space-y-3 p-4">
								<CheckCircle className="mx-auto h-12 w-12 text-teal-500 animate-fade-in" />
								<h2 className="text-lg font-bold text-foreground">Working Day Completed</h2>
								<p className="text-sm text-muted-foreground max-w-sm mx-auto">
									Your session for today has closed. Total productive time: <strong>{activeRecord.productiveHours} hrs</strong> (overtime: <strong>{activeRecord.overtimeHours} hrs</strong>).
								</p>
								<div className="pt-4 flex justify-center">
									<button
										onClick={handleResetTodayAttendance}
										disabled={isSubmitting}
										className="flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-50 px-5 py-2.5 text-xs font-bold text-white transition-all shadow-md hover:shadow-lg cursor-pointer"
									>
										<Sparkles className="h-4 w-4" /> Reset Today's Session (Testing)
									</button>
								</div>
							</div>
						) : (
								<div className="space-y-6 py-4">
								{/* Camera Error Banner */}
								{cameraError && (
									<div className="mx-auto max-w-sm rounded-xl border border-orange-500/30 bg-orange-500/10 p-4 text-left space-y-2">
										<div className="flex items-start gap-2">
											<AlertTriangle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
											<div className="space-y-1.5">
												<p className="text-xs font-bold text-orange-700 dark:text-orange-400">Camera Access Blocked</p>
												{cameraError.split('\n').map((line, i) => (
													<p key={i} className="text-[11px] text-orange-600 dark:text-orange-300 leading-relaxed font-mono">
														{line}
													</p>
												))}
											</div>
										</div>
										<div className="pl-6 mt-2 border-t border-orange-500/20 pt-2 space-y-1">
											<p className="text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">Quick Fix Steps</p>
											<ol className="text-[11px] text-orange-600 dark:text-orange-300 space-y-1 list-decimal list-inside leading-relaxed">
												<li>Stop the dev server (Ctrl+C)</li>
												<li>Run: <code className="bg-orange-500/20 px-1 rounded font-mono">npm run dev:https</code></li>
												<li>Open <code className="bg-orange-500/20 px-1 rounded font-mono">https://192.168.23.1:3000</code></li>
												<li>Click <strong>Advanced → Proceed anyway</strong> on the cert warning</li>
												<li>Try opening camera again ✓</li>
											</ol>
										</div>
									</div>
								)}
								{/* Selfie Capture Box */}
								<div className="mx-auto max-w-[240px] rounded-xl overflow-hidden border border-border bg-muted/30 aspect-square flex flex-col items-center justify-center relative shadow-inner">
									{selfieCaptured ? (
										<div className="relative w-full h-full group">
											<img src={selfieCaptured} alt="Selfie preview" className="h-full w-full object-cover animate-fade-in" />
											<button
												onClick={handleRetake}
												className="absolute bottom-2 right-2 rounded-lg bg-black/60 hover:bg-black/80 px-2 py-1 text-[10px] font-bold text-white transition-all backdrop-blur-xs cursor-pointer"
											>
												Retake
											</button>
										</div>
									) : cameraStream ? (
										<div className="w-full h-full bg-black flex flex-col items-center justify-center text-white relative">
											<video 
												ref={videoRef} 
												autoPlay 
												playsInline 
												muted 
												className="w-full h-full object-cover"
											/>
											<button
												onClick={handleCapture}
												className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-orange-500 hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white transition-all shadow-md cursor-pointer"
											>
												Capture Photo
											</button>
											<button
												onClick={() => setCameraStream(false)}
												className="absolute top-2 right-2 rounded-full bg-black/60 hover:bg-black/80 p-1 text-white transition-all cursor-pointer"
												title="Close Camera"
											>
												<X className="h-4 w-4" />
											</button>
										</div>
									) : (
										<div className="p-6 text-center space-y-2">
											<Camera className="mx-auto h-8 w-8 text-muted-foreground" />
											<p className="text-xs text-muted-foreground font-medium">Capture a verified selfie to register clock-in.</p>
											<button
												onClick={() => setCameraStream(true)}
												className="rounded-lg border border-input bg-background hover:bg-muted px-3 py-1.5 text-xs font-semibold transition-all text-foreground cursor-pointer"
											>
												Open Camera
											</button>
										</div>
									)}
								</div>

								{/* Telemetry Info */}
								<div className="max-w-sm mx-auto grid grid-cols-2 gap-3 text-left text-xs bg-muted/20 border border-border/50 rounded-xl p-4">
									<div className="flex items-start gap-1.5">
										<MapPin className="h-4 w-4 text-teal-600 mt-0.5" />
										<div>
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Coordinates</span>
											<span className="font-semibold text-foreground">{coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : "Fetching..."}</span>
										</div>
									</div>
									<div className="flex items-start gap-1.5">
										<Monitor className="h-4 w-4 text-teal-600 mt-0.5" />
										<div>
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Network IP</span>
											<span className="font-semibold text-foreground">{ipAddress}</span>
										</div>
									</div>
								</div>

								<div className="flex justify-center">
									<button
										onClick={handleClockIn}
										disabled={isSubmitting}
										className="flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-6 py-3 text-sm font-bold text-white transition-all shadow-md hover:shadow-lg"
									>
										<LogIn className="h-4 w-4" /> Clock In Now
									</button>
								</div>
							</div>
						)}
					</div>

					{/* Scheduled Shift Card */}
					<div className="rounded-2xl border border-border bg-card p-5 shadow-soft flex items-center justify-between">
						<div className="flex items-center gap-3">
							<div className="rounded-lg bg-orange-500/10 p-2.5">
								<Calendar className="h-5 w-5 text-orange-600" />
							</div>
							<div>
								<span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Scheduled Shift</span>
								<h3 className="text-sm font-bold text-foreground">General Shift (9:00 AM - 6:00 PM)</h3>
							</div>
						</div>
						<span className="rounded bg-teal-500/10 px-2 py-0.5 text-[10px] font-black text-teal-600 uppercase tracking-wide">Regular</span>
					</div>
				</div>
			)}

			{activeTab === "history" && (
				<div className="space-y-4">
					<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Personal Attendance History</h2>
					{logs.length === 0 ? (
						<p className="text-sm text-muted-foreground py-6 text-center">No attendance logs found.</p>
					) : (
						<div className="space-y-2">
							{logs.map((log) => {
								const timeIn = log.clockInTime ? new Date(log.clockInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-";
								const timeOut = log.clockOutTime ? new Date(log.clockOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-";
								return (
									<div key={log.id} className="rounded-xl border border-border bg-card p-4 shadow-soft hover:shadow-md transition-all flex justify-between items-center text-sm">
										<div className="space-y-1">
											<div className="flex items-center gap-2">
												<span className="font-bold text-foreground">{new Date(log.date).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</span>
												<span className={`rounded-full px-2 py-0.5 text-[9px] font-black uppercase ${
													log.status === "Present" ? "bg-teal-500/10 text-teal-600" :
													log.status === "Late" ? "bg-orange-500/10 text-orange-600" : "bg-red-500/10 text-red-600"
												}`}>{log.status}</span>
											</div>
											<p className="text-xs text-muted-foreground">In: <strong className="text-foreground">{timeIn}</strong> &bull; Out: <strong className="text-foreground">{timeOut}</strong></p>
											{log.hasException && (
												<span className="inline-flex items-center gap-1 text-[10px] text-red-600 font-semibold mt-1">
													<AlertTriangle className="h-3 w-3" /> {log.exceptionReason}
												</span>
											)}
										</div>
										<div className="text-right">
											<span className="text-xs uppercase font-bold text-muted-foreground block">Productive</span>
											<span className="text-base font-black text-foreground">{log.productiveHours} hrs</span>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</div>
			)}

			{activeTab === "team" && activeRole !== "Employee" && (
				<div className="space-y-6 animate-fade-in">
					{/* Grid summary stats */}
					<div className="grid grid-cols-4 gap-2 text-center">
						<div className="rounded-xl bg-card border border-border/80 p-3 shadow-soft">
							<span className="text-2xl font-black text-teal-600">{teamStats.present}</span>
							<span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-1">Present</span>
						</div>
						<div className="rounded-xl bg-card border border-border/80 p-3 shadow-soft">
							<span className="text-2xl font-black text-orange-600">{teamStats.late}</span>
							<span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-1">Late</span>
						</div>
						<div className="rounded-xl bg-card border border-border/80 p-3 shadow-soft">
							<span className="text-2xl font-black text-red-600">{teamStats.absent}</span>
							<span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-1">Absent</span>
						</div>
						<div className="rounded-xl bg-card border border-border/80 p-3 shadow-soft">
							<span className="text-2xl font-black text-muted-foreground">{teamStats.onLeave}</span>
							<span className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wide mt-1">Leave</span>
						</div>
					</div>

					{/* Exception List */}
					<div className="space-y-3">
						<h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
							<Shield className="h-4 w-4 text-orange-600" /> Compliance Exceptions (Today)
						</h3>

						<div className="space-y-2">
							{teamStats.exceptions.map((ex, idx) => (
								<div key={idx} className="rounded-xl border border-border bg-card p-4 shadow-soft hover:shadow-md transition-shadow flex items-start gap-3">
									<div className="rounded-lg bg-orange-500/10 p-2 mt-0.5">
										<ShieldAlert className="h-4 w-4 text-orange-600" />
									</div>
									<div className="flex-grow space-y-1">
										<div className="flex items-center justify-between">
											<h4 className="text-sm font-bold text-foreground">{ex.name}</h4>
											<span className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
												ex.type === "Late" ? "bg-orange-500/10 text-orange-600" :
												ex.type === "Absent" ? "bg-red-500/10 text-red-600" : "bg-blue-500/10 text-blue-600"
											}`}>{ex.type}</span>
										</div>
										<p className="text-xs text-muted-foreground leading-normal">{ex.detail}</p>
										{ex.time !== "-" && (
											<span className="block text-[10px] font-medium text-muted-foreground">Logged: {ex.time}</span>
										)}
									</div>
								</div>
							))}
						</div>
					</div>
				</div>
			)}
		</main>
	);
}
