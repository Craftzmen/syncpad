"use client";

import { Check, Copy } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

import "highlight.js/styles/github.min.css";
import "katex/dist/katex.min.css";

import "./assistant-markdown.css";

const StreamContext = createContext({ provisional: false });

const DIAGRAM_LANGUAGES = new Set([
  "mermaid",
  "flowchart",
  "graph",
  "sequence",
  "sequencediagram",
  "classdiagram",
  "statediagram",
  "erdiagram",
  "gantt",
  "pie",
  "mindmap",
  "timeline",
  "quadrantchart",
  "xychart",
  "gitgraph",
  "sankey",
]);

export function AssistantMarkdown({
  text,
  streaming,
}: {
  text: string;
  streaming?: boolean;
}) {
  const prepared = prepareMarkdown(text, streaming);
  return (
    <StreamContext.Provider value={{ provisional: prepared.provisional }}>
      <div className="ai-markdown">
        <ReactMarkdown
          skipHtml
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
          components={{
            a: MarkdownLink,
            code: MarkdownCode,
            img: MarkdownImage,
            pre: ({ children }) => <>{children}</>,
            table: ({ children }) => (
              <div className="ai-table-wrap">
                <table>{children}</table>
              </div>
            ),
          }}
        >
          {prepared.source}
        </ReactMarkdown>
      </div>
    </StreamContext.Provider>
  );
}

function prepareMarkdown(text: string, streaming?: boolean) {
  let source = text.replace(/\r\n/g, "\n").replace(/^(#{1,6})([^ \t#\n])/gm, "$1 $2");
  const tickFences = source.match(/```/g)?.length ?? 0;
  const tildeFences = source.match(/^~~~/gm)?.length ?? 0;
  const mathBlocks = source.match(/\$\$/g)?.length ?? 0;
  let provisional = false;
  if (streaming && tickFences % 2 === 1) {
    source += "\n```";
    provisional = true;
  }
  if (streaming && tildeFences % 2 === 1) {
    source += "\n~~~";
    provisional = true;
  }
  if (streaming && mathBlocks % 2 === 1) source += "\n$$";
  return { source, provisional };
}

function MarkdownLink({
  href,
  children,
}: {
  href?: string;
  children?: ReactNode;
}) {
  if (href && /^\/doc\/[0-9a-f-]{36}$/i.test(href)) {
    return <a href={href}>{children}</a>;
  }
  if (!href || !/^(https?:|mailto:)/i.test(href)) return <span>{children}</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function MarkdownImage({ src, alt }: { src?: string | Blob; alt?: string }) {
  if (typeof src !== "string" || !/^https?:/i.test(src)) return null;
  return <img src={src} alt={alt ?? ""} className="ai-image" />;
}

function MarkdownCode({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const value = String(children ?? "");
  const block = value.endsWith("\n") || Boolean(className?.includes("language-"));
  const source = value.replace(/\n$/, "");
  const language = /language-([\w+-]+)/.exec(className ?? "")?.[1]?.toLowerCase();

  if (!block) return <code className="ai-inline-code">{children}</code>;
  if (language && DIAGRAM_LANGUAGES.has(language)) {
    return <DiagramBlock source={diagramSource(language, source)} />;
  }
  return <CodeBlock source={source} language={language} />;
}

function diagramSource(language: string, source: string) {
  if (language === "mermaid") return source;
  const first = source.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  if (
    first === language ||
    first === "flowchart" ||
    first === "graph" ||
    first.startsWith("xychart") ||
    first === "sequencediagram" ||
    first === "classdiagram" ||
    first === "statediagram" ||
    first === "erdiagram" ||
    first === "pie" ||
    first === "gantt" ||
    first === "mindmap" ||
    first === "timeline" ||
    first === "gitgraph" ||
    first === "sankey-beta" ||
    first === "quadrantchart"
  ) {
    return source;
  }
  const keyword =
    language === "sequence"
      ? "sequenceDiagram"
      : language === "sequencediagram"
        ? "sequenceDiagram"
        : language === "classdiagram"
          ? "classDiagram"
          : language === "statediagram"
            ? "stateDiagram-v2"
            : language === "erdiagram"
              ? "erDiagram"
              : language === "xychart"
                ? "xychart-beta"
                : language === "gitgraph"
                  ? "gitGraph"
                  : language;
  return `${keyword}\n${source}`;
}

function DiagramBlock({ source }: { source: string }) {
  const { provisional } = useContext(StreamContext);
  if (provisional) return <CodeBlock source={source} language="mermaid" />;
  return <MermaidFigure source={source} />;
}

const diagramCache = new Map<string, string>();

function MermaidFigure({ source }: { source: string }) {
  const cached = diagramCache.get(source) ?? "";
  const [svg, setSvg] = useState(cached);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const hit = diagramCache.get(source);
    if (hit) {
      setSvg(hit);
      setFailed(false);
      return;
    }

    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        const id = `ai-mermaid-${Math.random().toString(36).slice(2, 10)}`;
        const host = document.createElement("div");
        host.style.cssText =
          "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;";
        document.body.appendChild(host);
        try {
          const mermaid = (await import("mermaid")).default;
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "neutral",
            fontFamily: "Inter, ui-sans-serif, sans-serif",
          });
          const rendered = await mermaid.render(id, source.trim(), host);
          const clean = rendered.svg.replace(/<script[\s\S]*?<\/script>/gi, "");
          diagramCache.set(source, clean);
          if (!cancelled) {
            setSvg(clean);
            setFailed(false);
          }
        } catch {
          document.getElementById(id)?.remove();
          if (!cancelled) setFailed(true);
        } finally {
          host.remove();
        }
      })();
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [source]);

  if (failed && !svg) return <CodeBlock source={source} language="mermaid" />;
  if (!svg) {
    return (
      <div className="ai-diagram ai-diagram-pending" role="status">
        Drawing diagram
      </div>
    );
  }
  return <div className="ai-diagram" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function CodeBlock({ source, language }: { source: string; language?: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import("highlight.js").then((mod) => {
      if (cancelled) return;
      const highlighter = mod.default;
      const highlighted =
        language && highlighter.getLanguage(language)
          ? highlighter.highlight(source, { language }).value
          : highlighter.highlightAuto(source).value;
      setHtml(highlighted);
    });
    return () => {
      cancelled = true;
    };
  }, [source, language]);

  return (
    <div className="ai-code">
      <div className="ai-code-bar">
        <span>{language || "text"}</span>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(source).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            });
          }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        {html ? (
          <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code>{source}</code>
        )}
      </pre>
    </div>
  );
}
