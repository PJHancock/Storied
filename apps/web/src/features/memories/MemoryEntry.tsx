import {useState} from 'react';
import {call, isNative} from '../../bridge';
import {localDay} from '../../journal';
import {generatedMemoryTitle} from './memoryTitles.ts';
import type {Entry} from '../../../../../packages/contracts/bridge';

const COLLAPSE_AT=520;

type Props = {
  entry: Entry;
  changed: () => Promise<void>;
  failure: (error: unknown) => void;
  moved: (day: string) => void;
  startEditing?: boolean;
};

export default function MemoryEntry({entry, changed, failure, moved, startEditing = false}: Props) {
  const [editing, setEditing] = useState(startEditing);
  const [body, setBody] = useState(entry.body);
  const [title, setTitle] = useState(entry.title?.trim()||generatedMemoryTitle(entry.body));
  const [customTitle, setCustomTitle] = useState(Boolean(entry.title?.trim()));
  const [day, setDay] = useState(entry.day);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const suggestedTitle=generatedMemoryTitle(body);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try {
      await work();
      setEditing(false);
      await changed();
    } catch (error) {
      failure(error);
    } finally {
      setBusy(false);
    }
  }

  function openEditor() {
    if(!editing){
      setBody(entry.body);
      setTitle(entry.title?.trim()||generatedMemoryTitle(entry.body));
      setCustomTitle(Boolean(entry.title?.trim()));
      setDay(entry.day);
    }
    setEditing(value => !value);
  }

  function cancelEdit(){
    setEditing(false);
    setBody(entry.body);
    setTitle(entry.title?.trim()||generatedMemoryTitle(entry.body));
    setCustomTitle(Boolean(entry.title?.trim()));
    setDay(entry.day);
  }

  return <article id={`source-entry-${encodeURIComponent(entry.id)}`} tabIndex={-1} className={`memory note-paper ${entry.body.length > 220 ? 'long-writing' : 'short-writing'}`}>
    <header className="memory-header">
      <div className="memory-origin"><span className="memory-mark" aria-hidden="true">“</span><div><span className="eyebrow">TEXT MEMORY</span><small>{new Date(entry.createdAt).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})} · Revision {entry.revision}</small></div></div>
      <div className="memory-actions">
        <button type="button" disabled={busy} aria-expanded={editing} onClick={openEditor}>{editing ? 'Close edit' : 'Edit'}</button>
        <button type="button" disabled={busy} aria-label="Move memory to Recently Deleted" onClick={() => {setEditing(false); void run(() => call('journal.deleteEntry', {id: entry.id, expectedRevision: entry.revision}));}}>Delete</button>
      </div>
    </header>
    {!editing&&<h3 className="memory-title">{entry.title?.trim()||generatedMemoryTitle(entry.body)}</h3>}
    {editing ? <section className="memory-edit-panel" aria-label="Edit original memory">
      <label>Title<input type="text" maxLength={160} value={title} onChange={event=>{setTitle(event.target.value);setCustomTitle(true);}} disabled={busy}/></label>
      {customTitle&&<button className="suggested-title-button" type="button" disabled={busy} onClick={()=>{setTitle(suggestedTitle);setCustomTitle(false);}}>Use suggested title: “{suggestedTitle}”</button>}
      <label>Memory text<textarea autoFocus value={body} maxLength={100000} onChange={event=>{setBody(event.target.value);if(!customTitle)setTitle(generatedMemoryTitle(event.target.value));}} disabled={busy}/></label>
      <label className="memory-edit-day">Day<input type="date" value={day} max={localDay(new Date())} disabled={busy} onChange={event => setDay(event.target.value)}/></label>
      <div className="actions">
        <button className="primary" disabled={busy || !body.trim() || !day || !isNative()} onClick={() => void run(async () => {
          await call('journal.updateEntry', {id: entry.id, day, body, title:customTitle?title:'', timezone: entry.timezone, allowsAI: true, expectedRevision: entry.revision});
          if (day !== entry.day) moved(day);
        })}>Save changes</button>
        <button type="button" disabled={busy} onClick={cancelEdit}>Cancel</button>
      </div>
    </section> : <>
      <p id={`memory-text-${encodeURIComponent(entry.id)}`} className={`writing memory-body${expanded?' memory-body--expanded':''}`}>
        {entry.body.length>COLLAPSE_AT&&!expanded?`${entry.body.slice(0,COLLAPSE_AT).trimEnd()}…`:entry.body}
      </p>
      {entry.body.length>COLLAPSE_AT&&<button className="memory-expand-button" type="button" aria-expanded={expanded} aria-controls={`memory-text-${encodeURIComponent(entry.id)}`} onClick={()=>setExpanded(value=>!value)}>{expanded?'Show less':'Read full memory'}</button>}
    </>}
  </article>;
}
