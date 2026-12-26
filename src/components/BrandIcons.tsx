import React from "react";
import { Gamepad2, Globe, Joystick, Tv } from "lucide-react";
import type { ShortcutKind } from "../types";

export interface BrandIconOption {
  id: string;
  label: string;
  accent: string;
}

export interface BrandPreset {
  name: string;
  kind: ShortcutKind;
  category: "streaming" | "media" | "gaming";
  target: string;
  args: string[];
  icon: string;
  accentColor: string;
  subtitle: string;
}

export const BRAND_ICON_OPTIONS: BrandIconOption[] = [
  // Streaming & TV
  { id: "netflix", label: "Netflix", accent: "#E50914" },
  { id: "prime", label: "Prime Video", accent: "#00A8E1" },
  { id: "disney", label: "Disney+", accent: "#113CCF" },
  { id: "max", label: "Max", accent: "#002BE7" },
  { id: "youtube", label: "YouTube", accent: "#FF0000" },
  { id: "twitch", label: "Twitch", accent: "#9146FF" },
  { id: "crunchyroll", label: "Crunchyroll", accent: "#F47521" },
  { id: "appletv", label: "Apple TV+", accent: "#3F3F46" },
  { id: "movistar", label: "Movistar Plus+", accent: "#019DF4" },
  { id: "dazn", label: "DAZN", accent: "#1F2937" },
  { id: "skyshowtime", label: "SkyShowtime", accent: "#5B21B6" },
  { id: "filmin", label: "Filmin", accent: "#00A88F" },
  { id: "atresplayer", label: "Atresplayer", accent: "#F97316" },
  { id: "rtve", label: "RTVE Play", accent: "#EA580C" },
  { id: "pluto", label: "Pluto TV", accent: "#334155" },
  { id: "mitele", label: "Mitele", accent: "#0284C7" },
  { id: "3cat", label: "3Cat", accent: "#E11D48" },
  { id: "vix", label: "ViX", accent: "#FF5A00" },
  { id: "clarovideo", label: "Claro Video", accent: "#DC2626" },
  { id: "mercadoplay", label: "Mercado Play", accent: "#CA8A04" },
  { id: "paramount", label: "Paramount+", accent: "#0064FF" },
  { id: "tubi", label: "Tubi", accent: "#7E22CE" },
  { id: "flow", label: "Flow", accent: "#059669" },
  { id: "hulu", label: "Hulu", accent: "#1CE783" },
  { id: "peacock", label: "Peacock", accent: "#18181B" },
  { id: "espn", label: "ESPN+", accent: "#DC2626" },
  { id: "roku", label: "Roku Channel", accent: "#6B21A8" },
  { id: "bbciplayer", label: "BBC iPlayer", accent: "#FF4C98" },
  { id: "itvx", label: "ITVX", accent: "#0F766E" },
  { id: "channel4", label: "Channel 4", accent: "#27272A" },
  { id: "nowtv", label: "NOW TV", accent: "#0D9488" },
  { id: "canalplus", label: "Canal+", accent: "#18181B" },
  { id: "francetv", label: "France.tv", accent: "#2563EB" },
  { id: "m6plus", label: "M6+", accent: "#E11D48" },
  { id: "arte", label: "Arte", accent: "#EA580C" },
  { id: "molotov", label: "Molotov", accent: "#CA8A04" },
  { id: "ard", label: "ARD", accent: "#1D4ED8" },
  { id: "zdf", label: "ZDF", accent: "#EA580C" },
  { id: "rtlplus", label: "RTL+", accent: "#E11D48" },
  { id: "joyn", label: "Joyn", accent: "#16A34A" },
  { id: "wow", label: "WOW", accent: "#059669" },
  { id: "globoplay", label: "Globoplay", accent: "#E11D48" },
  { id: "kick", label: "Kick", accent: "#16A34A" },
  // Media & Music
  { id: "spotify", label: "Spotify", accent: "#1DB954" },
  { id: "tidal", label: "Tidal", accent: "#18181B" },
  { id: "plex", label: "Plex", accent: "#E5A00D" },
  { id: "jellyfin", label: "Jellyfin", accent: "#7C3AED" },
  { id: "kodi", label: "Kodi", accent: "#17B2E7" },
  { id: "stremio", label: "Stremio", accent: "#7B5BF5" },
  { id: "vlc", label: "VLC", accent: "#EA580C" },
  // Launchers & Cloud Gaming
  { id: "steam", label: "Steam", accent: "#1B6EA8" },
  { id: "hydra", label: "Hydra", accent: "#10B981" },
  { id: "playnite", label: "Playnite", accent: "#3B82F6" },
  { id: "epic", label: "Epic Games", accent: "#334155" },
  { id: "gog", label: "GOG Galaxy", accent: "#7E22CE" },
  { id: "xbox", label: "Xbox", accent: "#107C10" },
  { id: "ea", label: "EA App", accent: "#DC2626" },
  { id: "ubisoft", label: "Ubisoft", accent: "#2563EB" },
  { id: "battlenet", label: "Battle.net", accent: "#0284C7" },
  { id: "geforcenow", label: "GeForce NOW", accent: "#65A30D" },
  { id: "moonlight", label: "Moonlight", accent: "#475569" },
  { id: "discord", label: "Discord", accent: "#5865F2" },
  // Emulators
  { id: "retroarch", label: "RetroArch", accent: "#B45309" },
  { id: "pcsx2", label: "PCSX2", accent: "#1D4ED8" },
  { id: "dolphin", label: "Dolphin", accent: "#0284C7" },
  { id: "rpcs3", label: "RPCS3", accent: "#4F46E5" },
  { id: "ryujinx", label: "Ryujinx", accent: "#E11D48" },
  { id: "cemu", label: "Cemu", accent: "#0891B2" },
  { id: "ppsspp", label: "PPSSPP", accent: "#374151" },
  // Generics
  { id: "gamepad", label: "Juego", accent: "#3F3F46" },
  { id: "joystick", label: "Arcade", accent: "#B45309" },
  { id: "tv", label: "TV", accent: "#0284C7" },
  { id: "globe", label: "Web", accent: "#334155" },
];

export const BRAND_PRESETS: BrandPreset[] = [
  // Streaming
  { name: "Netflix", kind: "streaming", category: "streaming", target: "https://www.netflix.com", args: [], icon: "netflix", accentColor: "#E50914", subtitle: "Series y películas" },
  { name: "Prime Video", kind: "streaming", category: "streaming", target: "https://www.primevideo.com", args: [], icon: "prime", accentColor: "#00A8E1", subtitle: "Amazon Prime Video" },
  { name: "Disney+", kind: "streaming", category: "streaming", target: "https://www.disneyplus.com", args: [], icon: "disney", accentColor: "#113CCF", subtitle: "Disney, Pixar & Marvel" },
  { name: "Max", kind: "streaming", category: "streaming", target: "https://play.max.com", args: [], icon: "max", accentColor: "#002BE7", subtitle: "HBO, cine y series" },
  { name: "Movistar Plus+", kind: "streaming", category: "streaming", target: "https://ver.movistarplus.es", args: [], icon: "movistar", accentColor: "#019DF4", subtitle: "Cine, series y deporte" },
  { name: "DAZN", kind: "streaming", category: "streaming", target: "https://www.dazn.com", args: [], icon: "dazn", accentColor: "#1F2937", subtitle: "Deportes en directo" },
  { name: "SkyShowtime", kind: "streaming", category: "streaming", target: "https://www.skyshowtime.com", args: [], icon: "skyshowtime", accentColor: "#5B21B6", subtitle: "Cine y series" },
  { name: "Filmin", kind: "streaming", category: "streaming", target: "https://www.filmin.es", args: [], icon: "filmin", accentColor: "#00A88F", subtitle: "Cine independiente" },
  { name: "Crunchyroll", kind: "streaming", category: "streaming", target: "https://www.crunchyroll.com", args: [], icon: "crunchyroll", accentColor: "#F47521", subtitle: "Anime en simulcast" },
  { name: "Atresplayer", kind: "streaming", category: "streaming", target: "https://www.atresplayer.com", args: [], icon: "atresplayer", accentColor: "#F97316", subtitle: "TV a la carta" },
  { name: "RTVE Play", kind: "streaming", category: "streaming", target: "https://www.rtve.es/play", args: [], icon: "rtve", accentColor: "#EA580C", subtitle: "Directos y catálogo" },
  { name: "Apple TV+", kind: "streaming", category: "streaming", target: "https://tv.apple.com", args: [], icon: "appletv", accentColor: "#3F3F46", subtitle: "Apple Originals" },
  { name: "Pluto TV", kind: "streaming", category: "streaming", target: "https://pluto.tv", args: [], icon: "pluto", accentColor: "#334155", subtitle: "Canales gratis" },
  // Media
  { name: "YouTube", kind: "streaming", category: "media", target: "https://www.youtube.com/tv", args: [], icon: "youtube", accentColor: "#FF0000", subtitle: "Vídeos y directos" },
  { name: "Twitch", kind: "streaming", category: "media", target: "https://www.twitch.tv", args: [], icon: "twitch", accentColor: "#9146FF", subtitle: "Streams en directo" },
  { name: "Spotify", kind: "streaming", category: "media", target: "https://open.spotify.com", args: [], icon: "spotify", accentColor: "#1DB954", subtitle: "Música y podcasts" },
  { name: "Tidal", kind: "streaming", category: "media", target: "https://listen.tidal.com", args: [], icon: "tidal", accentColor: "#18181B", subtitle: "Audio HiFi" },
  { name: "Plex", kind: "streaming", category: "media", target: "https://app.plex.tv", args: [], icon: "plex", accentColor: "#E5A00D", subtitle: "Servidor multimedia" },
  { name: "Jellyfin", kind: "streaming", category: "media", target: "http://localhost:8096", args: [], icon: "jellyfin", accentColor: "#7C3AED", subtitle: "Servidor local" },
  { name: "Stremio", kind: "app", category: "media", target: "%LOCALAPPDATA%\\Programs\\LNV\\Stremio-4\\stremio.exe", args: [], icon: "stremio", accentColor: "#6D28D9", subtitle: "Centro multimedia" },
  { name: "Kodi", kind: "app", category: "media", target: "C:\\Program Files\\Kodi\\kodi.exe", args: [], icon: "kodi", accentColor: "#17B2E7", subtitle: "Media center" },
  { name: "VLC", kind: "app", category: "media", target: "C:\\Program Files\\VideoLAN\\VLC\\vlc.exe", args: [], icon: "vlc", accentColor: "#EA580C", subtitle: "Reproductor local" },
  // Gaming & Emulators
  { name: "Steam Big Picture", kind: "app", category: "gaming", target: "C:\\Program Files (x86)\\Steam\\steam.exe", args: ["-bigpicture"], icon: "steam", accentColor: "#1B6EA8", subtitle: "Biblioteca Steam" },
  { name: "Playnite", kind: "app", category: "gaming", target: "%LOCALAPPDATA%\\Playnite\\Playnite.FullscreenApp.exe", args: [], icon: "playnite", accentColor: "#3B82F6", subtitle: "Launcher unificado" },
  { name: "Hydra Launcher", kind: "app", category: "gaming", target: "%LOCALAPPDATA%\\Programs\\Hydra\\Hydra.exe", args: [], icon: "hydra", accentColor: "#10B981", subtitle: "Launcher open-source" },
  { name: "Epic Games", kind: "app", category: "gaming", target: "C:\\Program Files (x86)\\Epic Games\\Launcher\\Portal\\Binaries\\Win32\\EpicGamesLauncher.exe", args: [], icon: "epic", accentColor: "#334155", subtitle: "Tienda Epic" },
  { name: "GOG Galaxy", kind: "app", category: "gaming", target: "C:\\Program Files (x86)\\GOG Galaxy\\GalaxyClient.exe", args: [], icon: "gog", accentColor: "#7E22CE", subtitle: "Biblioteca GOG" },
  { name: "GeForce NOW", kind: "streaming", category: "gaming", target: "https://play.geforcenow.com", args: [], icon: "geforcenow", accentColor: "#65A30D", subtitle: "Cloud gaming RTX" },
  { name: "Moonlight", kind: "app", category: "gaming", target: "C:\\Program Files\\Moonlight Game Streaming\\Moonlight.exe", args: [], icon: "moonlight", accentColor: "#475569", subtitle: "GameStream remoto" },
  { name: "Xbox", kind: "streaming", category: "gaming", target: "https://www.xbox.com/play", args: [], icon: "xbox", accentColor: "#107C10", subtitle: "Xbox Cloud Gaming" },
  { name: "Discord", kind: "app", category: "gaming", target: "%LOCALAPPDATA%\\Discord\\Update.exe", args: ["--processStart", "Discord.exe"], icon: "discord", accentColor: "#5865F2", subtitle: "Voz y chat" },
  { name: "RetroArch", kind: "app", category: "gaming", target: "C:\\RetroArch-Win64\\retroarch.exe", args: ["-f"], icon: "retroarch", accentColor: "#B45309", subtitle: "Emulación retro" },
  { name: "PCSX2", kind: "app", category: "gaming", target: "C:\\PCSX2\\pcsx2-qt.exe", args: ["-fullscreen"], icon: "pcsx2", accentColor: "#1D4ED8", subtitle: "PlayStation 2" },
  { name: "Dolphin", kind: "app", category: "gaming", target: "C:\\Dolphin\\Dolphin.exe", args: [], icon: "dolphin", accentColor: "#0284C7", subtitle: "GameCube / Wii" },
  { name: "RPCS3", kind: "app", category: "gaming", target: "C:\\RPCS3\\rpcs3.exe", args: [], icon: "rpcs3", accentColor: "#4F46E5", subtitle: "PlayStation 3" },
  { name: "Ryujinx", kind: "app", category: "gaming", target: "C:\\Ryujinx\\Ryujinx.exe", args: [], icon: "ryujinx", accentColor: "#E11D48", subtitle: "Nintendo Switch" },
  { name: "Cemu", kind: "app", category: "gaming", target: "C:\\Cemu\\Cemu.exe", args: ["-f"], icon: "cemu", accentColor: "#0891B2", subtitle: "Wii U" },
  { name: "PPSSPP", kind: "app", category: "gaming", target: "C:\\PPSSPP\\PPSSPPWindows64.exe", args: ["--fullscreen"], icon: "ppsspp", accentColor: "#374151", subtitle: "PSP" },
];

const SPECIFIC_KEYS = new Set(BRAND_ICON_OPTIONS.map((o) => o.id).filter((id) => !["gamepad", "joystick", "tv", "globe"].includes(id)));

export function resolveBrandKey(icon?: string, name?: string, target?: string): string {
  const raw = (icon ?? "").trim().toLowerCase();
  if (SPECIFIC_KEYS.has(raw)) return raw;

  const hay = `${name ?? ""} ${target ?? ""}`.toLowerCase();
  if (hay.includes("netflix")) return "netflix";
  if (hay.includes("primevideo") || hay.includes("prime video") || hay.includes("amazon")) return "prime";
  if (hay.includes("disney")) return "disney";
  if (hay.includes("youtube") || hay.includes("youtu.be")) return "youtube";
  if (hay.includes("twitch")) return "twitch";
  if (hay.includes("hbomax") || hay.includes("play.max.com") || /\bmax\b/.test(hay)) return "max";
  if (hay.includes("crunchyroll")) return "crunchyroll";
  if (hay.includes("movistar")) return "movistar";
  if (hay.includes("dazn")) return "dazn";
  if (hay.includes("skyshowtime")) return "skyshowtime";
  if (hay.includes("filmin")) return "filmin";
  if (hay.includes("atresplayer")) return "atresplayer";
  if (hay.includes("rtve")) return "rtve";
  if (hay.includes("pluto")) return "pluto";
  if (hay.includes("mitele")) return "mitele";
  if (hay.includes("3cat") || hay.includes("ccma")) return "3cat";
  if (/\bvix\b/.test(hay) || hay.includes("vix.com")) return "vix";
  if (hay.includes("clarovideo") || hay.includes("claro video") || hay.includes("clarotv")) return "clarovideo";
  if (hay.includes("mercado play") || hay.includes("play.mercadolibre")) return "mercadoplay";
  if (hay.includes("paramount")) return "paramount";
  if (hay.includes("tubi")) return "tubi";
  if (hay.includes("flow.com")) return "flow";
  if (hay.includes("hulu")) return "hulu";
  if (hay.includes("peacock")) return "peacock";
  if (hay.includes("espn")) return "espn";
  if (hay.includes("roku")) return "roku";
  if (hay.includes("iplayer") || /\bbbc\b/.test(hay)) return "bbciplayer";
  if (hay.includes("itvx") || hay.includes("itv.com")) return "itvx";
  if (hay.includes("channel 4") || hay.includes("channel4")) return "channel4";
  if (hay.includes("nowtv") || /\bnow tv\b/.test(hay)) return "nowtv";
  if (hay.includes("canalplus") || hay.includes("canal+")) return "canalplus";
  if (hay.includes("france.tv") || hay.includes("francetv")) return "francetv";
  if (hay.includes("m6plus") || /\bm6\+/.test(hay)) return "m6plus";
  if (hay.includes("arte.tv") || /\barte\b/.test(hay)) return "arte";
  if (hay.includes("molotov")) return "molotov";
  if (hay.includes("ardmediathek") || /\bard\b/.test(hay)) return "ard";
  if (hay.includes("zdf.de") || /\bzdf\b/.test(hay)) return "zdf";
  if (hay.includes("rtl+")) return "rtlplus";
  if (hay.includes("joyn")) return "joyn";
  if (hay.includes("wowtv") || /\bwow\b/.test(hay)) return "wow";
  if (hay.includes("globoplay")) return "globoplay";
  if (hay.includes("kick.com") || /\bkick\b/.test(hay)) return "kick";
  if (hay.includes("tv.apple") || hay.includes("apple tv") || hay.includes("appletv")) return "appletv";
  if (hay.includes("spotify")) return "spotify";
  if (hay.includes("tidal")) return "tidal";
  if (hay.includes("plex")) return "plex";
  if (hay.includes("jellyfin")) return "jellyfin";
  if (hay.includes("kodi")) return "kodi";
  if (hay.includes("stremio")) return "stremio";
  if (hay.includes("vlc")) return "vlc";
  if (hay.includes("steam")) return "steam";
  if (hay.includes("hydra")) return "hydra";
  if (hay.includes("playnite")) return "playnite";
  if (hay.includes("epic")) return "epic";
  if (hay.includes("gog")) return "gog";
  if (hay.includes("xbox")) return "xbox";
  if (hay.includes("eaapp") || hay.includes("eadesktop") || /\bea app\b/.test(hay)) return "ea";
  if (hay.includes("ubisoft") || hay.includes("uplay")) return "ubisoft";
  if (hay.includes("battle.net") || hay.includes("battlenet")) return "battlenet";
  if (hay.includes("geforce")) return "geforcenow";
  if (hay.includes("moonlight")) return "moonlight";
  if (hay.includes("discord")) return "discord";
  if (hay.includes("retroarch")) return "retroarch";
  if (hay.includes("pcsx2")) return "pcsx2";
  if (hay.includes("dolphin")) return "dolphin";
  if (hay.includes("rpcs3")) return "rpcs3";
  if (hay.includes("ryujinx")) return "ryujinx";
  if (hay.includes("cemu")) return "cemu";
  if (hay.includes("ppsspp")) return "ppsspp";

  if (raw === "joystick" || raw === "tv" || raw === "globe" || raw === "gamepad") return raw;
  return "gamepad";
}

interface BrandIconProps {
  icon?: string;
  name?: string;
  target?: string;
  className?: string;
}

export const BrandIcon: React.FC<BrandIconProps> = ({
  icon,
  name,
  target,
  className = "w-8 h-8",
}) => {
  const key = resolveBrandKey(icon, name, target);
  const ff = "Segoe UI, system-ui, sans-serif";

  switch (key) {
    case "netflix":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Netflix">
          <path d="M7.5 4h5v24h-5z" fill="#b80710" />
          <path d="M19.5 4h5v24h-5z" fill="#b80710" />
          <path d="M7.5 4h5.3l11.7 24h-5.3z" fill="#e50914" />
        </svg>
      );

    case "prime":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Prime Video">
          <polygon points="12.5,8 23.5,14.5 12.5,21" fill="#ffffff" />
          <path d="M5.5 23.2c5.8 4 15.2 4 21 0" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.92" />
          <path d="M23.5 22.5l3.3.7-.9 3.2" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" opacity="0.92" />
        </svg>
      );

    case "disney":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Disney+">
          <path d="M4.5 16.8C7.2 9.2 14.5 6.4 23 9.2" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24.8" cy="10" r="1.4" fill="#ffffff" />
          <text x="6.5" y="24" fill="#ffffff" fontSize="13.5" fontWeight="900" fontFamily={ff}>D+</text>
        </svg>
      );

    case "max":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Max">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="900" letterSpacing="1.2" fontFamily={ff}>MAX</text>
          <circle cx="16" cy="24.6" r="1.3" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    case "youtube":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="YouTube">
          <rect x="2.5" y="7" width="27" height="18" rx="5.5" fill="#ffffff" />
          <polygon points="13.2,11.6 21.4,16 13.2,20.4" fill="#e50914" />
        </svg>
      );

    case "twitch":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Twitch">
          <path d="M6.5 4h20v14.5L21 24h-4.5l-3.5 3.5V24H8V7.5L6.5 4z" fill="#ffffff" />
          <path d="M9.5 6.5v14.5h5v3l3-3H20l4-4V6.5H9.5z" fill="#9146ff" />
          <rect x="14.5" y="10" width="2.2" height="6" rx="0.5" fill="#ffffff" />
          <rect x="19.5" y="10" width="2.2" height="6" rx="0.5" fill="#ffffff" />
        </svg>
      );

    case "crunchyroll":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Crunchyroll">
          <circle cx="16" cy="16" r="11" fill="#ffffff" />
          <circle cx="18" cy="17.5" r="7.4" fill="#f47521" />
          <circle cx="20.2" cy="15.2" r="2.7" fill="#ffffff" />
        </svg>
      );

    case "appletv":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Apple TV+">
          <text x="16" y="20.8" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700" letterSpacing="-0.5" fontFamily={ff}>tv+</text>
        </svg>
      );

    case "movistar":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Movistar Plus+">
          <path d="M5 23.5c0-7 2.2-13.5 5-13.5 2.4 0 3.2 4.8 4.4 7.5 1.2-2.7 2.2-7.5 4.6-7.5 2.8 0 4.5 6.5 4.5 13.5" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 7.5v5M23.5 10h5" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case "dazn":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="DAZN">
          <rect x="4" y="4" width="24" height="24" rx="2.5" fill="none" stroke="#ffffff" strokeWidth="2.6" />
          <text x="16" y="15.2" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="900" letterSpacing="1" fontFamily={ff}>DA</text>
          <text x="16" y="24" textAnchor="middle" fill="#ffffff" fontSize="8.8" fontWeight="900" letterSpacing="1" fontFamily={ff}>ZN</text>
        </svg>
      );

    case "skyshowtime":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="SkyShowtime">
          <path d="M16 4l2.2 6.8L25 13l-6.8 2.2L16 22l-2.2-6.8L7 13l6.8-2.2z" fill="#ffffff" />
          <circle cx="24" cy="23.5" r="2" fill="#ffffff" opacity="0.7" />
        </svg>
      );

    case "filmin":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Filmin">
          <rect x="7" y="5" width="18" height="5" rx="1" fill="#ffffff" />
          <rect x="7" y="5" width="5.2" height="22" rx="1" fill="#ffffff" />
          <rect x="7" y="14" width="13.5" height="4.8" rx="1" fill="#ffffff" />
        </svg>
      );

    case "atresplayer":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Atresplayer">
          <polygon points="8,5.5 26.5,16 8,26.5" fill="#ffffff" />
          <polygon points="8,12 18.5,16 8,20" fill="#f97316" />
        </svg>
      );

    case "rtve":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="RTVE Play">
          <text x="16" y="18.2" textAnchor="middle" fill="#ffffff" fontSize="10.2" fontWeight="900" letterSpacing="0.4" fontFamily={ff}>rtve</text>
          <path d="M10 22.5h12" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
        </svg>
      );

    case "pluto":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Pluto TV">
          <circle cx="16" cy="11" r="6" fill="none" stroke="#ffffff" strokeWidth="2.4" />
          <circle cx="11" cy="21" r="3" fill="#fde047" />
          <circle cx="18" cy="21" r="3" fill="#38bdf8" />
          <circle cx="24" cy="21" r="2.2" fill="#f43f5e" />
        </svg>
      );

    case "spotify":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Spotify">
          <circle cx="16" cy="16" r="12" fill="#ffffff" />
          <path d="M9.5 12.6c4.6-1.3 9.7-.9 13.7 1.3" fill="none" stroke="#1db954" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10.8 16.8c3.7-1 7.8-.7 11 1.1" fill="none" stroke="#1db954" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M11.8 20.6c2.9-.7 6.1-.4 8.7.9" fill="none" stroke="#1db954" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );

    case "tidal":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Tidal">
          <polygon points="8,10 12,14 8,18 4,14" fill="#ffffff" />
          <polygon points="16,10 20,14 16,18 12,14" fill="#ffffff" />
          <polygon points="24,10 28,14 24,18 20,14" fill="#ffffff" />
          <polygon points="16,18 20,22 16,26 12,22" fill="#ffffff" />
        </svg>
      );

    case "plex":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Plex">
          <polygon points="10,6 17.5,6 24,16 17.5,26 10,26 16.5,16" fill="#ffffff" />
        </svg>
      );

    case "jellyfin":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Jellyfin">
          <path d="M16 5C11 5 5 21 7.5 24.5S22 28 24.5 24.5 21 5 16 5z" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 12.5c-2.3 0-4.8 7-3.6 8.5s5.9 1.5 7.2 0-1.3-8.5-3.6-8.5z" fill="#ffffff" />
        </svg>
      );

    case "kodi":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Kodi">
          <path d="M16 4l12 12-12 12L4 16 16 4z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M12.5 11v10M13 16l6.5-5M13 16l6.5 5" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "stremio":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Stremio">
          <rect
            x="6.2"
            y="6.2"
            width="19.6"
            height="19.6"
            rx="4.2"
            transform="rotate(45 16 16)"
            fill="#ffffff"
          />
          <path
            d="M13.3 11.4c0-.6.7-1 1.2-.7l7.2 4.6c.5.3.5 1.1 0 1.4l-7.2 4.6c-.5.3-1.2-.1-1.2-.7v-9.2z"
            fill="#7b5bf5"
          />
        </svg>
      );

    case "vlc":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="VLC">
          <polygon points="16,5 23,23 9,23" fill="#ffffff" />
          <path d="M12.5 14h7M10.5 19.5h11" stroke="#ea580c" strokeWidth="2.5" />
          <rect x="6" y="23.5" width="20" height="3.2" rx="1.2" fill="#ffffff" />
        </svg>
      );

    case "steam":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Steam">
          <circle cx="16" cy="16" r="12" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.28" />
          <circle cx="20.5" cy="11.5" r="4.5" fill="none" stroke="#ffffff" strokeWidth="2.5" />
          <circle cx="20.5" cy="11.5" r="1.9" fill="#ffffff" />
          <circle cx="11.5" cy="20.5" r="3.4" fill="#ffffff" />
          <line x1="13.5" y1="18.5" x2="17.8" y2="14.2" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="6.5" y1="17.8" x2="11.5" y2="20.5" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case "hydra":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Hydra">
          <path d="M16 4l10.5 5.2v9.4c0 5.3-4.6 8.3-10.5 9.9-5.9-1.6-10.5-4.6-10.5-9.9V9.2L16 4z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M11.5 11.5v9M20.5 11.5v9M11.5 16h9" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case "playnite":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Playnite">
          <polygon points="8,5 25.5,16 8,27" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="11.5,11 19.5,16 11.5,21" fill="#ffffff" />
        </svg>
      );

    case "epic":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Epic Games">
          <path d="M7 5h18v16.5L16 27l-9-5.5V5z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
          <text x="16" y="18.2" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="900" fontFamily={ff}>E</text>
        </svg>
      );

    case "gog":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="GOG Galaxy">
          <circle cx="16" cy="16" r="11" fill="none" stroke="#ffffff" strokeWidth="2.3" />
          <circle cx="16" cy="16" r="3.4" fill="#ffffff" />
          <circle cx="22.5" cy="9.5" r="2.2" fill="#ffffff" />
        </svg>
      );

    case "xbox":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Xbox">
          <circle cx="16" cy="16" r="11.5" fill="none" stroke="#ffffff" strokeWidth="2.3" />
          <path d="M9.5 10.2c4.5 2.5 8.5 7.5 13 13.3M22.5 10.2c-4.5 2.5-8.5 7.5-13 13.3" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case "ea":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="EA App">
          <circle cx="16" cy="16" r="11.5" fill="none" stroke="#ffffff" strokeWidth="2.2" />
          <text x="16" y="20" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900" fontStyle="italic" fontFamily={ff}>EA</text>
        </svg>
      );

    case "ubisoft":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Ubisoft">
          <path d="M16 5a11 11 0 1 1-9.5 5.5" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 10a6 6 0 1 1-5 2.8" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2" fill="#ffffff" />
        </svg>
      );

    case "battlenet":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Battle.net">
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(-35 16 16)" fill="none" stroke="#ffffff" strokeWidth="2" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(35 16 16)" fill="none" stroke="#ffffff" strokeWidth="2" />
          <circle cx="16" cy="16" r="2.2" fill="#ffffff" />
        </svg>
      );

    case "geforcenow":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="GeForce NOW">
          <path d="M6 17c3.5-6 9-9 16-8.5" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M9 21c3-4 7.5-5.8 14.5-5.2" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 23.5c2.2-1.8 5.2-2.6 9-2.2" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case "moonlight":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Moonlight">
          <path d="M21 6.5A10.5 10.5 0 1 0 25.5 22 8.5 8.5 0 1 1 21 6.5z" fill="#ffffff" />
        </svg>
      );

    case "discord":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Discord">
          <path d="M7.5 10.5c3-2 6-2.5 8.5-2.5s5.5.5 8.5 2.5l1.5 10.5c-2.5 2-5 3-7.5 3l-1-2.5c-1 .2-2 .2-3 0l-1 2.5c-2.5 0-5-1-7.5-3l1.5-10.5z" fill="#ffffff" />
          <circle cx="12.5" cy="16" r="1.8" fill="#5865f2" />
          <circle cx="19.5" cy="16" r="1.8" fill="#5865f2" />
        </svg>
      );

    case "retroarch":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="RetroArch">
          <path d="M10.5 10.5h11l2.5 5h2.5l-1.2 4H22l-1.8 3h-2.5l1.3-3h-6l1.3 3h-2.5l-1.8-3H6.7l-1.2-4H8l2.5-5z" fill="#ffffff" />
          <rect x="12" y="13.5" width="2.2" height="2.2" fill="#0f172a" />
          <rect x="17.8" y="13.5" width="2.2" height="2.2" fill="#0f172a" />
        </svg>
      );

    case "pcsx2":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="PCSX2">
          <rect x="6" y="8" width="4" height="16" rx="1" fill="#ffffff" />
          <rect x="14" y="5" width="4" height="22" rx="1" fill="#ffffff" opacity="0.85" />
          <rect x="22" y="10" width="4" height="14" rx="1" fill="#ffffff" opacity="0.7" />
        </svg>
      );

    case "dolphin":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Dolphin">
          <path d="M6 21c3-8 11-12 19-8-3 1.5-5 3.5-7 7-3.5-2-7.5-1.5-12 1z" fill="#ffffff" />
          <circle cx="19" cy="13.5" r="1.2" fill="#0284c7" />
        </svg>
      );

    case "rpcs3":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="RPCS3">
          <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
          <text x="16" y="19.5" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900" fontFamily={ff}>PS3</text>
        </svg>
      );

    case "ryujinx":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Ryujinx">
          <rect x="5" y="6" width="9.5" height="20" rx="4.5" fill="none" stroke="#ffffff" strokeWidth="2.4" />
          <circle cx="9.75" cy="12" r="2" fill="#ffffff" />
          <rect x="17.5" y="6" width="9.5" height="20" rx="4.5" fill="#ffffff" />
          <circle cx="22.25" cy="19" r="2" fill="#090a0d" />
        </svg>
      );

    case "cemu":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Cemu">
          <path d="M9 9v9a7 7 0 0 0 14 0V9" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case "ppsspp":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="PPSSPP">
          <rect x="4" y="10" width="24" height="12" rx="6" fill="none" stroke="#ffffff" strokeWidth="2.3" />
          <text x="16" y="19" textAnchor="middle" fill="#ffffff" fontSize="8.2" fontWeight="900" letterSpacing="0.8" fontFamily={ff}>PSP</text>
        </svg>
      );

    case "mitele":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Mitele">
          <text x="16" y="21.5" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="900" letterSpacing="-0.5" fontFamily={ff}>mt</text>
        </svg>
      );
    case "3cat":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="3Cat">
          <text x="16" y="21.5" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="900" fontFamily={ff}>3Cat</text>
        </svg>
      );
    case "vix":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="ViX">
          <text x="16" y="22" textAnchor="middle" fill="#ffffff" fontSize="14.5" fontWeight="900" letterSpacing="0.5" fontFamily={ff}>ViX</text>
        </svg>
      );
    case "clarovideo":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Claro Video">
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#ffffff" strokeWidth="2.2" />
          <polygon points="13.5,11 21.5,16 13.5,21" fill="#ffffff" />
        </svg>
      );
    case "mercadoplay":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Mercado Play">
          <rect x="5" y="7" width="22" height="18" rx="5" fill="none" stroke="#ffffff" strokeWidth="2.2" />
          <polygon points="13.5,11.5 21,16 13.5,20.5" fill="#ffffff" />
        </svg>
      );
    case "paramount":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Paramount+">
          <path d="M5 24l11-16 11 16H5z" fill="none" stroke="#ffffff" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M10.5 24l5.5-8 5.5 8" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" opacity="0.8" />
          <circle cx="16" cy="5.2" r="1.4" fill="#ffffff" />
        </svg>
      );
    case "tubi":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Tubi">
          <text x="16" y="21.5" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="900" fontFamily={ff}>tubi</text>
        </svg>
      );
    case "flow":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Flow">
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800" fontFamily={ff}>flow</text>
        </svg>
      );
    case "hulu":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Hulu">
          <text x="16" y="21" textAnchor="middle" fill="#090a0d" fontSize="12.5" fontWeight="900" fontFamily={ff}>hulu</text>
        </svg>
      );
    case "peacock":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Peacock">
          <circle cx="16" cy="8.5" r="2.1" fill="#facc15" />
          <circle cx="21.5" cy="11.5" r="2.1" fill="#fb923c" />
          <circle cx="22.5" cy="17.5" r="2.1" fill="#ef4444" />
          <circle cx="16" cy="21" r="2.1" fill="#a855f7" />
          <circle cx="9.5" cy="17.5" r="2.1" fill="#3b82f6" />
          <circle cx="10.5" cy="11.5" r="2.1" fill="#22c55e" />
        </svg>
      );
    case "espn":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="ESPN+">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900" fontStyle="italic" fontFamily={ff}>ESPN+</text>
        </svg>
      );
    case "roku":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Roku">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900" fontFamily={ff}>Roku</text>
        </svg>
      );
    case "bbciplayer":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="BBC iPlayer">
          <polygon points="10,7 24,16 10,25" fill="#ffffff" />
          <rect x="6" y="7" width="3" height="18" fill="#ffffff" opacity="0.8" />
        </svg>
      );
    case "itvx":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="ITVX">
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" letterSpacing="0.3" fontFamily={ff}>ITVX</text>
        </svg>
      );
    case "channel4":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Channel 4">
          <text x="16" y="23" textAnchor="middle" fill="#ffffff" fontSize="19" fontWeight="900" fontFamily={ff}>4</text>
        </svg>
      );
    case "nowtv":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="NOW TV">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900" letterSpacing="0.6" fontFamily={ff}>NOW</text>
        </svg>
      );
    case "canalplus":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Canal+">
          <rect x="4" y="9" width="24" height="14" rx="2" fill="none" stroke="#ffffff" strokeWidth="2" />
          <text x="16" y="20" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900" fontFamily={ff}>C+</text>
        </svg>
      );
    case "francetv":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="France.tv">
          <circle cx="9.5" cy="16" r="2.6" fill="#ffffff" />
          <text x="19.5" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="800" fontFamily={ff}>tv</text>
        </svg>
      );
    case "m6plus":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="M6+">
          <text x="16" y="21.5" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="900" fontFamily={ff}>M6+</text>
        </svg>
      );
    case "arte":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Arte">
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="800" letterSpacing="0.6" fontFamily={ff}>arte</text>
        </svg>
      );
    case "molotov":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Molotov">
          <text x="16" y="22" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="900" fontFamily={ff}>M</text>
        </svg>
      );
    case "ard":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="ARD">
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#ffffff" strokeWidth="2.2" />
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900" fontFamily={ff}>1</text>
        </svg>
      );
    case "zdf":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="ZDF">
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontFamily={ff}>ZDF</text>
        </svg>
      );
    case "rtlplus":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="RTL+">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900" fontFamily={ff}>RTL+</text>
        </svg>
      );
    case "joyn":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Joyn">
          <text x="16" y="21" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="900" fontFamily={ff}>Joyn</text>
        </svg>
      );
    case "wow":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="WOW">
          <text x="16" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="900" fontFamily={ff}>WOW</text>
        </svg>
      );
    case "globoplay":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Globoplay">
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#ffffff" strokeWidth="2.3" />
          <polygon points="13.5,11.2 21.5,16 13.5,20.8" fill="#ffffff" />
        </svg>
      );
    case "kick":
      return (
        <svg viewBox="0 0 32 32" className={className} aria-label="Kick">
          <text x="16" y="22.5" textAnchor="middle" fill="#ffffff" fontSize="17" fontWeight="900" fontFamily={ff}>K</text>
        </svg>
      );

    case "joystick":
      return <Joystick className={`${className} text-white`} />;
    case "tv":
      return <Tv className={`${className} text-white`} />;
    case "globe":
      return <Globe className={`${className} text-white`} />;
    default:
      return <Gamepad2 className={`${className} text-white`} />;
  }
};
