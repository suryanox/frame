# frame
A presentation-first code editor.

## Run

Needs Rust, Node, Yarn and, on macOS, the Xcode command line tools.

```sh
make
```

> [!WARNING]
> **Caution:** The macOS DMG is not signed. macOS may warn that the app cannot be opened. Only bypass this warning if you trust the source.

## How it works

```mermaid
flowchart TD
    subgraph UI["Web UI (TypeScript)"]
        E[CodeMirror editor]
        H[Highlight pop]
        N[Errors on code]
        O[Run output]
        S[Shell]
    end

    subgraph Core["Tauri core (Rust)"]
        C[check_code]
        R[run_code]
        P[PTY sessions]
    end

    E -- select text --> H
    E -- Run / Cmd+R --> C
    C --> K[cargo build]
    K -- errors --> N
    K -- success --> R
    R --> P
    P -- program output --> O
    S <-- Cmd+J --> P
```
