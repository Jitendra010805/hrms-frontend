import { gql } from "@apollo/client";

export const CREATE_OKR_GOAL = gql`
  mutation CreateOKRGoal($request: CreateOKRGoalRequestInput!) {
    createOKRGoal(request: $request) {
      success
      message
      statusCode
      data {
        goalId
        success
      }
    }
  }
`;

export const UPDATE_OKR_GOAL = gql`
  mutation UpdateOKRGoal($request: UpdateOKRGoalRequestInput!) {
    updateOKRGoal(request: $request) {
      success
      message
      statusCode
      data {
        goalId
        success
      }
    }
  }
`;

export const CREATE_PERFORMANCE_REVIEW = gql`
  mutation CreatePerformanceReview($request: CreatePerformanceReviewRequestInput!) {
    createPerformanceReview(request: $request) {
      success
      message
      statusCode
      data {
        reviewId
        success
      }
    }
  }
`;
