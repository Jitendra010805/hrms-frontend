import { gql } from "@apollo/client";

export const GET_PAYSLIPS = gql`
  query GetPayslips($request: GetPayslipsRequestInput!) {
    getPayslips(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        payslips {
          id
          userId
          fullName
          payPeriodStart
          payPeriodEnd
          payDate
          currency
          country
          baseSalary
          hra
          allowances
          taxDeductions
          providentFund
          socialSecurity
          medicare
          grossSalary
          netSalary
          status
        }
      }
    }
  }
`;
