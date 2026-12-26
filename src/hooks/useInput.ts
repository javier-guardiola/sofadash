import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { isTauriRuntime } from "../api/tauri";
import type { InputAction } from "../types";

interface GamepadEventPayload {
  action: InputAction;
  controller: number;
}

/**
 * Unified Gamepad (Rust XInput) + Keyboard input hook with cross-source deduplication.
 * Prevents double-stepping when DS4Windows / Steam Input also emits arrow keys alongside XInput.
 */
export function useInput(
  handler: (action: InputAction, meta?: { fromExternal?: boolean }) => void,
  channel: "main" | "overlay" | "keyboard" = "main"
) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    let lastAction: InputAction | null = null;
    let lastTime = 0;

    const dispatch = (
      action: InputAction,
      source: "gamepad" | "keyboard",
      meta?: { fromExternal?: boolean }
    ) => {
      const now = performance.now();
      const sameCooldown = channel === "keyboard" ? 75 : 135;
      const dirCooldown = channel === "keyboard" ? 65 : 95;
      if (action === lastAction && now - lastTime < sameCooldown) {
        return;
      }
      if (
        (action === "up" || action === "down" || action === "left" || action === "right") &&
        now - lastTime < dirCooldown &&
        source === "gamepad"
      ) {
        return;
      }
      lastAction = action;
      lastTime = now;
      handlerRef.current(action, meta);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isEditing) {
        if (e.key === "Escape") {
          e.preventDefault();
          (target as HTMLElement).blur();
          dispatch("back", "keyboard");
        }
        return;
      }

      let mapped: InputAction | null = null;
      switch (e.key) {
        case "ArrowUp":
          mapped = "up";
          break;
        case "ArrowDown":
          mapped = "down";
          break;
        case "ArrowLeft":
          mapped = "left";
          break;
        case "ArrowRight":
          mapped = "right";
          break;
        case "Enter":
          mapped = "confirm";
          break;
        case "Escape":
        case "Backspace":
          mapped = "back";
          break;
        case "q":
        case "Q":
        case "[":
          mapped = "lb";
          break;
        case "e":
        case "E":
        case "]":
          mapped = "rb";
          break;
        case "x":
        case "X":
          mapped = "action_x";
          break;
        case "y":
        case "Y":
          mapped = "action_y";
          break;
        case "Home":
        case "F1":
          mapped = "guide";
          break;
        default:
          break;
      }

      if (mapped) {
        e.preventDefault();
        dispatch(mapped, "keyboard");
      }
    };

    window.addEventListener("keydown", onKeyDown);

    let unlistenGamepad: (() => void) | undefined;
    let unlistenGuide: (() => void) | undefined;

    if (isTauriRuntime()) {
      const eventName =
        channel === "keyboard"
          ? "keyboard-gamepad-event"
          : channel === "overlay"
          ? "overlay-gamepad-event"
          : "main-gamepad-event";
      listen<GamepadEventPayload>(eventName, (event) => {
        dispatch(event.payload.action, "gamepad");
      }).then((fn) => {
        unlistenGamepad = fn;
      });

      listen<boolean>("guide-pressed", (event) => {
        dispatch("guide", "gamepad", { fromExternal: Boolean(event.payload) });
      }).then((fn) => {
        unlistenGuide = fn;
      });
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlistenGamepad?.();
      unlistenGuide?.();
    };
  }, [channel]);
}
