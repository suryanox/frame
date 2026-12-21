import { createRoot } from "react-dom/client";
import { App } from "./App";
import "@fontsource/jetbrains-mono";
import "./style.css";

// No StrictMode: its double mount would start the shell twice.
createRoot(document.getElementById("root")!).render(<App />);
