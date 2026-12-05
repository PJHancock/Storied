import {useEffect,useState} from 'react';
import {call,isNative} from '../../bridge.ts';
import SettingsInfo from './SettingsInfo.tsx';

export default function BackupSettings(){
  const [available,setAvailable]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
  useEffect(()=>{if(isNative())void call('backup.status',{}).then(status=>{setAvailable(status.available);setReady(status.restoredReady);}).catch(()=>setMessage('Backup controls are unavailable.'));},[]);
  async function exportBackup(){setBusy(true);setMessage('Choose a location. Creating and verifying the backup may take a while…');try{
    const result=await call('backup.export',{});
    setMessage(result.cancelled?'Backup cancelled.':`Backup saved as “${result.name}” with ${result.mediaCount} media items.`);
  }catch(error){setMessage(error instanceof Error?error.message:'Backup failed. Please retry.');}finally{setBusy(false);}}
  async function restoreBackup(){setBusy(true);setMessage('Choose the backup folder, then where to create the restored journal. Files will be verified before it is opened.');try{
    const result=await call('backup.restore',{});
    if(result.cancelled)setMessage('Restore cancelled.');else{setReady(true);setMessage(`Restored “${result.name}” with ${result.mediaCount} media items. Open it in a separate window to review.`);}
  }catch(error){setMessage(error instanceof Error?error.message:'Restore failed. The open journal was not changed.');}finally{setBusy(false);}}
  async function openRestored(){setBusy(true);setMessage('Opening the restored journal…');try{await call('backup.openRestored',{});setMessage('Opened the restored journal in a separate app instance.');}catch(error){setMessage(error instanceof Error?error.message:'Could not open the restored journal.');}finally{setBusy(false);}}
  return <section className="settings-feature-block backup-settings"><header className="settings-feature-heading"><h2>Backup &amp; restore</h2><span className="connection-badge">{available?'On this Mac':'Unavailable'}</span><SettingsInfo id="backup" title="Backup and restore">Create a verified journal backup including original uploads, drafts, page edits and summaries. Backups are ordinary folders and are not encrypted, so keep them private. API keys are not included. Restore creates a separate journal and leaves the current one intact. Available in the Mac app.</SettingsInfo></header>
    {available?<div className="settings-feature-actions"><button type="button" disabled={busy} onClick={()=>void exportBackup()}>Create backup</button><button type="button" disabled={busy} onClick={()=>void restoreBackup()}>Restore backup</button>{ready&&<button type="button" disabled={busy} onClick={()=>void openRestored()}>Open restored journal</button>}</div>:null}
    {message&&<p role="status" className="small-note">{message}</p>}
  </section>;
}
