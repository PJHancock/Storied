import React, {useState} from 'react';
import type {Capabilities, OpenAIConnectionStatus, ResourceStatus} from '../../../packages/contracts/bridge';
import BackupSettings from './BackupSettings';
import JournalContextSettings from './JournalContextSettings';
import SettingsSwitch from './SettingsSwitch';
import SettingsOptionRow from './SettingsOptionRow';
import {Icon} from './Icons';
import WeatherLocationPicker from './WeatherLocationPicker';
import {RecentlyDeletedScreen} from './RecentlyDeleted';
import type {WeatherLocation} from './weather';
import {palettes, type Palette} from './palettes';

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

  if(showRecentlyDeleted)return <section className="single-paper workshop recently-deleted-page" aria-labelledby="recently-deleted-page-title">
    <button type="button" className="recently-deleted-back" onClick={()=>setShowRecentlyDeleted(false)}><Icon name="chevron-left" size={17}/> <span>Settings</span></button>
    <span className="eyebrow">SETTINGS</span>
    <h1 id="recently-deleted-page-title">Recently Deleted</h1>
    <p className="settings-page-intro">Memories are permanently removed after 7 days.</p>
    <RecentlyDeletedScreen native={native} onRestored={onJournalContextChange}/>
  </section>;

  const isOpen = (key:string) => expanded === key;
  const detail = (id:string, children:React.ReactNode) => <div id={id} className="settings-option-detail">{children}</div>;

  return <section className="single-paper workshop settings-screen" aria-labelledby="settings-title">
    <header className="settings-page-header">
      <div className="settings-brand"><Icon name="book" size={27}/><span>Storied</span></div>
      <div className="settings-header-copy"><h1 id="settings-title">Settings</h1><p className="settings-page-intro">Make Storied your own</p></div>
    </header>

    <section className="settings-group" aria-labelledby="settings-connected-title">
      <h2 className="settings-group-title" id="settings-connected-title">CONNECTED APPS</h2>
      <article className="settings-card settings-feature settings-list-card">
        <SettingsOptionRow icon="image" title="Photos" detail={resources?.photos.enabled?'Connected':'Off'}
          control={<SettingsSwitch label="Photos" checked={resources?.photos.enabled??false} disabled={busy||!native} onChange={enabled=>onResourceChange('photos',enabled)}/>}
          info={{id:'photos',title:'Photos',content:<>Storied can show previews from Apple Photos after you connect it. iOS asks for permission when you enable it. Limited access shows only photos you select.</>}}/>
        <SettingsOptionRow icon="image" title="Photo location context" detail={resources?.photos.locationContextEnabled?'On':'Off'}
          control={<SettingsSwitch label="Photo location context" checked={resources?.photos.locationContextEnabled??false} disabled={busy||!native||!resources?.photos.enabled} onChange={onPhotoLocationContextChange}/>}
          info={{id:'photo-location-context',title:'Photo location context',content:<>When enabled, Storied reads place metadata saved in connected photos and uses a broad city or region label. It does not request live device location. Apple’s reverse-geocoding service receives photo coordinates to resolve that label.</>}}/>
        <SettingsOptionRow icon="calendar" title="Calendar" detail={resources?.calendar.enabled?'Connected':'Off'}
          control={<SettingsSwitch label="Calendar" checked={resources?.calendar.enabled??false} disabled={busy||!native} onChange={enabled=>onResourceChange('calendar',enabled)}/>}
          info={{id:'calendar',title:'Calendar',content:<>Connecting Calendar lets Storied read events available in Apple Calendar for relevant journal days. Permission is requested when you enable it.</>}}/>
        <SettingsOptionRow icon="cloud" title="Weather" detail={weatherLocation.name||'Choose a default city'} onPress={()=>toggle('weather')} expanded={isOpen('weather')} detailID="weather-settings"/>
        {isOpen('weather')&&detail('weather-settings',<>
          <p>Weather uses a city you choose. Storied does not use GPS. You can also choose a different city for an individual day.</p>
          <WeatherLocationPicker location={weatherLocation} locationLabel="Default weather location" changeLabel="Set new default" onSelect={onSetWeatherLocation}/>
        </>)}
      </article>
    </section>

    <section className="settings-group" aria-labelledby="settings-ai-title">
      <h2 className="settings-group-title" id="settings-ai-title">WRITING &amp; AI</h2>
      <article className="settings-card settings-feature settings-list-card">
        <SettingsOptionRow icon="sparkles" title="OpenAI API key" detail={openAI?.configured?'Key saved on this device':'Add a key to enable AI features'}
          onPress={()=>{toggle('openai-key'); if(!openAI?.configured&&!openAIKeyEditor) onStartOpenAIKey();}} expanded={isOpen('openai-key')} detailID="openai-key-settings"/>
        {isOpen('openai-key')&&detail('openai-key-settings',<>
          <p>The key is stored in this device’s Keychain and is not included in journal backups. API use may be billed through your OpenAI account.</p>
          {!openAIKeyEditor&&<div className="settings-feature-actions"><button type="button" disabled={!native||busy} onClick={onStartOpenAIKey}>{openAI?.configured?'Replace API key':'Add API key'}</button>
            {openAI?.configured&&<button type="button" disabled={busy} onClick={onRemoveOpenAIKey}>Remove key</button>}</div>}
          {openAIKeyEditor&&<form className="openai-key-form" onSubmit={onSaveOpenAIKey}>
            <label htmlFor="openai-api-key">API key<input id="openai-api-key" type="password" value={openAIKey} onChange={event=>onOpenAIKeyChange(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus placeholder="Paste API key" disabled={!native||busy}/></label>
            <div className="actions"><button className="primary" type="submit" disabled={!native||busy||!openAIKey.trim()}>{openAI?.configured?'Verify & replace':'Verify & save'}</button><button type="button" disabled={busy} onClick={onCancelOpenAIKey}>Cancel</button></div>
          </form>}
          {openAIMessage&&<p role="status" className="small-note">{openAIMessage}</p>}
        </>)}
        <SettingsOptionRow icon="sparkles" title="OpenAI summaries" detail={!openAI?.configured?'API key needed':openAI.enabled?'On':'Off'}
          control={<SettingsSwitch label="OpenAI summaries" checked={openAI?.enabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAISummariesChange}/>}
          info={{id:'openai-summaries',title:'OpenAI summaries',content:<>When enabled, included journal text may be sent to OpenAI to write summaries. Search embeddings are generated on this device from saved text and extracted media text. API use may be billed separately.</>}}/>
        <SettingsOptionRow icon="image" title="Image understanding" detail={!openAI?.configured?'API key needed':openAI.visualEnabled?'On':'Off'}
          control={<SettingsSwitch label="Image understanding" checked={openAI?.visualEnabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAIVisualChange}/>}
          info={{id:'openai-visual',title:'Image understanding',content:<>When enabled, uploaded photos and sampled frames from uploaded videos can be sent to OpenAI for descriptions. API use may be billed separately.</>}}/>
        <SettingsOptionRow icon="image" title="Connected Photos details" detail={!openAI?.configured?'API key needed':openAI.connectedPhotosVisualEnabled?'On':'Off'}
          control={<SettingsSwitch label="OpenAI connected Photos descriptions" checked={openAI?.connectedPhotosVisualEnabled??false} disabled={!native||busy||!openAI?.configured} onChange={onOpenAIConnectedPhotosChange}/>}
          info={{id:'openai-connected-photos',title:'Connected Photos details',content:<>When enabled, Storied sends the small previews it loads for connected Photos days (up to 12 per day) to OpenAI for richer descriptions. It does not send full-resolution originals. API use may be billed separately.</>}}/>
        <SettingsOptionRow icon="book" title="Summary style" detail="Preferences for generated summaries" onPress={()=>toggle('summary-style')} expanded={isOpen('summary-style')} detailID="summary-style-settings"/>
        {isOpen('summary-style')&&detail('summary-style-settings',<JournalContextSettings changed={onJournalContextChange}/>)}
      </article>
    </section>

    <section className="settings-group" aria-labelledby="settings-appearance-title">
      <h2 className="settings-group-title" id="settings-appearance-title">APPEARANCE</h2>
      <article className="settings-card settings-feature settings-list-card">
        <SettingsOptionRow icon="settings" title="Color palette" detail={palettes[palette].name} onPress={()=>toggle('palette')} expanded={isOpen('palette')} detailID="palette-options"/>
        {isOpen('palette')&&detail('palette-options',<div className="palette-options" role="group" aria-label="Choose an app theme">
          {(Object.entries(palettes) as [Palette, typeof palettes[Palette]][]).map(([id, option])=><button key={id} type="button" className="palette-choice" aria-pressed={palette===id} onClick={()=>onPaletteChange(id)}>
            <span className="palette-swatches" aria-hidden="true">{option.colors.map(color=><i key={color} style={{backgroundColor:color}}/>)}</span><span className="palette-copy"><strong>{option.name}</strong><small>{option.description}</small></span><span className="palette-selected">{palette===id?'Selected':''}</span>
          </button>)}
        </div>)}
      </article>
    </section>

    <section className="settings-group" aria-labelledby="settings-device-title">
      <h2 className="settings-group-title" id="settings-device-title">PRIVACY &amp; DEVICE</h2>
      <article className="settings-card settings-feature settings-list-card">
        <SettingsOptionRow icon="cloud" title="Backup & restore" detail="Create or restore a journal backup" onPress={()=>toggle('backup')} expanded={isOpen('backup')} detailID="backup-settings"/>
        {isOpen('backup')&&detail('backup-settings',<BackupSettings/>)}
        <SettingsOptionRow icon="layers" title="Recently Deleted" detail="Restore memories for up to 7 days" onPress={()=>setShowRecentlyDeleted(true)}/>
        <SettingsOptionRow icon="cloud" title="Cross-device sync" detail={capabilities?.crossDeviceSync?.state==='ready'?'Available':'Setup required'} onPress={()=>toggle('sync')} expanded={isOpen('sync')} detailID="sync-settings"/>
        {isOpen('sync')&&detail('sync-settings',<p>Sync is not active until this app is provisioned with an iCloud container and CloudKit entitlements. When available, each device will keep its own journal vault and use your private iCloud database for changes.</p>)}
      </article>
    </section>
  </section>;
}
