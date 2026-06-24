import { gql } from "@apollo/client";

export const GET_USER_DOCUMENTS = gql`
  query GetUserDocuments($request: GetUserDocumentsRequestInput!) {
    getUserDocuments(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        documents {
          id
          userId
          fullName
          fileName
          fileType
          category
          fileUrl
          uploadedAt
          expiryDate
          status
          rejectionReason
          verifiedBy
          verifiedAt
        }
      }
    }
  }
`;
