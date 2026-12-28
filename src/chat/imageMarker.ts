export const IMAGE_MARKER = '|||BILD|||';

export interface ParsedAssistantContent {
  text: string;
  imagePrompt: string | null;
}

export const extractImagePrompt = (content: string): ParsedAssistantContent => {
  const idx = content.indexOf(IMAGE_MARKER);
  if (idx === -1) {
    return { text: content.trimEnd(), imagePrompt: null };
  }
  const text = content.slice(0, idx).trimEnd();
  const imagePrompt = content.slice(idx + IMAGE_MARKER.length).trim();
  return { text, imagePrompt: imagePrompt || null };
};

/** Text shown to kids — never includes the internal image marker. */
export const publicAssistantContent = (raw: string): string => {
  const idx = raw.indexOf(IMAGE_MARKER);
  if (idx !== -1) return raw.slice(0, idx).trimEnd();

  for (let i = IMAGE_MARKER.length - 1; i >= 1; i -= 1) {
    const prefix = IMAGE_MARKER.slice(0, i);
    if (raw.endsWith(prefix)) {
      return raw.slice(0, -i).trimEnd();
    }
  }
  return raw;
};

/** @deprecated Use publicAssistantContent */
export const visibleStreamingContent = publicAssistantContent;
