'use client';

import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@apollo/client/react";
import { GET_PAYSLIPS } from "../../graphql/query/payroll";
import { CREATE_PAYSLIP } from "../../graphql/mutation/payroll";
import { GET_TEAM_MEMBERS } from "../../graphql/query/core";
import { PayslipItem } from "../../lib/types/payroll";
import { EmployeeItem } from "../../lib/types/core";
import { AppRole } from "../../lib/types/leave";
import { FileText, DollarSign, Download, Plus, Calendar, User, Eye, Printer, CreditCard, Sparkles, Receipt, Percent } from "lucide-react";

const DEMO_USER_ID = "DEMO_USER_ID";
const ROLES: AppRole[] = ["Employee", "Manager", "HR", "Admin"];

export default function PayrollPage() {
	const [activeRole, setActiveRole] = useState<AppRole>("Employee");
	const [activeTab, setActiveTab] = useState<"history" | "compliance" | "taxDocs" | "generate">("history");
	const [selectedPayslip, setSelectedPayslip] = useState<PayslipItem | null>(null);

	// Form State for creating a payslip
	const [targetUserId, setTargetUserId] = useState("");
	const [payPeriodStart, setPayPeriodStart] = useState("");
	const [payPeriodEnd, setPayPeriodEnd] = useState("");
	const [payDate, setPayDate] = useState("");
	const [baseSalary, setBaseSalary] = useState(5000);
	const [allowances, setAllowances] = useState(500);
	const [taxDeductions, setTaxDeductions] = useState(750);
	const [hra, setHra] = useState(0);
	const [providentFund, setProvidentFund] = useState(0);
	const [socialSecurity, setSocialSecurity] = useState(0);
	const [medicare, setMedicare] = useState(0);
	const [currency, setCurrency] = useState("USD");
	const [country, setCountry] = useState("US");
	const [isSubmitting, setIsSubmitting] = useState(false);

	// GraphQL queries & mutations
	const { data: payslipData, loading: payslipLoading, refetch: refetchPayslips } = useQuery<{
		getPayslips: { success: boolean; data: { payslips: PayslipItem[] } };
	}>(GET_PAYSLIPS, {
		variables: { request: { requestParam: { userId: DEMO_USER_ID } } }
	});

	const { data: teamData } = useQuery<{
		getTeamMembers: { data: { teamMembers: EmployeeItem[] } };
	}>(GET_TEAM_MEMBERS, {
		variables: { request: { requestParam: {} } }
	});

	const [createPayslipMutation] = useMutation(CREATE_PAYSLIP);

	const payslips = payslipData?.getPayslips?.data?.payslips ?? [];
	const teamMembers = teamData?.getTeamMembers?.data?.teamMembers ?? [];

	// Automatically adjust localization settings in form when country is selected
	const handleCountryChange = (c: string) => {
		setCountry(c);
		if (c === "IN") {
			setCurrency("INR");
			setBaseSalary(75000);
			setAllowances(15000);
			setTaxDeductions(9000);
			setHra(30000);
			setProvidentFund(9000);
			setSocialSecurity(0);
			setMedicare(0);
		} else {
			setCurrency("USD");
			setBaseSalary(6000);
			setAllowances(800);
			setTaxDeductions(900);
			setHra(0);
			setProvidentFund(0);
			setSocialSecurity(372);
			setMedicare(87);
		}
	};

	const handleCreatePayslip = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!targetUserId) return;
		setIsSubmitting(true);

		try {
			await createPayslipMutation({
				variables: {
					request: {
						requestParam: {
							userId: targetUserId,
							payPeriodStart: new Date(payPeriodStart).toISOString(),
							payPeriodEnd: new Date(payPeriodEnd).toISOString(),
							payDate: new Date(payDate).toISOString(),
							baseSalary: Number(baseSalary),
							allowances: Number(allowances),
							taxDeductions: Number(taxDeductions),
							hra: Number(hra),
							providentFund: Number(providentFund),
							socialSecurity: Number(socialSecurity),
							medicare: Number(medicare),
							currency,
							country
						}
					}
				}
			});
			refetchPayslips();
			setActiveTab("history");
			// Reset Form
			setTargetUserId("");
			setPayPeriodStart("");
			setPayPeriodEnd("");
			setPayDate("");
		} catch (err) {
			// eslint-disable-next-line no-console
			console.error(err);
		} finally {
			setIsSubmitting(false);
		}
	};

	// Calculate payroll KPI stats
	const payrollKPIs = useMemo(() => {
		if (payslips.length === 0) return { latestGross: 0, latestDeductions: 0, latestNet: 0, ytdGross: 0, ytdDeductions: 0, ytdNet: 0, currency: "USD" };
		const sorted = [...payslips].sort((a, b) => new Date(b.payDate).getTime() - new Date(a.payDate).getTime());
		const latest = sorted[0];
		
		let totalGross = 0;
		let totalDeductions = 0;
		let totalNet = 0;
		
		payslips.forEach(p => {
			totalGross += p.grossSalary;
			totalDeductions += (p.grossSalary - p.netSalary);
			totalNet += p.netSalary;
		});

		return {
			latestGross: latest.grossSalary,
			latestDeductions: latest.grossSalary - latest.netSalary,
			latestNet: latest.netSalary,
			ytdGross: totalGross,
			ytdDeductions: totalDeductions,
			ytdNet: totalNet,
			currency: latest.currency
		};
	}, [payslips]);

	const handlePrint = () => {
		window.print();
	};

	return (
		<main className="mx-auto max-w-3xl px-4 py-8 bg-background print:bg-white print:p-0 print:m-0">
			{/* Top Bar / Role Switcher */}
			<div className="mb-8 flex items-center justify-between rounded-2xl bg-gradient-to-r from-teal-500/10 to-orange-500/10 p-4 border border-border/50 print:hidden">
				<div>
					<h1 className="text-xl font-bold bg-gradient-to-r from-teal-600 to-orange-600 bg-clip-text text-transparent flex items-center gap-2">
						<DollarSign className="h-5 w-5 text-teal-600" />
						Payroll Dashboard
					</h1>
					<p className="text-xs text-muted-foreground">Itemized Payslips & Compensation</p>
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
			<div className="mb-6 flex gap-2 border-b border-border/60 pb-px print:hidden overflow-x-auto">
				<button
					onClick={() => { setActiveTab("history"); setSelectedPayslip(null); }}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "history" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<FileText className="h-4 w-4" /> Payslip History
				</button>
				<button
					onClick={() => { setActiveTab("compliance"); setSelectedPayslip(null); }}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "compliance" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<Percent className="h-4 w-4" /> Compliance Tracker
				</button>
				<button
					onClick={() => { setActiveTab("taxDocs"); setSelectedPayslip(null); }}
					className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
						activeTab === "taxDocs" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
					}`}
				>
					<FileText className="h-4 w-4" /> Tax Documents
				</button>
				{activeRole !== "Employee" && (
					<button
						onClick={() => setActiveTab("generate")}
						className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-all border-b-2 shrink-0 ${
							activeTab === "generate" ? "border-orange-500 text-orange-600 font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
						}`}
					>
						<Plus className="h-4 w-4" /> Generate Payslip
					</button>
				)}
			</div>

			{/* History Tab */}
			{activeTab === "history" && !selectedPayslip && (
				<div className="space-y-6 print:hidden">
					{/* KPI Summary Cards */}
					{payslips.length > 0 && (
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-1">YTD Gross Earnings</span>
								<span className="text-xl font-black text-foreground">
									{payrollKPIs.currency} {payrollKPIs.ytdGross.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
								<p className="text-[10px] text-muted-foreground mt-1 font-semibold">Latest: {payrollKPIs.currency} {payrollKPIs.latestGross?.toLocaleString([], { minimumFractionDigits: 2 })}</p>
							</div>
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block mb-1">YTD Total Deductions</span>
								<span className="text-xl font-black text-red-600">
									{payrollKPIs.currency} {payrollKPIs.ytdDeductions.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
								<p className="text-[10px] text-muted-foreground mt-1 font-semibold">Latest: {payrollKPIs.currency} {payrollKPIs.latestDeductions?.toLocaleString([], { minimumFractionDigits: 2 })}</p>
							</div>
							<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft">
								<span className="text-[10px] font-black uppercase tracking-wider text-teal-800 block mb-1">YTD Net Pay</span>
								<span className="text-xl font-black text-teal-600">
									{payrollKPIs.currency} {payrollKPIs.ytdNet.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
								<p className="text-[10px] text-muted-foreground mt-1 font-semibold">Latest: {payrollKPIs.currency} {payrollKPIs.latestNet?.toLocaleString([], { minimumFractionDigits: 2 })}</p>
							</div>
						</div>
					)}

					<div className="space-y-4">
						<h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">My Pay Slips</h2>
						{payslipLoading ? (
							<p className="text-sm text-muted-foreground text-center py-8">Loading payslips...</p>
						) : payslips.length === 0 ? (
							<p className="text-sm text-muted-foreground text-center py-8">No payslip records found.</p>
						) : (
						<div className="grid gap-3">
							{payslips.map((slip) => (
								<div
									key={slip.id}
									className="rounded-2xl border border-border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between"
								>
									<div className="flex items-center gap-3">
										<div className="rounded-xl bg-teal-500/10 p-2.5">
											<Receipt className="h-5 w-5 text-teal-600" />
										</div>
										<div>
											<h3 className="text-sm font-bold text-foreground">
												Pay Date: {new Date(slip.payDate).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
											</h3>
											<p className="text-xs text-muted-foreground">
												Period: {new Date(slip.payPeriodStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} - {new Date(slip.payPeriodEnd).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
											</p>
										</div>
									</div>
									<div className="flex items-center gap-4">
										<div className="text-right">
											<span className="text-[10px] uppercase font-bold text-muted-foreground block">Net Pay</span>
											<span className="text-base font-black text-foreground">
												{slip.currency} {slip.netSalary.toLocaleString([], { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
											</span>
										</div>
										<button
											onClick={() => setSelectedPayslip(slip)}
											className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white p-2 transition-all flex items-center gap-1.5 text-xs font-bold"
										>
											<Eye className="h-3.5 w-3.5" /> View
										</button>
									</div>
								</div>
							))}
						</div>
					)}
					</div>
				</div>
			)}

			{/* Compliance Tracker Tab */}
			{activeTab === "compliance" && (
				<div className="space-y-6 print:hidden">
					<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
						<h3 className="text-sm font-bold text-foreground mb-1">Global Statutory Compliance Dashboard</h3>
						<p className="text-xs text-muted-foreground">Tracking statutory employer/employee tax matchings and social contributions</p>
					</div>

					<div className="grid md:grid-cols-2 gap-6">
						{/* United States Compliance */}
						<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft space-y-4">
							<div className="flex items-center justify-between border-b border-border/40 pb-2">
								<h4 className="text-xs font-bold text-foreground uppercase tracking-wider">US Statutory Compliance (FICA)</h4>
								<span className="bg-blue-500/10 text-blue-600 rounded px-1.5 py-0.5 text-[9px] font-bold">Active</span>
							</div>

							<div className="space-y-3.5 text-xs">
								{/* Social Security */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Social Security (OASDI)</span>
										<span className="text-foreground">6.2% Employee | 6.2% Employer</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-blue-600 rounded-full" style={{ width: "62%" }}></div>
									</div>
								</div>

								{/* Medicare */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Medicare Tax</span>
										<span className="text-foreground">1.45% Employee | 1.45% Employer</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-indigo-600 rounded-full" style={{ width: "14.5%" }}></div>
									</div>
								</div>

								{/* FUTA */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Federal Unemployment (FUTA)</span>
										<span className="text-foreground">0.0% Employee | 0.6% Employer</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-purple-600 rounded-full" style={{ width: "6%" }}></div>
									</div>
								</div>

								<div className="bg-muted/10 border border-border/40 rounded-xl p-3 text-[11px] leading-relaxed text-muted-foreground">
									<strong className="text-foreground">Note:</strong> FICA rates are matched 1:1 by Workflow People Corp up to the annual wage base limit of $168,600.
								</div>
							</div>
						</div>

						{/* India Compliance */}
						<div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 shadow-soft space-y-4">
							<div className="flex items-center justify-between border-b border-border/40 pb-2">
								<h4 className="text-xs font-bold text-foreground uppercase tracking-wider">India Statutory Compliance</h4>
								<span className="bg-emerald-500/10 text-emerald-600 rounded px-1.5 py-0.5 text-[9px] font-bold">Active</span>
							</div>

							<div className="space-y-3.5 text-xs">
								{/* Provident Fund */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Employee Provident Fund (EPF)</span>
										<span className="text-foreground">12.0% Employee | 12.0% Employer</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-emerald-600 rounded-full" style={{ width: "80%" }}></div>
									</div>
								</div>

								{/* ESI */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Employee State Insurance (ESIC)</span>
										<span className="text-foreground">0.75% Employee | 3.25% Employer</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-teal-600 rounded-full" style={{ width: "20%" }}></div>
									</div>
								</div>

								{/* Professional Tax */}
								<div className="space-y-1">
									<div className="flex justify-between font-semibold">
										<span>Professional Tax & LWF</span>
										<span className="text-foreground">Fixed INR 200/mo</span>
									</div>
									<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
										<div className="h-full bg-cyan-600 rounded-full" style={{ width: "10%" }}></div>
									</div>
								</div>

								<div className="bg-muted/10 border border-border/40 rounded-xl p-3 text-[11px] leading-relaxed text-muted-foreground">
									<strong className="text-foreground">Note:</strong> EPF calculations are computed on basic salary with administrative charges fully covered by the employer.
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Tax Documents Tab */}
			{activeTab === "taxDocs" && (
				<div className="space-y-4 print:hidden">
					<div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
						<h3 className="text-sm font-bold text-foreground mb-1">Annual Tax Statement Center</h3>
						<p className="text-xs text-muted-foreground">Retrieve, view, and download annual income reports for tax filing</p>
					</div>

					<div className="grid gap-3">
						<div className="rounded-2xl border border-border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between">
							<div className="flex items-center gap-3">
								<div className="rounded-xl bg-orange-500/10 p-2.5">
									<FileText className="h-5 w-5 text-orange-600" />
								</div>
								<div>
									<h3 className="text-sm font-bold text-foreground">FY 2025 Form W-2 / Form 16</h3>
									<p className="text-xs text-muted-foreground">Annual Wage and Tax Statement (PDF)</p>
								</div>
							</div>
							<button
								onClick={() => alert("Downloading FY 2025 Tax Statement (PDF)...")}
								className="rounded-lg border border-input bg-background hover:bg-muted p-2.5 text-foreground transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Download className="h-3.5 w-3.5" /> Download
							</button>
						</div>

						<div className="rounded-2xl border border-border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between">
							<div className="flex items-center gap-3">
								<div className="rounded-xl bg-orange-500/10 p-2.5">
									<FileText className="h-5 w-5 text-orange-600" />
								</div>
								<div>
									<h3 className="text-sm font-bold text-foreground">FY 2024 Form W-2 / Form 16</h3>
									<p className="text-xs text-muted-foreground">Annual Wage and Tax Statement (PDF)</p>
								</div>
							</div>
							<button
								onClick={() => alert("Downloading FY 2024 Tax Statement (PDF)...")}
								className="rounded-lg border border-input bg-background hover:bg-muted p-2.5 text-foreground transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Download className="h-3.5 w-3.5" /> Download
							</button>
						</div>

						<div className="rounded-2xl border border-border bg-card p-4 hover:shadow-md transition-all flex items-center justify-between">
							<div className="flex items-center gap-3">
								<div className="rounded-xl bg-orange-500/10 p-2.5">
									<FileText className="h-5 w-5 text-orange-600" />
								</div>
								<div>
									<h3 className="text-sm font-bold text-foreground">Form 1095-C (Health Coverage)</h3>
									<p className="text-xs text-muted-foreground">Employer-Provided Health Insurance Offer and Coverage</p>
								</div>
							</div>
							<button
								onClick={() => alert("Downloading Form 1095-C Statement (PDF)...")}
								className="rounded-lg border border-input bg-background hover:bg-muted p-2.5 text-foreground transition-all flex items-center gap-1 text-xs font-bold shadow-sm"
							>
								<Download className="h-3.5 w-3.5" /> Download
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Details/Payslip View Modal */}
			{selectedPayslip && (
				<div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-lg space-y-6 animate-fade-in relative print:border-none print:shadow-none print:p-0">
					{/* Modal Close for Screen */}
					<button
						onClick={() => setSelectedPayslip(null)}
						className="absolute top-4 right-4 rounded-lg bg-muted/60 hover:bg-muted p-2 text-muted-foreground hover:text-foreground transition-all print:hidden"
					>
						Close
					</button>

					{/* Header */}
					<div className="flex flex-col md:flex-row md:justify-between border-b border-border/80 pb-6 gap-4">
						<div>
							<h2 className="text-2xl font-black tracking-tight text-foreground">WORKFLOW PEOPLE CORP</h2>
							<p className="text-xs text-muted-foreground">100 Pine Street, San Francisco, CA 94111, USA</p>
							<p className="text-xs text-muted-foreground">Email: payroll@workflow.com &bull; Tel: +1 (555) 019-9000</p>
						</div>
						<div className="md:text-right">
							<span className="rounded bg-teal-500/10 px-2.5 py-1 text-xs font-black text-teal-600 uppercase tracking-wide inline-block mb-2">
								{selectedPayslip.status}
							</span>
							<h3 className="text-lg font-black text-foreground">PAYSLIP RECEIPT</h3>
							<p className="text-xs text-muted-foreground">Slip ID: {selectedPayslip.id?.substring(0, 18)}...</p>
						</div>
					</div>

					{/* Metadata Info Grid */}
					<div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/20 border border-border/50 rounded-xl p-4 text-xs">
						<div>
							<span className="text-[10px] uppercase font-bold text-muted-foreground block">Employee Name</span>
							<span className="font-bold text-foreground">{selectedPayslip.fullName}</span>
						</div>
						<div>
							<span className="text-[10px] uppercase font-bold text-muted-foreground block">Employee ID</span>
							<span className="font-bold text-foreground">{selectedPayslip.userId}</span>
						</div>
						<div>
							<span className="text-[10px] uppercase font-bold text-muted-foreground block">Pay Period</span>
							<span className="font-semibold text-foreground">
								{new Date(selectedPayslip.payPeriodStart).toLocaleDateString([], { month: 'short', day: 'numeric' })} - {new Date(selectedPayslip.payPeriodEnd).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
							</span>
						</div>
						<div>
							<span className="text-[10px] uppercase font-bold text-muted-foreground block">Payment Date</span>
							<span className="font-semibold text-foreground">
								{new Date(selectedPayslip.payDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
							</span>
						</div>
					</div>

					{/* Breakdown Grid */}
					<div className="grid md:grid-cols-2 gap-6 text-sm">
						{/* Earnings */}
						<div className="space-y-3">
							<h3 className="font-black text-xs uppercase tracking-wider text-teal-600 pb-2 border-b border-border">Earnings</h3>
							<div className="flex justify-between py-1">
								<span className="text-muted-foreground">Basic Salary</span>
								<span className="font-medium text-foreground">
									{selectedPayslip.currency} {selectedPayslip.baseSalary.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
							{selectedPayslip.country === "IN" && (
								<div className="flex justify-between py-1">
									<span className="text-muted-foreground">House Rent Allowance (HRA)</span>
									<span className="font-medium text-foreground">
										{selectedPayslip.currency} {selectedPayslip.hra.toLocaleString([], { minimumFractionDigits: 2 })}
									</span>
								</div>
							)}
							<div className="flex justify-between py-1">
								<span className="text-muted-foreground">Allowances</span>
								<span className="font-medium text-foreground">
									{selectedPayslip.currency} {selectedPayslip.allowances.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
							<div className="flex justify-between pt-2 border-t border-dashed border-border/80 font-bold">
								<span>Gross Earnings</span>
								<span>
									{selectedPayslip.currency} {selectedPayslip.grossSalary.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
						</div>

						{/* Deductions */}
						<div className="space-y-3">
							<h3 className="font-black text-xs uppercase tracking-wider text-red-600 pb-2 border-b border-border">Deductions</h3>
							<div className="flex justify-between py-1">
								<span className="text-muted-foreground">Income Tax Deductions</span>
								<span className="font-medium text-foreground text-red-600">
									- {selectedPayslip.currency} {selectedPayslip.taxDeductions.toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
							{selectedPayslip.country === "IN" && (
								<div className="flex justify-between py-1">
									<span className="text-muted-foreground">Provident Fund (PF)</span>
									<span className="font-medium text-red-600">
										- {selectedPayslip.currency} {selectedPayslip.providentFund.toLocaleString([], { minimumFractionDigits: 2 })}
									</span>
								</div>
							)}
							{selectedPayslip.country === "US" && (
								<>
									<div className="flex justify-between py-1">
										<span className="text-muted-foreground">Social Security Tax</span>
										<span className="font-medium text-red-600">
											- {selectedPayslip.currency} {selectedPayslip.socialSecurity.toLocaleString([], { minimumFractionDigits: 2 })}
										</span>
									</div>
									<div className="flex justify-between py-1">
										<span className="text-muted-foreground">Medicare Tax</span>
										<span className="font-medium text-red-600">
											- {selectedPayslip.currency} {selectedPayslip.medicare.toLocaleString([], { minimumFractionDigits: 2 })}
										</span>
									</div>
								</>
							)}
							<div className="flex justify-between pt-2 border-t border-dashed border-border/80 font-bold">
								<span>Total Deductions</span>
								<span className="text-red-600">
									{selectedPayslip.currency} {(selectedPayslip.taxDeductions + selectedPayslip.providentFund + selectedPayslip.socialSecurity + selectedPayslip.medicare).toLocaleString([], { minimumFractionDigits: 2 })}
								</span>
							</div>
						</div>
					</div>

					{/* Summary Net Pay Block */}
					<div className="rounded-xl bg-gradient-to-br from-teal-500/10 to-teal-500/20 border border-teal-500/30 p-5 flex flex-col md:flex-row items-center justify-between text-center md:text-left gap-4">
						<div>
							<h4 className="text-xs uppercase font-bold text-teal-800">Net Take-Home Salary</h4>
							<p className="text-xs text-muted-foreground">Transferred directly to your designated bank account</p>
						</div>
						<div className="text-2xl font-black text-teal-800 tracking-tight">
							{selectedPayslip.currency} {selectedPayslip.netSalary.toLocaleString([], { minimumFractionDigits: 2 })}
						</div>
					</div>

					{/* Print / Export Actions */}
					<div className="pt-4 border-t border-border flex justify-end gap-3 print:hidden">
						<button
							onClick={() => setSelectedPayslip(null)}
							className="rounded-xl border border-input bg-background hover:bg-muted px-4 py-2 text-xs font-bold text-foreground transition-all"
						>
							Back to History
						</button>
						<button
							onClick={handlePrint}
							className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 text-xs font-bold transition-all flex items-center gap-1.5"
						>
							<Printer className="h-4 w-4" /> Print / Save PDF
						</button>
					</div>
				</div>
			)}

			{/* Generate Payslip Tab (HR/Admin) */}
			{activeTab === "generate" && activeRole !== "Employee" && (
				<form onSubmit={handleCreatePayslip} className="rounded-2xl border border-border bg-card p-6 shadow-soft space-y-6 print:hidden">
					<div className="flex items-center gap-2 pb-2 border-b border-border">
						<CreditCard className="h-5 w-5 text-orange-500" />
						<div>
							<h3 className="text-sm font-bold text-foreground">Create Employee Payslip</h3>
							<p className="text-xs text-muted-foreground">Compute and record compensation disbursements</p>
						</div>
					</div>

					<div className="grid md:grid-cols-2 gap-4">
						{/* Employee Select */}
						<div className="space-y-1">
							<label className="text-xs font-bold text-muted-foreground uppercase">Employee</label>
							<select
								value={targetUserId}
								onChange={(e) => setTargetUserId(e.target.value)}
								required
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
							>
								<option value="">Select Employee...</option>
								{teamMembers.map((member) => (
									<option key={member.id} value={member.id}>{member.fullName} ({member.designation} - {member.country})</option>
								))}
							</select>
						</div>

						{/* Country Select */}
						<div className="space-y-1">
							<label className="text-xs font-bold text-muted-foreground uppercase">Tax Location / Country</label>
							<select
								value={country}
								onChange={(e) => handleCountryChange(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
							>
								<option value="US">United States (USD)</option>
								<option value="IN">India (INR)</option>
							</select>
						</div>

						{/* Pay Period Start */}
						<div className="space-y-1">
							<label className="text-xs font-bold text-muted-foreground uppercase">Period Start Date</label>
							<input
								type="date"
								required
								value={payPeriodStart}
								onChange={(e) => setPayPeriodStart(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
							/>
						</div>

						{/* Pay Period End */}
						<div className="space-y-1">
							<label className="text-xs font-bold text-muted-foreground uppercase">Period End Date</label>
							<input
								type="date"
								required
								value={payPeriodEnd}
								onChange={(e) => setPayPeriodEnd(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
							/>
						</div>

						{/* Pay Date */}
						<div className="space-y-1">
							<label className="text-xs font-bold text-muted-foreground uppercase">Disbursement Date</label>
							<input
								type="date"
								required
								value={payDate}
								onChange={(e) => setPayDate(e.target.value)}
								className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
							/>
						</div>
					</div>

					<div className="border-t border-border pt-4">
						<h4 className="font-bold text-xs uppercase text-teal-600 mb-3">Itemized Salary Matrix ({currency})</h4>
						<div className="grid md:grid-cols-3 gap-4">
							<div className="space-y-1">
								<label className="text-[10px] font-bold text-muted-foreground uppercase">Base Salary</label>
								<input
									type="number"
									required
									value={baseSalary}
									onChange={(e) => setBaseSalary(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>
							{country === "IN" && (
								<div className="space-y-1">
									<label className="text-[10px] font-bold text-muted-foreground uppercase">HRA Allowance</label>
									<input
										type="number"
										value={hra}
										onChange={(e) => setHra(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							)}
							<div className="space-y-1">
								<label className="text-[10px] font-bold text-muted-foreground uppercase">Allowances</label>
								<input
									type="number"
									required
									value={allowances}
									onChange={(e) => setAllowances(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>
							<div className="space-y-1">
								<label className="text-[10px] font-bold text-muted-foreground uppercase">Tax Deductions</label>
								<input
									type="number"
									required
									value={taxDeductions}
									onChange={(e) => setTaxDeductions(Number(e.target.value))}
									className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
								/>
							</div>
							{country === "IN" && (
								<div className="space-y-1">
									<label className="text-[10px] font-bold text-muted-foreground uppercase">Provident Fund (PF)</label>
									<input
										type="number"
										value={providentFund}
										onChange={(e) => setProvidentFund(Number(e.target.value))}
										className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
									/>
								</div>
							)}
							{country === "US" && (
								<>
									<div className="space-y-1">
										<label className="text-[10px] font-bold text-muted-foreground uppercase">Social Security Tax</label>
										<input
											type="number"
											value={socialSecurity}
											onChange={(e) => setSocialSecurity(Number(e.target.value))}
											className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
										/>
									</div>
									<div className="space-y-1">
										<label className="text-[10px] font-bold text-muted-foreground uppercase">Medicare Tax</label>
										<input
											type="number"
											value={medicare}
											onChange={(e) => setMedicare(Number(e.target.value))}
											className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20"
										/>
									</div>
								</>
							)}
						</div>
					</div>

					<div className="border-t border-border pt-4 flex justify-end gap-3">
						<button
							type="button"
							onClick={() => setActiveTab("history")}
							className="rounded-xl border border-input bg-background hover:bg-muted px-4 py-2.5 text-xs font-bold text-foreground transition-all"
						>
							Cancel
						</button>
						<button
							type="submit"
							disabled={isSubmitting}
							className="rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 text-xs font-bold transition-all shadow-md flex items-center gap-1.5"
						>
							<Sparkles className="h-4 w-4" /> {isSubmitting ? "Generating..." : "Disburse Payslip"}
						</button>
					</div>
				</form>
			)}
		</main>
	);
}
