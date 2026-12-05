import type {MediaAsset} from '../../../../../packages/contracts/bridge.ts';

const lowConfidence = /\b(?:possible|possibly|likely|maybe|might|uncertain|unverified|appears to|may show|could be|review suggested)\b/i;

export function firstResourceSentence(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentence = normalized.match(/^.*?[.!?](?:\s|$)/)?.[0].trim() ?? normalized;
  return sentence.replace(/[\s.!?]+$/, '') ? `${sentence.replace(/[\s.!?]+$/, '')}.` : '';
}

export function visualResourceSummary(text: string) {
  const lines = text.split(/\r?\n/).flatMap(line => {
    const cleaned = line
      .replace(/^\s*AI-generated visual description\s*\([^)]*\):\s*/i, '')
      .replace(/^\s*Possible detailed visual description\s*\([^)]*\);?\s*/i, '')
      .trim();
    if (!cleaned || /^(?:Visual clues:|Review suggested:|OpenAI image description unavailable:)/i.test(cleaned)) return [];
    return cleaned.startsWith('Text seen:') ? [`Readable text: ${cleaned.slice('Text seen:'.length).trim()}`] : [cleaned];
  });
  const candidate = lines.join(' ').replace(/\s+/g, ' ').trim();
  const sentences = candidate.match(/[^.!?]+[.!?]?/g)?.map(sentence => sentence.trim()).filter(Boolean) ?? [];
  const confident = sentences.find(sentence => !lowConfidence.test(sentence));
  return confident ? firstResourceSentence(confident) : '';
}

export function mediaResourceSummary(asset: MediaAsset) {
  const transcript = asset.transcript?.trim();
  if (transcript) return firstResourceSentence(transcript);
  return asset.analysisText ? visualResourceSummary(asset.analysisText) : '';
}
