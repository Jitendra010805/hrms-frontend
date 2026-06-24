import { gql } from "@apollo/client";

export const GET_ANNOUNCEMENTS = gql`
  query GetAnnouncements($request: GetAnnouncementsRequestInput!) {
    getAnnouncements(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        announcements {
          id
          title
          content
          category
          priority
          visibilityScope
          targetAudience
          expiryDate
          views
          likes
          acknowledgedUserIds
          createdBy
          createdOn
        }
      }
    }
  }
`;
