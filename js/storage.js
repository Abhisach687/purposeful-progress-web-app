import { deepClone, nowISO, uid, toast, recordTitle } from './utils.js';

const ROOT_KEY = 'purposefulProgress.data.v1';
const BACKUP_KEY = 'purposefulProgress.recovery.v1';
const schemaCollections = ['actionPlans','woops','goals','dailyPlans','classroomEntries','revisionEntries','revisionSchedule','activityLog','trash'];

const defaultSettings = {
  theme:'system', reminderEnabled:true, reminderTime:'20:00', notificationsEnabled:false,
  notificationPermissionAsked:false, weekStartsOn:1, reviewIntervals:[1,3,7,14,30],
  analyticsWeights:{goalCompletion:25,planningConsistency:20,revisionFollowThrough:15,classroomFollowUp:15,improvement:10,valueAlignment:10,hhhCompleteness:5}
};

export const createDefaultData = () => ({
  schemaVersion:1,
  profile:{name:'',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',createdAt:nowISO()},
  settings:deepClone(defaultSettings),
  onboarding:{started:false,completed:false,skipped:false,step:0},
  values:{selected:[],quizAttempts:[]},
  actionPlans:[], woops:[], goals:[], dailyPlans:[], classroomEntries:[], revisionEntries:[], revisionSchedule:[], activityLog:[], trash:[]
});

const safeParse = raw => { try { return JSON.parse(raw); } catch { return null; } };
const ensureRecord = (record) => ({id:record.id || uid(),createdAt:record.createdAt || nowISO(),updatedAt:record.updatedAt || nowISO(),archivedAt:record.archivedAt || null,deletedAt:record.deletedAt || null,status:record.status || 'active',...record});

export const validateRoot = input => {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {valid:false,errors:['Root data must be a JSON object.']};
  if (Number(input.schemaVersion) !== 1) errors.push('Only schemaVersion 1 is supported.');
  schemaCollections.forEach(key => { if (input[key] != null && !Array.isArray(input[key])) errors.push(`${key} must be an array.`); });
  if (input.values && (!Array.isArray(input.values.selected) || !Array.isArray(input.values.quizAttempts))) errors.push('values must contain selected and quizAttempts arrays.');
  const stringified = JSON.stringify(input).toLowerCase();
  if (/<script\b|javascript:|onerror\s*=|onload\s*=/i.test(stringified)) errors.push('Imported data contains script-like content and was rejected.');
  return {valid:!errors.length,errors};
};

export const normalizeData = input => {
  const base = createDefaultData(); const data = {...base,...deepClone(input)};
  data.profile = {...base.profile,...(input?.profile||{})};
  data.settings = {...base.settings,...(input?.settings||{}),analyticsWeights:{...base.settings.analyticsWeights,...(input?.settings?.analyticsWeights||{})}};
  data.onboarding = {...base.onboarding,...(input?.onboarding||{})};
  data.values = {selected:Array.isArray(input?.values?.selected)?input.values.selected:[],quizAttempts:Array.isArray(input?.values?.quizAttempts)?input.values.quizAttempts:[]};
  schemaCollections.forEach(key => { data[key] = Array.isArray(input?.[key]) ? input[key].map(ensureRecord) : []; });
  const ids = new Set();
  for (const key of schemaCollections.filter(k=>!['activityLog','trash'].includes(k))) {
    data[key] = data[key].map(item => { if (ids.has(item.id)) return {...item,id:uid(),updatedAt:nowISO()}; ids.add(item.id); return item; });
  }
  return data;
};

let cache = null;
export const loadData = () => {
  if (cache) return deepClone(cache);
  const parsed = safeParse(localStorage.getItem(ROOT_KEY));
  if (parsed) {
    const check = validateRoot(parsed);
    if (check.valid) cache = normalizeData(parsed);
    else {
      localStorage.setItem(BACKUP_KEY, localStorage.getItem(ROOT_KEY));
      cache = createDefaultData();
      toast('Stored data was corrupt and a recovery copy was preserved.', 'warning');
    }
  } else cache = createDefaultData();
  saveData(cache, false);
  return deepClone(cache);
};

export const saveData = (data, showError=true) => {
  const normalized = normalizeData(data);
  try {
    localStorage.setItem(ROOT_KEY, JSON.stringify(normalized)); cache = normalized; window.dispatchEvent(new CustomEvent('app:datachange')); return true;
  } catch (error) {
    if (showError) toast(error?.name === 'QuotaExceededError' ? 'Browser storage is full. Export a backup and remove old records.' : 'Data could not be saved.', 'error', 6000);
    return false;
  }
};
export const replaceData = data => { cache = normalizeData(data); saveData(cache); return deepClone(cache); };
export const getData = () => deepClone(cache || loadData());
export const updateData = (mutator) => { const draft = getData(); const result = mutator(draft) || draft; saveData(result); return getData(); };

export const logActivity = (data, action, type, record, details='') => {
  data.activityLog.unshift(ensureRecord({action,type,recordId:record?.id || null,title:record ? recordTitle(record,type) : '',details,status:'logged'}));
  data.activityLog = data.activityLog.slice(0,1500);
};

export const collectionForType = type => ({actionPlan:'actionPlans',woop:'woops',goal:'goals',dailyPlan:'dailyPlans',classroom:'classroomEntries',revision:'revisionEntries',review:'revisionSchedule',valuesAttempt:'values.quizAttempts'}[type] || type);

export const listRecords = (collection, {includeArchived=false,includeDeleted=false}={}) => {
  const data = getData(); const items = collection === 'values.quizAttempts' ? data.values.quizAttempts : data[collection] || [];
  return items.filter(item => (includeArchived || !item.archivedAt) && (includeDeleted || !item.deletedAt));
};
export const findRecord = (collection,id) => listRecords(collection,{includeArchived:true,includeDeleted:true}).find(x=>x.id===id) || null;

export const upsertRecord = (collection, record, activityType=collection) => updateData(data => {
  const items = collection === 'values.quizAttempts' ? data.values.quizAttempts : data[collection];
  const index = items.findIndex(x=>x.id===record.id); const timestamp = nowISO();
  const next = ensureRecord({...record,updatedAt:timestamp,createdAt:index>=0?items[index].createdAt:(record.createdAt||timestamp)});
  if (index>=0) { items[index]=next; logActivity(data,'Edited',activityType,next); }
  else { items.unshift(next); logActivity(data,'Created',activityType,next); }
  return data;
});

export const archiveRecord = (collection,id,activityType=collection) => updateData(data => {
  const items = data[collection]; const item=items.find(x=>x.id===id); if(!item)return data;
  item.archivedAt=nowISO(); item.status='archived'; item.updatedAt=nowISO(); logActivity(data,'Archived',activityType,item); return data;
});
export const restoreRecord = (collection,id,activityType=collection) => updateData(data => {
  const items=data[collection]; const item=items.find(x=>x.id===id); if(!item)return data;
  item.archivedAt=null; item.deletedAt=null; item.status=item.previousStatus||'active'; item.updatedAt=nowISO();
  data.trash=data.trash.filter(x=>!(x.recordId===id && x.collection===collection)); logActivity(data,'Restored',activityType,item); return data;
});
export const softDeleteRecord = (collection,id,activityType=collection) => updateData(data => {
  const items=data[collection]; const item=items.find(x=>x.id===id); if(!item)return data;
  item.previousStatus=item.status; item.deletedAt=nowISO(); item.updatedAt=nowISO();
  data.trash.unshift(ensureRecord({recordId:id,collection,type:activityType,title:recordTitle(item,activityType),deletedAt:item.deletedAt,status:'deleted'}));
  logActivity(data,'Deleted',activityType,item); return data;
});
export const permanentlyDeleteRecord = (collection,id) => updateData(data => {
  data[collection]=(data[collection]||[]).filter(x=>x.id!==id); data.trash=data.trash.filter(x=>!(x.recordId===id&&x.collection===collection)); return data;
});
export const duplicateRecord = (collection,id,activityType=collection) => updateData(data => {
  const source=data[collection].find(x=>x.id===id); if(!source)return data;
  const copy=ensureRecord({...deepClone(source),id:uid(),title:source.title?`${source.title} (copy)`:source.title,wishTitle:source.wishTitle?`${source.wishTitle} (copy)`:source.wishTitle,createdAt:nowISO(),updatedAt:nowISO(),completedAt:null,archivedAt:null,deletedAt:null,status:'draft'});
  data[collection].unshift(copy); logActivity(data,'Created',activityType,copy,'Duplicated from another record.'); return data;
});

export const exportData = (recordType='all') => {
  const data=getData(); if(recordType==='all')return deepClone(data);
  if(recordType==='values')return {schemaVersion:1,values:deepClone(data.values)};
  return {schemaVersion:1,[recordType]:deepClone(data[recordType]||[])};
};
export const previewImport = input => {
  const check=validateRoot(input); const counts={};
  if(check.valid) Object.entries(input).forEach(([k,v])=>{ if(Array.isArray(v))counts[k]=v.length; else if(k==='values')counts.values=(v.selected?.length||0)+(v.quizAttempts?.length||0); });
  return {...check,counts};
};
export const importData = (input, mode='merge') => {
  const check=validateRoot(input); if(!check.valid)throw new Error(check.errors.join(' '));
  if(mode==='replace')return replaceData(input);
  return updateData(data => {
    if(input.profile)data.profile={...data.profile,...input.profile};
    if(input.settings)data.settings={...data.settings,...input.settings};
    if(input.values){
      const selectedMap=new Map(data.values.selected.map(x=>[x.id||x.name,x])); (input.values.selected||[]).forEach(x=>selectedMap.set(x.id||x.name,x)); data.values.selected=[...selectedMap.values()];
      const ids=new Set(data.values.quizAttempts.map(x=>x.id)); (input.values.quizAttempts||[]).forEach(x=>{ const item=ensureRecord(x); if(ids.has(item.id))item.id=uid(); data.values.quizAttempts.push(item); });
    }
    schemaCollections.filter(k=>!['activityLog','trash'].includes(k)).forEach(key=>{
      if(!Array.isArray(input[key]))return; const ids=new Set(data[key].map(x=>x.id)); input[key].forEach(x=>{const item=ensureRecord(x); if(ids.has(item.id))item.id=uid(); data[key].push(item); ids.add(item.id);});
    });
    logActivity(data,'Imported','data',{id:null,title:'JSON import'},mode); return data;
  });
};
export const resetAll = () => replaceData(createDefaultData());
export const storageKeys = {ROOT_KEY,BACKUP_KEY};
