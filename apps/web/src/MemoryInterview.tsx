import {useEffect,useRef,useState} from 'react';
import {call,isNative} from './bridge';
import {insertDictation} from './speech';
import {Icon} from './Icons';
import type {InterviewSource,LiveDictationStatus} from '../../../packages/contracts/bridge';

type Props={source:InterviewSource;onClose:()=>void;onSaved:()=>void};
type DictationBase={text:string;start:number;end:number};

export default function MemoryInterview({source,onClose,onSaved}:Props){
  const [revision,setRevision]=useState(''),[body,setBody]=useState(''),[suggestion,setSuggestion]=useState('');
  const [busy,setBusy]=useState(true),[generating,setGenerating]=useState(false),[error,setError]=useState('');
  const [dictationID,setDictationID]=useState<string|null>(null),[dictationFinishing,setDictationFinishing]=useState(false);
  const answerRef=useRef<HTMLTextAreaElement>(null),activeDictation=useRef<string|null>(null),dictationBase=useRef<DictationBase|null>(null),mounted=useRef(true);

  useEffect(()=>{
    let active=true;
    void call('interviewer.prepare',{source}).then(result=>{if(active)setRevision(result.sourceRevision);})
      .catch(reason=>{if(active)setError(reason instanceof Error?reason.message:'This source is no longer available for context.');})
      .finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;};
  },[source]);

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
    if(!body.trim()||!revision||busy)return;
    setBusy(true);setError('');
    try{
      await call('interviewer.save',{id:crypto.randomUUID(),source,sourceRevision:revision,body:body.trim(),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'});
      onSaved();
    }catch(reason){setError(reason instanceof Error?reason.message:'Could not save this context.');}
    finally{setBusy(false);}
  }

  return <div className="memory-interview-scrim" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose();}}>
    <section className="memory-interview memory-context-dialog" role="dialog" aria-modal="true" aria-labelledby="memory-interview-title">
      <header><h2 id="memory-interview-title">Add to your memory</h2><button type="button" aria-label="Close add to your memory" disabled={busy} onClick={onClose}>×</button></header>
      <div className="memory-context-suggestion">
        {suggestion&&<p className="memory-context-suggestion-text" aria-live="polite">{suggestion}</p>}
        <button type="button" disabled={busy||!revision} onClick={()=>void suggest()}>{generating?'Generating…':'Generate Prompt Ideas'}</button>
      </div>
      <div className="memory-interview-answer">
        <label htmlFor="memory-interview-answer">Your answer</label>
        <textarea id="memory-interview-answer" ref={answerRef} autoFocus maxLength={100000} value={body} disabled={busy||!revision} onChange={event=>setBody(event.target.value)} placeholder="Write what you remember…"/>
        <div className="memory-answer-dictation">
          {dictationID?<><span role="status">{dictationFinishing?'Finishing dictation…':'Listening…'}</span><button type="button" disabled={dictationFinishing} onClick={()=>void stopDictation()}><Icon name="stop" size={15}/>{dictationFinishing?'Finishing':'Stop'}</button><button type="button" onClick={()=>void cancelDictation()}>Cancel dictation</button></>
            :<button type="button" disabled={busy||!revision||!isNative()} onClick={()=>void startDictation()}><Icon name="mic" size={16}/>Dictate</button>}
        </div>
      </div>
      {error&&<p className="memory-context-error" role="alert">{error}</p>}
      <p className="memory-context-privacy">AI ideas use on-device Apple Intelligence when available; otherwise, selected source details may be sent to your configured OpenAI key.</p>
      <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="button" disabled={busy||!revision||!body.trim()} onClick={()=>void save()}>Save context</button></footer>
    </section>
  </div>;
}
