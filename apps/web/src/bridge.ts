import { VERSION, type Methods } from '../../../packages/contracts/bridge.ts';
declare global { interface Window { webkit?: { messageHandlers?: { journal?: { postMessage: (request: unknown) => Promise<unknown> }; phoneNavigation?: { postMessage: (state: unknown) => void } } } } }
export const isNative = () => Boolean(window.webkit?.messageHandlers?.journal);
const pendingDayReads = new Map<string, Promise<Methods['resources.day']['result']>>();
export function call<K extends keyof Methods>(method: K, params: Methods[K]['params']): Promise<Methods[K]['result']> {
  if (method === 'resources.day') {
    const dayParams = params as Methods['resources.day']['params'];
    const key = JSON.stringify(dayParams);
    const existing = pendingDayReads.get(key);
    if (existing) return existing as Promise<Methods[K]['result']>;
    const request = callNative(method, params) as Promise<Methods['resources.day']['result']>;
    pendingDayReads.set(key, request);
    void request.finally(() => { if (pendingDayReads.get(key) === request) pendingDayReads.delete(key); }).catch(() => {});
    return request as Promise<Methods[K]['result']>;
  }
  return callNative(method, params);
}
async function callNative<K extends keyof Methods>(method: K, params: Methods[K]['params']): Promise<Methods[K]['result']> {
  const native = window.webkit?.messageHandlers?.journal;
  if (!native) {
    if (method === 'system.capabilities') return { storage: 'browser-preview', contractVersion: VERSION, media: false, photos: false, calendar: false, weather: false, ai: false, crossDeviceSync: {provider:'CloudKit',state:'not-configured',message:'CloudKit sync is available only in a provisioned native app.'}, message: 'Browser preview only. Open the native app to save memories.' } as Methods[K]['result'];
    if (method === 'journal.listDays' || method === 'journal.getDay') return [] as unknown as Methods[K]['result'];
    if (method === 'draft.get') return { body: '' } as Methods[K]['result'];
    if (method === 'backup.status') return {available:false,restoredReady:false} as Methods[K]['result'];
    if (method === 'resources.status') return {photos:{enabled:false,access:'unavailable',locationContextEnabled:false},calendar:{enabled:false,access:'unavailable'}} as Methods[K]['result'];
    if (method === 'resources.day') return {photos:[],photoCount:0,events:[],photosAccess:'unavailable',calendarAccess:'unavailable',photoOrder:[],weatherHidden:false} as unknown as Methods[K]['result'];
    if (method === 'media.list') return [] as unknown as Methods[K]['result'];
    if (method === 'search.query') return {hits:[],semanticAvailable:false,semanticProvider:'unavailable',providerNotice:'Browser preview does not support semantic search.'} as Methods[K]['result'];
    throw new Error('Saving requires the Storied app.');
  }
  const requestId = crypto.randomUUID();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = method === 'backup.export' || method === 'backup.restore' || method === 'backup.openFolder' ? 3600000
    : method === 'search.query' ? 180000
    : method === 'dictation.start' ? 120000
    : method === 'interviewer.ask' || method === 'writing.generatePromptTemplate' ? 60000
    : (method === 'resources.sync' || method === 'resources.syncBatch') ? 300000
    : method === 'resources.day' ? 120000
    : 15000;
  const operation = method === 'resources.sync' ? 'Photos and calendar sync'
    : method === 'resources.day' ? 'Photos and calendar day load'
    : method === 'dictation.start' ? 'Dictation startup'
    : method === 'writing.generatePromptTemplate' ? 'AI writing inspiration'
    : method;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(operation + ' is taking longer than expected. It may still finish; check the current screen before retrying.')), deadline); });
  try {
    const raw = await Promise.race([native.postMessage({version: VERSION, requestId, method, params}), timeout]);
    if (!raw || typeof raw !== 'object') throw new Error('Invalid native response.');
    const result = raw as { version?: number; requestId?: string; result?: unknown; error?: {message?: string} };
    if (result.version !== VERSION || result.requestId !== requestId) throw new Error('Native interface version or request mismatch.');
    if (result.error) throw new Error(result.error.message || 'Native operation failed.');
    if (!('result' in result)) throw new Error('Native response is incomplete.');
    return result.result as Methods[K]['result'];
  } finally { clearTimeout(timer!); }
}
