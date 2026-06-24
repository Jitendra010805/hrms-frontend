import { gql } from "@apollo/client";

export const CREATE_VALUE_CONTRIBUTION = gql`
  mutation CreateValueContribution($request: CreateValueContributionRequestInput!) {
    createValueContribution(request: $request) {
      success
      message
      statusCode
      data {
        contributionId
        success
      }
    }
  }
`;

export const CLAIM_CONTRIBUTION_ITEM = gql`
  mutation ClaimContributionItem($request: ClaimContributionItemRequestInput!) {
    claimContributionItem(request: $request) {
      success
      message
      statusCode
      data {
        contributionId
        success
      }
    }
  }
`;

export const ACT_ON_VALUE_CONTRIBUTION = gql`
  mutation ActOnValueContribution($request: ActOnValueContributionRequestInput!) {
    actOnValueContribution(request: $request) {
      success
      message
      statusCode
      data {
        contributionId
        success
      }
    }
  }
`;
