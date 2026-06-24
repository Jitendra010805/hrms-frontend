import { gql } from "@apollo/client";

export const UPDATE_TRAINING_PROGRESS = gql`
  mutation UpdateTrainingProgress($request: UpdateTrainingProgressRequestInput!) {
    updateTrainingProgress(request: $request) {
      success
      message
      statusCode
      data {
        trainingModuleId
        progressPercentage
        isCompleted
        success
      }
    }
  }
`;

export const CREATE_SOCIAL_RECOGNITION = gql`
  mutation CreateSocialRecognition($request: CreateSocialRecognitionRequestInput!) {
    createSocialRecognition(request: $request) {
      success
      message
      statusCode
      data {
        recognitionId
        success
      }
    }
  }
`;
