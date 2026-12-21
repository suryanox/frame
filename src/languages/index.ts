import type { Extension } from "@codemirror/state";
import { rust } from "@codemirror/lang-rust";

// To add a language: add an entry here, and its server in src-tauri/src/lsp.rs.
export interface Language {
  /** Also the LSP language id. */
  id: string;
  /** Syntax highlighting and indentation. */
  support: () => Extension;
  /** The file the language server sees the editor as. */
  file: string;
  /** One level of indentation. */
  indent: string;
}

export const languages = {
  rust: { id: "rust", support: rust, file: "main.rs", indent: "    " },
} satisfies Record<string, Language>;
