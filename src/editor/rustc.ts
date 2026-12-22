const SOURCE_FILE = "main.rs";

export interface Span {
  file_name: string;
  line_start: number;
  line_end: number;
  column_start: number;
  column_end: number;
  is_primary: boolean;
  label: string | null;
  expansion: { span: Span } | null;
}

interface Diagnostic {
  level: string;
  message: string;
  code: { code: string } | null;
  spans: Span[];
  rendered: string;
}

export interface CodeError {
  title: string;
  spans: Span[];
}

export function parseDiagnostic(row: string): Diagnostic | null {
  if (!row.startsWith("{")) return null;
  const line = JSON.parse(row);
  return line.reason === "compiler-message" ? line.message : null;
}

function sourceSpan(span: Span) {
  let current: Span | undefined = span;
  while (current && !current.file_name.endsWith(SOURCE_FILE)) {
    current = current.expansion?.span;
  }
  return current;
}

export function firstError(output: string): CodeError | null {
  for (const row of output.split("\n")) {
    const diagnostic = parseDiagnostic(row);
    if (diagnostic?.level !== "error") continue;

    const spans = diagnostic.spans
      .map(sourceSpan)
      .filter((span): span is Span => span !== undefined)
      .sort((a, b) => a.line_start - b.line_start || a.column_start - b.column_start);

    if (spans.length > 0) {
      const code = diagnostic.code?.code ?? "error";
      return { title: `${code}: ${diagnostic.message}`, spans };
    }
  }
  return null;
}

export function terminalMessages(output: string) {
  return output
    .split("\n")
    .filter(Boolean)
    .map((row) => (row.startsWith("{") ? (parseDiagnostic(row)?.rendered ?? "") : `${row}\n`))
    .map((text) => text.replaceAll("\n", "\r\n"));
}
