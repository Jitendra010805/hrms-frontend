export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface CopilotResponse {
  answer: string;
  suggestedPrompts: string[];
}
