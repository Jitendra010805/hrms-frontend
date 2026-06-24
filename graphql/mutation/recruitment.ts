import { gql } from "@apollo/client";

export const CREATE_JOB_POSTING = gql`
  mutation CreateJobPosting($request: CreateJobPostingRequestInput!) {
    createJobPosting(request: $request) {
      success
      message
      statusCode
      data {
        jobPostingId
        success
      }
    }
  }
`;

export const CREATE_JOB_CANDIDATE = gql`
  mutation CreateJobCandidate($request: CreateJobCandidateRequestInput!) {
    createJobCandidate(request: $request) {
      success
      message
      statusCode
      data {
        candidateId
        success
      }
    }
  }
`;

export const UPDATE_JOB_CANDIDATE_STAGE = gql`
  mutation UpdateJobCandidateStage($request: UpdateJobCandidateStageRequestInput!) {
    updateJobCandidateStage(request: $request) {
      success
      message
      statusCode
      data {
        candidateId
        stage
        success
      }
    }
  }
`;
