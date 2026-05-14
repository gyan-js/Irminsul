import { useState } from "react";

export default function CopyButton({ text, label = "COPY" }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <button className="copy-btn" onClick={handleCopy}>
      {copied ? "✓ COPIED" : `⎘ ${label}`}
    </button>
  );
}