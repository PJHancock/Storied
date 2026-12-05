import React, {useEffect, useMemo, useRef, useState} from 'react';
import {call, isNative} from './bridge';
import {Icon, type IconName} from './shared/ui/Icons.tsx';
import MediaComposer from './features/memories/MediaComposer.tsx';
import MediaAttachment from './features/memories/MediaAttachment.tsx';
import {numberedMediaLabels} from './features/memories/mediaLabels.ts';
import VisualDetails from './features/memories/VisualDetails.tsx';
import SwipeGallery from './shared/ui/SwipeGallery.tsx';
import MemoryInterview from './features/memories/MemoryInterview.tsx';
import WorkshopSettings from './features/settings/WorkshopSettings.tsx';
import {useSummaries} from './features/summary/useSummaries.ts';
import SummaryProgress from './features/summary/SummaryProgress.tsx';
import SummarySources from './features/summary/SummarySources.tsx';
import type {SpreadPhoto} from './features/week/photoSpread.ts';
import EditablePageText from './shared/ui/EditablePageText.tsx';
import MonthlySynopsis from './features/calendar/MonthlySynopsis.tsx';
import CalendarView from './features/calendar/CalendarView';
import {insertDictation,recordingAccounts,transcribeRecording} from './features/memories/speech.ts';
import {analyzeVisualMemory} from './features/memories/visuals.ts';
import {readWeatherLocation,saveWeatherLocation,weatherDescription,weatherForDay,type DayWeather,type WeatherLocation} from './weather';
import WeatherLocationPicker from './features/settings/WeatherLocationPicker.tsx';
import {localDay, dateFor, weekDays, weekLabel, moveWeek, originalMemoryStreak, daySummary, weeklySummary, formatEventTime, photoContextClues} from './journal';
import type {CalendarEvent,Capabilities, Day, DayPhoto, DaySummaryOverride, Entry, InterviewSource, MediaAsset, OpenAIConnectionStatus, ResourceStatus, SemanticHit, SummaryContext, SummarySource, WeeklySummaryOverride} from '../../../packages/contracts/bridge';
import MemoryEntry from './features/memories/MemoryEntry';
import MediaSearchPreview from './features/search/MediaSearchPreview';
import VoiceSearchField from './features/search/VoiceSearchField';
import WeeklyMemories from './features/week/WeeklyMemories';
import {WritingPromptGenerator} from './features/templates/WritingTemplates';
import {readPalette,savePalette,type Palette} from './palettes';
import {generatedMemoryTitle} from './features/memories/memoryTitles.ts';
function format(day: string) { return dateFor(day).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}); }
type SearchRange='all'|'week'|'month'|'year'|'custom';
function searchDateBounds(range:SearchRange,from:string,to:string,today:string):{fromDay?:string;toDay?:string}{
  if(range==='week')return {fromDay:weekDays(today)[0],toDay:today};
  if(range==='month')return {fromDay:`${today.slice(0,7)}-01`,toDay:today};
  if(range==='year')return {fromDay:`${today.slice(0,4)}-01-01`,toDay:today};
  if(range==='custom')return {fromDay:from||undefined,toDay:to||undefined};
  return {};
}
function adjacentDay(day: string, offset: -1|1) { const date=dateFor(day); date.setDate(date.getDate()+offset); return localDay(date); }
type DrawerKind = 'review';
export default function App(){
  const [palette,setPalette]=useState<Palette>(readPalette);
  const [pendingSource,setPendingSource]=useState<SummarySource|null>(null);
  const [textContextTarget,setTextContextTarget]=useState<string|null>(null);
  const [interviewSource,setInterviewSource]=useState<InterviewSource|null>(null),[editingInterviewContext,setEditingInterviewContext]=useState(false);
  const dayReturnPage=useRef<'week'|'calendar'>('week');
  const addReturnPage=useRef<'week'|'calendar'|'day'|'find'>('week');
  const [page,setPage]=useState<'week'|'calendar'|'day'|'add'|'find'|'settings'>('week'),[drawer,setDrawer]=useState<DrawerKind|null>(null);
  const [reviewPeriod,setReviewPeriod]=useState<'all'|'month'|'year'>('all'),[reviewMonth,setReviewMonth]=useState(()=>localDay().slice(0,7)),[reviewYear,setReviewYear]=useState(()=>localDay().slice(0,4));
  const [day,setDay]=useState(localDay()),[anchor,setAnchor]=useState(localDay()),[days,setDays]=useState<Day[]>([]),[entries,setEntries]=useState<Entry[]>([]),[text,setText]=useState(''),[query,setQuery]=useState(''),[semanticHits,setSemanticHits]=useState<SemanticHit[]>([]),[searchScope,setSearchScope]=useState<'all'|'visual'|'other'>('all'),[searchRange,setSearchRange]=useState<SearchRange>('all'),[searchFrom,setSearchFrom]=useState(''),[searchTo,setSearchTo]=useState(''),[searchExpanded,setSearchExpanded]=useState(false),[semanticProviderNotice,setSemanticProviderNotice]=useState(''),[caps,setCaps]=useState<Capabilities>(),[error,setError]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
  const [mediaIndexing,setMediaIndexing]=useState(false),[mediaIndexMessage,setMediaIndexMessage]=useState('');
  const [previews,setPreviews]=useState<Record<string,Entry[]>>({}),[revision,setRevision]=useState(0),[weekLoading,setWeekLoading]=useState(true);
  const [resourceStatus,setResourceStatus]=useState<ResourceStatus>(),[dayPhotos,setDayPhotos]=useState<DayPhoto[]>([]),[dayPhotoCount,setDayPhotoCount]=useState(0),[dayEvents,setDayEvents]=useState<CalendarEvent[]>([]),[weatherHidden,setWeatherHidden]=useState(false),[photoOrder,setPhotoOrder]=useState<string[]>([]),[selectedConnectedPhoto,setSelectedConnectedPhoto]=useState<string|null>(null);
  const [selectedUploadedPhoto,setSelectedUploadedPhoto]=useState<string|null>(null);
  const [layoutPreview,setLayoutPreview]=useState(false);
  const [pageEditing,setPageEditing]=useState(false),[pageText,setPageText]=useState<{weekOf:string;revision:number;fields:Record<string,string>}>({weekOf:'',revision:0,fields:{}});
  const pageSwipeStart=useRef<{x:number;y:number;page:'week'|'day'}|null>(null);
  useEffect(()=>{const selected=page==='day'?dayReturnPage.current:page==='add'?(addReturnPage.current==='day'?dayReturnPage.current:addReturnPage.current):page;const backdrop=getComputedStyle(document.querySelector('.app')!).backgroundColor.match(/[\d.]+/g)?.slice(0,3).map(Number);window.webkit?.messageHandlers?.phoneNavigation?.postMessage({selected:drawer??selected,blocked:busy||pageEditing||Boolean(drawer),background:backdrop});},[page,drawer,busy,pageEditing,palette]);
  useEffect(()=>{
    if(!document.documentElement.classList.contains('ios-native-navigation'))return;
    const editableSelector='input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"]):not([type="range"]):not([type="color"]),textarea,[contenteditable="true"],[contenteditable="plaintext-only"],[role="textbox"]';
    const focusEditable=(target:EventTarget|null)=>{
      if(!(target instanceof Element))return;
      const editable=target.closest<HTMLElement>(editableSelector)
        ??target.closest('label')?.querySelector<HTMLElement>(editableSelector);
      if(!editable||editable.matches(':disabled,[readonly],[aria-disabled="true"]'))return;
      if(document.activeElement!==editable)editable.focus();
    };
    const onTouchStart=(event:TouchEvent)=>{if(event.touches.length===1)focusEditable(event.target);};
    const onPointerDown=(event:PointerEvent)=>focusEditable(event.target);
    const onClick=(event:MouseEvent)=>focusEditable(event.target);
    document.addEventListener('touchstart',onTouchStart,{capture:true,passive:true});
    document.addEventListener('pointerdown',onPointerDown,true);
    document.addEventListener('click',onClick,true);
    return()=>{
      document.removeEventListener('touchstart',onTouchStart,true);
      document.removeEventListener('pointerdown',onPointerDown,true);
      document.removeEventListener('click',onClick,true);
    };
  },[]);
  useEffect(()=>{if(!isNative())return;let active=true;void call('weather.location.get',{}).then(location=>{if(active&&location)setWeatherLocation(location);}).catch(failure);return()=>{active=false;};},[]);
  const [resourceSyncing,setResourceSyncing]=useState(false),[,setResourceSyncMessage]=useState('');
  const [openAIStatus,setOpenAIStatus]=useState<OpenAIConnectionStatus>(),[openAIKey,setOpenAIKey]=useState(''),[openAIKeyEditor,setOpenAIKeyEditor]=useState(false),[openAIMessage,setOpenAIMessage]=useState(''),[openAIStatusLoaded,setOpenAIStatusLoaded]=useState(false);
  const [summaryRetry,setSummaryRetry]=useState(0);
  const [contextLoadedFor,setContextLoadedFor]=useState('');
  const [weekContext,setWeekContext]=useState<Record<string,{photos:number;photoIDs:string[];photoLibraryCount:number;photoClues:string[];photoNotes:{id:string;text:string;createdAt:string;kind:'photo'|'video';contextTitle?:string}[];eventNotes:{id:string;title:string;start:string;text:string;contextTitle?:string}[];plans:string[];weather?:string;weatherData?:DayWeather;weatherHidden?:boolean;thumbnail?:string;visuals?:SpreadPhoto[];photoOrder?:string[];assets?:MediaAsset[]}>>({});
  const [weatherLocation,setWeatherLocation]=useState(readWeatherLocation),[dayWeather,setDayWeather]=useState<DayWeather>(),[weatherLoading,setWeatherLoading]=useState(false),[weatherMessage,setWeatherMessage]=useState('');
  const [dayWeatherLocation,setDayWeatherLocation]=useState<WeatherLocation>(),[dayWeatherLocationOverride,setDayWeatherLocationOverride]=useState(false);
  const [weeklyOverride,setWeeklyOverride]=useState<WeeklySummaryOverride|null>(null),[weeklyOverrideWeek,setWeeklyOverrideWeek]=useState('');
  const [weeklySummaryEditing,setWeeklySummaryEditing]=useState(false),[weeklyTitleDraft,setWeeklyTitleDraft]=useState(''),[weeklyDetailDraft,setWeeklyDetailDraft]=useState(''),[weeklySummaryMessage,setWeeklySummaryMessage]=useState('');
  const [mediaAssets,setMediaAssets]=useState<MediaAsset[]>([]);
  const [speechErrors,setSpeechErrors]=useState<Record<string,string>>({});
  const [onThisDay,setOnThisDay]=useState<Array<{day:string;count:number;title:string;detail:string}>>([]);
  const [hiddenAnniversaryDays,setHiddenAnniversaryDays]=useState<string[]>([]),[anniversaryHiddenLoaded,setAnniversaryHiddenLoaded]=useState(false);
  const [summaryOverride,setSummaryOverride]=useState<DaySummaryOverride|null>(null);
  const [daySummaryEditing,setDaySummaryEditing]=useState(false),[daySummaryTitleDraft,setDaySummaryTitleDraft]=useState(''),[daySummaryDetailDraft,setDaySummaryDetailDraft]=useState('');
  const pendingID=useRef(crypto.randomUUID()), generation=useRef(0), debounce=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),drawerPanel=useRef<HTMLElement|null>(null),drawerTrigger=useRef<HTMLElement|null>(null),selectedDayForSync=useRef(day),draftTextarea=useRef<HTMLTextAreaElement|null>(null),draftSelection=useRef({start:0,end:0}),dictationBase=useRef<{text:string;start:number;end:number}|null>(null);
  selectedDayForSync.current=day;
  const failure=(e:unknown)=>setError(e instanceof Error?e.message:String(e));
  function rememberDraftSelection(area:HTMLTextAreaElement){draftSelection.current={start:area.selectionStart,end:area.selectionEnd};}
  function updateDraftText(value:string){setText(value);draftSelection.current={start:value.length,end:value.length};}
  function appendPrompt(content:string){const existing=text.trimEnd();const next=existing?`${existing}\n\n${content}`:content;updateDraftText(next);setStatus('Prompt added to the unsaved memory.');requestAnimationFrame(()=>{const area=draftTextarea.current;if(area){area.focus();area.setSelectionRange(next.length,next.length);}});}
  function beginDictation(){const area=draftTextarea.current;const range=area&&document.activeElement===area?{start:area.selectionStart,end:area.selectionEnd}:draftSelection.current;dictationBase.current={text,start:range.start,end:range.end};}
  function receiveDictationText(spoken:string,final:boolean,completed=false){const base=dictationBase.current;if(!base)return;try{const inserted=insertDictation(base.text,spoken,base.start,base.end);setText(inserted.text);if(final){draftSelection.current={start:inserted.caret,end:inserted.caret};dictationBase.current=null;if(completed&&inserted.text.trim()){void save(inserted.text,true);return;}requestAnimationFrame(()=>{const area=draftTextarea.current;if(area){area.focus();area.setSelectionRange(inserted.caret,inserted.caret);}});}}catch(error){failure(error);}}
  function cancelDictation(){const base=dictationBase.current;if(base){setText(base.text);draftSelection.current={start:base.start,end:base.end};requestAnimationFrame(()=>{const area=draftTextarea.current;if(area){area.focus();area.setSelectionRange(base.start,base.end);}});}dictationBase.current=null;}
  function draftTextChange(event:React.ChangeEvent<HTMLTextAreaElement>){setText(event.currentTarget.value);rememberDraftSelection(event.currentTarget);}
  const dictationProps={onDictationBegin:beginDictation,onDictationText:receiveDictationText,onDictationCancel:cancelDictation};
  const today=localDay(), week=weekDays(anchor), weekKey=week[0], currentWeek=weekKey===weekDays(today)[0];
  const streak=useMemo(()=>originalMemoryStreak(days,today),[days,today]);
  const periodDays=useMemo(()=>days.filter(item=>reviewPeriod==='month'?Boolean(reviewMonth)&&item.day.startsWith(reviewMonth):reviewPeriod==='year'?Boolean(reviewYear)&&item.day.startsWith(reviewYear+'-'):true),[days,reviewPeriod,reviewMonth,reviewYear]);
  const periodMemories=periodDays.reduce((total,item)=>total+item.count,0);
  const contextLoadKey=JSON.stringify([weekKey,revision,resourceStatus,weatherLocation,today]);
  useEffect(()=>{let active=true;setPageEditing(false);setLayoutPreview(false);if(isNative())void call('journal.pageText.get',{weekOf:weekKey}).then(value=>{if(active)setPageText({...value,weekOf:weekKey});}).catch(failure);return()=>{active=false;};},[weekKey]);
  const pageFields=pageText.weekOf===weekKey?pageText.fields:{};
  function editText(key:string,fallback:string,label:string,multiline=false){return <EditablePageText value={pageFields[key]??fallback} editing={false} label={label} multiline={multiline} onFocus={()=>{}} onChange={()=>{}}/>;}
  async function refresh(){const list=await call('journal.listDays',{});setDays(list);setEntries(await call('journal.getDay',{day}));setMediaAssets(await call('media.list',{day}));if(isNative()){const connected=await call('resources.day',{day,previewLimit:12});setDayPhotos(connected.photos);setDayPhotoCount(connected.photoCount);setDayEvents(connected.events);setWeatherHidden(connected.weatherHidden);setPhotoOrder(connected.photoOrder);}setRevision(n=>n+1);}
  function openInterview(source:InterviewSource,editExisting=false){if(!isNative())return;setEditingInterviewContext(editExisting);setInterviewSource(source);}
  useEffect(()=>{void call('system.capabilities',{}).then(setCaps).catch(failure);void call('resources.status',{}).then(setResourceStatus).catch(failure);void refresh().catch(failure);},[]);
  useEffect(()=>{if(!isNative()){setOpenAIStatusLoaded(true);return;}void call('openai.status',{}).then(setOpenAIStatus).catch(()=>setOpenAIMessage('OpenAI settings are unavailable. Reopen the app and try again.')).finally(()=>setOpenAIStatusLoaded(true));},[]);
  useEffect(()=>{if(!isNative()){setAnniversaryHiddenLoaded(true);return;}let active=true;void call('journal.hiddenAnniversaryDays',{}).then(value=>{if(active)setHiddenAnniversaryDays(value);}).catch(failure).finally(()=>{if(active)setAnniversaryHiddenLoaded(true);});return()=>{active=false;};},[]);
  useEffect(()=>{let active=true;setDayPhotos([]);setDayPhotoCount(0);setDayEvents([]);setWeatherHidden(false);setPhotoOrder([]);setSelectedConnectedPhoto(null);void call('resources.day',{day,previewLimit:12}).then(result=>{if(active){setDayPhotos(result.photos);setDayPhotoCount(result.photoCount);setDayEvents(result.events);setWeatherHidden(result.weatherHidden);setPhotoOrder(result.photoOrder);}}).catch(failure);return()=>{active=false;};},[day,resourceStatus]);
  useEffect(()=>{let active=true;setDayWeatherLocation(undefined);void (async()=>{try{const override=isNative()?await call('journal.getDayWeatherLocation',{day}):null;if(active){setDayWeatherLocation(override??weatherLocation);setDayWeatherLocationOverride(override!==null);}}catch{if(active){setDayWeatherLocation(weatherLocation);setDayWeatherLocationOverride(false);}}})();return()=>{active=false;};},[day,weatherLocation]);
  useEffect(()=>{if(page!=='day'||!dayWeatherLocation)return;let active=true;setWeatherLoading(true);setDayWeather(undefined);setWeatherMessage('');void weatherForDay(dayWeatherLocation,day).then(value=>{if(active)setDayWeather(value);}).catch(error=>{if(active){setDayWeather(undefined);setWeatherMessage(error instanceof Error?error.message:'Weather is temporarily unavailable.');}}).finally(()=>{if(active)setWeatherLoading(false);});return()=>{active=false;};},[page,day,dayWeatherLocation]);
  useEffect(()=>{let active=true;setMediaAssets([]);void call('media.list',{day}).then(items=>{if(active)setMediaAssets(items);}).catch(failure);return()=>{active=false;};},[day]);
  useEffect(()=>{let active=true;setWeekLoading(true);void Promise.all(week.map(date=>call('journal.getDay',{day:date}).then(items=>[date,items] as const))).then(result=>{if(active)setPreviews(Object.fromEntries(result));}).catch(failure).finally(()=>{if(active)setWeekLoading(false);});return()=>{active=false;};},[weekKey,revision]);
  const invalidSearchRange=searchRange==='custom'&&Boolean(searchFrom&&searchTo&&searchFrom>searchTo);
  useEffect(()=>{if(page!=='find'||!query.trim()||invalidSearchRange){setSemanticHits([]);setSemanticProviderNotice('');return;}let active=true;const {fromDay,toDay}=searchDateBounds(searchRange,searchFrom,searchTo,today);const params={query,scope:searchScope,...(fromDay?{fromDay}:{}),...(toDay?{toDay}:{})};const timer=setTimeout(()=>{void call('search.query',params).then(result=>{if(active){setSemanticHits(result.hits);setSemanticProviderNotice(result.providerNotice??'');}}).catch(failure);},650);return()=>{active=false;clearTimeout(timer);};},[page,query,searchScope,searchRange,searchFrom,searchTo,invalidSearchRange,today,revision,openAIStatus?.configured]);
  useEffect(()=>{
    if(page!=='find'||!isNative())return;
    let active=true;
    const controller=new AbortController();
    setMediaIndexing(true);
    setMediaIndexMessage('Checking saved media for missing search details…');
    void (async()=>{
      try{
        const assets=await call('media.listAll',{});
        const pending=assets.filter(asset=>(['photo','video'].includes(asset.kind)&&!asset.analysisText?.trim())||(['audio','video'].includes(asset.kind)&&!asset.transcript?.trim()));
        if(!pending.length){setMediaIndexMessage('');return;}
        for(const original of pending){
          if(!active)return;
          let asset=original;
          try{
            if(['photo','video'].includes(asset.kind)&&!asset.analysisText?.trim()){
              const result=await analyzeVisualMemory(asset,message=>{if(active)setMediaIndexMessage(message);},controller.signal);
              if(result.asset)asset=result.asset;
            }
            if(['audio','video'].includes(asset.kind)&&!asset.transcript?.trim()){
              const result=await transcribeRecording(asset,'summary',message=>{if(active)setMediaIndexMessage(message);},controller.signal);
              if(result.asset)asset=result.asset;
            }
            if(active)setRevision(value=>value+1);
          }catch(error){
            if(!active)return;
            if(error instanceof DOMException&&error.name==='AbortError')return;
            setMediaIndexMessage(`Some media could not be indexed yet: ${error instanceof Error?error.message:'processing failed'}. Open that memory to retry.`);
          }
        }
        if(active)setMediaIndexMessage('');
      }catch(error){if(active)setMediaIndexMessage(error instanceof Error?error.message:'Could not check saved media for search details.');}
      finally{if(active)setMediaIndexing(false);}
    })();
    return()=>{active=false;controller.abort();};
  },[page]);
  useEffect(()=>{
    if(drawer!=='review')return;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    requestAnimationFrame(()=>drawerPanel.current?.focus());
    function onKeyDown(event:KeyboardEvent){
      if(event.key==='Escape'){event.preventDefault();setDrawer(null);return;}
      if(event.key!=='Tab'||!drawerPanel.current)return;
      const items=drawerPanel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])');
      if(!items.length){event.preventDefault();drawerPanel.current.focus();return;}
      const first=items[0],last=items[items.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
    document.addEventListener('keydown',onKeyDown);
    return()=>{document.removeEventListener('keydown',onKeyDown);document.body.style.overflow=previousOverflow;const trigger=drawerTrigger.current;if(trigger?.isConnected)trigger.focus();};
  },[drawer]);
  useEffect(()=>{let active=true;if(!anniversaryHiddenLoaded){setOnThisDay([]);return()=>{active=false;};}const matches=days.filter(item=>!hiddenAnniversaryDays.includes(item.day)&&item.day<today&&week.some(date=>date<=today&&date.slice(5)===item.day.slice(5)&&item.day.slice(0,4)<date.slice(0,4))).sort((a,b)=>b.day.localeCompare(a.day)).slice(0,4);void Promise.all(matches.map(async item=>{const items=await call('journal.getDay',{day:item.day});const summary=daySummary(items,0,{day:item.day});return {day:item.day,count:item.count,title:summary?.title??'A day you kept',detail:summary?.detail??`${item.count} saved ${item.count===1?'memory':'memories'} from this day.`};})).then(result=>{if(active)setOnThisDay(result);}).catch(failure);return()=>{active=false;};},[weekKey,days,revision,hiddenAnniversaryDays,anniversaryHiddenLoaded]);
  useEffect(()=>{let active=true;setWeeklyOverride(null);setWeeklyOverrideWeek('');setWeeklySummaryEditing(false);setWeeklySummaryMessage('');if(!isNative()){setWeeklyOverrideWeek(weekKey);return()=>{active=false;};}void call('journal.getWeeklySummaryOverride',{weekOf:weekKey}).then(value=>{if(active){setWeeklyOverride(value);setWeeklyOverrideWeek(weekKey);}}).catch(failure);return()=>{active=false;};},[weekKey]);
  useEffect(() => {
    let active = true;
    let connectedDayTail = Promise.resolve();
    const loadConnectedDay = (date:string) => {
      const request = connectedDayTail.then(() => active ? call('resources.day', {day: date, previewLimit: 12}) : null);
      connectedDayTail = request.then(() => undefined, () => undefined);
      return request;
    };
    void Promise.all(week.map(async date => {
      if (date > today) {
        const weatherData = await Promise.race([
          weatherForDay(weatherLocation, date).catch(() => undefined),
          new Promise<undefined>(resolve => setTimeout(() => resolve(undefined), 6000)),
        ]);
        return {
          date,
          candidates: [] as SpreadPhoto[],
          context: {photos: 0, photoIDs: [], photoLibraryCount: 0, photoClues: [], photoNotes:[], eventNotes:[], plans: [], assets: [], visuals: [], weatherData, weatherHidden:false},
        };
      }
      const [result, assets, override] = await Promise.all([
        loadConnectedDay(date),
        call('media.list', {day: date}),
        isNative() ? call('journal.getDayWeatherLocation', {day: date}) : Promise.resolve(null),
      ]);
      if (!result) return null;
      const weatherData = result.weatherHidden ? undefined : await Promise.race([
        weatherForDay(override ?? weatherLocation, date).catch(() => undefined),
        new Promise<undefined>(resolve => setTimeout(() => resolve(undefined), 6000)),
      ]);
      const weather = weatherData
        ? `${weatherData.location}: ${weatherDescription(weatherData.code)}, ${weatherData.minimum ?? 'unknown'}–${weatherData.maximum ?? 'unknown'}°F; ${weatherData.precipitation ?? 'unknown'} mm precipitation`
        : undefined;
      const candidates: SpreadPhoto[] = [
        ...result.photos.map(photo => ({
          id: photo.id, day: date, thumbnail: photo.thumbnail, createdAt: photo.createdAt,
          kind: photo.kind ?? 'photo', source: 'photos' as const,
          favorite: photo.favorite, analysisText: photo.analysisText,
        })),
        ...assets.filter(asset => (asset.kind === 'photo' || asset.kind === 'video') && asset.hasPreview).map(asset => ({
          id: asset.id, assetID: asset.id, day: date, createdAt: asset.createdAt,
          kind: asset.kind as 'photo'|'video', source: 'upload' as const,
        })),
      ];
      return {
        date,
        candidates,
        context: {
          photos: result.photoCount,
          photoIDs: result.photos.slice(0, 12).map(photo => photo.id),
          photoLibraryCount: result.photoCount,
          photoClues: photoContextClues(result.photos.slice(0, 12)),
          photoNotes: result.photos.flatMap(photo=>photo.contextText?.trim()?[{id:photo.id,text:photo.contextText.trim(),createdAt:photo.createdAt,kind:photo.kind??'photo',contextTitle:photo.contextTitle}]:[]),
          eventNotes: result.events.flatMap(event=>event.contextText?.trim()?[{id:event.id,title:event.title,start:event.start,text:event.contextText.trim(),contextTitle:event.contextTitle}]:[]),
          weather: result.weatherHidden ? undefined : weather,
          weatherData,
          weatherHidden: result.weatherHidden,
          plans: result.events.length ? [...result.events.slice(0, 2999).map(event => event.id), `count:${result.events.length}`] : [],
          photoOrder: result.photoOrder,
          assets,
        },
      };
    })).then(async rows => {
      if (!active) return;
      const loadedRows = rows.filter((row): row is NonNullable<typeof row> => row !== null);
      const spread = Object.fromEntries(loadedRows.map(({date,candidates,context})=>{
        const ranks=new Map((context.photoOrder??[]).map((id,index)=>[id,index]));
        return [date,[...candidates].sort((a,b)=>(ranks.get(a.id)??Number.MAX_SAFE_INTEGER)-(ranks.get(b.id)??Number.MAX_SAFE_INTEGER)||a.createdAt.localeCompare(b.createdAt)).filter((photo,index,all)=>all.findIndex(item=>item.id===photo.id)===index).slice(0,5)];
      }));
      const uploadedIDs = [...new Set(Object.values(spread).flat().flatMap(photo => photo.assetID ? [photo.assetID] : []))];
      const loadedPreviews = await Promise.all(uploadedIDs.map(async id => {
        try {
          const image = await call('media.preview', {id});
          return [id, `data:image/jpeg;base64,${image.base64}`] as const;
        } catch {
          return [id, ''] as const;
        }
      }));
      const previewsByAsset = Object.fromEntries(loadedPreviews);
      const next = Object.fromEntries(loadedRows.map(({date, context}) => {
        const visuals = (spread[date] ?? []).flatMap(photo => {
          const thumbnail = photo.thumbnail ?? (photo.assetID ? previewsByAsset[photo.assetID] : '');
          return thumbnail ? [{...photo, thumbnail}] : [];
        });
        return [date, {...context, visuals, thumbnail: visuals[0]?.thumbnail}];
      }));
      if (active) {
        setWeekContext(next);
        setContextLoadedFor(contextLoadKey);
      }
    }).catch(failure);
    return () => { active = false; };
  }, [weekKey, resourceStatus, revision, weatherLocation, today]);
  const syncLock=useRef(false),syncAction=useRef<()=>Promise<void>>(async()=>{});
  syncAction.current=syncConnectedData;
  useEffect(()=>{
    if(!isNative())return;
    let active=true,checking=false;
    const check=async()=>{
      if(checking||syncLock.current||pageEditing||document.visibilityState==='hidden')return;
      checking=true;
      try{const result=await call('resources.needsSync',{days:week.filter(date=>date<=today)});
        if(active&&result.needed)await syncAction.current();
      }catch{/* Keep cached results; manual sync exposes detailed errors. */}
      finally{checking=false;}
    };
    void check();const timer=setInterval(()=>void check(),60000);
    const resume=()=>void check();window.addEventListener('focus',resume);document.addEventListener('visibilitychange',resume);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',resume);document.removeEventListener('visibilitychange',resume);};
  },[weekKey,resourceStatus,today,pageEditing]);
  useEffect(()=>{const gen=++generation.current;setReady(false);setDaySummaryEditing(false);setSummaryOverride(null);void Promise.all([call('journal.getDay',{day}),call('draft.get',{day}),call('journal.getSummaryOverride',{day})]).then(([items,draft,override])=>{if(gen!==generation.current)return;setEntries(items);setText(draft.body);draftSelection.current={start:draft.body.length,end:draft.body.length};setSummaryOverride(override);setReady(true);setStatus(draft.body?'Unfinished draft restored.':'');}).catch(failure);return()=>{generation.current++;};},[day]);
  async function persistDraft(){if(isNative()&&ready){clearTimeout(debounce.current);await call('draft.save',{day,body:text});}}
  useEffect(()=>{if(!ready||!isNative())return;debounce.current=setTimeout(()=>{void call('draft.save',{day,body:text}).then(()=>setStatus(text?'Draft saved.':'')).catch(failure);},450);return()=>clearTimeout(debounce.current);},[text,day,ready]);
  async function navigate(next:typeof page, date?:string){if(pageEditing)return;setBusy(true);try{await persistDraft();if(next==='day'&&(page==='calendar'||page==='week'))dayReturnPage.current=page;if(date){setDay(date);if(next==='day')setAnchor(date);}setPage(next);setDrawer(null);setError('');}catch(e){failure(e);}finally{setBusy(false);}}
  function beginPageSwipe(event:React.TouchEvent<HTMLElement>){
    pageSwipeStart.current=null;
    if((page!=='day'&&page!=='week')||busy||pageEditing||drawer||event.touches.length!==1)return;
    const target=event.target;
    if(target instanceof Element&&target.closest('button,a,input,textarea,select,summary,video,audio,[contenteditable="true"],[role="slider"],.image-gallery'))return;
    const touch=event.touches[0];
    if(touch)pageSwipeStart.current={x:touch.clientX,y:touch.clientY,page};
  }
  function endPageSwipe(event:React.TouchEvent<HTMLElement>){
    const start=pageSwipeStart.current;pageSwipeStart.current=null;
    const touch=event.changedTouches[0];
    if(!start||!touch||start.page!==page||busy||pageEditing||drawer)return;
    const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
    if(Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.3)return;
    const direction=dx<0?1:-1;
    if(page==='day'){
      const next=adjacentDay(day,direction as -1|1);
      if(next<=today)void navigate('day',next);
    }else if(direction<0||!currentWeek){
      setAnchor(moveWeek(anchor,direction));
    }
  }
  async function changeAddDay(date:string){setBusy(true);try{await persistDraft();setReady(false);setDay(date);setAnchor(date);}catch(e){failure(e);}finally{setBusy(false);}}
  async function openDrawer(next:DrawerKind,trigger?:HTMLElement){if(pageEditing)return;drawerTrigger.current=trigger??null;setBusy(true);try{await persistDraft();if(next==='review')setDays(await call('journal.listDays',{}));setDrawer(next);setError('');}catch(e){failure(e);}finally{setBusy(false);}}
  async function addMemoryForDay(date:string){if(pageEditing)return;setBusy(true);try{await persistDraft();if(page!=='add')addReturnPage.current=page==='settings'?'week':page;if(date!==day){setReady(false);setDay(date);}setPage('add');setDrawer(null);setError('');}catch(e){failure(e);}finally{setBusy(false);}}
  async function closeAddPage(){if(page!=='add')return;await navigate(addReturnPage.current);}
  async function save(body=text,openAfterSave=false){const entryID=pendingID.current,savedDay=day;setBusy(true);clearTimeout(debounce.current);try{await call('journal.createEntry',{id:entryID,day:savedDay,body,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,allowsAI:true});pendingID.current=crypto.randomUUID();setText('');draftSelection.current={start:0,end:0};setSummaryOverride(null);setAnchor(savedDay);setStatus(openAfterSave?'Memory saved. Opening it…':'Memory saved. Updating its summary…');await refresh();if(openAfterSave){setPendingSource({id:entryID,day:savedDay,kind:'reported_text',text:body});if(addReturnPage.current==='week'||addReturnPage.current==='calendar')dayReturnPage.current=addReturnPage.current;setPage('day');setDrawer(null);}}catch(e){failure(e);}finally{setBusy(false);}}
  async function setDefaultWeatherLocation(location:WeatherLocation){const saved=isNative()?await call('weather.location.set',{location}):(saveWeatherLocation(location),location);setWeatherLocation(saved);}
  async function setDayWeatherLocationForDay(location:WeatherLocation){await call('journal.saveDayWeatherLocation',{day,location});setDayWeatherLocation(location);setDayWeatherLocationOverride(true);setDayWeather(undefined);setRevision(value=>value+1);setStatus(`Weather for ${day} will use ${location.name}.`);}
  async function resetDayWeatherLocation(){await call('journal.clearDayWeatherLocation',{day});setDayWeatherLocation(weatherLocation);setDayWeatherLocationOverride(false);setDayWeather(undefined);setRevision(value=>value+1);setStatus(`Weather for ${day} uses the default location, ${weatherLocation.name}.`);}
  async function setAnniversaryHidden(dayToUpdate:string,hidden:boolean){try{const updated=await call('journal.setAnniversaryHidden',{day:dayToUpdate,hidden});setHiddenAnniversaryDays(updated);setStatus(hidden?'Hidden from On this day.':'Restored to On this day.');}catch(error){failure(error);}}
  async function setResource(resource:'photos'|'calendar',enabled:boolean){setBusy(true);try{const updated=await call('resources.setEnabled',{resource,enabled});setResourceStatus(updated);if(enabled&&!updated[resource].enabled)setStatus(`${resource==='photos'?'Photos':'Calendar'} access was not granted. You can change access in System Settings.`);else setStatus(enabled?`${resource==='photos'?'Photos':'Calendar'} connected.`:`${resource==='photos'?'Photos':'Calendar'} disconnected.`);}catch(e){failure(e);}finally{setBusy(false);}}
  async function setPhotoLocationContext(enabled:boolean){setBusy(true);try{const updated=await call('resources.setPhotoLocationContext',{enabled});setResourceStatus(updated);setRevision(value=>value+1);setStatus(enabled?'Photo location context enabled.':'Photo location context turned off.');}catch(e){failure(e);}finally{setBusy(false);}}
  async function syncConnectedData(){
    if(syncLock.current||pageEditing)return;
    syncLock.current=true;
    const dates=week.filter(date=>date<=today);
    setResourceSyncing(true);setResourceSyncMessage('Starting week sync…');
    await call('summary.cancelAll',{}).catch(()=>undefined);
    let loaded=0,matched=0;const issues:string[]=[];
    try{
      for(let index=0;index<dates.length;index++){
        const date=dates[index];let offset=0;
        try{let more=true;while(more){
          setResourceSyncMessage('Syncing '+date+' · day '+(index+1)+' of '+dates.length+' · '+offset+' items checked…');
          const batch=await call('resources.syncBatch',{day:date,offset});
          more=batch.hasMore;offset=batch.nextOffset;
          if(!more){loaded+=batch.loadedCount;matched+=batch.photoCount;}
        }}catch(error){issues.push(date+': '+(error instanceof Error?error.message:'Photos/calendar unavailable'));}
        try{const override=isNative()?await call('journal.getDayWeatherLocation',{day:date}):null;const weather=await weatherForDay(override??weatherLocation,date,true);if(date===selectedDayForSync.current)setDayWeather(weather);}
        catch{issues.push(date+': weather unavailable');}
      }
      await refreshConnectedDay();
      const disconnected=[!resourceStatus?.photos.enabled?'Photos disconnected':'',!resourceStatus?.calendar.enabled?'Calendar disconnected':''].filter(Boolean);
      setResourceSyncMessage('Week refreshed. '+loaded+' of '+matched+' photo/video previews loaded. '+
        (matched>loaded?(matched-loaded)+' preview(s) could not be loaded. Confirm they appear in Photos on this device and iCloud Photos has finished updating, then sync again. ':'')+[...disconnected,...issues].join(' · '));
    }catch(error){setResourceSyncMessage(error instanceof Error?error.message:'Could not finish week sync.');}
    finally{setRevision(value=>value+1);syncLock.current=false;setResourceSyncing(false);}
  }
  async function refreshConnectedDay(){const result=await call('resources.day',{day:selectedDayForSync.current});setDayPhotos(result.photos);setDayPhotoCount(result.photoCount);setDayEvents(result.events);setWeatherHidden(result.weatherHidden);setPhotoOrder(result.photoOrder);}
  async function saveOpenAIKey(){const apiKey=openAIKey.trim();if(!apiKey)return;setBusy(true);setOpenAIMessage('Verifying the key with OpenAI…');try{const updated=await call('openai.configure',{apiKey});setOpenAIStatus(updated);setOpenAIKey('');setOpenAIKeyEditor(false);setOpenAIMessage('Key verified and saved in this device’s Keychain. No journal content was sent.')}catch(e){setOpenAIMessage(e instanceof Error?e.message:'Could not verify the OpenAI key.');}finally{setBusy(false);}}
  async function enableOpenAISummaries(enabled:boolean){setBusy(true);try{const updated=await call('openai.setEnabled',{enabled});setOpenAIStatus(updated);setOpenAIMessage(enabled?'OpenAI summaries enabled. Included journal evidence will be sent when a summary is generated.':'OpenAI summaries disabled.');setRevision(n=>n+1);}catch(e){setOpenAIMessage(e instanceof Error?e.message:'Could not update OpenAI settings.');}finally{setBusy(false);}}
  async function enableOpenAIVisual(enabled:boolean){setBusy(true);try{const updated=await call('openai.setVisualEnabled',{enabled});setOpenAIStatus(updated);setOpenAIMessage(enabled?'OpenAI visual understanding enabled. Resized uploaded photos or sampled video frames will be sent when you analyze them.':'OpenAI visual understanding disabled. New analysis uses Apple Intelligence and Vision when available.');}catch(e){setOpenAIMessage(e instanceof Error?e.message:'Could not update OpenAI visual settings.');}finally{setBusy(false);}}
  async function enableOpenAIConnectedPhotos(enabled:boolean){setBusy(true);try{const updated=await call('openai.setConnectedPhotosVisualEnabled',{enabled});setOpenAIStatus(updated);setOpenAIMessage(enabled?'OpenAI descriptions for connected Photos enabled. The visible week will be refreshed using small Photos previews.':'OpenAI descriptions for connected Photos disabled. The visible week will refresh using on-device analysis.');if(resourceStatus?.photos.enabled)await syncAction.current();}catch(e){setOpenAIMessage(e instanceof Error?e.message:'Could not update connected Photos AI settings.');}finally{setBusy(false);}}
  async function removeOpenAIKey(){setBusy(true);try{const updated=await call('openai.remove',{});setOpenAIStatus(updated);setOpenAIKey('');setOpenAIKeyEditor(false);setOpenAIMessage('OpenAI key removed from this device.');setRevision(n=>n+1);}catch(e){setOpenAIMessage(e instanceof Error?e.message:'Could not remove the OpenAI key.');}finally{setBusy(false);}}
  async function hideContextItem(source:'photo'|'calendar'|'weather',id:string,hidden:boolean){try{await call('resources.hideItem',{day,source,id,hidden});if(source==='weather')setWeatherHidden(hidden);else{const result=await call('resources.day',{day});setDayPhotos(result.photos);setDayPhotoCount(result.photoCount);setDayEvents(result.events);setPhotoOrder(result.photoOrder);}setDays(await call('journal.listDays',{}));setRevision(n=>n+1);}catch(e){failure(e);}}
  async function sendPhotoToFront(dayToUpdate:string,id:string){
    const available=dayToUpdate===day?new Set([...dayPhotos.map(photo=>photo.id),...mediaAssets.filter(asset=>asset.kind==='photo'||asset.kind==='video').map(asset=>asset.id)]):new Set<string>();
    const candidates=[...(weekContext[dayToUpdate]?.photoOrder??[]),...(dayToUpdate===day?photoOrder:[]),...(dayToUpdate===day?dayPhotos.map(photo=>photo.id):[]),...(dayToUpdate===day?mediaAssets.filter(asset=>asset.kind==='photo'||asset.kind==='video').map(asset=>asset.id):[])].filter(candidate=>dayToUpdate===day&&available.has(candidate));
    const ids=[id,...[...new Set(candidates)].filter(candidate=>candidate!==id)].slice(0,100);
    try{
      const result=await call('resources.setPhotoOrder',{day:dayToUpdate,ids});
      setWeekContext(current=>({...current,[dayToUpdate]:{...current[dayToUpdate],photoOrder:result.photoOrder}}));
      if(dayToUpdate===day){setPhotoOrder(result.photoOrder);if(dayPhotos.some(photo=>photo.id===id))setSelectedConnectedPhoto(id);const updated=await call('resources.day',{day:dayToUpdate,previewLimit:12});setDayPhotos(updated.photos);}
      setRevision(n=>n+1);
    }catch(e){failure(e);}
  }
  async function removeMedia(id:string){await call('media.delete',{id});setMediaAssets(items=>items.filter(item=>item.id!==id));setSpeechErrors(current=>{const next={...current};delete next[id];return next;});setRevision(n=>n+1);const list=await call('journal.listDays',{});setDays(list);setStatus('Attachment moved to Recently Deleted for 7 days.');}
  function reportSpeechError(id:string,message?:string){setSpeechErrors(current=>{const next={...current};if(message)next[id]=message;else delete next[id];return next;});}
  const tools: Array<{panel:'week'|'calendar'|'find';label:string;icon:IconName}>=[{panel:'week',label:'Journal',icon:'week'},{panel:'calendar',label:'Calendar',icon:'calendar'},{panel:'find',label:'Search',icon:'find'}];
  const mediaLabels=numberedMediaLabels(mediaAssets);
  const kept=week.flatMap(date=>[...(previews[date]||[]),...recordingAccounts(weekContext[date]?.assets??[])]), featured=weeklySummary(kept);
  const summaryContexts:SummaryContext[]=week.filter(date=>date<=today).map(date=>({day:date,photos:weekContext[date]?.photos??0,photoIDs:weekContext[date]?.photoIDs??[],photoLibraryCount:weekContext[date]?.photoLibraryCount??0,photoClues:weekContext[date]?.photoClues??[],photoNotes:weekContext[date]?.photoNotes??[],plans:weekContext[date]?.plans??[],weather:weekContext[date]?.weather}));
  const summaryJob=useSummaries(week.filter(date=>date<=today),summaryContexts,JSON.stringify([revision,Object.values(previews).flat().map(item=>[item.id,item.revision,item.allowsAI]),Object.values(weekContext).flatMap(context=>(context.assets??[]).map(item=>[item.id,item.analysisRevision,item.allowsAI])),resourceStatus,openAIStatus?.enabled]),!pageEditing&&!resourceSyncing&&contextLoadedFor===contextLoadKey&&!weekLoading&&openAIStatusLoaded&&week.filter(date=>date<=today).every(date=>date in weekContext&&date in previews),summaryRetry);
  const appleSummaryUnavailable=summaryJob?.state==='failed'&&/Apple Intelligence is unavailable|Apple Intelligence could not complete|Apple's local model service could not start/.test(summaryJob.message);
  const summarySettingsGuidance=appleSummaryUnavailable
    ?openAIStatus?.configured
      ?openAIStatus.enabled?undefined:'OpenAI summaries are off. Image understanding is a separate setting and does not enable journal summaries.'
      :'Apple Intelligence is unavailable, and no OpenAI key is configured on this device.'
    :undefined;
  const retrySummary=()=>setSummaryRetry(value=>value+1);
  const openAISummarySettings=()=>void navigate('settings');
  const generated=summaryJob;
  const applyingSummary=isNative()&&(!summaryJob||summaryJob.state==='running');
  function summaryLoading(){return <span className="summary-applying" role="status"><span className="summary-spinner" aria-hidden="true"/>{summaryJob?.state==='running'?'Creating summary…':'Loading saved summary…'}</span>;}

  const summaryNotice=summaryJob?.state==='complete'?summaryJob.message:summaryJob?.state==='running'?`Creating a summary with ${openAIStatus?.enabled?'OpenAI':'on-device AI'}…`:`Source preview · ${summaryJob?.message??'Summary generation is not ready.'}`;
  const currentSummary=ready?daySummary([...entries,...recordingAccounts(mediaAssets,mediaLabels)],mediaAssets.length,{...weekContext[day],day}):undefined;
  const visibleSummary=summaryOverride??generated?.summaries[day]??(applyingSummary?undefined:currentSummary);
  const daySummaryHasSources=Boolean(!pageEditing&&ready&&pageText.weekOf===weekKey&&!summaryOverride&&pageFields[`day.${day}.title`]===undefined&&pageFields[`day.${day}.detail`]===undefined&&summaryJob?.state==='complete'&&summaryJob.summaries[day]?.detail.trim()&&summaryJob.summaries[day]?.sourceIDs.length);
  async function saveDaySummary(){
    setBusy(true);
    try{
      const saved=await call('journal.saveSummaryOverride',{day,title:daySummaryTitleDraft,detail:daySummaryDetailDraft});
      setSummaryOverride(saved);setDaySummaryEditing(false);setStatus('Day title and summary saved.');
    }catch(error){failure(error);}
    finally{setBusy(false);}
  }
  function beginDaySummaryEdit(){
    if(!visibleSummary)return;
    setDaySummaryTitleDraft(visibleSummary.title);setDaySummaryDetailDraft(visibleSummary.detail);setDaySummaryEditing(true);
  }
  const daySummaryTools=(daySummaryHasSources||Boolean(visibleSummary&&ready&&isNative()))&&<div className="day-summary-tools">
    {daySummaryHasSources&&summaryJob?.state==='complete'&&<SummarySources key={summaryJob.id+':'+day} id={summaryJob.id} scope={day} expected={summaryJob.summaries[day]?.sourceIDs.length??0} onOpen={source=>void openSummarySource(source)}/>}
    {visibleSummary&&ready&&isNative()&&<button type="button" className="day-summary-edit" disabled={busy||pageEditing} onClick={()=>daySummaryEditing?setDaySummaryEditing(false):beginDaySummaryEdit()}>{daySummaryEditing?'Cancel edit':'Edit'}</button>}
  </div>;
  const daySummaryEditor=daySummaryEditing&&<form className="day-summary-editor" onSubmit={event=>{event.preventDefault();void saveDaySummary();}}>
    <label>Day title<input autoFocus value={daySummaryTitleDraft} maxLength={80} onChange={event=>setDaySummaryTitleDraft(event.target.value)} disabled={busy}/></label>
    <label>Summary<textarea value={daySummaryDetailDraft} maxLength={1000} rows={4} onChange={event=>setDaySummaryDetailDraft(event.target.value)} disabled={busy}/></label>
    <div className="day-summary-editor-actions"><small>Up to 80 characters for the title and 1,000 for the summary.</small><button type="submit" className="primary" disabled={busy||!daySummaryTitleDraft.trim()}>Save changes</button></div>
  </form>;
  function beginWeeklySummaryEdit(){
    const saved=weeklyOverrideWeek===weekKey?weeklyOverride:null;
    const current=saved??generated?.week??(applyingSummary?undefined:featured);
    if(!current)return;
    setWeeklyTitleDraft(current.title);setWeeklyDetailDraft(current.detail);setWeeklySummaryMessage('');setWeeklySummaryEditing(true);
  }
  async function saveWeeklySummary(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setWeeklySummaryMessage('');
    try{
      const saved=await call('journal.saveWeeklySummaryOverride',{weekOf:weekKey,title:weeklyTitleDraft.trim(),detail:weeklyDetailDraft.trim()});
      setWeeklyOverride(saved);setWeeklyOverrideWeek(weekKey);setWeeklySummaryEditing(false);setWeeklySummaryMessage('Weekly summary saved.');
    }catch(error){setWeeklySummaryMessage(error instanceof Error?error.message:'Could not save the weekly summary.');}
    finally{setBusy(false);}
  }
  async function restoreWeeklySummary(){
    setBusy(true);setWeeklySummaryMessage('');
    try{
      await call('journal.clearWeeklySummaryOverride',{weekOf:weekKey});
      setWeeklyOverride(null);setWeeklyOverrideWeek(weekKey);setWeeklySummaryEditing(false);setWeeklySummaryMessage('Showing the generated weekly summary.');
    }catch(error){setWeeklySummaryMessage(error instanceof Error?error.message:'Could not restore the generated summary.');}
    finally{setBusy(false);}
  }
  async function openSummarySource(source:SummarySource){
    if(pageEditing)return;
    setPendingSource(source);
    if(source.kind==='summary_guidance'||source.kind==='journal_context'){if(page!=='settings')await navigate('settings');}
    else if(page!=='day'||day!==source.day)await navigate('day',source.day);
  }
  function openConnectedContext(kind:'photo'|'calendar', id:string, text:string){
    void openSummarySource({id:`connected-user-context:${kind}:${id}`,day,kind:'connected_user_context',text:`User-added context: ${text}`,targetID:id});
  }
  useEffect(()=>{
    if(!pendingSource)return;
    if(pendingSource.kind==='summary_guidance'||pendingSource.kind==='journal_context'){if(page!=='settings')return;}else if(page!=='day'||day!==pendingSource.day||!ready)return;
    const source=pendingSource;
    let id='';let fallback='source-originals';
    if(source.kind==='reported_text')id='source-entry-'+encodeURIComponent(source.id);
    else if(source.kind==='recognized_speech'||source.kind==='user_media'){
      const mediaID=source.id.replace(/:(speech|visual)$/,'');
      id='source-media-'+encodeURIComponent(mediaID);
      if(mediaAssets.some(asset=>asset.id===mediaID&&asset.kind==='photo'))setSelectedUploadedPhoto(mediaID);
    }
    else if(source.kind==='uncertain_visual'||source.kind==='photo_inventory'){fallback='source-photos';if(source.targetID){id='source-photo-'+encodeURIComponent(source.targetID);setSelectedConnectedPhoto(source.targetID);}}
    else if(source.kind==='connected_user_context'){
      const calendarContext=source.id.startsWith('connected-user-context:calendar:');
      const prefix=calendarContext?'connected-user-context:calendar:':'connected-user-context:photo:';
      const targetID=source.targetID??(source.id.startsWith(prefix)?source.id.slice(prefix.length):source.id.replace('connected-user-context:',''));
      fallback=calendarContext?'source-calendar':'source-photos';
      id=`source-${calendarContext?'event':'photo'}-${encodeURIComponent(targetID)}`;
      if(!calendarContext)setSelectedConnectedPhoto(targetID);
    }
    else if(source.kind==='calendar_plan'){fallback='source-calendar';const prefix=source.day+':plan:';if(source.id.startsWith(prefix))id='source-event-'+encodeURIComponent(source.id.slice(prefix.length));}
    else if(source.kind==='selected_city_weather')fallback='source-weather';
    else if(source.kind==='journal_context')fallback='source-guidance';
    else if(source.kind==='summary_guidance')fallback='source-guidance';
    const started=Date.now();
    const timer=window.setInterval(()=>{
      const target=(id?document.getElementById(id):null)??(Date.now()-started>=1600||!id?document.getElementById(fallback):null);
      if(!target&&Date.now()-started<3000)return;
      clearInterval(timer);
      if(target){target.scrollIntoView({block:'center',behavior:'auto'});target.focus({preventScroll:true});target.classList.add('summary-source-highlight');window.setTimeout(()=>target.classList.remove('summary-source-highlight'),3500);}
      setPendingSource(null);
    },100);
    return()=>clearInterval(timer);
  },[pendingSource,page,day,ready,entries,mediaAssets,dayEvents,dayPhotos]);
  function highlight(){
    const automatic=generated?.week??(applyingSummary?undefined:featured);
    const override=weeklyOverrideWeek===weekKey?weeklyOverride:null;
    const copy=override??automatic;
    return <article className="weekly-highlight"><span className="paperclip" aria-hidden="true"/><div className="weekly-summary-topline"><span className="highlight-label"><Icon name="sparkles" size={15}/>{editText('week.summaryLabel','WEEKLY SUMMARY','Weekly summary label')}</span>{copy&&isNative()&&!pageEditing&&<button type="button" className="weekly-summary-edit" disabled={busy} onClick={()=>weeklySummaryEditing?setWeeklySummaryEditing(false):beginWeeklySummaryEdit()}>{weeklySummaryEditing?'Cancel edit':'Edit summary'}</button>}</div>
      {weeklySummaryEditing?<form className="weekly-summary-editor" onSubmit={event=>void saveWeeklySummary(event)}>
        <label>Weekly title<input autoFocus value={weeklyTitleDraft} maxLength={80} onChange={event=>setWeeklyTitleDraft(event.target.value)} disabled={busy}/></label>
        <label>Summary<textarea value={weeklyDetailDraft} maxLength={1000} rows={5} onChange={event=>setWeeklyDetailDraft(event.target.value)} disabled={busy}/></label>
        <div className="weekly-summary-actions"><button type="submit" className="primary" disabled={busy||!weeklyTitleDraft.trim()}>Save changes</button><button type="button" disabled={busy} onClick={()=>setWeeklySummaryEditing(false)}>Cancel</button></div>
        <small>Title up to 80 characters; summary up to 1,000 characters.</small>
        {override&&<button type="button" className="weekly-summary-restore" disabled={busy} onClick={()=>void restoreWeeklySummary()}>Restore generated summary</button>}
      </form>:<>
        <h2>{!copy&&applyingSummary&&!pageEditing&&pageFields['week.summaryTitle']===undefined?summaryLoading():editText('week.summaryTitle',copy?.title??'Add original memories to shape your weekly summary','Weekly summary headline')}</h2>
        {(copy||pageEditing||pageFields['week.summaryDetail']!==undefined)?<blockquote>{editText('week.summaryDetail',copy?.detail??'','Weekly summary',true)}</blockquote>:applyingSummary?<p className="summary-loading-space" aria-hidden="true"/>:<p>Add original memories from this week to contribute to its weekly summary.</p>}
      </>}
      {weeklySummaryMessage&&<small role="status">{weeklySummaryMessage}</small>}
      {!override&&summaryJob?.state==='running'&&!pageEditing&&!weeklySummaryEditing&&<small role="status">{summaryNotice}</small>}
      {!pageEditing&&!weeklySummaryEditing&&pageText.weekOf===weekKey&&weeklyOverrideWeek===weekKey&&!override&&pageFields['week.summaryTitle']===undefined&&pageFields['week.summaryDetail']===undefined&&summaryJob?.state==='complete'&&summaryJob.week&&<SummarySources key={summaryJob.id+':week'} id={summaryJob.id} scope="week" expected={summaryJob.week.sourceIDs.length} onOpen={source=>void openSummarySource(source)}/>}
    </article>;
  }

  const photoContextCount=dayPhotos.filter(photo=>photo.contextText?.trim()).length;
  const calendarContextCount=dayEvents.filter(event=>event.contextText?.trim()).length;
  const originalMemoryCount=entries.length+mediaAssets.length+photoContextCount+calendarContextCount;
  const renderMedia=(asset:MediaAsset)=><MediaAttachment key={asset.id} asset={asset} displayName={mediaLabels.get(asset.id)} updated={asset=>{setMediaAssets(items=>items.map(item=>item.id===asset.id?asset:item));setSummaryOverride(null);setRevision(n=>n+1);}} remove={removeMedia} failure={failure} changed={refresh} moved={date=>{setDay(date);setAnchor(date);setSummaryOverride(null);setRevision(value=>value+1);}} speechError={speechErrors[asset.id]} reportSpeechError={reportSpeechError} progress={setStatus} onInterview={openInterview} sendToFront={()=>void sendPhotoToFront(asset.day,asset.id)} isAtFront={photoOrder[0]===asset.id}/>;
  const originalMemories=<>
    <div id="source-originals" tabIndex={-1} className="section-heading"><h2>{editText('label.originals','Original Memories','Original memories heading')}</h2><div className="section-heading-actions"><span>{originalMemoryCount} saved</span></div></div>
    {originalMemoryCount>0?<div className="originals">
      {entries.map(entry=><MemoryEntry key={entry.id+':'+entry.revision} entry={entry} startEditing={textContextTarget===entry.id} changed={async()=>{setTextContextTarget(null);await refresh();}} failure={failure} moved={date=>{setDay(date);setAnchor(date);setSummaryOverride(null);setRevision(value=>value+1);}}/>)}
      {dayPhotos.filter(photo=>photo.contextText?.trim()).map(photo=><article className="memory note-paper connected-context-memory" key={`photo-context-${photo.id}`}>
        <header className="memory-header"><div className="memory-origin"><span className="media-kind-mark media-kind-photo" aria-hidden="true"><Icon name="image" size={16}/></span><div><span className="eyebrow">PHOTO CONTEXT</span><small>Added to a connected photo</small></div></div><div className="memory-actions"><button type="button" onClick={()=>openInterview({kind:photo.kind==='video'?'video':'photo',origin:'library',id:photo.id,day},true)}>Edit context</button><button type="button" onClick={()=>openConnectedContext('photo',photo.id,photo.contextText!.trim())}>Open photo</button></div></header>
        <h3 className="memory-title">{photo.contextTitle?.trim()||generatedMemoryTitle(photo.contextText!.trim())}</h3><p className="writing memory-body">{photo.contextText}</p>
      </article>)}
      {dayEvents.filter(event=>event.contextText?.trim()).map(event=><article className="memory note-paper connected-context-memory" key={`calendar-context-${event.id}`}>
        <header className="memory-header"><div className="memory-origin"><span className="media-kind-mark" aria-hidden="true"><Icon name="calendar" size={16}/></span><div><span className="eyebrow">CALENDAR CONTEXT</span><small>Added to {event.title}</small></div></div><div className="memory-actions"><button type="button" onClick={()=>openInterview({kind:'calendar',origin:'library',id:event.id,day},true)}>Edit context</button><button type="button" onClick={()=>openConnectedContext('calendar',event.id,event.contextText!.trim())}>Open event</button></div></header>
        <h3 className="memory-title">{event.contextTitle?.trim()||generatedMemoryTitle(event.contextText!.trim())}</h3><p className="writing memory-body">{event.contextText}</p>
      </article>)}
      {mediaAssets.length>0&&<div className="uploaded-media">{mediaAssets.some(asset=>asset.kind==='photo')&&<SwipeGallery key={`uploaded-photos-${day}`} items={mediaAssets.filter(asset=>asset.kind==='photo')} getKey={asset=>asset.id} label={`${mediaAssets.filter(asset=>asset.kind==='photo').length} saved photos from ${format(day)}`} className="uploaded-photo-gallery" selectedKey={selectedUploadedPhoto} onSelectedKeyChange={setSelectedUploadedPhoto} renderItem={renderMedia}/>}{mediaAssets.filter(asset=>asset.kind!=='photo').map(renderMedia)}</div>}
    </div>:<p className="day-context-empty original-memories-empty">No original memories recorded.</p>}
  </>;

  return <div className="app" data-palette={palette}><a href="#main" className="skip">Skip to journal</a>

    <nav className="tool-rail" aria-label="Primary navigation">{tools.map(tool=><button key={tool.panel} id={`nav-${tool.panel}`} className="tool-button" disabled={busy} aria-current={page===tool.panel||page==='day'&&dayReturnPage.current===tool.panel||page==='add'&&(addReturnPage.current===tool.panel||addReturnPage.current==='day'&&dayReturnPage.current===tool.panel)?'page':undefined} onClick={()=>void navigate(tool.panel)}><Icon name={tool.panel==='find'?'search':tool.icon}/><span>{tool.label}</span></button>)}<button id="nav-settings" className="tool-button" type="button" disabled={busy} aria-current={page==='settings'?'page':undefined} aria-label="Settings" onClick={()=>void navigate('settings')}><Icon name="settings"/><span>Settings</span></button></nav>
    <main data-page-editing={pageEditing&&!layoutPreview||undefined} id="main" className={page==='week'?'week-view':'journal-page'} aria-hidden={drawer?true:undefined} inert={drawer?true:undefined} onTouchStart={beginPageSwipe} onTouchEnd={endPageSwipe} onTouchCancel={()=>{pageSwipeStart.current=null;}}>
    {isNative()&&(page==='day'&&!summaryOverride)&&<SummaryProgress job={summaryJob} paused={resourceSyncing} retry={retrySummary} guidance={summarySettingsGuidance} onOpenSettings={openAISummarySettings} cancel={()=>{if(summaryJob)void call('summary.cancel',{id:summaryJob.id}).catch(failure);}}/>}
    {error&&<div role="alert" className="notice error">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}
    {!isNative()&&<p className="preview-note">Browser preview · Open the native app to use your saved journal.</p>}
    {page==='week'&&<>
      <section className="timeline-shell" aria-label="Weekly journal">
        <header className="timeline-header">
          <div className="timeline-header-date">
            <div className="timeline-header-topline"><span className="timeline-kicker">{currentWeek?'THIS WEEK':'WEEKLY JOURNAL'}</span>
              <nav className="timeline-week-nav" aria-label="Change week"><button aria-label="Previous week" disabled={busy||pageEditing} onClick={()=>setAnchor(moveWeek(anchor,-1))}><Icon name="chevron-left"/></button><button className="timeline-today-button" disabled={busy||pageEditing} onClick={()=>setAnchor(today)}>Today</button><button aria-label="Next week" disabled={busy||pageEditing||currentWeek} onClick={()=>setAnchor(moveWeek(anchor,1))}><Icon name="chevron-right"/></button></nav>
            </div>
            <h1>{weekLabel(week)}</h1>
          </div>
        </header>
        <div className="timeline-content">
          <section className="week-overview" aria-label="Journal calendar for this week">
            <img className="week-overview-art" src="./images/journal-still-life.png" alt="" aria-hidden="true"/>
            <div className="week-overview-content">
              <div className="week-overview-heading">
                <div className="week-overview-heading-copy"><span>WEEK AT A GLANCE</span><span>Choose a day to jump to its page</span></div>
                <span className="week-overview-streak" aria-label={weekLoading?'Loading original-memory streak':`${streak} consecutive days with original memories`} title="Counts consecutive days with saved original memories.">
                  <span aria-hidden="true">✦</span><strong>{weekLoading?'–':streak}</strong><span>{streak===1?'day':'days'} streak</span>
                </span>
              </div>
              <nav className="week-overview-days" aria-label="Days of the week">
                {week.map(date=>{
                  const savedCount=days.find(item=>item.day===date)?.count??0;
                  const upcoming=date>today;
                  const status=savedCount?'journaled':'empty';
                  const statusLabel=savedCount?'Original memories saved':'No original memories saved';
                  return <button key={date} type="button" className={`week-overview-day week-overview-day--${status}${upcoming?' is-upcoming':''}${date===today?' is-today':''}`} aria-label={`${date===today?'Today, ':''}${dateFor(date).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}: ${statusLabel}. Open day page.`} disabled={busy||pageEditing} onClick={()=>void navigate('day',date)}>
                    <span className="week-overview-weekday">{dateFor(date).toLocaleDateString(undefined,{weekday:'short'}).toUpperCase()}</span>
                    <strong>{dateFor(date).getDate()}</strong>
                    <span className="week-overview-status">{!weekLoading&&savedCount>0&&<i aria-hidden="true"/>}</span>
                  </button>;
                })}
              </nav>
              <div className="week-overview-legend" aria-label="Calendar key"><span className="week-overview-key--saved"><i aria-hidden="true"/>Original memories saved</span></div>
            </div>
          </section>
          {highlight()}
          <div className="timeline-section-heading"><span>Your Memories</span><button className="timeline-sync" type="button" disabled={busy||pageEditing||resourceSyncing||!isNative()} aria-busy={resourceSyncing} onClick={()=>void syncConnectedData()}>{resourceSyncing?'Syncing…':'Sync week'}</button></div>
          {weekLoading?<p className="weekly-memories-empty" role="status">Gathering this week’s memories…</p>:<WeeklyMemories days={week} entries={previews} contexts={weekContext} disabled={busy||pageEditing} onOpen={date=>void navigate('day',date)} onAddContext={openInterview} onAddTextContext={(date,id)=>{setTextContextTarget(id);void navigate("day",date);}}/>}
          {isNative()&&!resourceSyncing&&summaryJob&&summaryJob.state!=='complete'&&<SummaryProgress job={summaryJob} paused={false} retry={retrySummary} guidance={summarySettingsGuidance} onOpenSettings={openAISummarySettings} cancel={()=>{if(summaryJob)void call('summary.cancel',{id:summaryJob.id}).catch(failure);}}/>}
        </div>
      </section>
      {(onThisDay.length>0||hiddenAnniversaryDays.length>0)&&<section className="on-this-day" aria-labelledby="on-this-day-title"><span className="eyebrow">FROM EARLIER YEARS</span><h2 id="on-this-day-title">On this day</h2>{onThisDay.length>0?<div className="on-this-day-list">{onThisDay.map(item=><article className="anniversary-card-wrap" key={item.day}><button className="anniversary-card" disabled={busy} onClick={()=>void navigate('day',item.day)}><span className="eyebrow">{dateFor(item.day).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</span><strong>{item.title}</strong><span>{item.detail.length>180?item.detail.slice(0,177)+'…':item.detail}</span><small>{item.count} {item.count===1?'memory':'memories'} · Open day <Icon name="chevron-right" size={15}/></small></button><button className="anniversary-hide" type="button" disabled={!isNative()||busy} onClick={()=>void setAnniversaryHidden(item.day,true)}>Hide this date</button></article>)}</div>:<p className="quiet-note">No earlier memories match this week.</p>}{hiddenAnniversaryDays.length>0&&<details className="hidden-anniversaries"><summary>Hidden dates ({hiddenAnniversaryDays.length})</summary><ul>{hiddenAnniversaryDays.map(hiddenDay=><li key={hiddenDay}><span>{dateFor(hiddenDay).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})}</span><button type="button" disabled={!isNative()||busy} onClick={()=>void setAnniversaryHidden(hiddenDay,false)}>Restore</button></li>)}</ul></details>}</section>}
      {weekLoading&&<span className="loading-note" role="status">Opening this week…</span>}
    </>}
    {page==='calendar'&&<CalendarView days={days} today={today} busy={busy} revision={revision} photosEnabled={resourceStatus?.photos.enabled??false} syncing={resourceSyncing} onOpen={date=>void navigate('day',date)} onReview={trigger=>void openDrawer('review',trigger)}/>}
    {page==='day'&&<><div className="reader-paper"><header className="reader-header"><div className="day-heading-actions"><nav className="adjacent-day-nav" aria-label="Move between days"><button aria-label="Previous day" disabled={busy||!ready||pageEditing} onClick={()=>void navigate('day',adjacentDay(day,-1))}><Icon name="chevron-left"/><span>Previous day</span></button><button className="day-nav-today" aria-label="Go to today" disabled={busy||!ready||day===today||pageEditing} onClick={()=>void navigate('day',today)}><Icon name="calendar"/><span>Today</span></button><button aria-label="Next day" disabled={busy||!ready||day>=today||pageEditing} onClick={()=>void navigate('day',adjacentDay(day,1))}><span>Next day</span><Icon name="chevron-right"/></button></nav></div><span className="eyebrow">{dateFor(day).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}).toUpperCase()}</span>{(visibleSummary||pageEditing||pageFields[`day.${day}.title`]!==undefined||applyingSummary)&&<h1>{!visibleSummary&&applyingSummary&&(!pageEditing||layoutPreview)&&pageFields[`day.${day}.title`]===undefined?summaryLoading():editText(`day.${day}.title`,visibleSummary?.title??'','Day headline')}</h1>}{(visibleSummary?.detail||pageEditing||pageFields[`day.${day}.detail`]!==undefined)&&<p>{editText(`day.${day}.detail`,visibleSummary?.detail??'','Day subheading',true)}</p>}{daySummaryTools}{daySummaryEditor}</header>{originalMemories}<div className="section-heading automatic-memories-heading"><h2>{editText('label.automaticMemories','Automatic Memories','Automatic memories heading')}</h2></div><div className="context-cards"><section id="source-photos" tabIndex={-1}><header className="calendar-section-heading"><h2><Icon name="image"/>{editText('label.photos','Photos','Photos heading')}</h2></header>{resourceStatus?.photos.enabled?dayPhotos.length?<SwipeGallery key={`connected-photos-${day}`} items={dayPhotos} getKey={photo=>photo.id} label={`${dayPhotos.length} connected Photos from ${format(day)}`} className="day-photo-gallery" selectedKey={selectedConnectedPhoto} onSelectedKeyChange={setSelectedConnectedPhoto} renderItem={(photo,index)=><figure className="day-photo-frame" key={photo.id} id={`source-photo-${encodeURIComponent(photo.id)}`} tabIndex={-1}>
                  <button type="button" className="day-photo-image-wrap day-photo-context-trigger" aria-label={`Add context about ${photo.kind==='video'?'video':'photo'} ${index+1}`} disabled={!isNative()} onClick={()=>openInterview({kind:photo.kind==='video'?'video':'photo',origin:'library',id:photo.id,day})}><img src={photo.thumbnail} alt=""/><span className="day-photo-context-prompt">Add context</span>{photo.kind==='video'&&<span className="weekly-memory-play" aria-hidden="true"><Icon name="play" size={16}/></span>}</button>
                  <figcaption><span>{new Date(photo.createdAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</span>{photo.locationLabel&&<span className="photo-location-label">{photo.locationLabel}</span>}<button type="button" className="send-to-front" disabled={!isNative()||photoOrder[0]===photo.id} aria-label={photoOrder[0]===photo.id?'Photo is at the front':'Send photo to front'} onClick={()=>void sendPhotoToFront(day,photo.id)}>{photoOrder[0]===photo.id?'To front':'Send to front'}</button><button type="button" className="context-remove" disabled={!isNative()} aria-label="Remove photo from this day" title="Remove photo from this day" onClick={()=>void hideContextItem('photo',photo.id,true)}>×</button></figcaption>
                  {photo.analysisText&&<details className="connected-visual-details"><summary>Photo summary</summary><VisualDetails text={photo.analysisText} label="Photo summary"/></details>}
                </figure>}/>:<p className="day-context-empty">{dayPhotoCount>0?'Photos were found, but previews are unavailable.':'Nothing recorded for this day.'}</p>:<p className="day-context-empty">Photos are not connected.</p>}</section><section id="source-calendar" tabIndex={-1}>
          <header className="calendar-section-heading"><h2><Icon name="calendar"/>{editText('label.calendar','Calendar','Calendar heading')}</h2></header>
          {resourceStatus?.calendar.enabled?dayEvents.length?<ul className="event-list">{dayEvents.map(event=><li key={event.id} id={`source-event-${encodeURIComponent(event.id)}`} tabIndex={-1}><div className="event-item-line"><button type="button" className="calendar-event-context" aria-label={`Add context about ${event.title}`} disabled={!isNative()} onClick={()=>openInterview({kind:'calendar',origin:'library',id:event.id,day})}><strong>{event.allDay?'All day':formatEventTime(event.start,event.timeZone)} · {event.title}</strong>{event.location&&<span>{event.location}</span>}<small className="calendar-event-prompt">Add context</small></button><button type="button" className="context-remove" disabled={!isNative()} aria-label={`Remove ${event.title} from this day`} title="Remove from this day" onClick={()=>void hideContextItem('calendar',event.id,true)}>×</button></div></li>)}</ul>:<p className="day-context-empty">Nothing recorded for this day.</p>:<p className="day-context-empty">Calendar is not connected.</p>}
        </section><section id="source-weather" tabIndex={-1}><h2><Icon name="cloud-rain"/>{editText('label.weather','Weather','Weather heading')}</h2>{weatherHidden?<><p className="day-context-empty">Weather removed from this day.</p><button className="context-restore" disabled={!isNative()} onClick={()=>void hideContextItem('weather',day,false)}>Restore weather</button></>:<>{weatherLoading?<p className="day-context-empty">Loading weather…</p>:dayWeather?<div className="weather-item-line"><div><p className="weather-place">{dayWeatherLocation?.name??weatherLocation.name}</p><p>{weatherDescription(dayWeather.code)} · {dayWeather.minimum??"—"}°–{dayWeather.maximum??"—"}°F</p></div><button type="button" className="context-remove" disabled={!isNative()} aria-label="Remove weather from this day" title="Remove weather from this day" onClick={()=>void hideContextItem('weather',day,true)}>×</button></div>:<p className="day-context-empty">{weatherMessage||'Nothing recorded for this day.'}</p>}{dayWeatherLocation&&<WeatherLocationPicker location={dayWeatherLocation} locationLabel="Weather location" changeLabel="Change location" compact onSelect={setDayWeatherLocationForDay} onReset={dayWeatherLocationOverride?resetDayWeatherLocation:undefined}/>}</>}</section></div></div></>}
    {page==='add'&&<section className="single-paper add-page" aria-labelledby="add-page-title"><div className="add-page-top"><header className="page-heading"><span className="eyebrow">A MEMORY TO KEEP</span><h1 id="add-page-title">Add to a day</h1><p className="page-intro">Write, record, or attach.</p></header><label className="add-page-date">Day<span className="add-page-date-control"><Icon name="calendar" size={16}/><input type="date" value={day} max={today} disabled={busy} onChange={event=>{if(event.target.value)void changeAddDay(event.target.value);}}/></span></label></div><WritingPromptGenerator disabled={!isNative()||!ready||busy} onInsert={appendPrompt}/><label className="add-page-memory-label">Memory text<textarea ref={draftTextarea} value={text} disabled={!isNative()||busy||!ready} onChange={draftTextChange} onSelect={event=>rememberDraftSelection(event.currentTarget)} onClick={event=>rememberDraftSelection(event.currentTarget)} onKeyUp={event=>rememberDraftSelection(event.currentTarget)} placeholder="What would you like to remember about this day?"/></label><MediaComposer key={`add-page-${day}`} day={day} existingText={text} disabled={!isNative()||!ready||busy} busyChanged={setBusy} onText={updateDraftText} onAdded={asset=>{setMediaAssets(items=>[asset,...items.filter(item=>item.id!==asset.id)]);setSummaryOverride(null);setRevision(n=>n+1);void call('journal.listDays',{}).then(setDays).catch(failure);}} onCaptureSaved={asset=>{if(addReturnPage.current==='week'||addReturnPage.current==='calendar')dayReturnPage.current=addReturnPage.current;void openSummarySource({id:asset.id,day:asset.day,kind:'user_media',text:''});}} onStatus={setStatus} failure={failure} reportSpeechError={reportSpeechError} {...dictationProps}/><div className="actions add-page-actions"><button className="primary" disabled={!isNative()||busy||!ready||!text.trim()} onClick={()=>void save()}><Icon name="edit" size={16}/>Save memory</button><span role="status" className="draft-status">{status}</span></div></section>}
    {page==='find'&&<section className="single-paper search-page" aria-labelledby="search-page-title"><header className="page-heading"><span className="eyebrow">FIND A MEMORY</span><h1 id="search-page-title">Search your journal</h1><p className="page-intro">Search everything, any time. Type a phrase or use voice search.</p></header>
          <VoiceSearchField value={query} onChange={setQuery} native={isNative()}/>
          <button className="search-expanded-toggle" type="button" aria-expanded={searchExpanded} aria-controls="search-options" onClick={()=>setSearchExpanded(value=>!value)}>{searchExpanded?'Hide search options':'Expanded search'}</button>
          {!searchExpanded&&(searchScope!=='all'||searchRange!=='all')&&<p className="search-active-filters">Searching {searchScope==='all'?'Everything':searchScope==='visual'?'Photos & videos':'Words, audio & events'} · {searchRange==='all'?'Any time':searchRange==='custom'?'Custom dates':`This ${searchRange}`}</p>}
          <div id="search-options" className="search-options" hidden={!searchExpanded}>
            <label className="search-scope-picker"><span className="search-filter-label">Search in</span>
              <select aria-label="Search in" value={searchScope} onChange={event=>setSearchScope(event.currentTarget.value as typeof searchScope)}>
                <option value="all">Everything</option><option value="visual">Photos &amp; videos</option><option value="other">Words, audio &amp; events</option>
              </select>
            </label>
            <label className="search-range-picker"><span className="search-filter-label">Date range</span>
              <select aria-label="Search date range" value={searchRange} onChange={event=>setSearchRange(event.currentTarget.value as SearchRange)}>
                <option value="all">Any time</option><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option><option value="custom">Choose dates</option>
              </select>
            </label>
          </div>
          {searchExpanded&&searchRange==='custom'&&<div className="search-custom-range"><label htmlFor="search-from">From<input id="search-from" type="date" max={today} value={searchFrom} onChange={event=>setSearchFrom(event.currentTarget.value)}/></label><label htmlFor="search-to">Through<input id="search-to" type="date" max={today} min={searchFrom||undefined} value={searchTo} onChange={event=>setSearchTo(event.currentTarget.value)}/></label></div>}
          {invalidSearchRange&&<p className="search-range-error" role="alert">The start date must be on or before the end date.</p>}
          {isNative()&&mediaIndexMessage&&<p className="search-method-note" role="status" aria-busy={mediaIndexing}>{mediaIndexMessage}</p>}
          {query.trim()&&semanticProviderNotice&&<p className="search-method-note">{semanticProviderNotice}</p>}
          {query.trim()&&semanticHits.map(hit=><button className="search-result" key={hit.id} onClick={()=>void navigate('day',hit.day)}><span className="eyebrow">{format(hit.day)} · {hit.kind==='text'?'TEXT MEMORY':hit.kind.replaceAll('-',' ').toUpperCase()} · {hit.matchType==='both'?'EXACT + SEMANTIC':hit.matchType==='exact'?'EXACT MATCH':'SEMANTIC MATCH'} · {Math.round(Math.max(0,Math.min(1,hit.score))*100)}% MATCH</span>{['photo','video'].includes(hit.kind)&&<MediaSearchPreview hit={hit}/>}<span className="search-result-excerpt">{hit.matchText??hit.text.slice(0,240)}</span><span className="source-link">Open this day <Icon name="chevron-right" size={16}/></span></button>)}
          {!query.trim()&&<div className="empty-prompt"><Icon name="search" size={30}/><h3>Search your journal</h3><p>Try a phrase, a person, a place, or a moment.</p></div>}
          {query.trim()&&!semanticHits.length&&!invalidSearchRange&&<p className="quiet-note">No exact or semantic matches. Try a different phrase or a wider date range.</p>}
    </section>}
     {page==='settings'&&<WorkshopSettings
      palette={palette} onPaletteChange={value=>{setPalette(value);savePalette(value);}}
      capabilities={caps} resources={resourceStatus} busy={busy} native={isNative()}
      onResourceChange={(resource,enabled)=>void setResource(resource,enabled)}
      onPhotoLocationContextChange={enabled=>void setPhotoLocationContext(enabled)}
      weatherLocation={weatherLocation} onSetWeatherLocation={setDefaultWeatherLocation}
      onOpenAISummariesChange={enabled=>void enableOpenAISummaries(enabled)}
      onOpenAIVisualChange={enabled=>void enableOpenAIVisual(enabled)}
      onOpenAIConnectedPhotosChange={enabled=>void enableOpenAIConnectedPhotos(enabled)}
      openAI={openAIStatus} openAIKey={openAIKey} openAIKeyEditor={openAIKeyEditor} openAIMessage={openAIMessage}
      onOpenAIKeyChange={setOpenAIKey}
      onStartOpenAIKey={()=>{setOpenAIKey('');setOpenAIKeyEditor(true);}}
      onSaveOpenAIKey={event=>{event.preventDefault();void saveOpenAIKey();}}
      onCancelOpenAIKey={()=>{setOpenAIKey('');setOpenAIKeyEditor(false);}}
      onRemoveOpenAIKey={()=>void removeOpenAIKey()}
      onJournalContextChange={()=>{void refresh().catch(failure);}}
    />}
    </main>{interviewSource&&<MemoryInterview source={interviewSource} editExisting={editingInterviewContext} onClose={()=>{setInterviewSource(null);setEditingInterviewContext(false);}} onSaved={()=>{const savedSource=interviewSource;setInterviewSource(null);setEditingInterviewContext(false);setSummaryOverride(null);setRevision(value=>value+1);void call('journal.listDays',{}).then(setDays).catch(failure);if(savedSource.day===day){void call('journal.getDay',{day}).then(setEntries).catch(failure);void call('media.list',{day}).then(setMediaAssets).catch(failure);if(savedSource.origin==='library')void call('resources.day',{day,previewLimit:12}).then(result=>{setDayPhotos(result.photos);setDayEvents(result.events);setDayPhotoCount(result.photoCount);setPhotoOrder(result.photoOrder);}).catch(failure);}}}/>}{page!=='settings'&&<button className={`floating-add${page==='add'?' is-open':''}`} type="button" aria-label={page==='add'?'Close add memory':'Add memory'} title={page==='add'?'Close add memory':'Add memory'} disabled={busy||pageEditing||!isNative()} onClick={()=>page==='add'?void closeAddPage():void addMemoryForDay(page==='day'?day:today)}><Icon name={page==='add'?'x':'plus'} size={22}/></button>}{drawer&&<><div className="drawer-scrim" aria-hidden="true" onClick={()=>setDrawer(null)}/><aside ref={drawerPanel} className={`tool-drawer drawer-${drawer}`} role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabIndex={-1}>
      <header className="drawer-header"><div><span className="eyebrow">DATES & REVIEW</span><h2 id="drawer-title">A way back to your days</h2></div><button className="drawer-close" aria-label="Close panel" onClick={()=>setDrawer(null)}><Icon name="x"/></button></header>
      <div className="drawer-content">{error&&<div role="alert" className="notice error">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}
        {drawer==='review'&&<><p className="drawer-intro">Browse saved days, or review a month or year.</p><label className="date-jump">Jump to a day<input type="date" value={day} max={today} disabled={busy} onChange={event=>{if(event.target.value)void navigate('day',event.target.value);}}/></label><div className="review-period-tabs" role="group" aria-label="Review period"><button type="button" aria-pressed={reviewPeriod==='all'} onClick={()=>setReviewPeriod('all')}>All days</button><button type="button" aria-pressed={reviewPeriod==='month'} onClick={()=>setReviewPeriod('month')}>Month</button><button type="button" aria-pressed={reviewPeriod==='year'} onClick={()=>setReviewPeriod('year')}>Year</button></div>{reviewPeriod==='month'&&<label className="review-period-input">Choose month<input type="month" value={reviewMonth} max={today.slice(0,7)} onChange={event=>setReviewMonth(event.target.value)}/></label>}{reviewPeriod==='year'&&<label className="review-period-input">Choose year<input type="number" min="1" max={Number(today.slice(0,4))} value={reviewYear} onChange={event=>setReviewYear(event.target.value)}/></label>}{reviewPeriod!=='all'&&<section className="review-period-summary"><h3>{reviewPeriod==='month'?(reviewMonth?new Date(`${reviewMonth}-01T12:00:00`).toLocaleDateString(undefined,{month:'long',year:'numeric'}):'Choose a month'):reviewYear}</h3><p>{periodDays.length} {periodDays.length===1?'day':'days'} with memories · {periodMemories} {periodMemories===1?'memory':'memories'}</p></section>}{reviewPeriod==='month'&&<MonthlySynopsis month={reviewMonth} days={periodDays} revision={revision} today={today} photosEnabled={resourceStatus?.photos.enabled??false} syncing={resourceSyncing}/>}<div className="review-days">{periodDays.map(item=><button key={item.day} onClick={()=>void navigate('day',item.day)}><span><Icon name="book"/>{format(item.day)}</span><small>{item.count} {item.count===1?'memory':'memories'}<Icon name="chevron-right" size={16}/></small></button>)}</div>{!periodDays.length&&reviewPeriod!=='month'&&<p className="quiet-note">{reviewPeriod==='all'?'Your first saved memory will find its place here.':'No saved days in this period yet.'}</p>}</>}
      </div>
    </aside></>}{!isNative()&&<footer className="app-footer"><span>Design preview.</span></footer>}</div>;
}
