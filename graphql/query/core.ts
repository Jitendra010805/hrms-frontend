import { gql } from "@apollo/client";

export const GET_ONBOARDING_INFO = gql`
  query GetOnboardingInfo($request: GetOnboardingInfoRequestInput!) {
    getOnboardingInfo(request: $request) {
      success
      message
      statusCode
      data {
        userId
        fullName
        profilePicture
        designation
        department
        managerName
        buddyName
        joiningDate
        progressPercentage
        status
        tasks {
          id
          title
          description
          phase
          priority
          dueDate
          assignee
          isCompleted
          completedOn
        }
        welcomeMessages {
          senderName
          senderRole
          message
          videoUrl
        }
        relocationInfo {
          visaStatus
          accommodationDetails
          travelDetails
          allowanceAmount
          localBuddyName
          localBuddyContact
          tickets {
            id
            subject
            status
            createdOn
          }
        }
        teamIntroductions {
          name
          role
          bio
          expertise
          funFact
        }
      }
    }
  }
`;

export const GET_TEAM_MEMBERS = gql`
  query GetTeamMembers($request: GetTeamMembersRequestInput!) {
    getTeamMembers(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        teamMembers {
          id
          fullName
          designation
          department
          employmentStatus
          email
          managerUserId
          managerName
          country
        }
      }
    }
  }
`;

export const GET_ATTENDANCE_LOGS = gql`
  query GetAttendanceLogs($request: GetAttendanceRequestInput!) {
    getAttendanceLogs(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        logs {
          id
          userId
          fullName
          date
          clockInTime
          clockOutTime
          selfieUrl
          clockInLatitude
          clockInLongitude
          clockInIpAddress
          isLocationVerified
          isIpValidated
          productiveHours
          breakHours
          overtimeHours
          scheduledShift
          status
          hasException
          exceptionReason
        }
      }
    }
  }
`;
