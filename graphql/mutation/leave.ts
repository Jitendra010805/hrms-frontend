import { gql } from "@apollo/client";

// Matches LeaveMutation.CreateLeaveRequestAsync — LV-02
export const CREATE_LEAVE_REQUEST = gql`
  mutation createLeaveRequest($request: CreateLeaveRequestRequestInput!) {
    createLeaveRequest(request: $request) {
      success
      message
      statusCode
      data {
        leaveRequestId
      }
    }
  }
`;

// Matches LeaveMutation.CancelLeaveRequestAsync
export const CANCEL_LEAVE_REQUEST = gql`
  mutation cancelLeaveRequest($request: CancelLeaveRequestRequestInput!) {
    cancelLeaveRequest(request: $request) {
      success
      message
      statusCode
      data {
        leaveRequestId
      }
    }
  }
`;

// Matches LeaveMutation.ActOnLeaveRequestAsync — LV-03 (manager/HR approve or reject)
export const ACT_ON_LEAVE_REQUEST = gql`
  mutation actOnLeaveRequest($request: ActOnLeaveRequestRequestInput!) {
    actOnLeaveRequest(request: $request) {
      success
      message
      statusCode
      data {
        leaveRequestId
        status
      }
    }
  }
`;
