import { useEffect, useState } from "react";
import { api } from "../../api";
import { SidePanel } from "../SidePanel";
import { loadPackages, type CargoPackage } from "./cargo";
import { PackageForm, type PackageRequest } from "./PackageForm";
import { PackageItem } from "./PackageItem";

interface Props {
  open: boolean;
}

export function PackagesPanel({ open }: Props) {
  const [packages, setPackages] = useState<CargoPackage[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) loadPackages().then(setPackages, (e) => setError(String(e)));
  }, [open]);

  async function change(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError("");
    try {
      await action();
      setPackages(await loadPackages());
      return true;
    } catch (e) {
      setError(String(e));
      return false;
    } finally {
      setBusy("");
    }
  }

  const add = ({ name, version, features }: PackageRequest) =>
    change(`Adding ${name}…`, () => api.addPackage(name, version, features));

  return (
    <SidePanel open={open} className="packages">
      <h2>Packages</h2>
      <PackageForm busy={busy !== ""} onAdd={add} />
      {busy && <p className="status">{busy}</p>}
      {error && <pre className="error">{error}</pre>}
      <ul className="package-list">
        {packages.map((pkg) => (
          <PackageItem
            key={pkg.name}
            package={pkg}
            disabled={busy !== ""}
            onRemove={() => change(`Removing ${pkg.name}…`, () => api.removePackage(pkg.name))}
            onEnableFeature={(feature) =>
              change(`Enabling ${feature}…`, () => api.addPackage(pkg.name, pkg.version, feature))
            }
          />
        ))}
      </ul>
    </SidePanel>
  );
}
