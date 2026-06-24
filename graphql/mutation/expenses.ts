import { gql } from "@apollo/client";

export const CREATE_EXPENSE = gql`
  mutation CreateExpense($request: CreateExpenseRequestInput!) {
    createExpense(request: $request) {
      success
      message
      statusCode
      data {
        expenseId
        success
      }
    }
  }
`;

export const APPROVE_EXPENSE = gql`
  mutation ApproveExpense($request: ApproveExpenseRequestInput!) {
    approveExpense(request: $request) {
      success
      message
      statusCode
      data {
        expenseId
        status
        success
      }
    }
  }
`;
