import { gql } from "@apollo/client";

export const GET_EXPENSES = gql`
  query GetExpenses($request: GetExpensesRequestInput!) {
    getExpenses(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        expenses {
          id
          userId
          fullName
          title
          amount
          category
          claimDate
          receiptUrl
          isMileageClaim
          mileageDistance
          status
          rejectionReason
          approvedBy
          approvedAt
        }
      }
    }
  }
`;
