import {useEffect,useRef,useState} from 'react';
import {call,isNative} from './bridge';
import {transcribeRecording} from './speech';
import {analyzeVisualMemory} from './visuals';
import {loadMediaBlob} from './media';
import VisualDetails, {visibleVisualText} from './VisualDetails';
import {localDay} from './journal';
import type {InterviewSource,MediaAsset} from '../../../packages/contracts/bridge';

function contentTitle(asset:MediaAsset){
  const content=asset.kind==='audio'?asset.transcript:(asset.analysisText||asset.transcript);
  if(!content?.trim())return asset.filename;
  const firstLine=visibleVisualText(content).replace(/(?:Visual clues|Text seen|Recognized speech):\s*/gi,'').split(/\r?\n/)[0].replace(/\s+/g,' ').trim();
  if(!firstLine)return asset.filename;
  const sentence=firstLine.match(/^.{1,180}?[.!?](?=\s|$)/)?.[0]??firstLine;
  const words=sentence.match(/\S+/g)??[];
  let title=words.slice(0,9).join(' ');
  if(words.length>9)title+='…';
  if(title.length>72)title=title.slice(0,68).replace(/\s+\S*$/,'')+'…';
  return title||asset.filename;
}

type Props={asset:MediaAsset;displayName?:string;updated:(asset:MediaAsset)=>void;remove:(id:string)=>Promise<void>;failure:(error:unknown)=>void;progress:(message:string)=>void;speechError?:string;reportSpeechError:(id:string,message?:string)=>void;changed:()=>Promise<void>;moved:(day:string)=>void;headlineSelected?:boolean;selectHeadline?:()=>void;onInterview?:(source:InterviewSource)=>void};

export default function MediaAttachment({asset,displayName,updated,remove,failure,progress,headlineSelected=false,selectHeadline=()=>undefined,speechError,reportSpeechError,changed,moved,onInterview}:Props){
  const [preview,setPreview]=useState(''),[source,setSource]=useState(''),[busy,setBusy]=useState(false),[editing,setEditing]=useState(false),[editingTranscript,setEditingTranscript]=useState(false),[transcriptDraft,setTranscriptDraft]=useState(asset.transcript??''),[processing,setProcessing]=useState(false),[analysisMessage,setAnalysisMessage]=useState(''),[loadMessage,setLoadMessage]=useState(''),[moveToDay,setMoveToDay]=useState(asset.day);
  const controller=useRef<AbortController|null>(null),mounted=useRef(false),article=useRef<HTMLElement|null>(null);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();};},[]);
  useEffect(()=>{setTranscriptDraft(asset.transcript??'');},[asset.transcript]);
  useEffect(()=>{if(speechError)setAnalysisMessage(speechError);},[speechError]);
  useEffect(()=>{let active=true;if(asset.kind==='photo'&&asset.hasPreview)void call('media.preview',{id:asset.id}).then(result=>{if(active)setPreview(`data:image/jpeg;base64,${result.base64}`);}).catch(failure);return()=>{active=false;};},[asset.id,asset.kind,asset.hasPreview]);
  useEffect(()=>()=>{if(source)URL.revokeObjectURL(source);},[source]);

  async function load(){
    if(busy||source||!isNative())return;
    setBusy(true);setLoadMessage('Preparing original media…');
    try{const blob=await loadMediaBlob(asset,progress);const url=URL.createObjectURL(blob);if(!mounted.current){URL.revokeObjectURL(url);return;}setSource(url);setLoadMessage('');}
    catch(error){if(mounted.current){setLoadMessage('Playback could not be prepared. Open Edit to retry.');failure(error);}}
    finally{if(mounted.current)setBusy(false);progress('');}
  }
  // Load audio and video as soon as their memory card appears; playback never needs a separate load button.
  useEffect(()=>{if(asset.kind!=='audio'&&asset.kind!=='video')return;const node=article.current;if(!node){void load();return;}
    if(!('IntersectionObserver' in window)){void load();return;}
    const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){void load();observer.disconnect();}},{rootMargin:'320px'});
    observer.observe(node);return()=>observer.disconnect();
  },[asset.id,asset.kind]);

  async function analyzeVisual(){
    const work=new AbortController();controller.current=work;reportSpeechError(asset.id);setProcessing(true);setAnalysisMessage('Preparing visual details…');
    try{const result=await analyzeVisualMemory(asset,message=>{if(mounted.current)setAnalysisMessage(message);progress(message);},work.signal);if(result.asset)updated(result.asset);reportSpeechError(asset.id);setAnalysisMessage(result.message);}
    catch(error){const message=error instanceof Error?error.message:'Visual analysis could not finish. The original is still saved.';setAnalysisMessage(error instanceof DOMException&&error.name==='AbortError'?'Analysis cancelled. Original retained.':message);if(!(error instanceof DOMException&&error.name==='AbortError')){reportSpeechError(asset.id,message);failure(error);}}
    finally{controller.current=null;setProcessing(false);progress('');}
  }
  async function transcribe(){
    const work=new AbortController();controller.current=work;reportSpeechError(asset.id);setProcessing(true);setAnalysisMessage('Preparing transcript…');
    try{const result=await transcribeRecording(asset,'summary',message=>{if(mounted.current)setAnalysisMessage(message);progress(message);},work.signal);if(result.asset)updated(result.asset);reportSpeechError(asset.id);setAnalysisMessage(result.message);}
    catch(error){const message=error instanceof Error?error.message:'Transcription failed. Original recording retained.';setAnalysisMessage(error instanceof DOMException&&error.name==='AbortError'?'Transcription cancelled. Original retained.':message);if(!(error instanceof DOMException&&error.name==='AbortError'))reportSpeechError(asset.id,message);}
    finally{controller.current=null;setProcessing(false);progress('');}
  }
  async function saveTranscript(){setBusy(true);try{const next=await call('media.updateTranscript',{id:asset.id,transcript:transcriptDraft,expectedRevision:asset.analysisRevision??0});updated(next);setEditingTranscript(false);setAnalysisMessage('Transcript saved and included in summaries and Find.');}
    catch(error){failure(error);}finally{setBusy(false);}}
  async function deleteAsset(){setBusy(true);try{await remove(asset.id);}catch(error){failure(error);}finally{setBusy(false);}}
  async function moveAsset(){setBusy(true);controller.current?.abort();try{await call('media.move',{id:asset.id,toDay:moveToDay});await changed();moved(moveToDay);setEditing(false);}catch(error){failure(error);}finally{setBusy(false);}}

  const size=asset.byteCount<1024*1024?`${Math.max(1,Math.round(asset.byteCount/1024))} KB`:`${(asset.byteCount/1024/1024).toFixed(1)} MB`,title=displayName??(asset.kind==='audio'?'Audio':asset.kind==='video'?'Video':contentTitle(asset));
  const missingDetails=(asset.kind==='photo'||asset.kind==='video')&&!asset.analysisText?.trim()||asset.kind!=='photo'&&!asset.transcript?.trim();
  return <article ref={article} id={`source-media-${encodeURIComponent(asset.id)}`} tabIndex={-1} className="media-memory note-paper">
    <header className="memory-header"><div className="memory-origin"><span className={`media-kind-mark media-kind-${asset.kind}`} aria-hidden="true">{asset.kind==='audio'?'♫':asset.kind==='video'?'▶':'✦'}</span><div><span className="eyebrow">{asset.kind.toUpperCase()} MEMORY</span><small>{size} · {new Date(asset.createdAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</small></div></div>
      <div className="memory-actions"><button type="button" disabled={busy||processing} aria-expanded={editing} onClick={()=>{setEditing(value=>!value);setMoveToDay(asset.day);setTranscriptDraft(asset.transcript??'');}}>{editing?'Close edit':'Edit'}</button><button type="button" disabled={busy||processing} aria-label="Move attachment to Recently Deleted" onClick={()=>void deleteAsset()}>Delete</button></div>
    </header>
    <h3 className="media-title">{title}</h3>{asset.kind==='photo'&&title!==asset.filename&&<small className="source-file-name">Original file: {asset.filename}</small>}
    {asset.kind==='photo'&&<>{preview?<img className="attachment-photo" src={preview} alt={`Photo preview: ${title}`}/>:<p className="quiet-note">Photo preview unavailable.</p>}</>}
    {asset.kind==='photo'&&<div className="media-photo-actions">{onInterview&&isNative()&&<button type="button" className="interview-source-action" onClick={()=>onInterview({kind:'photo',origin:'upload',id:asset.id,day:asset.day})}>Share more</button>}<button type="button" className="headline-photo-choice" aria-pressed={headlineSelected} disabled={!asset.hasPreview} onClick={selectHeadline}>{headlineSelected?'Day headline photo':'Use as headline photo'}</button></div>}
    {asset.kind==='audio'&&(source?<audio controls preload="auto" src={source}/>:<p className="media-load-status" role="status">{loadMessage||'Preparing audio for playback…'}</p>)}
    {asset.kind==='video'&&(source?<video controls playsInline preload="auto" src={source}/>:<p className="media-load-status" role="status">{loadMessage||'Preparing video for playback…'}</p>)}
    {(asset.transcript||asset.analysisText)&&<section className="media-extracted-details" aria-label="Extracted details">{asset.transcript&&<div><span>Transcript</span><p className="recording-transcript">{asset.transcript}</p></div>}{asset.analysisText&&<VisualDetails text={asset.analysisText}/>}</section>}
    {missingDetails&&<p className="media-process-status" role={speechError?'alert':'status'}>{processing?analysisMessage||'Extracting details automatically…':analysisMessage||'Extracting audio and visual details automatically…'}</p>}
    {!missingDetails&&analysisMessage&&<p className="media-process-status" role="status">{analysisMessage}</p>}
    {editing&&<section className="media-edit-panel" aria-label="Edit original media">
      {(asset.kind==='audio'||asset.kind==='video')&&<label>Transcript<textarea className="transcript-editor" maxLength={100000} value={transcriptDraft} onChange={event=>{setTranscriptDraft(event.target.value);setEditingTranscript(true);}} disabled={busy||processing} placeholder="Transcript is being prepared automatically…"/> </label>}
      <div className="media-edit-tools">
        {(asset.kind==='audio'||asset.kind==='video')&&(processing?<button type="button" disabled={busy} onClick={()=>controller.current?.abort()}>Cancel processing</button>:<button type="button" disabled={busy} onClick={()=>void transcribe()}>{asset.transcript?'Transcribe again':'Retry transcription'}</button>)}
        {(asset.kind==='photo'||asset.kind==='video')&&(processing?<button type="button" disabled={busy} onClick={()=>controller.current?.abort()}>Cancel processing</button>:<button type="button" disabled={busy} onClick={()=>void analyzeVisual()}>{asset.analysisText?'Analyze again':'Retry visual details'}</button>)}
        {asset.kind==='photo'&&<button type="button" disabled={busy||!!source} onClick={()=>void load()}>{source?'Original photo ready':busy?'Loading original…':'Load full-size photo'}</button>}
      </div>
      {(asset.kind==='audio'||asset.kind==='video')&&<div className="actions"><button className="primary" type="button" disabled={busy||!transcriptDraft.trim()||!editingTranscript} onClick={()=>void saveTranscript()}>Save transcript</button><button type="button" disabled={busy} onClick={()=>{setTranscriptDraft(asset.transcript??'');setEditingTranscript(false);}}>Discard transcript edits</button></div>}
      <label className="memory-edit-day">Day<input type="date" value={moveToDay} max={localDay(new Date())} disabled={busy} onChange={event=>setMoveToDay(event.target.value)}/></label>
      <div className="actions"><button type="button" className="primary" disabled={busy||!isNative()||!moveToDay||moveToDay===asset.day} onClick={()=>void moveAsset()}>Move to this day</button><button type="button" disabled={busy} onClick={()=>setEditing(false)}>Done</button></div>
    </section>}
  </article>;
}
