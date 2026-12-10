import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface JsonViewerProps {
  data: unknown;
  title?: string;
  rightTag?: string;
  maxHeightClass?: string;
}

type TokenKind = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation';

function tokenizeJsonLine(line: string): Array<{ text: string; kind: TokenKind }> {
  const tokens: Array<{ text: string; kind: TokenKind }> = [];
  const regex =
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"\s*:)|("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), kind: 'punctuation' });
    }
    if (match[1]) tokens.push({ text: match[1], kind: 'key' });
    else if (match[2]) tokens.push({ text: match[2], kind: 'string' });
    else if (match[3]) tokens.push({ text: match[3], kind: 'boolean' });
    else if (match[4]) tokens.push({ text: match[4], kind: 'null' });
    else if (match[5]) tokens.push({ text: match[5], kind: 'number' });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: 'punctuation' });
  }
  return tokens;
}

const TOKEN_CLASSES: Record<TokenKind, string> = {
  key: 'text-[#55DDE0]',
  string: 'text-[#43C99A]',
  number: 'text-[#F3B85D]',
  boolean: 'text-[#FF6B9D]',
  null: 'text-[#887D8A] italic',
  punctuation: 'text-[#B9AAB5]',
};

export const JsonViewer: React.FC<JsonViewerProps> = React.memo(
  ({ data, title, rightTag, maxHeightClass = 'max-h-96' }) => {
    const [copied, setCopied] = useState(false);

    const formatted = useMemo(() => {
      if (typeof data === 'string') return data;
      try {
        return JSON.stringify(data, null, 2);
      } catch {
        return String(data);
      }
    }, [data]);

    const lines = useMemo(() => formatted.split('\n'), [formatted]);

    const handleCopy = async () => {
      try {
        await navigator.clipboard.writeText(formatted);
        setCopied(true);
        globalThis.setTimeout(() => setCopied(false), 1500);
      } catch {
        // Clipboard denied
      }
    };

    return (
      <div className="overflow-hidden rounded-lg border border-[#3D3446] bg-[#17151E]">
        {(title || rightTag) && (
          <div className="flex items-center justify-between border-b border-[#3D3446]/80 bg-[#211B28] px-3 py-2">
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#B9AAB5]">
              {title ?? 'JSON'}
            </span>
            <div className="flex items-center gap-2">
              {rightTag && (
                <span className="font-mono text-[10px] text-[#887D8A]">{rightTag}</span>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded border border-[#3D3446] bg-[#302A36] px-2 py-0.5 text-[11px] font-medium text-[#F8F2EE] transition hover:border-[#55DDE0]/60"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-[#43C99A]" />
                ) : (
                  <Copy className="h-3 w-3 text-[#B9AAB5]" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}
        <pre className={`overflow-auto p-3 font-mono text-xs leading-5 ${maxHeightClass}`}>
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="table-row">
                <span className="table-cell select-none pr-3 text-right text-[11px] text-[#887D8A]/65">
                  {idx + 1}
                </span>
                <span className="table-cell whitespace-pre">
                  {tokenizeJsonLine(line).map((tok, tIdx) => (
                    <span key={tIdx} className={TOKEN_CLASSES[tok.kind]}>
                      {tok.text}
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    );
  },
);

JsonViewer.displayName = 'JsonViewer';
