import { api } from "../../api";

export interface CargoPackage {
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

export async function loadPackages(): Promise<CargoPackage[]> {
  const { packages, resolve }: Metadata = JSON.parse(await api.listPackages());
  const node = (id: string) => resolve.nodes.find((n) => n.id === id)!;

  return node(resolve.root).deps.map(({ pkg }) => {
    const { name, version, features } = packages.find((p) => p.id === pkg)!;
    return { name, version, features: Object.keys(features).sort(), enabled: node(pkg).features };
  });
}
