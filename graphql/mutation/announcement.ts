import { gql } from "@apollo/client";

export const CREATE_ANNOUNCEMENT = gql`
  mutation CreateAnnouncement($request: CreateAnnouncementRequestInput!) {
    createAnnouncement(request: $request) {
      success
      message
      statusCode
      data {
        announcementId
        success
      }
    }
  }
`;

export const ACKNOWLEDGE_ANNOUNCEMENT = gql`
  mutation AcknowledgeAnnouncement($request: AcknowledgeAnnouncementRequestInput!) {
    acknowledgeAnnouncement(request: $request) {
      success
      message
      statusCode
      data {
        announcementId
        success
      }
    }
  }
`;
