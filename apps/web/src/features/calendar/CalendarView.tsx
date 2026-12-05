import {useState} from 'react';
import {Icon} from '../../shared/ui/Icons.tsx';
import {dateFor,localDay} from '../../journal';
import MonthlySynopsis from './MonthlySynopsis.tsx';
import type {Day} from '../../../../../packages/contracts/bridge';

export default function CalendarView({days,today,busy,revision,photosEnabled,syncing,onOpen,onReview}:{days:Day[];today:string;busy:boolean;revision:number;photosEnabled:boolean;syncing:boolean;onOpen:(day:string)=>void;onReview:(trigger:HTMLElement)=>void}){
  const [month,setMonth]=useState(()=>today.slice(0,7));
  const first=dateFor(`${month}-01`), offset=first.getDay();
  const length=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const counts=new Map(days.map(item=>[item.day,item.count]));
  function move(delta:number){setMonth(localDay(new Date(first.getFullYear(),first.getMonth()+delta,1,12)).slice(0,7));}
  return <section className="calendar-screen" aria-label="Journal calendar">
    <header className="calendar-header"><div><span className="timeline-kicker">YOUR JOURNAL</span><h1>Calendar</h1></div><button type="button" onClick={()=>setMonth(today.slice(0,7))}>Today</button></header>
    <div className="calendar-month"><button type="button" aria-label="Previous month" onClick={()=>move(-1)}><Icon name="chevron-left"/></button><h2>{first.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2><button type="button" aria-label="Next month" onClick={()=>move(1)}><Icon name="chevron-right"/></button></div>
    <div className="calendar-grid" role="group" aria-label={first.toLocaleDateString(undefined,{month:'long',year:'numeric'})}>
      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(label=><span className="calendar-weekday" key={label}>{label}</span>)}
      {Array.from({length:offset},(_,i)=><span aria-hidden="true" key={`empty-${i}`}/>)}
      {Array.from({length},(_,i)=>{const date=`${month}-${String(i+1).padStart(2,'0')}`, count=counts.get(date)??0, future=date>today;return <button type="button" key={date} disabled={busy||future} className={`calendar-date${date===today?' is-today':''}`} aria-label={`${dateFor(date).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}${count?`, ${count} ${count===1?'memory':'memories'}`:''}${future?', future date':''}`} aria-current={date===today?'date':undefined} onClick={()=>onOpen(date)}><span>{i+1}</span>{count>0&&<span className="calendar-dot" aria-hidden="true"/>}</button>;})}
    </div><p className="calendar-note"><span className="calendar-dot" aria-hidden="true"/>Original memories saved</p><button className="calendar-review" type="button" disabled={busy} onClick={event=>onReview(event.currentTarget)}>Review saved days</button>
    <MonthlySynopsis month={month} days={days} revision={revision} today={today} photosEnabled={photosEnabled} syncing={syncing}/>
  </section>;
}
