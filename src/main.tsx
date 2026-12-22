import { createRoot } from "react-dom/client";
import "@fontsource/jetbrains-mono";
import { App } from "./App";
import "./styles/index.css";

createRoot(document.getElementById("root")!).render(<App />);
