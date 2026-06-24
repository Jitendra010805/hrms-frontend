import { gql } from "@apollo/client";

export const GET_ANALYTICS_METRICS = gql`
  query GetAnalyticsMetrics($request: GetAnalyticsMetricsRequestInput!) {
    getAnalyticsMetrics(request: $request) {
      success
      message
      statusCode
      data {
        totalEmployees
        averageAttendanceRate
        okrCompletionRate
        departmentCounts {
          department
          count
        }
        payrollMonthlySpend {
          month
          amount
        }
        okrStatusCounts {
          status
          count
        }
        pipelineCounts {
          stage
          count
        }
        engagementLeaderboard {
          id
          userId
          fullName
          points
          department
          badgeName
        }
      }
    }
  }
`;
