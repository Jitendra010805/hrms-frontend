import { gql } from "@apollo/client";

export const CREATE_PAYSLIP = gql`
  mutation CreatePayslip($request: CreatePayslipRequestInput!) {
    createPayslip(request: $request) {
      success
      message
      statusCode
      data {
        payslipId
        netSalary
        success
      }
    }
  }
`;
