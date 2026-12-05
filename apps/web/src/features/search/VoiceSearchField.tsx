import {useEffect,useRef,useState} from 'react';
import {call} from '../../bridge';
import {Icon} from '../../shared/ui/Icons.tsx';
import type {LiveDictationStatus} from '../../../../../packages/contracts/bridge';

type Props={value:string;onChange:(value:string)=>void;native:boolean};
function combineQuery(typed:string,spoken:string){return [typed.trim(),spoken.trim()].filter(Boolean).join(' ');}

export default function VoiceSearchField({value,onChange,native}:Props){
  const [dictation,setDictation]=useState<LiveDictationStatus|null>(null);
  const [starting,setStarting]=useState(false);
  const [finishing,setFinishing]=useState(false);
  const [message,setMessage]=useState('');
  const activeID=useRef<string|null>(null);
  const mounted=useRef(true);
  const originalQuery=useRef(value);

  useEffect(()=>{
    mounted.current=true;
    return()=>{
      mounted.current=false;
      const id=activeID.current;
      activeID.current=null;
      if(id)void call('dictation.cancel',{id}).catch(()=>undefined);
    };
  },[]);

  async function poll(id:string){
    try{
      while(mounted.current&&activeID.current===id){
        const status=await call('dictation.status',{id});
        if(!mounted.current||activeID.current!==id)return;
        setDictation(status);
        if(status.state==='running')setMessage(status.message);
        if(status.transcript.trim())onChange(combineQuery(originalQuery.current,status.transcript));
        if(status.state==='complete'){
          activeID.current=null;
          setDictation(null);
          setFinishing(false);
          setMessage(status.transcript.trim()?'Voice search ready.':'No words were recognized. Try again.');
          return;
        }
        if(status.state==='failed'||status.state==='cancelled'){
          activeID.current=null;
          onChange(originalQuery.current);
          setDictation(null);
          setFinishing(false);
          setMessage(status.message||'Voice search ended.');
          return;
        }
        await new Promise(resolve=>setTimeout(resolve,450));
      }
    }catch(error){
      if(mounted.current&&activeID.current===id){
        activeID.current=null;
        onChange(originalQuery.current);
        setDictation(null);
        setFinishing(false);
        setMessage(error instanceof Error?error.message:'Voice search stopped unexpectedly.');
      }
    }
  }

  async function start(){
    if(!native||starting||activeID.current)return;
    originalQuery.current=value;
    setStarting(true);
    setMessage('Starting voice search…');
    try{
      const status=await call('dictation.start',{});
      if(!mounted.current){void call('dictation.cancel',{id:status.id}).catch(()=>undefined);return;}
      activeID.current=status.id;
      setDictation(status);
      setFinishing(false);
      setMessage('Listening. Spoken words will be searched.');
      void poll(status.id);
    }catch(error){
      if(mounted.current)setMessage(error instanceof Error?error.message:'Voice search could not start.');
    }finally{if(mounted.current)setStarting(false);}
  }

  async function finish(){
    const id=activeID.current;
    if(!id||finishing)return;
    setFinishing(true);
    setMessage('Finishing voice search…');
    try{await call('dictation.stop',{id});}
    catch(error){if(mounted.current){setFinishing(false);setMessage(error instanceof Error?error.message:'Could not finish voice search.');}}
  }

  function cancel(){
    const id=activeID.current;
    if(!id)return;
    activeID.current=null;
    void call('dictation.cancel',{id}).catch(()=>undefined);
    onChange(originalQuery.current);
    setDictation(null);
    setFinishing(false);
    setMessage('Voice search discarded.');
  }

  const listening=Boolean(dictation&&activeID.current);
  return <>
    <div className="search-query-row">
      <label className="search-field"><Icon name="search"/><input aria-label="Search memories" type="search" enterKeyHint="search" autoCapitalize="off" spellCheck={false} value={value} disabled={listening||starting} onChange={event=>onChange(event.currentTarget.value)} placeholder="Search memories…"/></label>
      {listening?<div className="search-voice-controls">
        <button className="search-voice-button primary" type="button" aria-label="Finish voice search" title="Finish voice search" disabled={finishing} onClick={()=>void finish()}><Icon name="stop"/></button>
        <button className="search-voice-button" type="button" aria-label="Discard voice search" title="Discard voice search" disabled={finishing} onClick={cancel}><Icon name="x"/></button>
      </div>:<button className="search-voice-button" type="button" aria-label="Dictate search" title={native?'Dictate search':'Voice search is available in the native app'} disabled={!native||starting} onClick={()=>void start()}><Icon name="mic"/></button>}
    </div>
    {(message||!native)&&<p className="search-voice-status" role="status">{message||'Voice search is available in the native app.'}</p>}
  </>;
}
