import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

// Raw HTML in notes is never rendered: react-markdown escapes it unless rehype-raw is added (it is not).
const components: Components = {
  h1: ({ children }) => <h2 className="mt-8 mb-3 font-heading text-2xl font-semibold first:mt-0">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-6 mb-2 font-heading text-xl font-semibold first:mt-0">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-5 mb-2 text-lg font-semibold first:mt-0">{children}</h4>,
  p: ({ children }) => <p className="mb-4 max-w-prose leading-7">{children}</p>,
  ul: ({ children }) => <ul className="mb-4 max-w-prose list-disc space-y-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="mb-4 max-w-prose list-decimal space-y-1 pl-6">{children}</ol>,
  a: ({ children, href }) => (
    <a href={href} className="text-primary underline underline-offset-4" target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-4 max-w-prose border-l-2 border-border pl-4 text-muted-foreground">{children}</blockquote>
  ),
  code: ({ children }) => <code className="rounded bg-muted px-1 py-0.5 font-mono text-sm">{children}</code>,
  pre: ({ children }) => <pre className="mb-4 overflow-x-auto rounded-md bg-muted p-4">{children}</pre>,
  table: ({ children }) => (
    <div className="mb-4 max-w-4xl overflow-x-auto">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  // Keep the column alignment from GFM (`| ---: |`), which react-markdown passes as an inline style.
  th: ({ children, style }) => (
    <th style={style} className="border-b border-border px-3 py-2 text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children, style }) => (
    <td style={style} className="border-b border-border px-3 py-2 tabular-nums">
      {children}
    </td>
  ),
};

export function Markdown({ source }: { source: string }): React.JSX.Element {
  return (
    // Text keeps a readable measure (each block is max-w-prose); tables use the full width for numeric examples.
    <div className="text-base">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}
