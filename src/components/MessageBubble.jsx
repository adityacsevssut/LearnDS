import { useState } from "react";
import { parsePlainTextBlocks } from "../utils/formatPlainResponse";
import { CheckIcon, CodeBracketIcon, CopyIcon } from "./Icons";

export function MessageBubble({ message }) {
  const [copied, setCopied] = useState(false);

  if (message.role === "user") {
    return (
      <div className="message-row user-row">
        <div className="user-bubble">{message.text}</div>
      </div>
    );
  }

  const blocks = parsePlainTextBlocks(message.text);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <div className="message-row assistant-row">
      <div className="assistant-avatar" aria-hidden="true">
        <CodeBracketIcon size={15} />
      </div>

      <div className="assistant-body">
        <div className="assistant-content">
          {blocks.map((block, index) =>
            block.type === "pre" ? (
              <pre key={index} className="plain-block">
                {block.content}
              </pre>
            ) : (
              <p key={index} className="plain-paragraph">
                {block.content}
              </p>
            )
          )}
        </div>

        <div className="message-actions">
          <button
            type="button"
            className="copy-btn"
            onClick={handleCopy}
            title="Copy answer"
            aria-label="Copy answer"
          >
            {copied ? (
              <>
                <CheckIcon size={14} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <CopyIcon size={14} />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function TypingBubble() {
  return (
    <div className="message-row assistant-row">
      <div className="assistant-avatar" aria-hidden="true">
        <CodeBracketIcon size={15} />
      </div>
      <div className="assistant-body">
        <div className="typing-dots" aria-label="LearnDS is thinking">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
