import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";

// R3F 9.8 masih membuat THREE.Clock sendiri; three 0.187 menandainya deprecated dan mencetak satu
// peringatan yang tidak bisa kita perbaiki dari sisi app. Hanya pesan persis itu yang disaring.
const warn = console.warn.bind(console);
console.warn = (...args: unknown[]) => {
  if (typeof args[0] === "string" && args[0].includes("THREE.Clock: This module has been deprecated")) return;
  warn(...args);
};

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
