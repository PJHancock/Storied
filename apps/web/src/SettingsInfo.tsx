import {useState,type ReactNode} from 'react';

export default function SettingsInfo({id,title,children}:{id:string;title:string;children:ReactNode}){
  const [open,setOpen]=useState(false);
  const panelID=`${id}-details`;
  return <>
    <button className="settings-info-button" type="button" aria-label={`More about ${title}`}
      aria-expanded={open} aria-controls={panelID} onClick={()=>setOpen(value=>!value)}>
      <span aria-hidden="true">i</span>
    </button>
    <div id={panelID} className="settings-info-content" hidden={!open}>
      {children}
    </div>
  </>;
}
