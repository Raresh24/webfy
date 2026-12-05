export interface ParsedVideo {
  provider: "youtube" | "vimeo";
  id: string;
  embedUrl: string;
  posterUrl: string | null;
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d+$/;
const VIMEO_HASH = /^[a-f0-9]{6,20}$/;
const YT_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

function youtube(id: string | null | undefined): ParsedVideo | null {
  if (!id || !YT_ID.test(id)) return null;
  return {
    provider: "youtube",
    id,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    posterUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

/** `hash` is the unlisted-link hash, or `null` for a public link. A hash that is present but malformed makes the link invalid. */
function vimeo(id: string | undefined, hash: string | null = null): ParsedVideo | null {
  if (!id || !VIMEO_ID.test(id)) return null;
  if (hash !== null && !VIMEO_HASH.test(hash)) return null;
  const h = hash === null ? "" : `h=${hash}&`;
  return { provider: "vimeo", id, embedUrl: `https://player.vimeo.com/video/${id}?${h}dnt=1`, posterUrl: null };
}

/** Recognise a single YouTube or Vimeo video link. Playlists, channels and other hosts give `null`. */
export function parseVideoUrl(url: string): ParsedVideo | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  if (host === "youtu.be") return parts.length === 1 ? youtube(parts[0]) : null;
  if (YT_HOSTS.has(host)) {
    if (parts.length === 1 && parts[0] === "watch") return youtube(u.searchParams.get("v"));
    if (parts.length === 2 && (parts[0] === "shorts" || parts[0] === "embed")) return youtube(parts[1]);
    return null;
  }
  if (VIMEO_HOSTS.has(host)) {
    const queryHash = u.searchParams.get("h"); // null when absent
    if (host === "player.vimeo.com") return parts.length === 2 && parts[0] === "video" ? vimeo(parts[1], queryHash) : null;
    if (parts.length === 1) return vimeo(parts[0], queryHash);
    // vimeo.com/{id}/{hash}: the hash is the second path segment.
    if (parts.length === 2) return vimeo(parts[0], parts[1] ?? null);
    return null;
  }
  return null;
}
