import { build, defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function injectedScripts() {
  const suffix = "?injected";
  const prefix = "\0injected:";

  return {
    name: "injected-scripts",
    enforce: "pre",
    async resolveId(source, importer) {
      if (!source.endsWith(suffix)) return null;
      const entry = await this.resolve(source.slice(0, -suffix.length), importer);
      return entry && prefix + entry.id;
    },
    async load(id) {
      if (!id.startsWith(prefix)) return null;
      const result = await build({
        configFile: false,
        logLevel: "silent",
        build: {
          write: false,
          lib: { entry: id.slice(prefix.length), formats: ["iife"], name: "frameInjected" },
        },
      });
      const [chunk] = [result].flat()[0].output;
      chunk.moduleIds.forEach((file) => this.addWatchFile(file));
      return `export default ${JSON.stringify(chunk.code)};`;
    },
  };
}

export default defineConfig({
  plugins: [injectedScripts(), react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
});
