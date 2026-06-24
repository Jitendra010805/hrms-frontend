import { gql } from "@apollo/client";

export const UPLOAD_DOCUMENT = gql`
  mutation UploadDocument($request: UploadDocumentRequestInput!) {
    uploadDocument(request: $request) {
      success
      message
      statusCode
      data {
        documentId
        success
      }
    }
  }
`;

export const VERIFY_DOCUMENT = gql`
  mutation VerifyDocument($request: VerifyDocumentRequestInput!) {
    verifyDocument(request: $request) {
      success
      message
      statusCode
      data {
        documentId
        status
        success
      }
    }
  }
`;
