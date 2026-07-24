import { getData, updateData, upsertRecord } from './storage.js';
import { arrayify, escapeHTML, formatDate, openModal, renderEmpty, toast, uid, nowISO, getFormData, confirmDialog } from './utils.js';

let quizData=null;
const descriptions={Achievement:'Pursuing meaningful standards and completing challenging work.',Adventure:'Welcoming exploration, novelty and constructive uncertainty.',Autonomy:'Having meaningful choice and ownership over decisions.',Balance:'Protecting sustainable attention across important areas of life.',Compassion:'Responding to suffering with understanding and care.',Community:'Contributing to belonging and shared wellbeing.',Creativity:'Developing original and useful ideas or expressions.',Curiosity:'Seeking understanding through questions and exploration.',Discipline:'Following through through structure and repeated action.',Family:'Honouring important family relationships and responsibilities.',Freedom:'Preserving meaningful choice and self-direction.',Growth:'Developing skills, maturity and capability over time.',Health:'Supporting physical and mental wellbeing.',Honesty:'Acting truthfully and transparently.',Knowledge:'Building accurate and useful understanding.',Leadership:'Helping people find direction and coordinate action.',Learning:'Deepening understanding through study and experience.',Loyalty:'Maintaining trustworthy commitments and relationships.',Recognition:'Valuing acknowledgement for contribution or excellence.',Responsibility:'Being dependable and accountable for choices.',Security:'Protecting safety and essential resources.',Service:'Using effort or skill to benefit others.',Spirituality:'Connecting choices to meaning beyond immediate self-interest.',Stability:'Creating dependable routines and foundations.',Teamwork:'Cooperating toward shared outcomes.'};

const loadQuiz=async()=>quizData||(quizData=await fetch('./data/values-quiz.json').then(r=>{if(!r.ok)throw new Error('Values quiz could not be loaded.');return r.json();}));

export const renderValues = async (container,params={}) => {
  const data=getData(); const selected=data.values.selected||[]; const attempts=[...(data.values.quizAttempts||[])].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  container.innerHTML=`
    <div class="page-header"><div><h2>Personal Values</h2><p>Use the reflective quiz, then confirm and describe the values that matter most. Results support planning; they are not a psychological diagnosis.</p></div><div class="page-actions"><button class="btn btn-primary" data-start-quiz><i data-lucide="list-checks"></i>${attempts.length?'Retake':'Take'} Values Quiz</button><button class="btn btn-secondary" data-add-custom><i data-lucide="plus"></i>Add Custom Value</button></div></div>
    <div class="notice notice-info"><p><strong>Reflective limitation:</strong> Scores show how your responses map to this questionnaire. They do not diagnose personality, mental health, ability or worth.</p></div>
    <section class="card"><div class="card-header"><div><h3>Your confirmed values</h3><p>Order matters: the first item is treated as your highest current priority.</p></div></div>
      <div id="selected-values">${selected.length?selected.map((v,i)=>valueRow(v,i,selected.length)).join(''):renderEmpty('No values confirmed','Complete the quiz or add a custom value.','heart')}</div>
    </section>
    <section class="card"><div class="card-header"><div><h3>Quiz history</h3><p>Previous attempts remain available so ranking changes can be reviewed.</p></div></div>
      ${attempts.length?`<div class="table-wrap"><table><thead><tr><th>Date</th><th>Top five</th><th>Scoring</th><th>Actions</th></tr></thead><tbody>${attempts.map(a=>`<tr><td>${formatDate(a.createdAt)}</td><td>${(a.ranked||[]).slice(0,5).map(x=>escapeHTML(x.name)).join(', ')}</td><td>${Object.keys(a.answers||{}).length} responses; weighted value totals</td><td><button class="btn btn-secondary btn-sm" data-view-attempt="${a.id}">View</button></td></tr>`).join('')}</tbody></table></div>`:renderEmpty('No quiz attempts','Your completed assessments will appear here.','history')}
    </section>`;
  bindValues(container); window.lucide?.createIcons(); if(params.quiz==='1')startQuiz();
};

const valueRow=(v,index,total)=>`<div class="rank-item"><div class="rank-number">${index+1}</div><div><strong>${escapeHTML(v.name)}</strong><p class="small muted" style="margin:3px 0 0">${escapeHTML(v.description||descriptions[v.name]||'Add your own description of what this value means.')}</p></div><div class="actions"><button class="btn btn-ghost btn-sm" data-value-up="${v.id}" ${index===0?'disabled':''} aria-label="Move up"><i data-lucide="arrow-up"></i></button><button class="btn btn-ghost btn-sm" data-value-down="${v.id}" ${index===total-1?'disabled':''} aria-label="Move down"><i data-lucide="arrow-down"></i></button><button class="btn btn-secondary btn-sm" data-edit-value="${v.id}">Edit</button><button class="btn btn-ghost btn-sm" data-remove-value="${v.id}">Remove</button></div></div>`;

const bindValues=container=>{
  container.querySelector('[data-start-quiz]')?.addEventListener('click',startQuiz);
  container.querySelector('[data-add-custom]')?.addEventListener('click',()=>editValue());
  container.querySelectorAll('[data-edit-value]').forEach(b=>b.addEventListener('click',()=>editValue(b.dataset.editValue)));
  container.querySelectorAll('[data-remove-value]').forEach(b=>b.addEventListener('click',async()=>{if(await confirmDialog({title:'Remove value?',message:'Existing goals keep their saved explanations, but this value will no longer be available for new connections.',confirmText:'Remove',danger:true})){updateData(d=>{d.values.selected=d.values.selected.filter(v=>v.id!==b.dataset.removeValue);return d;});renderValues(container);}}));
  container.querySelectorAll('[data-value-up],[data-value-down]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.valueUp||b.dataset.valueDown;updateData(d=>{const list=d.values.selected;const i=list.findIndex(v=>v.id===id);const j=i+(b.dataset.valueUp?-1:1);if(j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];list.forEach((v,k)=>v.rank=k+1);return d;});renderValues(container);}));
  container.querySelectorAll('[data-view-attempt]').forEach(b=>b.addEventListener('click',()=>viewAttempt(b.dataset.viewAttempt)));
};

const editValue=id=>{
  const data=getData(); const value=data.values.selected.find(v=>v.id===id)||{id:uid(),name:'',description:'',custom:true};
  openModal({title:id?'Edit value':'Add custom value',body:`<form id="value-form" class="form-grid"><div class="field full"><label for="value-name">Value name</label><input id="value-name" name="name" value="${escapeHTML(value.name)}" required maxlength="60"></div><div class="field full"><label for="value-description">What does this mean to you?</label><textarea id="value-description" name="description" maxlength="500">${escapeHTML(value.description||'')}</textarea></div></form>`,footer:`<button class="btn btn-secondary" data-close-modal>Cancel</button><button class="btn btn-primary" form="value-form">Save Value</button>`,onOpen:(root,close)=>{
    root.querySelectorAll('[data-close-modal]').forEach(x=>x.addEventListener('click',close)); root.querySelector('#value-form').addEventListener('submit',e=>{e.preventDefault();const fd=getFormData(e.currentTarget);if(!fd.name.trim())return;updateData(d=>{const i=d.values.selected.findIndex(v=>v.id===value.id);const next={...value,name:fd.name.trim(),description:fd.description.trim()||descriptions[fd.name.trim()]||'',rank:i>=0?d.values.selected[i].rank:d.values.selected.length+1};if(i>=0)d.values.selected[i]=next;else d.values.selected.push(next);return d;});close();toast('Value saved.','success');renderValues(document.querySelector('#main-content'));});
  }});
};

const startQuiz=async()=>{
  try{await loadQuiz();}catch(e){toast(e.message,'error');return;}
  const saved=JSON.parse(sessionStorage.getItem('valuesQuizProgress')||'null')||{index:0,answers:{}}; renderQuizStep(saved);
};
const renderQuizStep=state=>{
  const batch=5,total=quizData.questions.length,start=state.index,end=Math.min(total,start+batch); const questions=quizData.questions.slice(start,end);
  openModal({title:`Values quiz · ${start+1}–${end} of ${total}`,wide:true,body:`<div class="progress-label"><span>Quiz progress</span><strong>${Math.round(start/total*100)}%</strong></div><div class="progress"><span style="width:${start/total*100}%"></span></div><form id="quiz-form" style="margin-top:20px">${questions.map((q,qi)=>`<fieldset class="quiz-question"><legend>${start+qi+1}. ${escapeHTML(q.text)}</legend><div class="scale-options">${quizData.scale.map((label,i)=>`<div class="scale-option"><input type="radio" id="${q.id}-${i+1}" name="${q.id}" value="${i+1}" ${String(state.answers[q.id])===String(i+1)?'checked':''} required><label for="${q.id}-${i+1}">${escapeHTML(label)}</label></div>`).join('')}</div></fieldset>`).join('')}</form>`,footer:`${start?'<button class="btn btn-secondary" data-quiz-back>Back</button>':''}<button class="btn btn-primary" form="quiz-form">${end===total?'Calculate Results':'Next'}</button>`,onOpen:(root,close)=>{
    root.querySelector('[data-quiz-back]')?.addEventListener('click',()=>{close();renderQuizStep({...state,index:Math.max(0,start-batch)});});
    root.querySelector('#quiz-form').addEventListener('submit',e=>{e.preventDefault();const fd=getFormData(e.currentTarget);const next={index:end,answers:{...state.answers,...fd}};sessionStorage.setItem('valuesQuizProgress',JSON.stringify(next));close();if(end<total)renderQuizStep(next);else finishQuiz(next.answers);});
  }});
};

const finishQuiz=answers=>{
  const scores=Object.fromEntries(quizData.values.map(v=>[v,0]));
  quizData.questions.forEach(q=>{const response=Number(answers[q.id]||3);const centred=response-3;Object.entries(q.weights).forEach(([value,weight])=>scores[value]+=centred*Number(weight));});
  const ranked=Object.entries(scores).map(([name,score])=>({name,score})).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
  const attempt={id:uid(),answers,scores,ranked,status:'completed',createdAt:nowISO(),updatedAt:nowISO()};
  upsertRecord('values.quizAttempts',attempt,'valuesAttempt');sessionStorage.removeItem('valuesQuizProgress');chooseValues(attempt);
};

const chooseValues=attempt=>{
  const current=getData().values.selected; const defaults=new Set(current.length?current.map(v=>v.name):attempt.ranked.slice(0,5).map(v=>v.name));
  openModal({title:'Confirm your values',wide:true,body:`<div class="notice notice-info"><p>The score is a weighted sum of how strongly each response supported or opposed each value. Confirm, replace and later reorder your choices.</p></div><form id="confirm-values" style="margin-top:16px"><div class="grid grid-2">${attempt.ranked.map((r,i)=>`<label class="record-card checkbox-row"><input type="checkbox" name="values[]" value="${escapeHTML(r.name)}" ${defaults.has(r.name)?'checked':''}><span><strong>#${i+1} ${escapeHTML(r.name)}</strong><br><span class="small muted">Weighted score: ${r.score}</span></span></label>`).join('')}</div><p class="help">Choose approximately five values. You can add a custom value later.</p></form>`,footer:`<button class="btn btn-primary" form="confirm-values">Save Selected Values</button>`,onOpen:(root,close)=>{root.querySelector('#confirm-values').addEventListener('submit',e=>{e.preventDefault();const names=arrayify(getFormData(e.currentTarget).values);if(!names.length){toast('Select at least one value.','warning');return;}updateData(d=>{const old=new Map(d.values.selected.map(v=>[v.name,v]));d.values.selected=names.map((name,index)=>old.get(name)||{id:uid(),name,description:descriptions[name]||'',rank:index+1,score:attempt.scores[name],custom:false});d.values.selected.forEach((v,i)=>{v.rank=i+1;v.score=attempt.scores[v.name]??v.score;});const a=d.values.quizAttempts.find(x=>x.id===attempt.id);if(a)a.selectedValueIds=d.values.selected.map(v=>v.id);return d;});close();toast('Values confirmed.','success');renderValues(document.querySelector('#main-content'));});}});
};

const viewAttempt=id=>{const a=getData().values.quizAttempts.find(x=>x.id===id);if(!a)return;openModal({title:`Values results · ${formatDate(a.createdAt)}`,wide:true,body:`<p class="muted">Weighted scores from scenario and rating responses. Higher values indicate stronger support within this quiz attempt.</p><div class="table-wrap"><table><thead><tr><th>Rank</th><th>Value</th><th>Score</th></tr></thead><tbody>${(a.ranked||[]).map((x,i)=>`<tr><td>${i+1}</td><td>${escapeHTML(x.name)}</td><td>${x.score}</td></tr>`).join('')}</tbody></table></div>`});};
