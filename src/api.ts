import { invoke } from "@tauri-apps/api/core";

export interface Bounds {
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export type BrowserAction = "back" | "reload" | "pen";

export const api = {
  async checkCode(code: string) {
    const [ok, output] = await invoke<[boolean, string]>("check_code", { code });
    return { ok, output };
  },
  runCode: (cols: number, rows: number) => invoke<void>("run_code", { cols, rows }),
  writeToRun: (data: string) => invoke<void>("run_write", { data }),

  spawnShell: (cols: number, rows: number) => invoke<void>("pty_spawn", { cols, rows }),
  writeToShell: (data: string) => invoke<void>("pty_write", { data }),
  resizeShell: (cols: number, rows: number) => invoke<void>("pty_resize", { cols, rows }),

  listPackages: () => invoke<string>("list_packages"),
  addPackage: (name: string, version: string, features: string) =>
    invoke<void>("add_package", { name, version, features }),
  removePackage: (name: string) => invoke<void>("remove_package", { name }),

  startServer: (language: string) => invoke<string>("lsp_start", { language }),
  sendToServer: (language: string, message: string) =>
    invoke<void>("lsp_send", { language, message }),

  renderAnimation: (script: string) => invoke<ArrayBuffer>("render_animation", { script }),

  openBrowser: (url: string, bounds: Bounds, script: string) =>
    invoke<void>("browser_open", { url, script, ...bounds }),
  placeBrowser: (bounds: Bounds) => invoke<void>("browser_place", { ...bounds }),
  actOnBrowser: (action: BrowserAction) => invoke<void>("browser_action", { action }),
  showBrowser: (visible: boolean) => invoke<void>("browser_show", { visible }),
};
