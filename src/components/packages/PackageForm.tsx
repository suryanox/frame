import { useState, type FormEvent } from "react";

export interface PackageRequest {
  name: string;
  version: string;
  features: string;
}

const EMPTY: PackageRequest = { name: "", version: "", features: "" };

const FIELDS: { key: keyof PackageRequest; placeholder: string }[] = [
  { key: "name", placeholder: "Name, e.g. tokio" },
  { key: "version", placeholder: "Version (latest if empty)" },
  { key: "features", placeholder: "Features, e.g. full" },
];

interface Props {
  busy: boolean;
  onAdd: (request: PackageRequest) => Promise<boolean>;
}

export function PackageForm({ busy, onAdd }: Props) {
  const [request, setRequest] = useState(EMPTY);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!request.name || busy) return;
    if (await onAdd(request)) setRequest(EMPTY);
  }

  return (
    <form className="package-form" onSubmit={submit}>
      {FIELDS.map(({ key, placeholder }) => (
        <input
          key={key}
          value={request[key]}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(event) => setRequest({ ...request, [key]: event.target.value.trim() })}
        />
      ))}
      <button disabled={!request.name || busy}>Add</button>
    </form>
  );
}
