import React, {useId, useState} from 'react';
import {searchWeatherLocations, type WeatherLocation} from '../../weather.ts';

type Props = {
  location: WeatherLocation;
  locationLabel: string;
  changeLabel: string;
  description?: string;
  compact?: boolean;
  onSelect: (location: WeatherLocation) => void | Promise<void>;
  onReset?: () => void | Promise<void>;
};

export default function WeatherLocationPicker({location, locationLabel, changeLabel, description, compact = false, onSelect, onReset}: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [message, setMessage] = useState('');
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    setMessage('');
    setResults([]);
    try {
      const places = await searchWeatherLocations(query);
      setResults(places);
      if (!places.length) setMessage('No matching places. Try adding a state or country.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not search for weather locations.');
    } finally {
      setSearching(false);
    }
  }

  async function choose(place: WeatherLocation) {
    setSaving(true);
    setMessage('');
    try {
      await onSelect(place);
      setOpen(false);
      setQuery('');
      setResults([]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this weather location.');
    } finally {
      setSaving(false);
    }
  }

  async function reset() {
    if (!onReset) return;
    setSaving(true);
    setMessage('');
    try {
      await onReset();
      setOpen(false);
      setQuery('');
      setResults([]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not restore the default location.');
    } finally {
      setSaving(false);
    }
  }

  return <div className={`weather-location-picker${compact?' weather-location-picker--compact':''}`}>
    {!compact&&<div className="weather-location-current">
      <div><span>{locationLabel}</span><strong>{location.name}</strong>{description&&<small>{description}</small>}</div>
      <div className="weather-location-actions">
        <button type="button" disabled={saving} aria-expanded={open} aria-controls={`${id}-search`} onClick={()=>{setOpen(value=>!value);setMessage('');setResults([]);setQuery('');}}>{open?'Close search':changeLabel}</button>
        {onReset&&<button type="button" disabled={saving} onClick={()=>void reset()}>Use default</button>}
      </div>
    </div>}
    {compact&&<div className="weather-location-actions">
      <button type="button" disabled={saving} aria-expanded={open} aria-controls={`${id}-search`} onClick={()=>{setOpen(value=>!value);setMessage('');setResults([]);setQuery('');}}>{open?'Close search':changeLabel}</button>
      {open&&onReset&&<button type="button" disabled={saving} onClick={()=>void reset()}>Use default</button>}
    </div>}
    {open&&<form id={`${id}-search`} className="weather-location-search" onSubmit={event=>void search(event)}>
      <label htmlFor={`${id}-query`}>Search for a place
        <input id={`${id}-query`} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="City, state, or country" autoComplete="off" autoFocus disabled={searching||saving}/>
      </label>
      <button type="submit" disabled={searching||saving||!query.trim()}>{searching?'Searching…':'Search'}</button>
      {message&&<small role="status">{message}</small>}
      {results.length>0&&<ul className="weather-location-results" aria-label="Weather location search results">
        {results.map((place,index)=><li key={`${place.latitude},${place.longitude},${index}`}>
          <button type="button" disabled={saving} onClick={()=>void choose(place)}>{place.name}</button>
        </li>)}
      </ul>}
    </form>}
  </div>;
}
