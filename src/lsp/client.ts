import { listen } from "@tauri-apps/api/event";
import { LSPClient, languageServerExtensions } from "@codemirror/lsp-client";
import type { Extension } from "@codemirror/state";
import { api } from "../api";
import type { Language } from "../languages";

const REQUEST_TIMEOUT_MS = 10_000;

type Handler = (message: string) => void;

export async function connect({ id, file }: Language): Promise<Extension> {
  let handlers: Handler[] = [];

  await listen<[string, string]>("lsp-message", ({ payload: [language, message] }) => {
    if (language === id) handlers.forEach((handle) => handle(message));
  });

  const root = encodeURI(`file://${await api.startServer(id)}`);
  const client = new LSPClient({
    rootUri: root,
    timeout: REQUEST_TIMEOUT_MS,
    extensions: languageServerExtensions(),
  }).connect({
    send: (message) => void api.sendToServer(id, message),
    subscribe: (handler) => handlers.push(handler),
    unsubscribe: (handler) => {
      handlers = handlers.filter((h) => h !== handler);
    },
  });

  return client.plugin(`${root}/${file}`, id);
}
