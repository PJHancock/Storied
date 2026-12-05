import type {MediaAsset} from '../../../../../packages/contracts/bridge.ts';
import {visualResourceSummary} from './mediaSummary.ts';

export function generatedMemoryTitle(body:string){
  const ignored=new Set(['a','about','after','again','all','also','am','amazing','an','and','are','around','as','at','attended','be','because','been','before','being','best','but','by','can','could','day','did','do','does','doing','drove','during','each','enjoyed','for','from','fun','get','getting','got','good','great','had','has','have','he','her','here','him','his','how','i','if','in','into','is','it','its','just','look','looked','me','met','my','new','nice','of','on','one','or','our','out','over','play','played','really','rode','saw','see','seeing','she','so','some','spent','that','the','their','them','there','they','this','through','time','to','took','today','too','together','traveled','travelled','up','us','very','visited','was','watched','we','went','were','what','when','where','which','while','who','with','would','yesterday','you','your']);
  const tokens=[...body.matchAll(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)].map((match,index)=>({
    word:match[0],
    index,
    lower:match[0].toLocaleLowerCase(),
    proper:/\p{Lu}/u.test(match[0])&&index>0,
  }));
  const conversationalFiller=new Set(['actually','anyway','basically','believe','came','come','going','gonna','happened','hear','heard','honestly','just','kinda','kind','know','like','lot','maybe','mean','moment','much','okay','ok','perhaps','probably','remember','remembered','said','say','saying','seem','something','sort','stuff','talk','talked','talking','tell','telling','thing','things','think','thought','tried','trying','uh','um','well','yeah','yep','yes']);
  const candidates=tokens.filter(token=>token.word.length>1&&!ignored.has(token.lower)&&!conversationalFiller.has(token.lower));
  const frequencies=new Map<string,number>();
  for(const token of candidates)frequencies.set(token.lower,(frequencies.get(token.lower)??0)+1);
  const ranked=[...new Map(candidates.map(token=>[token.lower,token])).values()].sort((a,b)=>{
    const score=(token:typeof a)=>(frequencies.get(token.lower)??0)*3+(token.proper?4:0)+Math.max(0,3-token.index/30);
    return score(b)-score(a)||a.index-b.index;
  }).slice(0,4).sort((a,b)=>a.index-b.index);
  const words=ranked.map(token=>token.word.charAt(0).toLocaleUpperCase()+token.word.slice(1));
  if(words.length===1)words.push('Memory');
  if(words.length===0)return 'Saved Memory';
  return words.join(' ');
}

export function generatedMediaTitle(asset:MediaAsset){
  const visual=asset.analysisText?visualResourceSummary(asset.analysisText):'';
  const phrase=(source:string|undefined,limit:number)=>{
    const lines=(source??'').split(/\r?\n/).filter(line=>!/^\s*Review suggested:/i.test(line));
    const line=lines.join(' ').replace(/(?:Visual clues|Text seen|Recognized speech):\s*/gi,'').replace(/\s+/g,' ').trim();
    const sentence=line.match(/^.{1,220}?[.!?](?=\s|$)/)?.[0]??line;
    const words=sentence.match(/\S+/g)??[];
    const title=words.slice(0,limit).join(' ').replace(/[.!?]+$/,'');
    return title?`${title}${words.length>limit?'…':''}`:'';
  };
  let generated='';
  if(asset.kind==='audio'||asset.kind==='video'){
    // Use topics across the full transcript and any context attached to the file.
    const account=[asset.transcript,asset.contextText].filter(text=>text?.trim()).join(' ');
    generated=account?generatedMemoryTitle(account):'';
  }else{
    generated=phrase(visual||asset.transcript,7);
  }
  if(generated&&generated!=='Saved Memory'){return generated.length>80?`${generated.slice(0,79).trimEnd()}…`:generated;}
  return asset.kind==='photo'?'Photo memory':asset.kind==='video'?'Video memory':'Audio memory';
}
