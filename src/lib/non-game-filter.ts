export const NON_GAME_STEAM_APPIDS: ReadonlySet<number> = new Set([
  223850, // 3DMark
  496100, // VRMark
  524390, // PCMark 10
  431960, // Wallpaper Engine
  700580, // Wallpaper Engine Editor / Assets
  993090, // Lossless Scaling
  365670, // Blender
  1905180, // OBS Studio
  431730, // Aseprite
  400040, // ShareX
  250820, // SteamVR
  388080, // Borderless Gaming
  1009850, // OVR Toolkit
  908520, // fpsVR
  1326190, // Stream Avatars
  227260, // DisplayFusion
  407330, // DisplayFusion (alt)
  1493710, // Proton Experimental
  1070560, // Steam Linux Runtime
  1391110, // Steam Linux Runtime - Soldier
  1628350, // Steam Linux Runtime - Sniper
  1887720, // Proton 7.0
  2180100, // Proton Hotfix
  2348590, // Proton 8.0
  2805730, // Proton 9.0
  243750, // Source SDK Base 2013
  211, // Source SDK
]);

const NON_GAME_UTILITY_REGEX =
  /\b(3dmark|pcmark|vrmark|benchmark|wallpaper engine|lossless scaling|borderless gaming|displayfusion|obs studio|aseprite|sharex|blender|steamvr|fpsvr|ovr toolkit|driver booster|crystaldisk)\b/i;

const NON_GAME_TOOLING_REGEX =
  /\b(dedicated server|server tool|modding tool|mod tools|creation kit|authoring tools|sdk|soundtrack|original soundtrack|ost|digital artbook|art book|proton\s+\d|proton experimental|proton hotfix|steam linux runtime)\b/i;

const NON_GAME_DEMO_REGEX =
  /\b(demo|playtest|closed beta|open beta|public test|test server|pts|trial version|prologue demo)\b/i;

function extractNumericSteamAppId(entry: { appId?: number | string; externalId?: string }): number | null {
  if (typeof entry.appId === 'number' && !Number.isNaN(entry.appId)) {
    return entry.appId;
  }
  if (typeof entry.appId === 'string' && /^\d+$/.test(entry.appId.trim())) {
    return parseInt(entry.appId.trim(), 10);
  }
  if (entry.externalId?.startsWith('steam:')) {
    const parsed = parseInt(entry.externalId.slice(6), 10);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

/**
 * Erkennt Software, Benchmarks (z. B. 3DMark), Server/SDKs, Soundtracks und Demos/Playtests,
 * damit diese beim Gaming-Sync nicht als Spiele in der Sammlung landen.
 */
export function isNonGameEntry(entry: {
  title?: string;
  appId?: number | string;
  externalId?: string;
}): boolean {
  const steamAppId = extractNumericSteamAppId(entry);
  if (steamAppId !== null && NON_GAME_STEAM_APPIDS.has(steamAppId)) {
    return true;
  }

  const title = (entry.title || '').trim();
  if (!title) return false;

  if (NON_GAME_UTILITY_REGEX.test(title)) return true;
  if (NON_GAME_TOOLING_REGEX.test(title)) return true;
  if (NON_GAME_DEMO_REGEX.test(title)) return true;

  return false;
}

const EDITION_SUFFIX_REGEX =
  /\b(game of the year edition|goty edition|goty|ultimate edition|digital deluxe edition|deluxe edition|complete edition|definitive edition|director's cut|directors cut|standard edition|special edition|gold edition|collector's edition|collectors edition|enhanced edition|anniversary edition|remastered|hd remaster|ps4 & ps5|ps4™ & ps5™)\b/gi;

/**
 * Normalisiert Spieletitel für plattformübergreifende Zusammenführung:
 * Entfernt Plattform-Tags ((PS5), (PC)), Sonderzeichen und Editions-Zusätze.
 */
export function normalizeCanonicalGameTitle(title: string): string {
  const cleaned = (title || '')
    .toLowerCase()
    .replace(/[®™©]/g, '')
    .replace(/\b(ps4|ps5|playstation 4|playstation 5|xbox series x\|s|xbox one|nintendo switch|pc)\b/gi, ' ')
    .replace(/\((19\d\d|20\d\d)\)/g, ' ')
    .replace(EDITION_SUFFIX_REGEX, ' ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/[^a-z0-9]/g, '');

  return cleaned;
}

function extractReleaseYear(title?: string, releaseDate?: string): number | null {
  if (releaseDate) {
    const m = releaseDate.match(/\b(19\d\d|20\d\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  if (title) {
    const m = title.match(/\((19\d\d|20\d\d)\)/);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

/**
 * Prüft, ob zwei Spieleinträge dasselbe Spiel meinen (inkl. Cross-Gen & Editionen),
 * trennt jedoch eigenständige Remakes mit großem Jahresabstand (z. B. Resident Evil 4 2005 vs. 2023).
 */
export function areSameGameEntry(
  a: { title: string; releaseDate?: string },
  b: { title: string; releaseDate?: string }
): boolean {
  const normA = normalizeCanonicalGameTitle(a.title);
  const normB = normalizeCanonicalGameTitle(b.title);
  if (!normA || !normB || normA !== normB) return false;

  const yearA = extractReleaseYear(a.title, a.releaseDate);
  const yearB = extractReleaseYear(b.title, b.releaseDate);
  if (yearA !== null && yearB !== null && Math.abs(yearA - yearB) >= 8) {
    return false;
  }

  return true;
}
