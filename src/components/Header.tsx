import { themeNames, type ThemeName } from "../editor/theme";

interface Props {
  theme: ThemeName;
  onTheme: (theme: ThemeName) => void;
  onRun: () => void;
  onAnimation: () => void;
  onPackages: () => void;
  onBrowse: () => void;
}

export function Header({ theme, onTheme, onRun, onAnimation, onPackages, onBrowse }: Props) {
  return (
    <header className="header" data-tauri-drag-region>
      <span className="brand" data-tauri-drag-region>
        frame
      </span>
      <span className="file" data-tauri-drag-region>
        main.rs
      </span>
      <select
        aria-label="Theme"
        value={theme}
        onChange={(event) => onTheme(event.target.value as ThemeName)}
      >
        {themeNames.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
      <button className="run-button" title="Run (Cmd+R)" onClick={onRun}>
        ▶ Run
      </button>
      <button onClick={onAnimation}>Animation</button>
      <button onClick={onBrowse}>Browse</button>
      <button onClick={onPackages}>Packages</button>
    </header>
  );
}
