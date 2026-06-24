import { gql } from "@apollo/client";

// Matches LeaveQuery.GetAllLeaveRequestsAsync on the backend (LeaveFeature.GraphQL)
export const GET_ALL_LEAVE_REQUESTS = gql`
  query getAllLeaveRequests($request: GetAllLeaveRequestsRequestInput!) {
    getAllLeaveRequests(request: $request) {
      success
      message
      statusCode
      data {
        leaveRequests {
          leaveRequestId
          userId
          leaveType
          startDate
          endDate
          totalDays
          reason
          status
          approvalFlow {
            level
            status
            approverName
            comments
            actionedOn
          }
        }
      }
      meta {
        totalCount
        skip
        take
      }
    }
  }
`;

// Matches LeaveQuery.GetLeaveBalancesAsync on the backend
export const GET_LEAVE_BALANCES = gql`
  query getLeaveBalances($request: GetLeaveBalancesRequestInput!) {
    getLeaveBalances(request: $request) {
      success
      message
      statusCode
      data {
        balances {
          leaveType
          total
          used
          pending
          available
          carriedForward
          encashed
        }
      }
    }
  }
`;
