export function extractYouTubeInfo(url: string = ""): { videoId: string | null; start: string | null } {
  const cleanUrl = url.trim().replace(/[\r\n]/g, "");
  const match = cleanUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/,
  );
  const videoId = match ? match[1] : null;

  let start: string | null = null;
  const tMatch = cleanUrl.match(/[?&]t=([^&]+)/);
  if (tMatch) {
    const rawT = tMatch[1].trim();
    const digitsOnly = rawT.replace(/s$/i, "");
    if (/^\d+$/.test(digitsOnly)) {
      start = digitsOnly;
    } else {
      let seconds = 0;
      const h = rawT.match(/(\d+)h/i);
      const m = rawT.match(/(\d+)m/i);
      const s = rawT.match(/(\d+)s/i);
      if (h) seconds += parseInt(h[1], 10) * 3600;
      if (m) seconds += parseInt(m[1], 10) * 60;
      if (s) seconds += parseInt(s[1], 10);
      if (seconds > 0) start = seconds.toString();
    }
  }

  return { videoId, start };
}

export function buildYouTubeEmbedUrl(url: string): string | null {
  const { videoId, start } = extractYouTubeInfo(url);
  if (!videoId) return null;

  let iframeSrc = `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0`;
  if (start) {
    iframeSrc += `&start=${start}`;
  }

  return iframeSrc;
}
