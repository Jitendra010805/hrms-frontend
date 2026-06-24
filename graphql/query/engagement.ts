import { gql } from "@apollo/client";

export const GET_CONTRIBUTIONS = gql`
  query GetContributions($request: GetContributionsRequestInput!) {
    getContributions(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        leaderboard {
          id
          userId
          fullName
          points
          department
          badgeName
        }
      }
    }
  }
`;

export const GET_TRAINING_MODULES = gql`
  query GetTrainingModules($request: GetTrainingModulesRequestInput!) {
    getTrainingModules(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        modules {
          id
          userId
          courseName
          category
          videoUrl
          progressPercentage
          isCompleted
          completedOn
        }
      }
    }
  }
`;

export const GET_SOCIAL_RECOGNITIONS = gql`
  query GetSocialRecognitions($request: GetSocialRecognitionsRequestInput!) {
    getSocialRecognitions(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        feed {
          id
          senderId
          senderName
          receiverId
          receiverName
          message
          coreValue
          dateSent
        }
      }
    }
  }
`;
