'use client';

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { GET_TEAM_MEMBERS } from "../../graphql/query/core";
import { CREATE_EMPLOYEE } from "../../graphql/mutation/core";
import { EmployeeItem } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { Users, UserPlus, Search, Globe, Mail, Landmark, UserCheck, ShieldAlert } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function TeamPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Manager");
	const [searchTerm, setSearchTerm] = useState("");
	const [filterCountry, setFilterCountry] = useState<string>("All");
	const [showAddForm, setShowAddForm] = useState(false);

	// Form states
	const [fullName, setFullName] = useState("");
	const [designation, setDesignation] = useState("");
	const [department, setDepartment] = useState("");
	const [email, setEmail] = useState("");
	const [country, setCountry] = useState("US");
	const [status, setStatus] = useState("Active");

	const { data, loading, refetch } = useQuery<{ getTeamMembers: { success: boolean; data: { teamMembers: EmployeeItem[] } } }>(
		GET_TEAM_MEMBERS,
		{
			variables: {
				request: activeRole === "Employee"
					? { requestParam: { managerUserId: "MGR_001" } } // Direct peers under same EM
					: { requestParam: {} }, // Manager/HR/Admin: see whole organization
			},
		}
	);

	const [createEmployee, { loading: creating }] = useMutation(CREATE_EMPLOYEE);

	const teamMembers = data?.getTeamMembers?.data?.teamMembers ?? [];

	const filteredMembers = teamMembers.filter((emp) => {
		const matchesSearch =
			emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			emp.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			emp.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			emp.email?.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesCountry = filterCountry === "All" || emp.country === filterCountry;

		return matchesSearch && matchesCountry;
	});

	async function handleAddEmployee(e: React.FormEvent) {
		e.preventDefault();
		if (!fullName || !email) return;

		await createEmployee({
			variables: {
				request: {
					requestParam: {
						fullName,
						designation,
						department,
						email,
						country,
						employmentStatus: status,
						managerUserId: "MGR_001",
						managerName: "Michael Manager"
					},
				},
			},
		});

		// Reset form
		setFullName("");
		setDesignation("");
		setDepartment("");
		setEmail("");
		setCountry("US");
		setStatus("Active");
		setShowAddForm(false);
		refetch();
	}

	if (loading) {
		return (
			<div className="flex h-screen items-center justify-center bg-background">
				<div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
			</div>
		);
	}

	return (
		<main className="mx-auto max-w-2xl px-4 py-8 bg-background">
			{/* Header & Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<Users className="h-5 w-5 text-teal-600" />
						Team Roster
					</h1>
					<p className="text-xs text-muted-foreground">Manager View &bull; Organizational Chart</p>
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

			{/* Filters and Add Employee Trigger */}
			<div className="mb-6 space-y-3">
				<div className="flex gap-2">
					<div className="relative flex-grow">
						<Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
						<input
							type="text"
							placeholder="Search by name, role, department..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="w-full rounded-xl border border-input bg-background pl-9 pr-4 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
						/>
					</div>
					<button
						onClick={() => setShowAddForm(!showAddForm)}
						className="flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-4 py-2 text-sm font-semibold text-white transition-all shadow"
					>
						<UserPlus className="h-4 w-4" /> Add
					</button>
				</div>

				<div className="flex gap-2 justify-end text-xs">
					<button
						onClick={() => setFilterCountry("All")}
						className={`rounded-lg px-3 py-1.5 border transition-all ${
							filterCountry === "All" ? "border-teal-500/30 bg-teal-500/5 text-teal-700 font-semibold" : "border-border hover:bg-muted text-muted-foreground"
						}`}
					>
						All Countries
					</button>
					<button
						onClick={() => setFilterCountry("US")}
						className={`rounded-lg px-3 py-1.5 border transition-all ${
							filterCountry === "US" ? "border-teal-500/30 bg-teal-500/5 text-teal-700 font-semibold" : "border-border hover:bg-muted text-muted-foreground"
						}`}
					>
						United States
					</button>
					<button
						onClick={() => setFilterCountry("IN")}
						className={`rounded-lg px-3 py-1.5 border transition-all ${
							filterCountry === "IN" ? "border-teal-500/30 bg-teal-500/5 text-teal-700 font-semibold" : "border-border hover:bg-muted text-muted-foreground"
						}`}
					>
						India
					</button>
				</div>
			</div>

			{/* Add Employee Form */}
			{showAddForm && (
				<form onSubmit={handleAddEmployee} className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-md space-y-4 animate-fade-in">
					<h3 className="font-bold text-sm text-foreground uppercase tracking-wide border-b border-border pb-2">Add New Team Member</h3>
					<div className="grid grid-cols-2 gap-4">
						<div className="col-span-2">
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Full Name</label>
							<input
								type="text"
								required
								value={fullName}
								onChange={(e) => setFullName(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
							/>
						</div>
						<div>
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Designation</label>
							<input
								type="text"
								value={designation}
								onChange={(e) => setDesignation(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
							/>
						</div>
						<div>
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Department</label>
							<input
								type="text"
								value={department}
								onChange={(e) => setDepartment(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
							/>
						</div>
						<div className="col-span-2">
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Email</label>
							<input
								type="email"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
							/>
						</div>
						<div>
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Country</label>
							<select
								value={country}
								onChange={(e) => setCountry(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none font-medium"
							>
								<option value="US">United States (US)</option>
								<option value="IN">India (IN)</option>
							</select>
						</div>
						<div>
							<label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wide block mb-1">Onboarding Status</label>
							<select
								value={status}
								onChange={(e) => setStatus(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none font-medium"
							>
								<option value="Active">Active</option>
								<option value="Onboarding">Onboarding</option>
								<option value="OnLeave">On Leave</option>
							</select>
						</div>
					</div>
					<div className="flex justify-end gap-2 pt-2">
						<button
							type="button"
							onClick={() => setShowAddForm(false)}
							className="rounded-lg border border-input px-4 py-2 text-xs text-foreground font-semibold hover:bg-muted"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={creating}
							className="rounded-lg bg-orange-500 hover:bg-orange-600 px-4 py-2 text-xs font-semibold text-white transition-all shadow"
						>
							{creating ? "Saving..." : "Save Employee"}
						</button>
					</div>
				</form>
			)}

			{/* Roster Cards List */}
			<div className="space-y-4">
				{filteredMembers.length === 0 ? (
					<div className="text-center py-12 rounded-2xl border border-dashed border-border/70 bg-card">
						<Users className="mx-auto h-12 w-12 text-muted-foreground mb-2" />
						<p className="text-sm text-muted-foreground">No team members match your search filters.</p>
					</div>
				) : (
					filteredMembers.map((emp) => (
						<div key={emp.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft hover:shadow-md transition-shadow relative overflow-hidden">
							<div className="flex items-start justify-between">
								<div>
									<h3 className="font-bold text-foreground text-sm flex items-center gap-1.5">
										{emp.fullName}
										{emp.id === DEMO_USER_ID && <span className="bg-teal-500/10 text-teal-600 rounded px-1.5 py-0.5 text-[9px] font-black uppercase">You</span>}
									</h3>
									<p className="text-xs text-muted-foreground">{emp.designation} &bull; {emp.department}</p>
								</div>
								
								<span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
									emp.employmentStatus === "Active" ? "bg-teal-500/10 text-teal-600" :
									emp.employmentStatus === "Onboarding" ? "bg-orange-500/10 text-orange-600" : "bg-muted text-muted-foreground"
								}`}>
									{emp.employmentStatus}
								</span>
							</div>

							<div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground border-t border-border/50 pt-3">
								<span className="flex items-center gap-1.5">
									<Mail className="h-3.5 w-3.5 text-muted-foreground/70" />
									{emp.email}
								</span>
								<span className="flex items-center gap-1.5">
									<Globe className="h-3.5 w-3.5 text-muted-foreground/70" />
									{emp.country === "IN" ? "India (IN)" : "United States (US)"}
								</span>
								{emp.managerName && (
									<span className="col-span-2 flex items-center gap-1.5 mt-1">
										<Landmark className="h-3.5 w-3.5 text-muted-foreground/70" />
										Reports to: <strong className="text-foreground">{emp.managerName}</strong>
									</span>
								)}
							</div>
						</div>
					))
				)}
			</div>
		</main>
	);
}
