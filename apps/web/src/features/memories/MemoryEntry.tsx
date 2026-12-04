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
  const [day, setDay] = useState(entry.day);
  const [busy, setBusy] = useState(false);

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
    setBody(entry.body);
    setDay(entry.day);
    setEditing(value => !value);
  }

  return <article id={`source-entry-${encodeURIComponent(entry.id)}`} tabIndex={-1} className={`memory note-paper ${entry.body.length > 220 ? 'long-writing' : 'short-writing'}`}>
    <header className="memory-header">
      <div className="memory-origin"><span className="memory-mark" aria-hidden="true">“</span><div><span className="eyebrow">ORIGINAL MEMORY</span><small>{new Date(entry.createdAt).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})} · Revision {entry.revision}</small></div></div>
      <div className="memory-actions">
        <button type="button" disabled={busy} aria-expanded={editing} onClick={openEditor}>{editing ? 'Close edit' : 'Edit'}</button>
        <button type="button" disabled={busy} aria-label="Move memory to Recently Deleted" onClick={() => {setEditing(false); void run(() => call('journal.deleteEntry', {id: entry.id, expectedRevision: entry.revision}));}}>Delete</button>
      </div>
    </header>
    {editing ? <section className="memory-edit-panel" aria-label="Edit original memory">
      <label>Memory text<textarea value={body} maxLength={100000} onChange={event => setBody(event.target.value)} disabled={busy}/></label>
      <label className="memory-edit-day">Day<input type="date" value={day} max={localDay(new Date())} disabled={busy} onChange={event => setDay(event.target.value)}/></label>
      <div className="actions">
        <button className="primary" disabled={busy || !body.trim() || !day || !isNative()} onClick={() => void run(async () => {
          await call('journal.updateEntry', {id: entry.id, day, body, timezone: entry.timezone, allowsAI: true, expectedRevision: entry.revision});
          if (day !== entry.day) moved(day);
        })}>Save changes</button>
        <button type="button" disabled={busy} onClick={() => {setEditing(false); setBody(entry.body); setDay(entry.day);}}>Cancel</button>
      </div>
    </section> : <p className="writing">{entry.body}</p>}
  </article>;
}
