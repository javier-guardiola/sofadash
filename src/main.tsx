import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { HudApp } from "./HudApp";
import { KeyboardApp } from "./KeyboardApp";
import { OverlayApp } from "./OverlayApp";
import "./index.css";

const mode =
  typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("mode")
    : null;

if (mode === "overlay" || mode === "keyboard" || mode === "hud") {
  document.documentElement.classList.add("transparent-window");
  document.documentElement.style.background = "transparent";
  document.body.style.background = "transparent";
  const rootEl = document.getElementById("root");
  if (rootEl) rootEl.style.background = "transparent";
}

const Root =
  mode === "overlay"
    ? OverlayApp
    : mode === "keyboard"
    ? KeyboardApp
    : mode === "hud"
    ? HudApp
    : App;

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
