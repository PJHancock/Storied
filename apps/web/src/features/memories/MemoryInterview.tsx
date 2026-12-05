import {useEffect,useRef,useState} from 'react';
import {call,isNative} from '../../bridge.ts';
import {insertDictation} from './speech.ts';
import {loadMediaBlob} from './media.ts';
import {generatedMediaTitle,generatedMemoryTitle} from './memoryTitles.ts';
import {Icon} from '../../shared/ui/Icons.tsx';
import MediaComposer from './MediaComposer.tsx';
import type {InterviewSource,LiveDictationStatus,MediaAsset} from '../../../../../packages/contracts/bridge.ts';

type Props={source:InterviewSource;editExisting?:boolean;onClose:()=>void;onSaved:()=>void};
type DictationBase={text:string;start:number;end:number};

function ContextMediaItem({asset,onRemove,onError,editable=false,disabled=false,onUpdated,onBusyChange}:{asset:MediaAsset;onRemove:()=>void;onError:(error:unknown)=>void;editable?:boolean;disabled?:boolean;onUpdated?:(asset:MediaAsset)=>void;onBusyChange?:(busy:boolean)=>void}){
  const [source,setSource]=useState(''),[loading,setLoading]=useState(false),[progress,setProgress]=useState('');
  const [title,setTitle]=useState(asset.displayTitle??generatedMediaTitle(asset)),[transcript,setTranscript]=useState(asset.transcript??''),[titleDirty,setTitleDirty]=useState(false),[transcriptDirty,setTranscriptDirty]=useState(false),[savingTitle,setSavingTitle]=useState(false),[savingTranscript,setSavingTranscript]=useState(false);
  useEffect(()=>()=>{if(source)URL.revokeObjectURL(source);},[source]);
  useEffect(()=>{if(!titleDirty){setTitle(asset.displayTitle??generatedMediaTitle(asset));setTitleDirty(false);}},[asset.displayTitle,asset.kind,asset.transcript,asset.analysisText,titleDirty]);
  useEffect(()=>{if(!transcriptDirty){setTranscript(asset.transcript??'');setTranscriptDirty(false);}},[asset.transcript,transcriptDirty]);
  async function saveTitle(){
    if(!titleDirty||savingTitle)return;
    setSavingTitle(true);onBusyChange?.(true);
    try{const updated=await call('media.updateTitle',{id:asset.id,title});onUpdated?.(updated);setTitle(updated.displayTitle??generatedMediaTitle(updated));setTitleDirty(false);}
    catch(error){onError(error);}
    finally{setSavingTitle(false);onBusyChange?.(false);}
  }
  async function saveTranscript(){
    if(!transcriptDirty||savingTranscript||!transcript.trim())return;
    setSavingTranscript(true);onBusyChange?.(true);
    try{const updated=await call('media.updateTranscript',{id:asset.id,transcript,expectedRevision:asset.analysisRevision??0});onUpdated?.(updated);setTranscript(updated.transcript??'');setTranscriptDirty(false);}
    catch(error){onError(error);}
    finally{setSavingTranscript(false);onBusyChange?.(false);}
  }
  async function preparePlayback(){
    if(loading||source)return;
    setLoading(true);setProgress('Preparing playback…');
    try{const blob=await loadMediaBlob(asset,setProgress);setSource(URL.createObjectURL(blob));setProgress('');}
    catch(error){setProgress('Playback could not be prepared.');onError(error);}
    finally{setLoading(false);}
  }
  return <article className="memory-context-media-item">
    {editable?<>
      <div><strong>{asset.kind==='video'?'Video context':'Audio context'}</strong></div>
      <label>Title<input type="text" maxLength={160} value={title} onChange={event=>{setTitle(event.target.value);setTitleDirty(true);}} disabled={disabled||savingTitle||savingTranscript}/></label>
      <button type="button" disabled={disabled||!titleDirty||savingTitle||savingTranscript} onClick={()=>void saveTitle()}>{savingTitle?'Saving title…':'Save title'}</button>
      <label>Transcript<textarea maxLength={100000} value={transcript} onChange={event=>{setTranscript(event.target.value);setTranscriptDirty(true);}} disabled={disabled||savingTitle||savingTranscript} placeholder="No transcript available yet."/></label>
      <button type="button" disabled={disabled||!transcriptDirty||!transcript.trim()||savingTitle||savingTranscript} onClick={()=>void saveTranscript()}>{savingTranscript?'Saving transcript…':'Save transcript'}</button>
    </>:<>
      <div><strong>{asset.displayTitle||asset.filename}</strong><small>{asset.kind==='video'?'Video context':'Audio context'} · {(asset.byteCount/1024/1024).toFixed(1)} MB</small></div>
      {source?(asset.kind==='video'?<video controls playsInline preload="metadata" src={source}/>:<audio controls preload="metadata" src={source}/>):<button type="button" disabled={loading} onClick={()=>void preparePlayback()}>{loading?progress||'Loading…':'Prepare playback'}</button>}
      {progress&&!loading&&<small role="status">{progress}</small>}
      <button type="button" className="memory-context-media-remove" onClick={onRemove}>Remove from context</button>
    </>}
  </article>;
}

export default function MemoryInterview({source,editExisting=false,onClose,onSaved}:Props){
  const [revision,setRevision]=useState(''),[body,setBody]=useState(''),[suggestion,setSuggestion]=useState('');
  const [contextTitle,setContextTitle]=useState(''),[contextTitleDirty,setContextTitleDirty]=useState(false),[savedContextTitle,setSavedContextTitle]=useState(false);
  const [contextMedia,setContextMedia]=useState<MediaAsset[]>([]),[mediaStatus,setMediaStatus]=useState('');
  const [busy,setBusy]=useState(true),[generating,setGenerating]=useState(false),[error,setError]=useState('');
  const [dictationID,setDictationID]=useState<string|null>(null),[dictationFinishing,setDictationFinishing]=useState(false);
  const answerRef=useRef<HTMLTextAreaElement>(null),activeDictation=useRef<string|null>(null),dictationBase=useRef<DictationBase|null>(null),mounted=useRef(true);
  const originalMediaIDs=useRef<string[]>([]);
  const contextMediaChanged=contextMedia.map(asset=>asset.id).join('|')!==originalMediaIDs.current.join('|');

  useEffect(()=>{
    let active=true;
    void call('interviewer.prepare',{source}).then(result=>{if(active){setRevision(result.sourceRevision);setContextMedia(result.media??[]);originalMediaIDs.current=(result.media??[]).map(asset=>asset.id);if(editExisting){const existing=result.contextText??'';const savedTitle=result.contextTitle?.trim()??'';setBody(existing);setContextTitle(savedTitle|| (existing.trim()?generatedMemoryTitle(existing):''));setSavedContextTitle(Boolean(savedTitle));setContextTitleDirty(false);}}})
      .catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'This source is no longer available for context.');})
      .finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;};
  },[source,editExisting]);

  useEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false;if(activeDictation.current)void call('dictation.cancel',{id:activeDictation.current}).catch(()=>undefined);};
  },[]);

  useEffect(()=>{function onKey(event:KeyboardEvent){if(event.key==='Escape'&&!busy)onClose();}window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[busy,onClose]);

  async function suggest(){
    if(busy||!revision)return;
    setBusy(true);setGenerating(true);setError('');
    try{
      const result=await call('interviewer.ask',{source,history:[]});
      if(result.sourceRevision!==revision)throw new Error('This source changed. Close this window and open Add context again.');
      if(!result.question)throw new Error('The AI did not return a suggestion. Try again.');
      setSuggestion(result.question);
    }catch(reason){setError(reason instanceof Error?reason.message:'Could not get prompt ideas. Your answer has not been saved.');}
    finally{setBusy(false);setGenerating(false);}
  }

  async function pollDictation(id:string){
    let lastTranscript='';
    try{
      while(mounted.current&&activeDictation.current===id){
        const status:LiveDictationStatus=await call('dictation.status',{id});
        if(status.transcript!==lastTranscript){
          lastTranscript=status.transcript;
          const base=dictationBase.current;
          if(base){
            const inserted=insertDictation(base.text,status.transcript,base.start,base.end);
            setBody(inserted.text);
            if(status.state==='complete')requestAnimationFrame(()=>{const area=answerRef.current;if(area){area.focus();area.setSelectionRange(inserted.caret,inserted.caret);}});
          }
        }
        if(status.state==='complete'||status.state==='failed'||status.state==='cancelled'){
          activeDictation.current=null;dictationBase.current=null;setDictationID(null);setDictationFinishing(false);setBusy(false);
          if(status.state==='failed')setError(status.message||'Dictation could not finish.');
          else if(status.state==='cancelled')setError('Dictation was cancelled.');
          else if(!status.transcript.trim())setError('No speech was recognized. Try again.');
          return;
        }
        await new Promise(resolve=>setTimeout(resolve,250));
      }
    }catch(reason){
      if(activeDictation.current===id){activeDictation.current=null;dictationBase.current=null;void call('dictation.cancel',{id}).catch(()=>undefined);setDictationID(null);setDictationFinishing(false);setBusy(false);setError(reason instanceof Error?reason.message:'Dictation stopped unexpectedly.');}
    }
  }

  async function startDictation(){
    if(busy||!revision||!isNative())return;
    const area=answerRef.current;
    dictationBase.current={text:body,start:area?.selectionStart??body.length,end:area?.selectionEnd??body.length};
    setBusy(true);setError('');setDictationFinishing(false);
    try{
      const status=await call('dictation.start',{});
      if(!mounted.current){void call('dictation.cancel',{id:status.id}).catch(()=>undefined);return;}
      activeDictation.current=status.id;setDictationID(status.id);void pollDictation(status.id);
    }catch(reason){
      dictationBase.current=null;setBusy(false);setError(reason instanceof Error?reason.message:'Dictation could not start.');
    }
  }

  async function stopDictation(){
    const id=activeDictation.current;
    if(!id||dictationFinishing)return;
    setDictationFinishing(true);setError('');
    try{await call('dictation.stop',{id});}
    catch(reason){setDictationFinishing(false);setError(reason instanceof Error?reason.message:'Could not finish dictation.');}
  }

  async function cancelDictation(){
    const id=activeDictation.current,base=dictationBase.current;
    activeDictation.current=null;dictationBase.current=null;setDictationID(null);setDictationFinishing(false);setBusy(false);
    if(base)setBody(base.text);
    if(id)await call('dictation.cancel',{id}).catch(()=>undefined);
  }

  async function save(){
    if((!body.trim()&&!contextMediaChanged&&!editExisting)||!revision||busy)return;
    setBusy(true);setError('');
    try{
      const includeContextTitle=editExisting&&(savedContextTitle||contextTitleDirty);
      await call('interviewer.save',{source,sourceRevision:revision,body:body.trim(),mediaIDs:contextMedia.map(asset=>asset.id),...(editExisting?{replaceExisting:true}:{}),...(includeContextTitle?{contextTitle:contextTitle.trim()}:{})});
      onSaved();
    }catch(reason){setError(reason instanceof Error?reason.message:'Could not save this context.');}
    finally{setBusy(false);}
  }

  return <div className="memory-interview-scrim" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose();}}>
    <section className="memory-interview memory-context-dialog" role="dialog" aria-modal="true" aria-labelledby="memory-interview-title">
      <header><h2 id="memory-interview-title">{editExisting?'Edit context':'Add to your memory'}</h2><button type="button" aria-label={editExisting?'Close edit context':'Close add to your memory'} disabled={busy} onClick={onClose}><Icon name="x" size={17}/></button></header>
      {!editExisting&&<div className="memory-context-suggestion">
        {suggestion&&<p className="memory-context-suggestion-text" aria-live="polite">{suggestion}</p>}
        <button type="button" disabled={busy||!revision} onClick={()=>void suggest()}>{generating?'Generating…':'Generate Prompt Ideas'}</button>
      </div>}
      <div className="memory-interview-answer">
        {editExisting&&<label htmlFor="memory-interview-context-title">Context title<input id="memory-interview-context-title" type="text" maxLength={160} value={contextTitle} disabled={busy||!revision} onChange={event=>{setContextTitle(event.target.value);setContextTitleDirty(true);}} placeholder="A short title for this context"/></label>}
        <label htmlFor="memory-interview-answer">{editExisting?'Your context':'Your answer'}</label>
        <textarea id="memory-interview-answer" ref={answerRef} autoFocus maxLength={100000} value={body} disabled={busy||!revision} onChange={event=>{const next=event.target.value;setBody(next);if(editExisting&&!savedContextTitle&&!contextTitleDirty)setContextTitle(next.trim()?generatedMemoryTitle(next):'');}} placeholder={editExisting?'Edit what you wrote…':'Write what you remember…'}/>
        {!editExisting&&<div className="memory-answer-dictation">
          {dictationID?<><span role="status">{dictationFinishing?'Finishing dictation…':'Listening…'}</span><button type="button" disabled={dictationFinishing} onClick={()=>void stopDictation()}><Icon name="stop" size={15}/>{dictationFinishing?'Finishing':'Stop'}</button><button type="button" onClick={()=>void cancelDictation()}>Cancel dictation</button></>
            :<button type="button" disabled={busy||!revision||!isNative()} onClick={()=>void startDictation()}><Icon name="mic" size={16}/>Dictate</button>}
        </div>}
      </div>
      {editExisting?contextMedia.length>0&&<section className="memory-context-media memory-context-media--edit" aria-labelledby="memory-context-media-title">
        <div><h3 id="memory-context-media-title">Attached recordings</h3><p>Edit a clip title or its transcript below.</p></div>
        <div className="memory-context-media-list" aria-label="Audio and video attached to this memory">{contextMedia.map(asset=><ContextMediaItem key={asset.id} asset={asset} editable disabled={busy} onBusyChange={setBusy} onRemove={()=>{}} onError={reason=>setError(reason instanceof Error?reason.message:'Could not save recording details.')} onUpdated={updated=>setContextMedia(current=>current.map(item=>item.id===updated.id?updated:item))}/>)}</div>
      </section>:<section className="memory-context-media" aria-labelledby="memory-context-media-title">
        <div><h3 id="memory-context-media-title">Add audio or video context</h3><p>Record a clip or attach an existing audio or video file. It will also be saved with this day.</p></div>
        <MediaComposer day={source.day} existingText="" disabled={busy||!revision||contextMedia.length>=10} busyChanged={setBusy} onText={()=>{}} onAdded={asset=>setContextMedia(current=>[...current.filter(item=>item.id!==asset.id),asset])} onCaptureSaved={()=>{}} onStatus={setMediaStatus} failure={reason=>setError(reason instanceof Error?reason.message:'Could not add this recording.')} reportSpeechError={()=>{}} onDictationBegin={()=>{}} onDictationText={()=>{}} onDictationCancel={()=>{}} contextOnly/>
        {mediaStatus&&<p className="memory-context-media-status" role="status">{mediaStatus}</p>}
        {contextMedia.length>0&&<div className="memory-context-media-list" aria-label="Audio and video linked to this context">{contextMedia.map(asset=><ContextMediaItem key={asset.id} asset={asset} onRemove={()=>setContextMedia(current=>current.filter(item=>item.id!==asset.id))} onError={reason=>setError(reason instanceof Error?reason.message:'Could not play this context recording.')}/>)}</div>}
        <small>{contextMedia.length}/10 clips. Save context to link these recordings to the selected memory. Removing a recording here only removes that link; it stays saved with the day.</small>
      </section>}
      {error&&<p className="memory-context-error" role="alert">{error}</p>}
      <p className="memory-context-privacy">{editExisting?'Changes update only the context attached to this memory. The original photo or event stays unchanged.':'With an OpenAI key saved, selected source details are sent to OpenAI for prompt ideas. Without a key, Storied uses Apple Intelligence when available.'}</p>
      <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="button" disabled={busy||!revision||(!body.trim()&&!contextMediaChanged&&!editExisting)} onClick={()=>void save()}>{editExisting?'Save changes':'Save context'}</button></footer>
    </section>
  </div>;
}
