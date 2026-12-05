import React, {useState} from 'react';
import type {Capabilities, OpenAIConnectionStatus, ResourceStatus} from '../../../../../packages/contracts/bridge.ts';
import BackupSettings from './BackupSettings.tsx';
import JournalContextSettings from './JournalContextSettings.tsx';
import SettingsSwitch from './SettingsSwitch.tsx';
import SettingsOptionRow from './SettingsOptionRow.tsx';
import WeatherLocationPicker from './WeatherLocationPicker.tsx';
import {RecentlyDeletedScreen} from './RecentlyDeleted.tsx';
import type {WeatherLocation} from '../../weather.ts';
import {palettes, type Palette} from '../../palettes.ts';

type Props = {
  palette: Palette;
  onPaletteChange: (palette: Palette) => void;
  capabilities?: Capabilities;
  resources?: ResourceStatus;
  busy: boolean;
  native: boolean;
  onResourceChange: (resource: 'photos'|'calendar', enabled: boolean) => void;
  onPhotoLocationContextChange: (enabled: boolean) => void;
  weatherLocation: WeatherLocation;
  onSetWeatherLocation: (location: WeatherLocation) => void | Promise<void>;
  openAI?: OpenAIConnectionStatus;
  onOpenAISummariesChange: (enabled: boolean) => void;
  onOpenAIVisualChange: (enabled: boolean) => void;
  onOpenAIConnectedPhotosChange: (enabled: boolean) => void;
  openAIKey: string;
  openAIKeyEditor: boolean;
  openAIMessage: string;
  onOpenAIKeyChange: (value: string) => void;
  onStartOpenAIKey: () => void;
  onSaveOpenAIKey: (event: React.FormEvent) => void;
  onCancelOpenAIKey: () => void;
  onRemoveOpenAIKey: () => void;
  onJournalContextChange: () => void;
};

export default function WorkshopSettings(props: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showRecentlyDeleted, setShowRecentlyDeleted] = useState(false);
  const {palette, onPaletteChange, capabilities, resources, busy, native, onResourceChange, onPhotoLocationContextChange, weatherLocation,
    onSetWeatherLocation, openAI, onOpenAISummariesChange, onOpenAIVisualChange, onOpenAIConnectedPhotosChange, openAIKey, openAIKeyEditor, openAIMessage,
    onOpenAIKeyChange, onStartOpenAIKey, onSaveOpenAIKey, onCancelOpenAIKey, onRemoveOpenAIKey,
    onJournalContextChange} = props;
  const toggle = (key:string) => setExpanded(value => value === key ? null : key);

  if(showRecentlyDeleted)return <section className="single-paper workshop settings-screen settings-screen--revamp recently-deleted-page" aria-labelledby="recently-deleted-page-title">
    <button type="button" className="recently-deleted-back" onClick={()=>setShowRecentlyDeleted(false)}>Back to Settings</button>
    <header className="settings-page-header"><span className="eyebrow">STORAGE</span><h1 id="recently-deleted-page-title">Recently Deleted</h1><p className="settings-page-intro">Memories are permanently removed after 7 days.</p></header>
    <RecentlyDeletedScreen native={native} onRestored={onJournalContextChange}/>
  </section>;

  const isOpen = (key:string) => expanded === key;
  const detail = (id:string, children:React.ReactNode) => <div id={id} className="settings-option-detail">{children}</div>;

  return <section className="single-paper workshop settings-screen settings-screen--revamp" aria-labelledby="settings-title">
    <header className="page-heading settings-page-header">
      <span className="eyebrow">YOUR JOURNAL</span>
      <h1 id="settings-title">Settings</h1>
      <p className="page-intro settings-page-intro">Make Storied your own</p>
    </header>

    <div className="settings-layout">
      <div className="settings-sections">
        <section className="settings-group settings-group--revamp" id="settings-features" aria-labelledby="settings-features-title">
          <header className="settings-section-heading"><div><h2 id="settings-features-title">Features</h2><p>Choose which connected sources Storied can use in your journal.</p></div></header>
          <article className="settings-card settings-feature settings-list-card">
            <SettingsOptionRow title="Photos" detail={!native ? "Available in the app" : resources?.photos.enabled ? "Connected to Apple Photos" : "Connect Apple Photos"}
              control={<SettingsSwitch label="Photos" checked={resources?.photos.enabled??false} disabled={busy||!native} onChange={enabled=>onResourceChange('photos',enabled)}/>}
              info={{id:'photos',title:'Photos',content:<>Storied can show previews from Apple Photos after you connect it. iOS asks for permission when you enable it. Limited access shows only photos you select.</>}}/>
            <SettingsOptionRow title="Photo location context" detail={!resources?.photos.enabled ? "Connect Photos first" : "Use places saved in photos"}
              control={<SettingsSwitch label="Photo location context" checked={resources?.photos.locationContextEnabled??false} disabled={busy||!native||!resources?.photos.enabled} onChange={onPhotoLocationContextChange}/>}
              info={{id:'photo-location-context',title:'Photo location context',content:<>When enabled, Storied reads place metadata saved in connected photos and uses a broad city or region label. It does not request live device location. Apple’s reverse-geocoding service receives photo coordinates to resolve that label.</>}}/>
            <SettingsOptionRow title="Calendar" detail={!native ? "Available in the app" : resources?.calendar.enabled ? "Connected to Apple Calendar" : "Connect Apple Calendar"}
              control={<SettingsSwitch label="Calendar" checked={resources?.calendar.enabled??false} disabled={busy||!native} onChange={enabled=>onResourceChange('calendar',enabled)}/>}
              info={{id:'calendar',title:'Calendar',content:<>Connecting Calendar lets Storied read events available in Apple Calendar for relevant journal days. Permission is requested when you enable it.</>}}/>
            <SettingsOptionRow title="Weather" detail={weatherLocation.name||'Choose a default city'} onPress={()=>toggle('weather')} expanded={isOpen('weather')} detailID="weather-settings"/>
            {isOpen('weather')&&detail('weather-settings',<>
              <p>Weather uses a city you choose. Storied does not use GPS. You can also choose a different city for an individual day.</p>
              <WeatherLocationPicker location={weatherLocation} locationLabel="Default weather location" changeLabel="Set new default" onSelect={onSetWeatherLocation}/>
            </>)}
          </article>
        </section>

        <section className="settings-group settings-group--revamp" id="settings-ai" aria-labelledby="settings-ai-title">
          <header className="settings-section-heading"><div><h2 id="settings-ai-title">AI features</h2><p>Manage your AI provider, writing preferences, and image descriptions.</p></div></header>
          <article className="settings-card settings-feature settings-list-card">
            <SettingsOptionRow title="OpenAI API key" detail={openAI?.configured?'Key saved on this device':'Add a key to enable AI features'}
              onPress={()=>{toggle('openai-key'); if(!openAI?.configured&&!openAIKeyEditor) onStartOpenAIKey();}} expanded={isOpen('openai-key')} detailID="openai-key-settings"/>
            {isOpen('openai-key')&&detail('openai-key-settings',<>
              <p>The key is stored in this device’s Keychain and is not included in journal backups. When saved, OpenAI powers semantic search and is the default for enabled summaries, uploaded-media image understanding, and connected Photos descriptions. Search phrases and AI-eligible journal text, media details, and visible connected Photos or Calendar context are sent to OpenAI for search. Prompt ideas send the selected source details, and AI-eligible audio memories use OpenAI for transcription first. If OpenAI is unavailable, eligible tasks fall back to on-device Apple models when supported. You can turn off summaries or image descriptions below. API use may be billed through your OpenAI account.</p>
              {!openAIKeyEditor&&<div className="settings-feature-actions"><button type="button" disabled={!native||busy} onClick={onStartOpenAIKey}>{openAI?.configured?'Replace API key':'Add API key'}</button>
                {openAI?.configured&&<button type="button" disabled={busy} onClick={onRemoveOpenAIKey}>Remove key</button>}</div>}
              {openAIKeyEditor&&<form className="openai-key-form" onSubmit={onSaveOpenAIKey}>
                <label htmlFor="openai-api-key">API key<input id="openai-api-key" type="password" value={openAIKey} onChange={event=>onOpenAIKeyChange(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus placeholder="Paste API key" disabled={!native||busy}/></label>
                <div className="actions"><button className="primary" type="submit" disabled={!native||busy||!openAIKey.trim()}>{openAI?.configured?'Verify & replace':'Verify & save'}</button><button type="button" disabled={busy} onClick={onCancelOpenAIKey}>Cancel</button></div>
              </form>}
              {openAIMessage&&<p role="status" className="small-note">{openAIMessage}</p>}
            </>)}
            <SettingsOptionRow title="Summaries" detail={!native?'Available in the app':!openAI?.configured?'Add an OpenAI API key first':'Send included content to OpenAI'}
              control={<SettingsSwitch label="OpenAI summaries" checked={openAI?.enabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAISummariesChange}/>}
              info={{id:'openai-summaries',title:'Summaries',content:<>When enabled, included journal text may be sent to OpenAI to write summaries. With a saved key, Find sends search phrases and AI-eligible text, media details, and visible connected Photos or Calendar context to OpenAI to create search vectors. Without a key, Apple Intelligence expands the query and on-device sentence embeddings rank local memories when available. API use may be billed separately.</>}}/>
            <SettingsOptionRow title="Summary style" detail="Preferences for generated summaries" onPress={()=>toggle('summary-style')} expanded={isOpen('summary-style')} detailID="summary-style-settings"/>
            {isOpen('summary-style')&&detail('summary-style-settings',<JournalContextSettings changed={onJournalContextChange}/>)}
            <SettingsOptionRow title="Image understanding" detail={!native?'Available in the app':!openAI?.configured?'Add an OpenAI API key first':'Send included content to OpenAI'}
              control={<SettingsSwitch label="Image understanding" checked={openAI?.visualEnabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAIVisualChange}/>}
              info={{id:'openai-visual',title:'Image understanding',content:<>When enabled, uploaded photos and sampled frames from uploaded videos can be sent to OpenAI for descriptions. API use may be billed separately.</>}}/>
            <SettingsOptionRow title="Connected Photos details" detail={!native?'Available in the app':!openAI?.configured?'Add an OpenAI API key first':'Send included content to OpenAI'}
              control={<SettingsSwitch label="OpenAI connected Photos descriptions" checked={openAI?.connectedPhotosVisualEnabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAIConnectedPhotosChange}/>}
              info={{id:'openai-connected-photos',title:'Connected Photos details',content:<>When enabled, Storied sends the small previews it loads for connected Photos days (up to 12 per day) to OpenAI for richer descriptions. It does not send full-resolution originals. API use may be billed separately.</>}}/>
          </article>
        </section>

        <section className="settings-group settings-group--revamp" id="settings-system" aria-labelledby="settings-system-title">
          <header className="settings-section-heading"><div><h2 id="settings-system-title">System settings</h2><p>Choose how Storied looks and manage your journal data.</p></div></header>
          <article className="settings-card settings-feature settings-list-card">
            <SettingsOptionRow title="Color palette" detail={palettes[palette].name} onPress={()=>toggle('palette')} expanded={isOpen('palette')} detailID="palette-options"/>
            {isOpen('palette')&&detail('palette-options',<div className="palette-options" role="group" aria-label="Choose an app theme">
              {(Object.entries(palettes) as [Palette, typeof palettes[Palette]][]).map(([id, option])=><button key={id} type="button" className="palette-choice" aria-pressed={palette===id} onClick={()=>onPaletteChange(id)}>
                <span className="palette-swatches" aria-hidden="true">{option.colors.map(color=><i key={color} style={{backgroundColor:color}}/>)}</span><span className="palette-copy"><strong>{option.name}</strong><small>{option.description}</small></span><span className="palette-selected">{palette===id?'Selected':''}</span>
              </button>)}
            </div>)}
            <SettingsOptionRow title="Recently Deleted" detail="Restore memories for up to 7 days" onPress={()=>setShowRecentlyDeleted(true)}/>
            <SettingsOptionRow title="Backup & restore" detail="Create or restore a journal backup" onPress={()=>toggle('backup')} expanded={isOpen('backup')} detailID="backup-settings"/>
            {isOpen('backup')&&detail('backup-settings',<BackupSettings/>)}
            <SettingsOptionRow title="Cross-device sync" detail={capabilities?.crossDeviceSync?.state==='ready'?'Available':'Setup required'} onPress={()=>toggle('sync')} expanded={isOpen('sync')} detailID="sync-settings"/>
            {isOpen('sync')&&detail('sync-settings',<p>Sync is not active until this app is provisioned with an iCloud container and CloudKit entitlements. When available, each device will keep its own journal vault and use your private iCloud database for changes.</p>)}
          </article>
        </section>
      </div>
    </div>
  </section>;
}
