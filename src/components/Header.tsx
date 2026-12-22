import { themes, type ThemeName } from "../editor/theme";

interface Props {
  theme: ThemeName;
  onTheme: (theme: ThemeName) => void;
  onRun: () => void;
  onPackages: () => void;
  onAnimation: () => void;
}

export function Header({ theme, onTheme, onRun, onPackages, onAnimation }: Props) {
  return (
    <header data-tauri-drag-region>
      <span className="brand" data-tauri-drag-region>frame</span>
      <span className="file" data-tauri-drag-region>main.rs</span>
      <select
        id="theme"
        aria-label="Theme"
        value={theme}
        onChange={(e) => onTheme(e.target.value as ThemeName)}
      >
        {Object.keys(themes).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <button id="run" title="Run (Cmd+R)" onClick={onRun}>
        ▶ Run
      </button>
      <button onClick={onAnimation}>Animation</button>
      <button onClick={onPackages}>Packages</button>
    </header>
  );
}
