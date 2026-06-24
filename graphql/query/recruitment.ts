import { gql } from "@apollo/client";

export const GET_JOB_POSTINGS = gql`
  query GetJobPostings($request: GetJobPostingsRequestInput!) {
    getJobPostings(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        jobs {
          id
          title
          department
          location
          description
          status
          postedDate
        }
      }
    }
  }
`;

export const GET_JOB_CANDIDATES = gql`
  query GetJobCandidates($request: GetJobCandidatesRequestInput!) {
    getJobCandidates(request: $request) {
      success
      message
      meta {
        totalCount
      }
      data {
        candidates {
          id
          jobPostingId
          candidateName
          email
          resumeUrl
          stage
          feedback
        }
      }
    }
  }
`;
