import {useEffect, useState} from 'react';
import {call, isNative} from '../../bridge';
import {daySummary, dateFor, localDay} from '../../journal';
import {Icon} from '../../shared/ui/Icons.tsx';
import type {Entry, InterviewSource, MediaAsset} from '../../../../../packages/contracts/bridge';
import type {SpreadPhoto} from './photoSpread.ts';
import {generatedMemoryTitle,generatedMediaTitle} from '../memories/memoryTitles.ts';
import {mediaResourceSummary} from '../memories/mediaSummary.ts';

type DayContext = {
  assets?: MediaAsset[];
  visuals?: SpreadPhoto[];
  photoOrder?: string[];
  photoNotes?: Array<{id:string;text:string;createdAt:string;kind:'photo'|'video';contextTitle?:string}>;
  eventNotes?: Array<{id:string;title:string;start:string;text:string;contextTitle?:string}>;
};
type Props = {
  days: string[];
  entries: Record<string, Entry[]>;
  contexts: Record<string, DayContext>;
  disabled?: boolean;
  onOpen: (day: string) => void;
  onAddContext?: (source: InterviewSource) => void;
  onAddTextContext: (day:string, id:string) => void;
};
type Memory = {
  key: string;
  day: string;
  createdAt: string;
  kind: 'text'|'photo'|'video'|'audio'|'context';
  title: string;
  detail: string;
  asset?: MediaAsset;
  image?: string;
  source?: InterviewSource;
  entryID?: string;
  originLabel?: string;
};
type PhotoGroup = {kind:'photo-group';key:string;day:string;createdAt:string;items:Memory[]};
type FeedMemory = Memory | PhotoGroup;

function dateLabel(day: string, createdAt: string) {
  const date = dateFor(day);
  const label = date.toLocaleDateString(undefined, {weekday:'long', month:'long', day:'numeric'});
  const instant = new Date(createdAt);
  return `${label}${Number.isNaN(instant.getTime()) ? '' : ` · ${instant.toLocaleTimeString(undefined, {hour:'numeric', minute:'2-digit'})}`}`;
}

function shortText(text: string, limit = 180) {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= limit) return normalized;
  return `${normalized.slice(0, limit - 1).replace(/\s+\S*$/, '')}…`;
}

function UploadedPreview({asset}: {asset: MediaAsset}) {
  const [preview, setPreview] = useState('');
  useEffect(() => {
    let active = true;
    if (!isNative() || (asset.kind !== 'photo' && asset.kind !== 'video') || (asset.kind === 'photo' && !asset.hasPreview)) return () => {active = false;};
    void call('media.preview', {id: asset.id}).then(result => {
      if (active) setPreview(`data:image/jpeg;base64,${result.base64}`);
    }).catch(() => undefined);
    return () => {active = false;};
  }, [asset.id, asset.kind, asset.hasPreview]);
  return preview ? <img src={preview} alt={asset.kind === 'video' ? 'Video preview' : 'Photo'} loading="lazy"/> : null;
}

export default function WeeklyMemories({days, entries, contexts, disabled = false, onOpen, onAddContext, onAddTextContext}: Props) {
  const memories: Memory[] = [];
  for (const day of days) {
    if (day > localDay()) continue;
    for (const entry of entries[day] ?? []) {
      const summary = daySummary([entry], 0, {day});
      memories.push({
        key: `text:${entry.id}`, day, createdAt: entry.createdAt, kind: 'text', entryID:entry.id,
        title: entry.title?.trim()||generatedMemoryTitle(entry.body),
        detail: shortText(summary?.detail || entry.body),
      });
    }

    const context = contexts[day];
    for (const note of context?.photoNotes ?? []) {
      memories.push({
        key:`photo-context:${note.id}`,day,createdAt:note.createdAt,kind:'context',
        title:note.contextTitle?.trim()||generatedMemoryTitle(note.text),detail:shortText(note.text),originLabel:note.kind==='video'?'VIDEO CONTEXT':'PHOTO CONTEXT',
      });
    }
    for (const note of context?.eventNotes ?? []) {
      memories.push({
        key:`calendar-context:${note.id}`,day,createdAt:note.start,kind:'context',
        title:note.contextTitle?.trim()||generatedMemoryTitle(note.text),detail:shortText(note.text),originLabel:`ABOUT ${note.title || 'CALENDAR EVENT'}`,
      });
    }

    const uploaded = context?.assets ?? [];
    for (const asset of uploaded) {
      const title = asset.displayTitle?.trim() || generatedMediaTitle(asset);
      memories.push({
        key: `asset:${asset.id}`, day, createdAt: asset.createdAt, kind: asset.kind,
        title: title || (asset.kind === 'audio' ? 'Audio memory' : asset.kind === 'video' ? 'Video memory' : 'Photo memory'),
        detail: mediaResourceSummary(asset),
        originLabel:asset.contextText?.trim()?`CONTEXT · ${asset.contextTitle?.trim()||generatedMemoryTitle(asset.contextText)}`:undefined,
        asset,
        source:{kind:asset.kind,origin:'upload',id:asset.id,day},
      });
    }

    // Uploaded photo/video originals are included from the full asset list above.
    // The week visuals add connected Photos previews, which have no journal asset.
    for (const visual of context?.visuals ?? []) {
      if (visual.source !== 'photos') continue;
      memories.push({
        key: `photo:${visual.id}`, day, createdAt: visual.createdAt,
        kind: visual.kind, title: '', detail: '', image: visual.thumbnail,
        source:{kind:visual.kind,origin:'library',id:visual.id,day},
      });
    }
  }
  memories.sort((a, b) => {
    const timeA = Date.parse(a.createdAt) || Date.parse(`${a.day}T00:00:00`);
    const timeB = Date.parse(b.createdAt) || Date.parse(`${b.day}T00:00:00`);
    return timeB - timeA || b.day.localeCompare(a.day) || a.key.localeCompare(b.key);
  });

  // Keep a day's photos and videos together so the gallery can move through the whole day.
  const photoMemories = memories.filter(memory => memory.kind === 'photo' || memory.kind === 'video');
  const groupedPhotos = new Set<string>();
  const photoGroups: PhotoGroup[] = [];
  for (const memory of [...photoMemories].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))) {
    const previous = photoGroups[photoGroups.length - 1];
    if (previous && previous.day === memory.day) {
      previous.items.push(memory);
      previous.createdAt = memory.createdAt;
    } else {
      photoGroups.push({kind:'photo-group',key:`photos:${memory.day}:${memory.key}`,day:memory.day,createdAt:memory.createdAt,items:[memory]});
    }
    groupedPhotos.add(memory.key);
  }
  for (const group of photoGroups) {
    const ranks = new Map((contexts[group.day]?.photoOrder ?? []).map((id,index)=>[id,index]));
    group.items.sort((a,b)=>{
      const left=a.source?.id??a.asset?.id??a.key, right=b.source?.id??b.asset?.id??b.key;
      return (ranks.get(left)??Number.MAX_SAFE_INTEGER)-(ranks.get(right)??Number.MAX_SAFE_INTEGER) || Date.parse(a.createdAt)-Date.parse(b.createdAt);
    });
  }
  const feed: FeedMemory[] = [
    ...memories.filter(memory => !groupedPhotos.has(memory.key)),
    ...photoGroups,
  ].sort((a,b)=>{
    const timeA=Date.parse(a.createdAt)||Date.parse(`${a.day}T00:00:00`);
    const timeB=Date.parse(b.createdAt)||Date.parse(`${b.day}T00:00:00`);
    return timeB-timeA||b.day.localeCompare(a.day)||a.key.localeCompare(b.key);
  });

  if (!memories.length) return <p className="weekly-memories-empty">No memories saved this week yet.</p>;

  return <div className="weekly-memories">
    {feed.map(item => item.kind === 'photo-group' ? <article className="weekly-memory weekly-photo-group" key={item.key}>
      <div className="weekly-photo-group-heading"><span className="weekly-memory-date">{dateLabel(item.day, item.createdAt)}</span>
        {onAddContext && item.items.find(memory => memory.source)?.source && <button className="weekly-add-context" type="button" aria-label={`Add context to this ${item.items.find(memory => memory.source)!.source!.kind}`} disabled={disabled||!isNative()} onClick={()=>onAddContext(item.items.find(memory => memory.source)!.source!)}>Add context</button>}
      </div>
      <div className={`weekly-photo-grid ${item.items.length===1?'weekly-photo-grid--single':`weekly-photo-grid--collage weekly-photo-grid--count-${Math.min(item.items.length,5)}`}`} role="group" aria-label={`${item.items.length} photos from ${dateLabel(item.day,item.createdAt)}`}>
        {item.items.slice(0,5).map((memory,index)=><div className="weekly-photo-tile" key={memory.key}>
          <button className="weekly-memory-image" type="button" disabled={disabled} aria-label={`Open ${memory.kind} from ${dateLabel(item.day,memory.createdAt)}`} onClick={()=>onOpen(item.day)}>
            {memory.image ? <img src={memory.image} alt={memory.kind === 'video' ? 'Video preview' : 'Photo'} loading="lazy"/> : memory.asset && <UploadedPreview asset={memory.asset}/>}
            {memory.kind === 'video' && <span className="weekly-memory-play"><Icon name="play" size={16}/></span>}
            {memory.kind === 'photo' && !memory.image && !memory.asset?.hasPreview && <span className="weekly-memory-fallback"><Icon name="image"/></span>}
            {index===4&&item.items.length>5&&<span className="weekly-photo-more">+{item.items.length-5}</span>}
          </button>
        </div>)}
      </div>
    </article> : <article className={`weekly-memory${item.kind==='text'||item.kind==='context'?' weekly-text-memory':''}${item.kind==='context'?' weekly-context-memory':''}`} key={item.key}>
      {(item.kind==='text'||item.kind==='context')&&<div className={`weekly-text-memory-heading${item.kind==='context'?' weekly-context-memory-heading':''}`}>
        <span className="weekly-memory-date">{dateLabel(item.day, item.createdAt)}</span>
        {item.kind==='text'&&item.entryID&&<button className="weekly-add-context weekly-memory-add-context" type="button" disabled={disabled||!isNative()} onClick={()=>onAddTextContext(item.day,item.entryID!)}>Add context</button>}
      </div>}
      <button className="weekly-memory-open" type="button" disabled={disabled} onClick={() => onOpen(item.day)} aria-label={`Open ${dateLabel(item.day, item.createdAt)}: ${item.title}`}>
        {item.kind!=='text'&&item.kind!=='context'&&<span className="weekly-memory-date">{dateLabel(item.day, item.createdAt)}</span>}
        <span className="weekly-memory-copy">
          {item.originLabel&&<span className="weekly-memory-kind">{item.originLabel}</span>}
          <span className="weekly-memory-title">{item.title}</span>
          <span className="weekly-memory-detail">{item.detail}</span>
        </span>
      </button>
      {onAddContext&&item.source&&<button className="weekly-add-context weekly-memory-add-context" type="button" aria-label={`Add context to this ${item.source.kind}`} disabled={disabled||!isNative()} onClick={()=>onAddContext(item.source!)}>Add context</button>}
    </article>)}
  </div>;
}
