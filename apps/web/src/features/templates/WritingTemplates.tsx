import {useState} from 'react';
import {call} from '../../bridge';
import type {GeneratedWritingPromptTemplate} from '../../../../../packages/contracts/bridge';

export function WritingPromptGenerator({disabled,onInsert}:{disabled:boolean;onInsert:(content:string)=>void}){
  const [expanded,setExpanded]=useState(false);
  const [choosingTheme,setChoosingTheme]=useState(false);
  const [theme,setTheme]=useState('');
  const [generated,setGenerated]=useState<GeneratedWritingPromptTemplate|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  async function generate(context:string){
    if(disabled||busy)return;
    setBusy(true);setError('');setGenerated(null);
    try{setGenerated(await call('writing.generatePromptTemplate',{context:context.trim()}));}
    catch(failure){setError(failure instanceof Error?failure.message:'Could not generate a prompt. Try again.');}
    finally{setBusy(false);}
  }

  return <section className={`writing-template-tools ai-writing-generator${expanded?' is-expanded':''}`} aria-labelledby="ai-writing-generator-title">
    <button className="writing-inspiration-toggle" type="button" aria-expanded={expanded} aria-controls="writing-inspiration-panel" disabled={disabled||busy} onClick={()=>setExpanded(value=>!value)}>
      <span><strong id="ai-writing-generator-title">Give me a prompt</strong></span><span aria-hidden="true">{expanded?'−':'+'}</span>
    </button>
    <div id="writing-inspiration-panel" className="writing-inspiration-panel" hidden={!expanded}>
      <p className="writing-inspiration-question">Would you like a surprise prompt or one based on a theme?</p>
      <div className="writing-inspiration-actions">
        <button type="button" className={!choosingTheme?'primary':''} disabled={disabled||busy} onClick={()=>{setChoosingTheme(false);void generate('');}}>Surprise me</button>
        <button type="button" className={choosingTheme?'primary':''} disabled={disabled||busy} onClick={()=>{setChoosingTheme(true);setError('');setGenerated(null);}}>Choose a theme</button>
      </div>
      {choosingTheme&&<div className="writing-theme-choice">
        <label htmlFor="writing-inspiration-context">What would you like the prompt to be about?<input id="writing-inspiration-context" value={theme} maxLength={500} disabled={disabled||busy}
          onChange={event=>{setTheme(event.currentTarget.value);setGenerated(null);}} placeholder="A person, place, or moment"/></label>
        <button type="button" disabled={disabled||busy||!theme.trim()} onClick={()=>void generate(theme)}>{busy?'Thinking…':'Suggest a prompt'}</button>
      </div>}
      {busy&&!choosingTheme&&<p className="writing-prompt-progress" role="status">Finding a prompt…</p>}
      {error&&<p role="alert" className="context-error">{error}</p>}
      {generated&&<article className="generated-writing-idea" aria-live="polite">
        <small>Theme · {generated.title}</small>
        <p>{generated.prompt}</p>
        <button type="button" disabled={disabled} onClick={()=>onInsert(generated.prompt)}>Insert prompt</button>
      </article>}
      <small>Generated on this device when available. Otherwise, your configured OpenAI provider may be used.</small>
    </div>
  </section>;
}
