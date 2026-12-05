import {firstResourceSentence,visualResourceSummary} from './features/memories/mediaSummary.ts';
import {generatedMemoryTitle} from './features/memories/memoryTitles.ts';

export function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function dateFor(day: string) { return new Date(`${day}T12:00:00`); }
export function weekDays(anchor: string) {
  const start = dateFor(anchor); start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, offset) => { const date = new Date(start); date.setDate(start.getDate() + offset); return localDay(date); });
}
export function moveWeek(anchor: string, offset: number) { const date = dateFor(anchor); date.setDate(date.getDate() + offset * 7); return localDay(date); }
export function originalMemoryStreak(days: Array<{day:string;count:number}>, today: string) {
  const savedDays = new Set(days.filter(item => item.count > 0).map(item => item.day));
  const cursor = dateFor(today);
  if (!savedDays.has(today)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (savedDays.has(localDay(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
export function weekLabel(days: string[]) {
  const first = dateFor(days[0]), last = dateFor(days[6]);
  return first.toLocaleDateString(undefined, {month:'short',day:'numeric'}) + '–' + last.toLocaleDateString(undefined, {month:first.getMonth()===last.getMonth()?undefined:'short',day:'numeric'});
}
export function formatEventTime(instant: string, timeZone?: string) {
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {hour:'numeric', minute:'2-digit', ...(timeZone ? {timeZone} : {})}).format(date);
  } catch {
    return date.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'});
  }
}
export function preview(body: string) {
  const original = body.trim();
  const boundary = original.search(/[\n]|[.!?](?:\s|$)/);
  const cut = boundary >= 0 && boundary < 85 ? boundary + (original[boundary] === '\n' ? 0 : 1) : original.length <= 85 ? original.length : Math.max(1, original.lastIndexOf(' ', 78));
  return { title: original.slice(0, cut), detail: original.slice(cut).trim() };
}

export function photoContextClues(photos: Array<{analysisText?: string; locationLabel?: string}>) {
  return photos.flatMap(photo => [
    ...(photo.analysisText?.trim() ? [photo.analysisText.trim()] : []),
    ...(photo.locationLabel?.trim() ? [`Photo location metadata: ${photo.locationLabel.trim()}`] : []),
  ]);
}

function eventHeading(text: string) {
  const first = text.trim().split(/[.!?\n]/, 1)[0]?.trim() ?? '';
  let phrase = first;
  const conversational = /^(?:(?:today|yesterday)\s+)?(?:i|we|my family and i)\s+(?:(?:had|have|went to|did|attended|visited|was at)\s+)?/i;
  const hasLeadIn = conversational.test(phrase);
  phrase = phrase.replace(conversational, '');
  if (hasLeadIn) phrase = phrase.replace(/^(?:a|an|the)\s+/i, '');
  const fillers = new Set(['today', 'yesterday', 'then']);
  const words = phrase.split(/\s+and\s+/i, 1)[0].split(/\s+/).filter(Boolean)
    .map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}'’-]+$/gu, ''))
    .filter(word => word && !fillers.has(word.toLocaleLowerCase()));
  const heading = words.slice(0, 5).join(' ').replace(/[,:;]+$/, '').trim();
  if (!heading) return 'A moment together';
  return heading.replace(/(^|\s)\p{L}/gu, letter => letter.toLocaleUpperCase());
}
function firstPersonText(text: string) {
  return text.replace(/\bwe are\b/gi,'I am').replace(/\bwe're\b/gi,"I'm")
    .replace(/\bwe were\b/gi,'I was').replace(/\bwe have\b/gi,'I have').replace(/\bwe've\b/gi,"I've")
    .replace(/\bwe had\b/gi,'I had').replace(/\bwe did\b/gi,'I did').replace(/\bwe do\b/gi,'I do')
    .replace(/\bwe\b/gi,'I').replace(/\bOur\b/g,'My').replace(/\bour\b/gi,'my').replace(/\bUs\b/g,'Me').replace(/\bus\b/gi,'me');
}
function topicHeading(text: string, context = '') {
  return generatedMemoryTitle([text,context].filter(value=>value.trim()).join(' ')).slice(0,80);
}
function firstPersonResourceSentence(text: string) {
  const sentence=firstPersonText(firstResourceSentence(text));
  if(!sentence)return '';
  return /^I\b|^My\b/i.test(sentence)?sentence:`I saw ${sentence[0].toLocaleLowerCase()}${sentence.slice(1)}`;
}

export function highlightEntry<T>(entries: T[]): T | undefined {
  return entries.find(entry => (entry as {allowsAI?: boolean}).allowsAI !== false);
}

type SummaryAccount = {body: string; allowsAI?: boolean; transcriptSource?: boolean; visualSource?: boolean; visualText?: string; originalMediaSource?: boolean; mediaKind?: string; userContextText?:string};
const memoryInvitations = [
  'Add a memory',
  "Tell this day's story",
  'What happened this day?',
  'Save a moment from this day',
  'Add a note to this day',
  'Capture a moment',
  'What would you like to remember?',
  'Start a memory here',
];
export function memoryInvitationHeading(day = '') {
  let index=0;
  for(const byte of new TextEncoder().encode(day))index=(index*31+byte)%memoryInvitations.length;
  return memoryInvitations[index];
}
/** A bounded, explicitly labeled source preview for devices without a generative model. */
export function daySummary<T extends SummaryAccount>(entries: T[], _mediaCount = 0,
  context: {day?:string;photos?: number; plans?: string[]; weather?: string; photoClues?: string[];photoNotes?:Array<{id:string;text:string}>} = {}) {
  const accounts = entries.filter(entry => entry.allowsAI !== false && entry.body.trim());
  const seen = new Set<string>();
  const originalAccounts = accounts.filter(entry=>entry.originalMediaSource||!entry.visualSource||entry.transcriptSource);
  const snippets = originalAccounts.flatMap(entry => {
    const visualOnly=entry.originalMediaSource&&entry.visualSource&&!entry.transcriptSource;
    const text = (visualOnly ? visualResourceSummary(entry.visualText??entry.body) : entry.body).trim().replace(/\s+/g,' ');
    if(visualOnly){const summary=firstPersonResourceSentence(text);return summary?[summary]:[];}
    const key = text.toLocaleLowerCase(); if(seen.has(key)) return []; seen.add(key);
    const sentence=entry.transcriptSource?firstResourceSentence(text):(text.match(/^.*?[.!?](?:\s|$)/)?.[0].trim()??text);
    const short = firstPersonText(sentence.length > 100 ? sentence.slice(0,97).replace(/\s+\S*$/,'')+'…' : sentence);
    return [short];
  });
  const visualSnippets = accounts.filter(entry=>entry.visualSource&&!entry.originalMediaSource).flatMap(entry=>{
    const visual=visualResourceSummary(entry.visualText??entry.body);
    const summary=visual?firstPersonResourceSentence(visual):'';
    return summary?[summary]:[];
  });
  const support = [
    ...accounts.flatMap(entry=>entry.userContextText?.trim()?[`I added context to my ${entry.mediaKind??'media'} memory: ${entry.userContextText.trim()}`]:[]),
    ...visualSnippets,
    ...(context.photoClues ?? []).flatMap(clue=>clue.startsWith('Photo location metadata: ')
      ? [`A photo's embedded location metadata points to ${clue.slice('Photo location metadata: '.length)}.`]
      : [firstPersonResourceSentence(visualResourceSummary(clue))].filter(Boolean)),
    ...(context.photoNotes??[]).map(note=>`I remember about a photo: ${note.text}`),
    context.photos ? `I have ${context.photos} connected photo${context.photos===1?'':'s'} for this day.` : '',
    ...(context.plans?.length ? ['I had plans on my calendar, but that does not show whether they happened.'] : []),
    context.weather ? `In my selected city, the weather was ${context.weather}.` : ''
  ].filter(Boolean);
  const parts = [...snippets,...support];
  if (originalAccounts.length) {
    const joined = parts.join(' · ');
    const detail = joined.length > 480 ? joined.slice(0,450).replace(/\s+\S*$/,'')+'… (open originals for all sources)' : joined;
    const lead=originalAccounts[0];
    if(lead.originalMediaSource&&!lead.transcriptSource&&!lead.visualSource){
      const label=lead.mediaKind==='video'?'video':lead.mediaKind==='audio'?'recording':'file';
      const name=lead.body.match(/called (.+?) has not/)?.[1];
      return {title:`My ${label}`,detail:name?`I added ${name} to this day; its contents have not been extracted.`:`I added a ${label} to this day; its contents have not been extracted.`};
    }
    if(lead.originalMediaSource&&lead.visualSource&&!lead.transcriptSource)return {title:`My ${lead.mediaKind??'media'} · ${eventHeading(visualResourceSummary(lead.visualText??lead.body))}`.slice(0,80),detail};
    return {title:topicHeading(lead.body,lead.userContextText),detail};
  }
  const photoClue=context.photoClues?.find(clue=>clue.trim()&&clue.startsWith('Photo location metadata: '))
    ??context.photoClues?.map(visualResourceSummary).find(Boolean);
  if(photoClue){
    if(photoClue.startsWith('Photo location metadata: ')){
      const place=photoClue.slice('Photo location metadata: '.length);
      return {title:`Photo location · ${place}`.slice(0,80),detail:`A photo's embedded location metadata points to ${place}.`};
    }
    const visual=visualResourceSummary(photoClue);
    if(!visual)return context.photos?{title:'My day in photos',detail:`I have ${context.photos} connected photos for this day.`}:{title:memoryInvitationHeading(context.day),detail:''};
    const title=eventHeading(visual);
    return {title:`My photos · ${title}`.slice(0,80),detail:firstPersonResourceSentence(visual)};
  }
  if(context.photos){
    return {title:'My day in photos',detail:`I have ${context.photos} connected photo${context.photos===1?'':'s'} for this day.`};
  }
  return {title:memoryInvitationHeading(context.day),detail:''};
}

/** Preview across all included days; actual synthesis is provided by the native model. */
export function weeklySummary<T extends SummaryAccount & {id: string; day: string}>(entries: T[]) {
  const eligible = entries.filter(entry=>entry.allowsAI!==false&&entry.body.trim());
  if(!eligible.length) return undefined;
  const summary = daySummary(eligible)!;
  return {entry:eligible[0],title:'My week in moments',detail:summary.detail};
}
