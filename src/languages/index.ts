import type { Extension } from "@codemirror/state";
import { rust } from "@codemirror/lang-rust";

export interface Language {
  id: string;
  file: string;
  indent: string;
  sample: string;
  support: () => Extension;
}

const rustSample = `// Paste your code here, then drag across any part of it.
fn main() {
    let scores = vec![95, 88, 72];
    for (rank, score) in scores.iter().enumerate() {
        println!("#{} -> {score}", rank + 1);
    }
}
`;

export const languages = {
  rust: {
    id: "rust",
    file: "main.rs",
    indent: "    ",
    sample: rustSample,
    support: rust,
  },
} satisfies Record<string, Language>;
