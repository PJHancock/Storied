import {useEffect,useState} from 'react';
import {call,isNative} from '../../bridge.ts';
import SettingsInfo from './SettingsInfo.tsx';

export default function JournalContextSettings({changed}:{changed:()=>void}){
  const [guidance,setGuidance]=useState(''),[savedGuidance,setSavedGuidance]=useState('');
  const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[editing,setEditing]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  useEffect(()=>{
    if(!isNative()){setLoading(false);return;}
    void call('context.guidance.get',{}).then(profile=>{setGuidance(profile.text);setSavedGuidance(profile.text);})
      .catch(e=>setError(e instanceof Error?e.message:'Could not load summary preferences.'))
      .finally(()=>setLoading(false));
  },[]);
  async function saveGuidance(){
    setBusy(true);setError('');setMessage('');
    try{const saved=await call('context.guidance.save',{text:guidance});setGuidance(saved.text);setSavedGuidance(saved.text);setEditing(false);setMessage('Saved.');changed();}
    catch(e){setError(e instanceof Error?e.message:'Could not save summary preferences.');}
    finally{setBusy(false);}
  }
  return <section id="source-guidance" tabIndex={-1} className="journal-context-settings">
    <header className="settings-feature-heading"><h2>Summary style</h2><SettingsInfo id="summary-style" title="Summary style">Add optional preferences to guide the tone and focus of generated summaries. Your original memories remain the source of truth.</SettingsInfo></header>
    {!editing?<div className="settings-feature-actions"><button type="button" disabled={!isNative()||busy||loading} onClick={()=>{setMessage('');setEditing(true);}}>{guidance?'Edit preferences':'Add preferences'}</button></div>:<>
      <label htmlFor="summary-guidance">Preferences<textarea id="summary-guidance" maxLength={2500} value={guidance}
        disabled={!isNative()||busy||loading} onChange={event=>setGuidance(event.target.value)}
        placeholder="Optional preferences for your summaries"/></label>
      <div className="settings-feature-actions"><button type="button" disabled={!isNative()||busy||loading||guidance===savedGuidance} onClick={()=>void saveGuidance()}>{busy?'Saving…':'Save'}</button>
        <button type="button" disabled={busy} onClick={()=>{setGuidance(savedGuidance);setEditing(false);setMessage('');setError('');}}>Cancel</button>
      </div>
    </>}
    {error&&<p role="alert" className="small-note">{error}</p>}
    {message&&<p role="status" className="small-note">{message}</p>}
  </section>;
}
