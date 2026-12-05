import {useCallback,useEffect,useState} from 'react';
import {call} from '../../bridge.ts';
import type {RecentlyDeletedItem} from '../../../../../packages/contracts/bridge.ts';

function itemName(item:RecentlyDeletedItem){
  if(item.kind==='text')return 'Text memory';
  return `${item.kind[0].toUpperCase()}${item.kind.slice(1)} memory`;
}

function expiryLabel(value:string){
  const remaining=new Date(value).getTime()-Date.now();
  if(remaining<=0)return 'Expiring now';
  const days=Math.ceil(remaining/86_400_000);
  return days===1?'Less than a day left':`${days} days left`;
}

export default function RecentlyDeleted({native,onOpen}:{native:boolean;onOpen:()=>void}){
  return <section className="settings-feature-block recently-deleted" aria-labelledby="recently-deleted-title">
    <header className="settings-feature-heading"><h2 id="recently-deleted-title">Recently Deleted</h2><span className="connection-badge">7-day recovery</span></header>
    {native&&<div className="settings-feature-actions"><button type="button" onClick={onOpen}>View Recently Deleted</button></div>}
    <p className="recently-deleted-note">Deleted memories can be restored for up to 7 days.</p>
    {!native&&<p className="small-note">Recently Deleted is available in the Storied app.</p>}
  </section>;
}

export function RecentlyDeletedScreen({native,onRestored}:{native:boolean;onRestored:()=>void}){
  const [items,setItems]=useState<RecentlyDeletedItem[]>([]);
  const [busyID,setBusyID]=useState('');
  const [loading,setLoading]=useState(native);
  const [message,setMessage]=useState('');
  const [failure,setFailure]=useState('');
  const reload=useCallback(async()=>{
    if(!native)return;
    setLoading(true);
    try{setItems(await call('trash.list',{}));setFailure('');}
    catch(error){setFailure(error instanceof Error?error.message:'Recently Deleted is unavailable.');}
    finally{setLoading(false);}
  },[native]);
  useEffect(()=>{void reload();},[reload]);
  useEffect(()=>{
    if(!items.length)return;
    const expiresSoonest=Math.min(...items.map(item=>new Date(item.expiresAt).getTime()));
    const timer=window.setTimeout(()=>void reload(),Math.max(1000,expiresSoonest-Date.now()+250));
    return()=>window.clearTimeout(timer);
  },[items,reload]);

  async function restore(item:RecentlyDeletedItem){
    setBusyID(item.id);setMessage('');setFailure('');
    try{
      await call('trash.restore',{id:item.id,kind:item.kind});
      setItems(current=>current.filter(value=>value.id!==item.id||value.kind!==item.kind));
      setMessage(`${itemName(item)} restored to ${new Date(`${item.day}T12:00:00`).toLocaleDateString()}.`);
      onRestored();
    }catch(error){setFailure(error instanceof Error?error.message:'Could not restore this memory.');void reload();}
    finally{setBusyID('');}
  }

  return <div className="recently-deleted-screen-content">
    {!native?<p className="small-note">Recently Deleted is available in the Storied app.</p>:failure?<p className="settings-error" role="alert">{failure}</p>:loading?<p className="recently-deleted-empty" role="status">Loading deleted memories…</p>:items.length?<ul className="recently-deleted-list">
      {items.map(item=><li key={`${item.kind}:${item.id}`} className="recently-deleted-item">
        <div className="recently-deleted-copy">
          <strong>{(item.body?.trim()||item.filename||itemName(item)).slice(0,220)}</strong>
          <small>{itemName(item)} · {new Date(`${item.day}T12:00:00`).toLocaleDateString()} · {expiryLabel(item.expiresAt)}</small>
        </div>
        <button type="button" className="primary" disabled={Boolean(busyID)} onClick={()=>void restore(item)}>{busyID===item.id?'Restoring…':'Restore'}</button>
      </li>)}
    </ul>:<p className="recently-deleted-empty">Nothing here. Deleted memories appear here for 7 days.</p>}
    {message&&<p className="small-note" role="status">{message}</p>}
  </div>;
}
