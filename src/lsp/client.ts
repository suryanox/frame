import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { LSPClient, languageServerExtensions } from "@codemirror/lsp-client";
import type { Extension } from "@codemirror/state";
import type { Language } from "../languages";

/** Starts the language's server and returns the editor extension for it. */
export async function connect({ id, file }: Language): Promise<Extension> {
  let handlers: ((message: string) => void)[] = [];
  await listen<[string, string]>("lsp-message", ({ payload: [from, message] }) => {
    if (from === id) handlers.forEach((handle) => handle(message));
  });

  const root = encodeURI(`file://${await invoke<string>("lsp_start", { language: id })}`);
  const client = new LSPClient({
    rootUri: root,
    timeout: 10000,
    extensions: languageServerExtensions(),
  }).connect({
    send: (message) => void invoke("lsp_send", { language: id, message }),
    subscribe: (handler) => handlers.push(handler),
    unsubscribe: (handler) => (handlers = handlers.filter((h) => h !== handler)),
  });

  return client.plugin(`${root}/${file}`, id);
}
