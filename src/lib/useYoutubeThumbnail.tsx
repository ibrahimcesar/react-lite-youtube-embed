import { useEffect, useState } from "react";

export type imgResolution =
  "default" | "mqdefault" | "hqdefault" | "sddefault" | "maxresdefault";

const expectedWidths: Record<imgResolution, number> = {
  default: 120,
  mqdefault: 320,
  hqdefault: 480,
  sddefault: 640,
  maxresdefault: 1280,
};

export const useYoutubeThumbnail = (
  videoId: string | null,
  vi: string,
  format: string,
  imageRes: imgResolution = "maxresdefault"
) => {
  const [result, setResult] = useState<{ source: string; url: string }>();
  const testUrl =
    videoId === null
      ? null
      : `https://img.youtube.com/${vi}/${videoId}/${imageRes}.${format}`;

  useEffect(() => {
    if (!testUrl) {
      return;
    }
    const fallbackUrl = `https://img.youtube.com/${vi}/${videoId}/hqdefault.${format}`;

    const expectedWidth = expectedWidths[imageRes];

    const img = new Image();
    img.onload = () =>
      setResult({
        source: testUrl,
        url: img.width < expectedWidth ? fallbackUrl : testUrl,
      });
    img.onerror = () => setResult({ source: testUrl, url: fallbackUrl });
    img.src = testUrl;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [testUrl, videoId, vi, format, imageRes]);

  return result?.source === testUrl ? result.url : null;
};

export default useYoutubeThumbnail;
