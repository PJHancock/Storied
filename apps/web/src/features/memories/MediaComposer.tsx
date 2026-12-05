import {useEffect,useRef,useState} from 'react';
import {call} from '../../bridge.ts';
import {saveMediaFile} from './media.ts';
import {transcribeRecording} from './speech.ts';
import {analyzeVisualMemory} from './visuals.ts';
import {preferredRecordingMimeType} from './mediaLabels.ts';
import {normalizedMime} from './mediaTypes.ts';
import {Icon} from '../../shared/ui/Icons.tsx';
import type {LiveDictationStatus,MediaAsset} from '../../../../../packages/contracts/bridge.ts';

type CaptureMode='dictation'|'audio'|'video';
function captureAccessError(error:unknown,device:'camera'|'microphone'|'camera or microphone'){
  const name=error instanceof DOMException?error.name:'';
  if(name==='NotAllowedError'||name==='SecurityError')return new Error(`Storied cannot use the ${device}. On iPhone, open Settings → Apps → Storied and allow ${device} access, then try again.`);
  if(name==='NotFoundError')return new Error(`No ${device} is available on this device.`);
  if(name==='NotReadableError'||name==='AbortError')return new Error(`The ${device} is busy or unavailable. Close other apps using it and try again.`);
  return error;
}
export default function MediaComposer({day,existingText,disabled,busyChanged,onText,onAdded,onCaptureSaved,onStatus,failure,reportSpeechError,onDictationBegin,onDictationText,onDictationCancel,contextOnly=false}:{day:string;existingText:string;disabled:boolean;busyChanged:(busy:boolean)=>void;onText:(text:string)=>void;onAdded:(asset:MediaAsset)=>void;onCaptureSaved:(asset:MediaAsset)=>void;onStatus:(status:string)=>void;failure:(error:unknown)=>void;reportSpeechError:(id:string,message?:string)=>void;onDictationBegin:()=>void;onDictationText:(text:string,final:boolean,completed?:boolean)=>void;onDictationCancel:()=>void;contextOnly?:boolean}){
  const input=useRef<HTMLInputElement>(null),recorder=useRef<MediaRecorder|null>(null),chunks=useRef<Blob[]>([]),stream=useRef<MediaStream|null>(null),discard=useRef(false),previewRef=useRef<HTMLVideoElement>(null),uploadController=useRef<AbortController|null>(null),liveDictationID=useRef<string|null>(null),mounted=useRef(true);
  const [recording,setRecording]=useState<CaptureMode|null>(null),[cameraStream,setCameraStream]=useState<MediaStream|null>(null),[previewReady,setPreviewReady]=useState(false),[previewError,setPreviewError]=useState(''),[elapsed,setElapsed]=useState(0),[saving,setSaving]=useState(false),[starting,setStarting]=useState(false),[dictationFinishing,setDictationFinishing]=useState(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;discard.current=true;uploadController.current?.abort();if(liveDictationID.current)void call('dictation.cancel',{id:liveDictationID.current}).catch(()=>undefined);if(recorder.current&&recorder.current.state!=='inactive')recorder.current.stop();stream.current?.getTracks().forEach(track=>track.stop());};},[]);
  useEffect(()=>{
    const preview=previewRef.current;
    if(!cameraStream||!preview)return;
    setPreviewReady(false);setPreviewError('');
    const videoTrack=cameraStream.getVideoTracks()[0];
    let frames=0,frameRequest:number|undefined,animationRequest:number|undefined;
    let ready=false;
    const readyTimer=window.setTimeout(()=>{
      if(ready)return;
      const detail=videoTrack?.readyState==='live'?'The camera opened but did not deliver video frames. Close and reopen the preview.':'The camera track stopped before video frames arrived.';
      setPreviewError(detail);onStatus(detail);
    },5000);
    const frameArrived=()=>{
      frameRequest=undefined;animationRequest=undefined;
      if(ready||videoTrack?.readyState!=='live'||preview.videoWidth===0||preview.videoHeight===0)return;
      frames++;
      if(frames>=2){
        ready=true;window.clearTimeout(readyTimer);setPreviewReady(true);setPreviewError('');
        onStatus('Camera preview is live. Start video when you are ready.');
      }else if(typeof preview.requestVideoFrameCallback==='function'){
        frameRequest=preview.requestVideoFrameCallback(frameArrived);
      }else{
        animationRequest=window.requestAnimationFrame(frameArrived);
      }
    };
    const waitForFrame=()=>{
      if(ready||frameRequest!==undefined||animationRequest!==undefined||preview.videoWidth===0||preview.videoHeight===0)return;
      if(typeof preview.requestVideoFrameCallback==='function')frameRequest=preview.requestVideoFrameCallback(frameArrived);
      else animationRequest=window.requestAnimationFrame(frameArrived);
    };
    const playPreview=()=>{
      void preview.play().then(waitForFrame).catch(error=>{
        if(error instanceof DOMException&&error.name==='AbortError')return;
        const detail=error instanceof Error?error.message:'Camera preview could not start.';
        window.clearTimeout(readyTimer);
        setPreviewError(detail);onStatus(`Camera opened, but its preview could not start: ${detail}`);
      });
    };
    preview.addEventListener('loadedmetadata',playPreview);preview.addEventListener('loadeddata',waitForFrame);preview.addEventListener('canplay',waitForFrame);videoTrack?.addEventListener('unmute',playPreview);
    preview.srcObject=cameraStream;playPreview();
    return()=>{window.clearTimeout(readyTimer);if(frameRequest!==undefined&&typeof preview.cancelVideoFrameCallback==='function')preview.cancelVideoFrameCallback(frameRequest);if(animationRequest!==undefined)window.cancelAnimationFrame(animationRequest);preview.removeEventListener('loadedmetadata',playPreview);preview.removeEventListener('loadeddata',waitForFrame);preview.removeEventListener('canplay',waitForFrame);videoTrack?.removeEventListener('unmute',playPreview);preview.pause();preview.srcObject=null;};
  },[cameraStream,onStatus]);
  useEffect(()=>{
    if(!cameraStream||recording==='video')return;
    const closePreviewWhenHidden=()=>{
      if(!document.hidden)return;
      stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setCameraStream(null);
      onStatus('Camera preview closed when Storied went into the background.');
    };
    document.addEventListener('visibilitychange',closePreviewWhenHidden);
    return()=>document.removeEventListener('visibilitychange',closePreviewWhenHidden);
  },[cameraStream,recording,onStatus]);
  useEffect(()=>{if(!recording||dictationFinishing)return;const started=Date.now(),limit=recording==='video'?120:recording==='dictation'?120:900;const interval=window.setInterval(()=>{const seconds=Math.floor((Date.now()-started)/1000);setElapsed(seconds);if(seconds>=limit)stopCapture(false);},1000);const onHidden=()=>{if(document.hidden)stopCapture(false);};document.addEventListener('visibilitychange',onHidden);return()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',onHidden);};},[recording,dictationFinishing]);
  async function keepFile(file:File,controller:AbortController,openCaptured=false){
    let asset=await saveMediaFile(file,day,onStatus,controller.signal);
    let published=false,transcriptError='';
    try{
      onAdded(asset);published=true;onStatus(`Saved ${file.name} to this day.`);
      if(openCaptured){uploadController.current=null;onCaptureSaved(asset);}
      if(asset.kind!=='photo'){
        try{
          const result=await transcribeRecording(asset,'summary',onStatus,controller.signal);
          if(result.asset)onAdded(result.asset);
          reportSpeechError(asset.id);
          onStatus(`${result.message} Review recognized words below.`);
        }catch(error){
          if(error instanceof DOMException&&error.name==='AbortError')throw error;
          const message=error instanceof Error?error.message:'Transcription failed. The original recording is still saved.';
          transcriptError=message;
          reportSpeechError(asset.id,message);
          onStatus(asset.kind==='video'?`Video saved; transcript unavailable: ${message}`:'Transcription needs attention in this recording’s controls below.');
        }
      }
      if(asset.kind==='photo'||asset.kind==='video'){
        try{
          const visual=await analyzeVisualMemory(asset,onStatus,controller.signal);
          if(visual.asset){asset=visual.asset;onAdded(asset);}
          onStatus(transcriptError?`${visual.message} Transcript unavailable: ${transcriptError}`:visual.message);
        }catch(error){
          if(error instanceof DOMException&&error.name==='AbortError')throw error;
          const message=error instanceof Error?error.message:'Visual analysis failed. The original media is still saved.';
          reportSpeechError(asset.id,message);
          failure(error);
          onStatus('Original media saved. Open Edit to retry visual analysis.');
        }
      }
    }catch(error){
      if(!published)onAdded(asset);
      if(error instanceof DOMException&&error.name==='AbortError')onStatus('Processing cancelled. Original media retained.');
      else {failure(error);onStatus('Original media saved, but some processing could not finish. Open Edit to retry.');}
    }
  }
  async function storeFile(file:File){
    const controller=new AbortController();uploadController.current=controller;setSaving(true);busyChanged(true);
    try{await keepFile(file,controller,true);}
    catch(error){failure(error);}
    finally{if(uploadController.current===controller)uploadController.current=null;if(mounted.current)setSaving(false);busyChanged(false);}
  }
  async function chooseFiles(files:FileList|null){
    if(!files?.length)return;const controller=new AbortController();uploadController.current=controller;setSaving(true);busyChanged(true);let currentText=existingText;
    try{for(const file of Array.from(files)){
      if(controller.signal.aborted)throw new DOMException('Cancelled','AbortError');
      if(contextOnly&&!/^(audio|video)\//i.test(normalizedMime(file)))throw new Error('Add an audio or video file to use it as memory context.');
      if(/\.(txt|md)$/i.test(file.name)||file.type==='text/plain'||file.type==='text/markdown'){
        if(file.size>100_000)throw new Error(`${file.name} exceeds the 100 KB text limit.`);
        const imported=await file.text(),combined=currentText?`${currentText}\n\n${imported}`:imported;
        if(new TextEncoder().encode(combined).byteLength>100_000)throw new Error('Combined text exceeds 100 KB.');
        await call('draft.save',{day,body:combined});onText(combined);currentText=combined;onStatus(`Loaded ${file.name} into the saved text draft. Save memory to keep it.`);
      }else await keepFile(file,controller);
    }}catch(error){if(error instanceof DOMException&&error.name==='AbortError')onStatus('Upload cancelled.');else failure(error);}finally{uploadController.current=null;setSaving(false);busyChanged(false);if(input.current)input.current.value='';}
  }
  async function pollDictation(id:string){
    let lastTranscript='';
    try{
      while(mounted.current&&liveDictationID.current===id){
        const status:LiveDictationStatus=await call('dictation.status',{id});
        if(status.state==='running')onStatus(status.message);
        if(status.transcript!==lastTranscript){lastTranscript=status.transcript;if(status.state!=='complete')onDictationText(status.transcript,false);}
        if(status.state==='complete'){
          if(!status.transcript.trim())onDictationCancel();
          liveDictationID.current=null;setRecording(null);setDictationFinishing(false);busyChanged(false);
          if(status.transcript.trim()){onDictationText(status.transcript,true,true);onStatus('Dictation complete. Opening your memory…');}
          else{onStatus('No words were recognized. Check microphone and Speech Recognition access, then try again.');failure(new Error('Dictation finished without recognizing speech.'));}
          return;
        }
        if(status.state==='failed'||status.state==='cancelled'){
          if(status.transcript.trim())onDictationText(status.transcript,true);else onDictationCancel();
          liveDictationID.current=null;setRecording(null);setDictationFinishing(false);busyChanged(false);
          failure(new Error(status.message));onStatus(status.transcript?`Dictation stopped. Recognized text remains in your draft. ${status.message}`:status.message||'Dictation stopped without recognized text.');return;
        }
        await new Promise(resolve=>setTimeout(resolve,250));
      }
    }catch(error){
      if(liveDictationID.current===id){
        let transcript='';
        try{transcript=(await call('dictation.cancel',{id})).transcript;}catch{/* Native process may already have ended. */}
        if(transcript)onDictationText(transcript,true);else onDictationCancel();
        liveDictationID.current=null;setRecording(null);setDictationFinishing(false);busyChanged(false);failure(error);
        onStatus(transcript?'Dictation connection ended. Recognized text remains in your draft.':'Dictation connection ended. Try again; check microphone and Speech Recognition access.');
      }
    }
  }
  async function startDictation(){
    setStarting(true);busyChanged(true);onDictationBegin();onStatus('Starting on-device dictation…');
    try{
      const status:LiveDictationStatus=await call('dictation.start',{});
      if(!mounted.current){void call('dictation.cancel',{id:status.id}).catch(()=>undefined);return;}
      liveDictationID.current=status.id;setElapsed(0);setDictationFinishing(false);setRecording('dictation');
      onStatus('Listening. Recognized words will appear in your draft as you speak.');
      void pollDictation(status.id);
    }catch(error){onDictationCancel();busyChanged(false);failure(error);onStatus(error instanceof Error?error.message:'Dictation could not start.');}
    finally{if(mounted.current)setStarting(false);}
  }
  function beginRecording(kind:'audio'|'video',captured:MediaStream){
    chunks.current=[];discard.current=false;
    const mimeType=preferredRecordingMimeType(kind,typeof MediaRecorder.isTypeSupported==='function'?candidate=>MediaRecorder.isTypeSupported(candidate):undefined);
    let active:MediaRecorder;
    if(mimeType){try{active=new MediaRecorder(captured,{mimeType});}catch{active=new MediaRecorder(captured);}}
    else active=new MediaRecorder(captured);
    active.ondataavailable=event=>{if(event.data.size)chunks.current.push(event.data);if(chunks.current.reduce((n,c)=>n+c.size,0)>78*1024*1024)stopCapture(false);};
    active.onerror=()=>{failure(new Error('Recording failed. Check device access and storage.'));stopCapture(true);};
    active.onstop=()=>{
      const actualMime=active.mimeType||chunks.current.find(part=>part.type)?.type||(kind==='audio'?'audio/mp4':'video/mp4');
      const blob=new Blob(chunks.current,{type:actualMime});captured.getTracks().forEach(track=>track.stop());stream.current=null;recorder.current=null;
      if(!mounted.current)return;setCameraStream(null);setRecording(null);
      if(discard.current){chunks.current=[];busyChanged(false);onStatus('Recording discarded.');return;}
      if(!blob.size){failure(new Error('Recording was empty. Check microphone access.'));busyChanged(false);return;}
      if(blob.size>78*1024*1024){failure(new Error('The recording exceeded the 78 MB capture limit and was not saved. Try a shorter video.'));busyChanged(false);return;}
      const extension=actualMime.includes('quicktime')?'mov':actualMime.includes('webm')?'webm':kind==='audio'?'m4a':'mp4';
      void storeFile(new File([blob],`${kind}-${new Date().toISOString().replace(/[:.]/g,'-')}.${extension}`,{type:actualMime}));
    };
    active.start(1000);
    recorder.current=active;setElapsed(0);setRecording(kind);
    onStatus(`Recording full ${kind}…`);
  }
  async function startCapture(mode:CaptureMode){
    if(disabled||saving||starting)return;
    if(mode==='dictation'){await startDictation();return;}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){failure(new Error('Recording is unavailable in this WebView. Upload a media file instead.'));return;}
    setStarting(true);busyChanged(true);onStatus(mode==='video'?'Opening the front camera preview…':'Waiting for microphone access…');
    try{
      const captured=mode==='video'
        ?await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'}}})
        :await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){captured.getTracks().forEach(track=>track.stop());return;}
      if(mode==='video'&&document.hidden){captured.getTracks().forEach(track=>track.stop());busyChanged(false);onStatus('Camera preview was closed because Storied is in the background.');return;}
      stream.current=captured;
      if(mode==='video'){
        chunks.current=[];discard.current=false;setPreviewReady(false);setPreviewError('');setCameraStream(captured);setElapsed(0);busyChanged(false);
        onStatus('Waiting for the camera preview…');
      }else{
        beginRecording('audio',captured);
      }
    }catch(error){stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setCameraStream(null);setRecording(null);busyChanged(false);const issue=captureAccessError(error,mode==='video'?'camera':'microphone');failure(issue);onStatus(issue instanceof Error?issue.message:'Could not start capture.');}
    finally{if(mounted.current)setStarting(false);}
  }
  async function startVideoRecording(){
    if(disabled||saving||starting)return;
    if(!previewReady){onStatus(previewError?`Video preview is unavailable: ${previewError}`:'Wait for the camera preview before starting video.');return;}
    const camera=stream.current;
    if(!camera?.getVideoTracks().some(track=>track.readyState==='live')){
      setCameraStream(null);stream.current=null;failure(new Error('The front camera preview ended. Choose Record video again.'));return;
    }
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){
      failure(new Error('Video recording is unavailable in this WebView.'));return;
    }
    setStarting(true);busyChanged(true);onStatus('Waiting for microphone access…');
    let microphone:MediaStream|null=null;
    try{
      microphone=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
      if(!mounted.current){microphone.getTracks().forEach(track=>track.stop());return;}
      if(!camera.getVideoTracks().some(track=>track.readyState==='live'))throw new Error('The front camera preview ended before recording started.');
      const combined=new MediaStream([...camera.getVideoTracks(),...microphone.getAudioTracks()]);
      stream.current=combined;beginRecording('video',combined);
    }catch(error){
      microphone?.getTracks().forEach(track=>track.stop());recorder.current=null;
      const cameraStillLive=camera.getVideoTracks().some(track=>track.readyState==='live');
      stream.current=cameraStillLive?camera:null;if(!cameraStillLive)setCameraStream(null);
      setRecording(null);busyChanged(false);const issue=captureAccessError(error,'microphone');failure(issue);
      onStatus(cameraStillLive?`Video did not start. The front camera preview is still open. ${issue instanceof Error?issue.message:''}`:'The camera preview ended before recording started. Choose Record video again.');
    }finally{if(mounted.current)setStarting(false);}
  }
  function cancelVideoPreview(){
    if(recording==='video')return;
    stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setCameraStream(null);
    onStatus('Camera preview closed.');
  }
  function stopCapture(discardRecording:boolean){
    if(recording==='dictation'){
      const id=liveDictationID.current;
      if(!id)return;
      if(discardRecording){liveDictationID.current=null;void call('dictation.cancel',{id}).catch(()=>undefined);onDictationCancel();setRecording(null);setDictationFinishing(false);busyChanged(false);onStatus('Dictation discarded.');}
      else if(!dictationFinishing){setDictationFinishing(true);onStatus('Finishing dictation…');void call('dictation.stop',{id}).catch(error=>{setDictationFinishing(false);failure(error);onStatus('Could not finish dictation. Try Stop again or discard it.');});}
      return;
    }
    discard.current=discardRecording;const current=recorder.current;if(current&&current.state!=='inactive')current.stop();else{stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setCameraStream(null);setRecording(null);busyChanged(false);}
  }
  const label=(seconds:number)=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  return <div className="composer-tools" aria-label={contextOnly?'Audio and video context options':'Memory input options'}>
    <div className="media-actions">
      <input ref={input} className="visually-hidden-file" type="file" accept={contextOnly?'audio/*,video/*':'image/*,audio/*,video/*,.txt,.md'} multiple={!contextOnly} disabled={disabled||saving||!!recording||!!cameraStream||starting} onChange={event=>void chooseFiles(event.target.files)}/>
      {recording?<><span className="recording-indicator" role="status">{recording==='dictation'?(dictationFinishing?'Finishing dictation':'Dictating text'):recording==='audio'?'Recording audio':'Recording video'} · {label(elapsed)}</span><button className="primary media-action-icon" type="button" aria-label={recording==='dictation'?'Finish dictation':'Stop and save recording'} title={recording==='dictation'?'Finish dictation':'Stop and save recording'} disabled={dictationFinishing} onClick={()=>stopCapture(false)}><Icon name="stop"/></button><button className="media-action-icon" type="button" aria-label="Discard recording" title="Discard recording" disabled={dictationFinishing} onClick={()=>stopCapture(true)}><Icon name="x"/></button></>:cameraStream?<span className="recording-indicator" role="status">{previewError?`Camera preview failed: ${previewError}`:previewReady?'Camera preview is live. Recording has not started.':'Starting camera preview…'}</span>:<>
        {!contextOnly&&<button className="media-action-icon" type="button" aria-label="Dictate text" title="Dictate text" disabled={disabled||saving||starting} onClick={()=>void startCapture('dictation')}><Icon name="mic"/></button>}
        <button className="media-action-icon" type="button" aria-label="Record audio" title="Record audio" disabled={disabled||saving||starting} onClick={()=>void startCapture('audio')}><Icon name="waveform"/></button>
        <button className="media-action-icon" type="button" aria-label="Record video" title="Record video" disabled={disabled||saving||starting} onClick={()=>void startCapture('video')}><Icon name="video"/></button>
        <button className="media-action-icon" type="button" aria-label="Add an attachment" title="Add an attachment" disabled={disabled||saving||starting} onClick={()=>input.current?.click()}><Icon name="paperclip"/></button>
      </>}
      {saving&&<button className="media-action-icon" type="button" aria-label="Cancel processing" title="Cancel processing" onClick={()=>uploadController.current?.abort()}><Icon name="x"/></button>}
    </div>
    {cameraStream&&<video ref={previewRef} className="capture-preview" muted autoPlay playsInline/>}
    {cameraStream&&!recording&&<div className="video-capture-actions">
      <button className="primary" type="button" disabled={disabled||saving||starting||!previewReady} onClick={()=>void startVideoRecording()}><Icon name="video" size={18}/>{previewReady?'Start video':'Waiting for preview…'}</button>
      <button type="button" disabled={starting} onClick={cancelVideoPreview}>Cancel</button>
    </div>}
  </div>;
}
