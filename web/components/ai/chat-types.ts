import type { ChatAttachmentPayload } from "@/lib/ai-attachments";

export type ChatSummary = {
  id: string;
  title: string;
  documentId: string | null;
  updatedAt: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  attachments?: ChatAttachmentPayload[];
  streaming?: boolean;
};