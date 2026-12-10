"use client";

import { memo, useEffect, useState } from "react";

import { AssistantMarkdown } from "@/components/ai/AssistantMarkdown";
import { AttachmentCard } from "@/components/ai/AttachmentCard";
import type { ChatMessage } from "@/components/ai/chat-types";
import { cn } from "@/lib/utils";

export const ChatThread = memo(function ChatThread({
  messages,
}: {
  messages: ChatMessage[];
}) {
  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-8 px-4 py-8">
      {messages.map((message, index) => (
        <ThreadMessage
          key={message.id}
          message={message}
          readingFile={Boolean(
            message.role === "assistant" && messages[index - 1]?.attachments?.length,
          )}
        />
      ))}
    </div>
  );
});

function ThreadMessage({
  message,
  readingFile,
}: {
  message: ChatMessage;
  readingFile: boolean;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] space-y-2">
          {message.attachments?.length ? (
            <div className="flex flex-wrap justify-end gap-2">
              {message.attachments.map((file) => (
                <AttachmentCard key={file.id} file={file} />
              ))}
            </div>
          ) : null}
          {message.content ? (
            <div className="rounded-[24px] bg-[#f4f4f4] px-4 py-2.5 text-[16px] leading-relaxed whitespace-pre-wrap text-[#0d0d0d]">
              {message.content}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full text-[16px] leading-[1.75] text-[#0d0d0d]">
      <AssistantContent
        content={message.content}
        streaming={message.streaming}
        readingFile={readingFile}
      />
    </div>
  );
}

function AssistantContent({
  content,
  streaming,
  readingFile,
}: {
  content: string;
  streaming?: boolean;
  readingFile: boolean;
}) {
  if (!content && streaming) {
    return <ThinkingStatus readingFile={readingFile} />;
  }
  return (
    <div className={cn(streaming && "ai-stream-cursor")}>
      <AssistantMarkdown text={content} streaming={streaming} />
    </div>
  );
}

function ThinkingStatus({ readingFile }: { readingFile: boolean }) {
  const steps = readingFile
    ? ["Reading the file", "Thinking", "Writing a reply"]
    : ["Thinking", "Writing a reply"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    if (steps.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % steps.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [steps.length]);

  return (
    <p className="ai-thinking" role="status" aria-live="polite">
      {steps[index]}
    </p>
  );
}
