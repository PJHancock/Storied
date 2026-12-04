import {useRef,useState} from 'react';
import type {KeyboardEvent,ReactNode,TouchEvent} from 'react';

type Props<T>={
  items:T[];
  getKey:(item:T)=>string;
  label:string;
  renderItem:(item:T,index:number)=>ReactNode;
  className?:string;
  disabled?:boolean;
  selectedKey?:string|null;
  onSelectedKeyChange?:(key:string)=>void;
};

export default function SwipeGallery<T>({items,getKey,label,renderItem,className='',disabled=false,selectedKey,onSelectedKeyChange}:Props<T>){
  const [position,setPosition]=useState(0);
  const touchStart=useRef<{x:number;y:number}|null>(null);
  const selectedIndex=selectedKey?items.findIndex(item=>getKey(item)===selectedKey):-1;
  const index=selectedIndex>=0?selectedIndex:Math.min(position,Math.max(0,items.length-1));

  function show(next:number){
    if(!items.length)return;
    const bounded=(next+items.length)%items.length;
    setPosition(bounded);
    onSelectedKeyChange?.(getKey(items[bounded]));
  }
  function onTouchStart(event:TouchEvent<HTMLDivElement>){
    const touch=event.touches[0];
    if(touch)touchStart.current={x:touch.clientX,y:touch.clientY};
  }
  function onTouchEnd(event:TouchEvent<HTMLDivElement>){
    const start=touchStart.current;touchStart.current=null;
    const touch=event.changedTouches[0];
    if(!start||!touch||disabled)return;
    const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
    if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.15)show(index+(dx<0?1:-1));
  }
  function onKeyDown(event:KeyboardEvent<HTMLDivElement>){
    if(disabled||items.length<2)return;
    if(event.key==='ArrowRight'){event.preventDefault();show(index+1);}
    if(event.key==='ArrowLeft'){event.preventDefault();show(index-1);}
  }

  if(!items.length)return null;
  return <section className={`image-gallery ${className}`} role="region" aria-roledescription="carousel" aria-label={label}>
    <div className="image-gallery-stage" tabIndex={items.length>1?0:undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onKeyDown={onKeyDown}>
      {renderItem(items[index],index)}
    </div>
    {items.length>1&&<nav className="image-gallery-controls" aria-label={`${label} navigation`}>
      <button type="button" aria-label="Previous photo" disabled={disabled} onClick={()=>show(index-1)}>‹</button>
      <span aria-live="polite">{index+1} of {items.length}</span>
      <button type="button" aria-label="Next photo" disabled={disabled} onClick={()=>show(index+1)}>›</button>
    </nav>}
  </section>;
}
