import { gql } from "@apollo/client";

export const GET_OKR_GOALS = gql`
  query GetOKRGoals($request: GetOKRGoalsRequestInput!) {
    getOKRGoals(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        goals {
          id
          userId
          fullName
          title
          description
          targetValue
          currentValue
          quarter
          status
        }
      }
    }
  }
`;

export const GET_PERFORMANCE_REVIEWS = gql`
  query GetPerformanceReviews($request: GetPerformanceReviewsRequestInput!) {
    getPerformanceReviews(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        reviews {
          id
          userId
          employeeName
          reviewerId
          reviewerName
          reviewPeriod
          selfRating
          managerRating
          feedback
          submittedAt
        }
      }
    }
  }
`;
