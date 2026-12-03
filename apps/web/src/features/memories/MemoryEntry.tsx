import {useState} from 'react';
import {call, isNative} from '../../bridge';
import {localDay} from '../../journal';
import type {Entry} from '../../../../../packages/contracts/bridge';

type Props = {
  entry: Entry;
  changed: () => Promise<void>;
  failure: (error: unknown) => void;
  moved: (day: string) => void;
};

export default function MemoryEntry({entry, changed, failure, moved}: Props) {
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(entry.body);
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveToDay, setMoveToDay] = useState(localDay(new Date()));
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await work();
      setEditing(false);
      setDeleting(false);
      setMoving(false);
      await changed();
    } catch (error) {
      failure(error);
    } finally {
      setBusy(false);
    }
  };

  const moveMemory = () => void run(async () => {
    await call('journal.updateEntry', {
      id: entry.id, day: moveToDay, body: entry.body, timezone: entry.timezone,
      allowsAI: entry.allowsAI, expectedRevision: entry.revision
    });
    moved(moveToDay);
  });

  return <article id={`source-entry-${encodeURIComponent(entry.id)}`} tabIndex={-1} className={`memory note-paper ${entry.body.length > 220 ? 'long-writing' : 'short-writing'}`}>
    <header>
      <span className="eyebrow">ORIGINAL MEMORY · REVISION {entry.revision}</span>
      <div className="memory-actions">
        <div className="memory-delete-control">
          <button type="button" disabled={busy} aria-expanded={deleting} onClick={() => {setDeleting(!deleting); setMoving(false);}}>Delete</button>
          {deleting && <div className="confirmation memory-delete-confirmation">
            <p>Delete this original memory? This first version has no recovery bin.</p>
            <button disabled={busy} onClick={() => void run(() => call('journal.deleteEntry', {id: entry.id, expectedRevision: entry.revision}))}>Delete permanently</button>{' '}
            <button disabled={busy} onClick={() => setDeleting(false)}>Keep memory</button>
          </div>}
        </div>
        <button type="button" disabled={busy} onClick={() => {setBody(entry.body); setEditing(!editing); setMoving(false);}}>Edit</button>
        <button type="button" disabled={busy || !isNative()} aria-expanded={moving} onClick={() => {setMoving(!moving); setDeleting(false); setMoveToDay(localDay(new Date()));}}>Move</button>
        <label className="use-ai-toggle"><span>Use for AI features</span><input aria-label="Use this text memory for AI features" type="checkbox" checked={entry.allowsAI} disabled={busy || editing || !isNative()} onChange={event => void run(() => call('journal.updateEntry', {id: entry.id, day: entry.day, body: entry.body, timezone: entry.timezone, allowsAI: event.target.checked, expectedRevision: entry.revision}))}/></label>
      </div>
    </header>
    {moving && <div className="move-memory-controls">
      <label>Move to day<input aria-label="Destination day for this memory" type="date" value={moveToDay} max={localDay(new Date())} disabled={busy} onChange={event => setMoveToDay(event.target.value)}/></label>
      <button type="button" className="primary" disabled={busy || !isNative() || !moveToDay || moveToDay === entry.day} onClick={moveMemory}>Move memory</button>
      <button type="button" disabled={busy} onClick={() => setMoving(false)}>Cancel</button>
    </div>}
    {editing ? <>
      <label>Memory text<textarea value={body} onChange={event => setBody(event.target.value)}/></label>
      <div className="actions">
        <button className="primary" disabled={busy || !body.trim()} onClick={() => void run(() => call('journal.updateEntry', {id: entry.id, day: entry.day, body, timezone: entry.timezone, allowsAI: entry.allowsAI, expectedRevision: entry.revision}))}>Save changes</button>
        <button onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </> : <p className="writing">{entry.body}</p>}
    <small>{entry.timezone}</small>
  </article>;
}
