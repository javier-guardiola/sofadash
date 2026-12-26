import React, { useEffect, useState } from "react";
import { QrCode, RefreshCw, ShieldCheck, Smartphone, Wifi, WifiOff, XCircle } from "lucide-react";
import type { ControllerType, InputAction, LanguageCode, MobileRemoteStatus } from "../types";
import { getStrings } from "../i18n";
import { ControllerGlyph } from "./ControllerGlyphs";
import { playBack, playConfirm, playNav, playToggle } from "../utils/sound";

interface MobileRemoteModalProps {
  status: MobileRemoteStatus | null;
  controllerType: ControllerType;
  language: LanguageCode;
  onToggleEnabled: () => void;
  onToggleMdns: () => void;
  onAllowFirewall?: () => void;
  onDisconnectDevice?: (deviceId: string) => void;
  onRegenerateToken: () => void;
  onClose: () => void;
  registerActionHandler: (fn: ((action: InputAction) => void) | null) => void;
}

export const MobileRemoteModal: React.FC<MobileRemoteModalProps> = ({
  status,
  controllerType,
  language,
  onToggleEnabled,
  onToggleMdns,
  onAllowFirewall,
  onDisconnectDevice,
  onRegenerateToken,
  onClose,
  registerActionHandler,
}) => {
  const t = getStrings(language);
  const [idx, setIdx] = useState(0);
  const enabled = Boolean(status?.enabled && status?.running);
  const hasMdns = Boolean(status?.mdnsHost);
  const firewallOk = Boolean(status?.firewallAllowed);
  const totalRows = 5;

  useEffect(() => {
    const handler = (action: InputAction) => {
      if (action === "back") {
        playBack();
        onClose();
        return;
      }
      if (action === "down") {
        playNav();
        setIdx((i) => (i + 1) % totalRows);
        return;
      }
      if (action === "up") {
        playNav();
        setIdx((i) => (i - 1 + totalRows) % totalRows);
        return;
      }
      if (action === "confirm") {
        if (idx === 0) {
          playToggle(!enabled);
          onToggleEnabled();
        } else if (idx === 1 && hasMdns) {
          playConfirm();
          onToggleMdns();
        } else if (idx === 2) {
          if (!firewallOk && onAllowFirewall) {
            playConfirm();
            onAllowFirewall();
          }
        } else if (idx === 3) {
          playConfirm();
          onRegenerateToken();
        } else if (idx === 4) {
          playBack();
          onClose();
        }
      }
    };
    registerActionHandler(handler);
    return () => registerActionHandler(null);
  }, [
    idx,
    enabled,
    hasMdns,
    firewallOk,
    onToggleEnabled,
    onToggleMdns,
    onAllowFirewall,
    onRegenerateToken,
    onClose,
    registerActionHandler,
  ]);

  const rowClass = (focused: boolean) =>
    `console-card w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-left border ${
      focused
        ? "console-focus-row"
        : "bg-[#16181f] border-white/[0.07] text-neutral-200 hover:bg-[#1d2029]"
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
      onClick={() => {
        playBack();
        onClose();
      }}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-[#111216] border border-white/12 p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white tracking-tight">
                {t.mobileModal.title}
              </h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                {t.mobileModal.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              playBack();
              onClose();
            }}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <XCircle className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-center">
          <div className="flex flex-col items-center gap-2">
            {enabled && status?.qrSvg ? (
              <div
                className="w-[224px] h-[224px] rounded-2xl bg-white p-2 shadow-lg flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: status.qrSvg }}
              />
            ) : (
              <div className="w-[224px] h-[224px] rounded-2xl bg-[#0c0d11] border border-white/10 flex flex-col items-center justify-center gap-2 text-center px-5">
                <QrCode className="w-10 h-10 text-neutral-600" />
                <p className="text-xs text-neutral-400">
                  {status?.error ? status.error : t.mobileModal.enableHint}
                </p>
              </div>
            )}
            <div className="text-[11px] font-medium text-neutral-400 text-center break-all max-w-[240px]">
              {enabled
                ? status?.useMdns && status?.mdnsHost
                  ? `http://${status.mdnsHost}:${status.port}`
                  : `http://${status?.localIp}:${status?.port}`
                : t.mobileModal.off}
            </div>
            {enabled && status?.pairingPin && (
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/12 border border-cyan-400/30 px-3 py-1 text-[11px] text-cyan-200 font-mono font-semibold tracking-wider tabular-nums">
                <span className="text-cyan-400/80 font-sans tracking-normal">PIN</span>
                <span>
                  {status.pairingPin.length === 6
                    ? `${status.pairingPin.slice(0, 3)} ${status.pairingPin.slice(3)}`
                    : status.pairingPin}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2 text-xs">
              <span className="inline-flex items-center gap-2 text-neutral-300 font-medium">
                {enabled ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                    {t.mobileModal.activeWifi}
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-neutral-500" />
                    {t.mobileModal.disabled}
                  </>
                )}
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  enabled && (status?.connectedClients ?? 0) > 0
                    ? "text-emerald-400"
                    : "text-neutral-400"
                }`}
              >
                {t.mobileModal.devicesCount.replace("{n}", String(status?.connectedClients ?? 0))}
              </span>
            </div>

            <button
              onMouseEnter={() => setIdx(0)}
              onClick={() => {
                setIdx(0);
                playToggle(!enabled);
                onToggleEnabled();
              }}
              className={rowClass(idx === 0)}
            >
              <div>
                <div className="text-sm font-semibold">
                  {enabled ? t.mobileModal.disableServer : t.mobileModal.enableServer}
                </div>
                <div className={`text-[11px] ${idx === 0 ? "text-black/65" : "text-neutral-500"}`}>
                  {t.mobileModal.rememberDesc}
                </div>
              </div>
              <span
                className={`text-xs font-semibold ${
                  idx === 0 ? "text-black/80" : enabled ? "text-emerald-400" : "text-neutral-400"
                }`}
              >
                {enabled ? t.common.on : t.common.off}
              </span>
            </button>

            <button
              onMouseEnter={() => setIdx(1)}
              onClick={() => {
                setIdx(1);
                if (!hasMdns) return;
                playConfirm();
                onToggleMdns();
              }}
              className={rowClass(idx === 1)}
            >
              <div>
                <div className="text-sm font-semibold">{t.mobileModal.qrAddressTitle}</div>
                <div className={`text-[11px] ${idx === 1 ? "text-black/65" : "text-neutral-500"}`}>
                  {hasMdns
                    ? t.mobileModal.qrAddressMdnsDesc
                        .replace("{ip}", status?.localIp ?? "")
                        .replace("{host}", status?.mdnsHost ?? "")
                    : t.mobileModal.qrAddressNoMdns}
                </div>
              </div>
              <span className="text-xs font-semibold shrink-0">
                {status?.useMdns ? ".local" : "IP"}
              </span>
            </button>

            <button
              onMouseEnter={() => setIdx(2)}
              onClick={() => {
                setIdx(2);
                if (!firewallOk && onAllowFirewall) {
                  playConfirm();
                  onAllowFirewall();
                }
              }}
              className={rowClass(idx === 2)}
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    idx === 2 ? "" : firewallOk ? "text-emerald-400" : "text-amber-400"
                  }`}
                />
                <div>
                  <div className="text-sm font-semibold">{t.mobileModal.firewallTitle}</div>
                  <div className={`text-[11px] ${idx === 2 ? "text-black/65" : "text-neutral-500"}`}>
                    {firewallOk ? t.mobileModal.firewallDescOk : t.mobileModal.firewallDescMissing}
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-semibold shrink-0 ${
                  idx === 2
                    ? "text-black/80"
                    : firewallOk
                      ? "text-emerald-400"
                      : "text-amber-300"
                }`}
              >
                {firewallOk ? "OK" : t.mobileModal.firewallAllow}
              </span>
            </button>

            <button
              onMouseEnter={() => setIdx(3)}
              onClick={() => {
                setIdx(3);
                playConfirm();
                onRegenerateToken();
              }}
              className={rowClass(idx === 3)}
            >
              <div className="flex items-center gap-2.5">
                <RefreshCw className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">{t.mobileModal.regenTitle}</div>
                  <div className={`text-[11px] ${idx === 3 ? "text-black/65" : "text-neutral-500"}`}>
                    {t.mobileModal.regenDesc}
                  </div>
                </div>
              </div>
            </button>

            <button
              onMouseEnter={() => setIdx(4)}
              onClick={() => {
                setIdx(4);
                playBack();
                onClose();
              }}
              className={rowClass(idx === 4)}
            >
              <div className="text-sm font-semibold">{t.common.close}</div>
            </button>
          </div>
        </div>

        {(status?.devices?.length ?? 0) > 0 && (
          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              {t.mobileModal.connectedDevices.replace("{n}", String(status?.devices?.length ?? 0))}
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {status?.devices?.map((dev) => (
                <div
                  key={dev.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{dev.name}</div>
                    <div className="text-[10px] text-neutral-400 tabular-nums">{dev.ip}</div>
                  </div>
                  {onDisconnectDevice && (
                    <button
                      type="button"
                      onClick={() => {
                        playBack();
                        onDisconnectDevice(dev.id);
                      }}
                      className="rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-400/35 px-2.5 py-1 text-[11px] font-semibold text-red-200 transition shrink-0"
                    >
                      {t.mobileModal.disconnect}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-xl bg-cyan-500/[0.07] border border-cyan-400/20 px-4 py-2.5 text-[11px] text-cyan-100/90 leading-relaxed">
          {t.mobileModal.tipPrefix}{" "}
          <strong>{t.mobileModal.tipAddHome}</strong>{" "}
          {t.mobileModal.tipMiddle}{" "}
          <strong>{t.mobileModal.tipPrivateNet}</strong>
          {t.mobileModal.tipSuffix}
        </div>

        <div className="pt-2 border-t border-white/[0.08] flex items-center gap-5">
          <ControllerGlyph button="A" label={t.common.choose} controllerType={controllerType} />
          <ControllerGlyph button="B" label={t.common.close} controllerType={controllerType} />
        </div>
      </div>
    </div>
  );
};
