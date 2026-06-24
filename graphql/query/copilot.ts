import { gql } from "@apollo/client";

export const ASK_COPILOT = gql`
  query AskCopilot($request: AskCopilotRequestInput!) {
    askCopilot(request: $request) {
      success
      message
      statusCode
      data {
        answer
        suggestedPrompts
      }
    }
  }
`;
