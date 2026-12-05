import type {MediaAsset} from '../../../../../packages/contracts/bridge.ts';

/** Assign short, stable per-day names to uploaded audio and video originals. */
export function numberedMediaLabels(assets: MediaAsset[]): Map<string, string> {
  const recordings = assets
    .filter(asset => asset.kind === 'audio' || asset.kind === 'video')
    .slice()
    .sort((left, right) => left.day.localeCompare(right.day)
      || left.createdAt.localeCompare(right.createdAt)
      || left.id.localeCompare(right.id));
  const counts = new Map<string, number>();
  const labels = new Map<string, string>();
  for (const asset of recordings) {
    const key = `${asset.day}:${asset.kind}`;
    const number = (counts.get(key) ?? 0) + 1;
    counts.set(key, number);
    labels.set(asset.id, asset.displayTitle?.trim() || `${asset.kind === 'audio' ? 'Audio' : 'Video'} ${number}`);
  }
  return labels;
}

/** Pick a known supported container, or let older implementations choose their default. */
export function preferredRecordingMimeType(kind: 'audio'|'video', isSupported?: (mimeType: string) => boolean): string | undefined {
  const candidates = kind === 'audio'
    ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']
    : ['video/mp4', 'video/quicktime', 'video/webm;codecs=vp8,opus', 'video/webm'];
  if (!isSupported) return undefined;
  return candidates.find(isSupported);
}
