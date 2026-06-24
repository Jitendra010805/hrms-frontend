import { ContributionItem } from "./engagement";

export interface DeptCount {
  department: string;
  count: number;
}

export interface MonthlySpend {
  month: string;
  amount: number;
}

export interface OkrStatusCount {
  status: string;
  count: number;
}

export interface PipelineCount {
  stage: string;
  count: number;
}

export interface AnalyticsMetrics {
  totalEmployees: number;
  averageAttendanceRate: number;
  okrCompletionRate: number;
  departmentCounts: DeptCount[];
  payrollMonthlySpend: MonthlySpend[];
  okrStatusCounts: OkrStatusCount[];
  pipelineCounts: PipelineCount[];
  engagementLeaderboard: ContributionItem[];
}
