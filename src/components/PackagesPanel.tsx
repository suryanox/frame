import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

const empty = { name: "", version: "", features: "" };

interface Package {
  name: string;
  version: string;
  features: string[];
  enabled: string[];
}

interface Metadata {
  packages: { id: string; name: string; version: string; features: Record<string, string[]> }[];
  resolve: {
    root: string;
    nodes: { id: string; features: string[]; deps: { pkg: string }[] }[];
  };
}

/** The packages you added, with all their features and the enabled ones. */
async function load(): Promise<Package[]> {
  const { packages, resolve }: Metadata = JSON.parse(await invoke<string>("list_packages"));
  const node = (id: string) => resolve.nodes.find((n) => n.id === id)!;
  return node(resolve.root).deps.map(({ pkg }) => {
    const { name, version, features } = packages.find((p) => p.id === pkg)!;
    return { name, version, features: Object.keys(features).sort(), enabled: node(pkg).features };
  });
}

export function PackagesPanel({ open }: { open: boolean }) {
  const [packages, setPackages] = useState<Package[]>([]);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function change(label: string, command: string, args: Record<string, string>) {
    setBusy(label);
    setError("");
    try {
      await invoke(command, args);
      setForm(empty);
      setPackages(await load());
    } catch (e) {
      setError(String(e));
    }
    setBusy("");
  }

  useEffect(() => {
    if (open) load().then(setPackages, (e) => setError(String(e)));
  }, [open]);

  const field = (key: keyof typeof empty, placeholder: string) => (
    <input
      value={form[key]}
      placeholder={placeholder}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      onChange={(e) => setForm({ ...form, [key]: e.target.value.trim() })}
    />
  );

  return (
    <aside id="packages" className={open ? "open" : ""}>
      <h2>Packages</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (form.name && !busy) change(`Adding ${form.name}…`, "add_package", form);
        }}
      >
        {field("name", "Name, e.g. tokio")}
        {field("version", "Version (latest if empty)")}
        {field("features", "Features, e.g. full")}
        <button disabled={!form.name || !!busy}>Add</button>
      </form>
      {busy && <p>{busy}</p>}
      {error && <pre>{error}</pre>}
      <ul>
        {packages.map(({ name, version, features, enabled }) => (
          <li key={name}>
            <span>{name}</span>
            <small>{version}</small>
            <button
              aria-label={`Remove ${name}`}
              disabled={!!busy}
              onClick={() => change(`Removing ${name}…`, "remove_package", { name })}
            >
              ×
            </button>
            {features.length > 0 && (
              <details>
                <summary>
                  Features ({enabled.length} of {features.length} on)
                </summary>
                {features.map((feature) => (
                  <button
                    key={feature}
                    className={enabled.includes(feature) ? "feature on" : "feature"}
                    disabled={!!busy || enabled.includes(feature)}
                    onClick={() =>
                      change(`Enabling ${feature}…`, "add_package", { name, version, features: feature })
                    }
                  >
                    {feature}
                  </button>
                ))}
              </details>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
