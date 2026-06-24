import { gql } from "@apollo/client";

export const GET_VALUE_CONTRIBUTIONS = gql`
  query GetValueContributions($request: GetValueContributionsRequestInput!) {
    getValueContributions(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        valueContributions {
          id
          userId
          fullName
          title
          description
          category
          type
          points
          suggestedPoints
          impactLevel
          evidence
          status
          approverComments
          dateCreated
          dateUpdated
        }
      }
    }
  }
`;
