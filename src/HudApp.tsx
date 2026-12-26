import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Clock,
  Cpu,
  HardDrive,
  Mic,
  MicOff,
  Monitor,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, isTauriRuntime } from "./api/tauri";
import type { GamepadStatus, SystemTelemetry } from "./types";

function formatUptime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function HudApp() {
  const [level, setLevel] = useState(0);
  const [telemetry, setTelemetry] = useState<SystemTelemetry | null>(null);
  const [gamepad, setGamepad] = useState<GamepadStatus | null>(null);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );

  useEffect(() => {
    if (!isTauriRuntime()) return;

    api
      .getHudLevel()
      .then((lv) => setLevel(lv))
      .catch(() => {});
    api
      .getGamepadStatus()
      .then((gp) => setGamepad(gp))
      .catch(() => {});

    let uHud: (() => void) | undefined;
    let uGp: (() => void) | undefined;

    listen<number>("hud-level-changed", (ev) => {
      setLevel(ev.payload);
    }).then((u) => (uHud = u));

    listen<GamepadStatus>("gamepad-status", (ev) => {
      setGamepad(ev.payload);
    }).then((u) => (uGp = u));

    return () => {
      uHud?.();
      uGp?.();
    };
  }, []);

  useEffect(() => {
    if (level === 0 || !isTauriRuntime()) return;

    const refresh = () => {
      api
        .getSystemTelemetry()
        .then((tel) => setTelemetry(tel))
        .catch(() => {});
      setClock(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    };

    refresh();
    const timer = setInterval(refresh, 1500);
    return () => clearInterval(timer);
  }, [level]);

  if (level === 0 || !telemetry) {
    return <div className="h-screen w-screen bg-transparent pointer-events-none" />;
  }

  const battery = gamepad?.batteryPercent ?? null;
  const BatteryIcon = gamepad?.batteryCharging
    ? BatteryCharging
    : battery !== null && battery <= 20
    ? BatteryLow
    : battery !== null && battery <= 60
    ? BatteryMedium
    : BatteryFull;

  const batteryColor = gamepad?.batteryCharging
    ? "text-sky-400"
    : battery !== null && battery <= 20
    ? "text-rose-400"
    : battery !== null && battery <= 45
    ? "text-amber-400"
    : "text-emerald-400";

  return (
    <div className="h-screen w-screen bg-transparent flex items-center justify-end p-2 overflow-hidden pointer-events-none select-none">
      <div className="inline-flex max-w-full items-center gap-3.5 rounded-full bg-[#090a0d]/88 border border-white/16 px-4 py-2 text-xs font-semibold text-neutral-100 tabular-nums shadow-lg whitespace-nowrap">
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-sky-400" />
          <span>{telemetry.cpuPercent.toFixed(0)}%</span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <HardDrive className="w-3.5 h-3.5 text-violet-400" />
          <span>
            {telemetry.ramUsedGb.toFixed(1)}G
            {level === 2 ? ` (${telemetry.ramPercent}%)` : ""}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <Monitor className="w-3.5 h-3.5 text-amber-400" />
          <span>{telemetry.displayRefreshHz} Hz</span>
        </span>

        {level === 2 && (
          <>
            <span className="inline-flex items-center gap-1.5">
              {telemetry.isMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-teal-400" />
              )}
              <span>{telemetry.isMuted ? "Mute" : `${telemetry.volumePercent}%`}</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              {telemetry.micMuted ? (
                <MicOff className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Mic className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>{telemetry.micMuted ? "Off" : "On"}</span>
            </span>

            <span className="text-neutral-400 font-medium">
              {formatUptime(telemetry.uptimeMinutes)}
            </span>
          </>
        )}

        {battery !== null && (
          <span className="inline-flex items-center gap-1 text-neutral-100">
            <BatteryIcon className={`w-3.5 h-3.5 ${batteryColor}`} />
            <span>{battery}%</span>
          </span>
        )}

        <span className="inline-flex items-center gap-1.5 text-white pl-2 border-l border-white/15">
          <Clock className="w-3.5 h-3.5 text-indigo-300" />
          <span>{clock}</span>
        </span>
      </div>
    </div>
  );
}
