import { cx } from "../../lib/cx";
import type { CargoPackage } from "./cargo";

interface Props {
  package: CargoPackage;
  disabled: boolean;
  onRemove: () => void;
  onEnableFeature: (feature: string) => void;
}

export function PackageItem({ package: pkg, disabled, onRemove, onEnableFeature }: Props) {
  const { name, version, features, enabled } = pkg;

  return (
    <li className="package">
      <span className="package-name">{name}</span>
      <small>{version}</small>
      <button aria-label={`Remove ${name}`} disabled={disabled} onClick={onRemove}>
        ×
      </button>
      {features.length > 0 && (
        <details>
          <summary>
            Features ({enabled.length} of {features.length} on)
          </summary>
          {features.map((feature) => {
            const on = enabled.includes(feature);
            return (
              <button
                key={feature}
                className={cx("feature", on && "on")}
                disabled={disabled || on}
                onClick={() => onEnableFeature(feature)}
              >
                {feature}
              </button>
            );
          })}
        </details>
      )}
    </li>
  );
}
