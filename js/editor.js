import { debounce, sanitizeHTML, stripHTML } from './utils.js';

const instances = new Map();
const dirtyDrafts = new Set();
const toolbar = [
  [{header:[1,2,3,false]}], ['bold','italic','underline'],
  [{list:'ordered'},{list:'bullet'}], ['blockquote','link'], ['clean']
];

window.addEventListener('beforeunload',event=>{
  if(!dirtyDrafts.size)return;
  event.preventDefault();
  event.returnValue='';
});

export const createEditor = (element, {value='',placeholder='Write here…',draftKey,onChange}={}) => {
  if(!element || !window.Quill)return null;
  const key=element.id || draftKey || `editor-${instances.size+1}`;
  const editor=new window.Quill(element,{theme:'snow',placeholder,modules:{toolbar,history:{delay:500,maxStack:100,userOnly:true}}});
  const recovered=draftKey ? sessionStorage.getItem(`editorDraft:${draftKey}`) : null;
  editor.root.innerHTML=sanitizeHTML(recovered || value || '');
  const toolbarNode=element.previousElementSibling?.classList.contains('ql-toolbar')?element.previousElementSibling:null;
  if(toolbarNode){
    const group=document.createElement('span');group.className='ql-formats';
    const undo=document.createElement('button');undo.type='button';undo.className='ql-undo';undo.setAttribute('aria-label','Undo');undo.textContent='↶';undo.addEventListener('click',()=>editor.history.undo());
    const redo=document.createElement('button');redo.type='button';redo.className='ql-redo';redo.setAttribute('aria-label','Redo');redo.textContent='↷';redo.addEventListener('click',()=>editor.history.redo());
    group.append(undo,redo);toolbarNode.append(group);
  }
  const saveDraft=debounce(()=>{
    const html=sanitizeHTML(editor.root.innerHTML);
    if(draftKey){sessionStorage.setItem(`editorDraft:${draftKey}`,html);dirtyDrafts.add(draftKey);}
    element.closest('.editor-field')?.querySelector('[data-editor-status]')?.replaceChildren(document.createTextNode(`Draft saved ${window.dayjs().format('HH:mm')} · ${stripHTML(html).split(/\s+/).filter(Boolean).length} words`));
    onChange?.(html);
  },500);
  editor.on('text-change',saveDraft); instances.set(key,editor); return editor;
};
export const editorHTML = editor => sanitizeHTML(editor?.root?.innerHTML || '');
export const clearDraft = draftKey => {if(!draftKey)return;sessionStorage.removeItem(`editorDraft:${draftKey}`);dirtyDrafts.delete(draftKey);};
export const destroyEditors = () => instances.clear();
