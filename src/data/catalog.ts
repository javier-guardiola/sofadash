import type { LanguageCode, RegionCode } from "../types";

export interface RegionMeta {
  code: RegionCode;
  name: string;
  shortCode: string;
  suggestedLang: LanguageCode;
  description: string;
}

export interface CatalogPreset {
  id: string;
  name: string;
  target: string;
  icon: string;
  accentColor: string;
  subtitle: string;
  popular?: boolean;
}

export const REGIONS: RegionMeta[] = [
  { code: "ES", name: "España", shortCode: "ES", suggestedLang: "es", description: "Movistar+, Atresplayer, RTVE Play, Filmin, Mitele, 3Cat" },
  { code: "MX", name: "México", shortCode: "MX", suggestedLang: "es", description: "ViX, Claro Video, Mercado Play, Paramount+, Tubi" },
  { code: "LATAM", name: "LATAM / Argentina", shortCode: "LA", suggestedLang: "es", description: "Mercado Play, ViX, Flow, Paramount+, Claro Video" },
  { code: "US", name: "United States", shortCode: "US", suggestedLang: "en", description: "Hulu, Peacock, Paramount+, Tubi, ESPN+, Roku" },
  { code: "UK", name: "United Kingdom", shortCode: "UK", suggestedLang: "en", description: "BBC iPlayer, ITVX, Channel 4, NOW TV, Paramount+" },
  { code: "FR", name: "France", shortCode: "FR", suggestedLang: "fr", description: "Canal+, France.tv, M6+, Arte, Molotov" },
  { code: "DE", name: "Deutschland", shortCode: "DE", suggestedLang: "de", description: "ARD, ZDF, RTL+, Joyn, WOW, Arte" },
  { code: "BR", name: "Brasil", shortCode: "BR", suggestedLang: "pt", description: "Globoplay, Mercado Play, Claro tv+, Paramount+" },
  { code: "GLOBAL", name: "Global / International", shortCode: "GL", suggestedLang: "en", description: "Netflix, Prime, Disney+, YouTube, Twitch, Max, Plex" },
];

export const GLOBAL_STREAMING_PACK: CatalogPreset[] = [
  { id: "netflix", name: "Netflix", target: "https://www.netflix.com", icon: "netflix", accentColor: "#E50914", subtitle: "Movies & series", popular: true },
  { id: "prime", name: "Prime Video", target: "https://www.primevideo.com", icon: "prime", accentColor: "#00A8E1", subtitle: "Amazon Prime Video", popular: true },
  { id: "disney", name: "Disney+", target: "https://www.disneyplus.com", icon: "disney", accentColor: "#113CCF", subtitle: "Disney, Pixar & Marvel", popular: true },
  { id: "youtube", name: "YouTube", target: "https://www.youtube.com/tv", icon: "youtube", accentColor: "#FF0000", subtitle: "TV mode", popular: true },
  { id: "twitch", name: "Twitch", target: "https://www.twitch.tv", icon: "twitch", accentColor: "#9146FF", subtitle: "Live streams", popular: true },
  { id: "max", name: "Max", target: "https://play.max.com", icon: "max", accentColor: "#002BE7", subtitle: "HBO & originals" },
  { id: "appletv", name: "Apple TV+", target: "https://tv.apple.com", icon: "appletv", accentColor: "#3F3F46", subtitle: "Apple Originals" },
  { id: "crunchyroll", name: "Crunchyroll", target: "https://www.crunchyroll.com", icon: "crunchyroll", accentColor: "#F47521", subtitle: "Anime" },
  { id: "plex", name: "Plex", target: "https://app.plex.tv", icon: "plex", accentColor: "#E5A00D", subtitle: "Media server" },
  { id: "stremio", name: "Stremio", target: "https://web.stremio.com", icon: "stremio", accentColor: "#7B5BF5", subtitle: "Movies, series & addons", popular: true },
  { id: "jellyfin", name: "Jellyfin", target: "http://localhost:8096", icon: "jellyfin", accentColor: "#7C3AED", subtitle: "Local media server" },
  { id: "spotify", name: "Spotify", target: "https://open.spotify.com", icon: "spotify", accentColor: "#1DB954", subtitle: "Music & podcasts" },
  { id: "kick", name: "Kick", target: "https://kick.com", icon: "kick", accentColor: "#16A34A", subtitle: "Live streams" },
  { id: "pluto", name: "Pluto TV", target: "https://pluto.tv", icon: "pluto", accentColor: "#334155", subtitle: "Free channels" },
  { id: "geforcenow", name: "GeForce NOW", target: "https://play.geforcenow.com", icon: "geforcenow", accentColor: "#65A30D", subtitle: "Cloud gaming" },
  { id: "xboxcloud", name: "Xbox Cloud", target: "https://www.xbox.com/play", icon: "xbox", accentColor: "#107C10", subtitle: "Cloud gaming" },
];

export const REGIONAL_STREAMING_PACKS: Record<RegionCode, CatalogPreset[]> = {
  ES: [
    { id: "es-movistar", name: "Movistar Plus+", target: "https://ver.movistarplus.es", icon: "movistar", accentColor: "#019DF4", subtitle: "Cine, series y deporte", popular: true },
    { id: "es-atresplayer", name: "Atresplayer", target: "https://www.atresplayer.com", icon: "atresplayer", accentColor: "#F97316", subtitle: "TV a la carta", popular: true },
    { id: "es-rtve", name: "RTVE Play", target: "https://www.rtve.es/play", icon: "rtve", accentColor: "#EA580C", subtitle: "Directos y catálogo", popular: true },
    { id: "es-filmin", name: "Filmin", target: "https://www.filmin.es", icon: "filmin", accentColor: "#00A88F", subtitle: "Cine independiente" },
    { id: "es-mitele", name: "Mitele", target: "https://www.mitele.es", icon: "mitele", accentColor: "#0284C7", subtitle: "Mediaset España" },
    { id: "es-skyshowtime", name: "SkyShowtime", target: "https://www.skyshowtime.com", icon: "skyshowtime", accentColor: "#5B21B6", subtitle: "Cine y series" },
    { id: "es-dazn", name: "DAZN", target: "https://www.dazn.com", icon: "dazn", accentColor: "#1F2937", subtitle: "Deportes en directo" },
    { id: "es-3cat", name: "3Cat", target: "https://www.ccma.cat/3cat", icon: "3cat", accentColor: "#E11D48", subtitle: "TV3 a la carta" },
  ],
  MX: [
    { id: "mx-vix", name: "ViX", target: "https://vix.com", icon: "vix", accentColor: "#FF5A00", subtitle: "Español gratis y premium", popular: true },
    { id: "mx-claro", name: "Claro Video", target: "https://www.clarovideo.com", icon: "clarovideo", accentColor: "#DC2626", subtitle: "Series y películas", popular: true },
    { id: "mx-mercado", name: "Mercado Play", target: "https://play.mercadolibre.com.mx", icon: "mercadoplay", accentColor: "#CA8A04", subtitle: "Gratis con Mercado Libre" },
    { id: "mx-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "Cine y series" },
    { id: "mx-tubi", name: "Tubi", target: "https://tubitv.com", icon: "tubi", accentColor: "#7E22CE", subtitle: "Streaming gratis" },
    { id: "mx-dazn", name: "DAZN", target: "https://www.dazn.com", icon: "dazn", accentColor: "#1F2937", subtitle: "Deportes" },
  ],
  LATAM: [
    { id: "la-mercado", name: "Mercado Play", target: "https://play.mercadolibre.com.ar", icon: "mercadoplay", accentColor: "#CA8A04", subtitle: "Gratis en LATAM", popular: true },
    { id: "la-vix", name: "ViX", target: "https://vix.com", icon: "vix", accentColor: "#FF5A00", subtitle: "Contenido en español", popular: true },
    { id: "la-flow", name: "Flow", target: "https://portal.app.flow.com.ar", icon: "flow", accentColor: "#059669", subtitle: "TV en vivo y on demand" },
    { id: "la-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "Cine y series" },
    { id: "la-claro", name: "Claro Video", target: "https://www.clarovideo.com", icon: "clarovideo", accentColor: "#DC2626", subtitle: "Catálogo LATAM" },
    { id: "la-dazn", name: "DAZN", target: "https://www.dazn.com", icon: "dazn", accentColor: "#1F2937", subtitle: "Deportes" },
  ],
  US: [
    { id: "us-hulu", name: "Hulu", target: "https://www.hulu.com", icon: "hulu", accentColor: "#1CE783", subtitle: "TV & originals", popular: true },
    { id: "us-peacock", name: "Peacock", target: "https://www.peacocktv.com", icon: "peacock", accentColor: "#18181B", subtitle: "NBCUniversal", popular: true },
    { id: "us-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "CBS & Paramount", popular: true },
    { id: "us-tubi", name: "Tubi", target: "https://tubitv.com", icon: "tubi", accentColor: "#7E22CE", subtitle: "Free movies & TV" },
    { id: "us-espn", name: "ESPN+", target: "https://plus.espn.com", icon: "espn", accentColor: "#DC2626", subtitle: "Live sports" },
    { id: "us-roku", name: "Roku Channel", target: "https://therokuchannel.roku.com", icon: "roku", accentColor: "#6B21A8", subtitle: "Free channels" },
  ],
  UK: [
    { id: "uk-bbc", name: "BBC iPlayer", target: "https://www.bbc.co.uk/iplayer", icon: "bbciplayer", accentColor: "#FF4C98", subtitle: "BBC live & catch-up", popular: true },
    { id: "uk-itvx", name: "ITVX", target: "https://www.itv.com", icon: "itvx", accentColor: "#0F766E", subtitle: "ITV streaming", popular: true },
    { id: "uk-ch4", name: "Channel 4", target: "https://www.channel4.com", icon: "channel4", accentColor: "#27272A", subtitle: "Free streaming" },
    { id: "uk-now", name: "NOW TV", target: "https://www.nowtv.com", icon: "nowtv", accentColor: "#0D9488", subtitle: "Cinema & sports" },
    { id: "uk-sky", name: "SkyShowtime", target: "https://www.skyshowtime.com", icon: "skyshowtime", accentColor: "#5B21B6", subtitle: "Movies & series" },
    { id: "uk-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "Paramount UK" },
  ],
  FR: [
    { id: "fr-canal", name: "Canal+", target: "https://www.canalplus.com", icon: "canalplus", accentColor: "#18181B", subtitle: "Cinéma, séries & sport", popular: true },
    { id: "fr-francetv", name: "France.tv", target: "https://www.france.tv", icon: "francetv", accentColor: "#2563EB", subtitle: "Direct et replay", popular: true },
    { id: "fr-m6", name: "M6+", target: "https://www.m6plus.m6.fr", icon: "m6plus", accentColor: "#E11D48", subtitle: "M6 replay & live" },
    { id: "fr-arte", name: "Arte", target: "https://www.arte.tv/fr", icon: "arte", accentColor: "#EA580C", subtitle: "Culture & cinéma" },
    { id: "fr-molotov", name: "Molotov", target: "https://app.molotov.tv", icon: "molotov", accentColor: "#CA8A04", subtitle: "TV en direct" },
    { id: "fr-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "Films & séries" },
  ],
  DE: [
    { id: "de-ard", name: "ARD Mediathek", target: "https://www.ardmediathek.de", icon: "ard", accentColor: "#1D4ED8", subtitle: "Öffentlich-rechtlich", popular: true },
    { id: "de-zdf", name: "ZDF Mediathek", target: "https://www.zdf.de", icon: "zdf", accentColor: "#EA580C", subtitle: "Live & Mediathek", popular: true },
    { id: "de-rtl", name: "RTL+", target: "https://plus.rtl.de", icon: "rtlplus", accentColor: "#E11D48", subtitle: "Shows & Sport" },
    { id: "de-joyn", name: "Joyn", target: "https://www.joyn.de", icon: "joyn", accentColor: "#16A34A", subtitle: "Kostenloses Live-TV" },
    { id: "de-wow", name: "WOW", target: "https://www.wowtv.de", icon: "wow", accentColor: "#059669", subtitle: "Serien, Filme & Sport" },
    { id: "de-arte", name: "Arte", target: "https://www.arte.tv/de", icon: "arte", accentColor: "#EA580C", subtitle: "Kultur & Kino" },
  ],
  BR: [
    { id: "br-globo", name: "Globoplay", target: "https://globoplay.globo.com", icon: "globoplay", accentColor: "#E11D48", subtitle: "Novelas, séries e ao vivo", popular: true },
    { id: "br-mercado", name: "Mercado Play", target: "https://play.mercadolibre.com.br", icon: "mercadoplay", accentColor: "#CA8A04", subtitle: "Grátis no Mercado Livre", popular: true },
    { id: "br-claro", name: "Claro tv+", target: "https://www.clarotvmais.com.br", icon: "clarovideo", accentColor: "#DC2626", subtitle: "Canais e filmes" },
    { id: "br-paramount", name: "Paramount+", target: "https://www.paramountplus.com", icon: "paramount", accentColor: "#0064FF", subtitle: "Filmes e séries" },
    { id: "br-dazn", name: "DAZN", target: "https://www.dazn.com", icon: "dazn", accentColor: "#1F2937", subtitle: "Esportes" },
  ],
  GLOBAL: [],
};

export function resolveRegion(code?: string): RegionCode {
  if (
    code === "ES" ||
    code === "MX" ||
    code === "LATAM" ||
    code === "US" ||
    code === "UK" ||
    code === "FR" ||
    code === "DE" ||
    code === "BR" ||
    code === "GLOBAL"
  ) {
    return code;
  }
  return "GLOBAL";
}

export function getStreamingCatalogForRegion(region: RegionCode) {
  return {
    regional: REGIONAL_STREAMING_PACKS[region] ?? [],
    global: GLOBAL_STREAMING_PACK,
  };
}
