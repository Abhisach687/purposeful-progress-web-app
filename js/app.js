import { loadData, getData, updateData } from './storage.js';
import { initRouter, navigate } from './router.js';
import { renderValues } from './values.js';
import { renderActionPlans } from './action-plan.js';
import { renderWoop } from './woop.js';
import { renderGoals } from './goals.js';
import { renderDailyPlan } from './daily-plan.js';
import { renderClassroom } from './classroom.js';
import { renderRevision } from './revision.js';
import { renderHistory } from './history.js';
import { renderSettings } from './import-export.js';
import { dashboardMetrics, overallProgress, chartData, generatedInsights } from './analytics.js';
import { renderDashboardCharts, destroyCharts } from './charts.js';
import { renderReminder, checkBrowserNotification } from './reminders.js';
import { durationText, escapeHTML, getFormData, statusBadge, formatDate, toNumber, titleCase, toast } from './utils.js';

const routes = [
  ['dashboard','Dashboard','layout-dashboard'],['values','Values','heart'],['action-plan','Heart–Head–Hands','route'],['woop','WOOP','sparkles'],['goals','SMART Goals','target'],['daily-plan','Daily Plan','calendar-check'],['classroom','Classroom','notebook-pen'],['revision','Revision','brain'],['history','History','history'],['settings','Settings and Data','settings']
];
const routeLabels=Object.fromEntries(routes.map(([r,l])=>[r,l]));
let routerStarted=false;

const applyTheme=()=>{
  const setting=getData().settings.theme||'system';
  const actual=setting==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):setting;
  document.documentElement.dataset.theme=actual;
  document.documentElement.style.colorScheme=actual;
};

const renderOnboardingSplash=()=>{
  const data=getData();
  document.querySelector('#app').innerHTML=`<main class="onboarding"><section class="card onboarding-card"><div class="brand"><div class="brand-mark">PP</div><div><strong>Purposeful Progress</strong><small>Values · WOOP · SMART · Learning</small></div></div><div class="stepper"><span class="step-dot active"></span><span class="step-dot"></span><span class="step-dot"></span></div><h1>Set up your private planning workspace</h1><p class="muted">Your records stay in this browser. Begin with optional profile details, then complete the reflective values quiz and create a Heart–Head–Hands plan.</p><form id="onboarding-form" class="form-grid"><div class="field"><label>Name (optional)</label><input name="name" value="${escapeHTML(data.profile.name||'')}" autocomplete="name"></div><div class="field"><label>Timezone</label><input name="timezone" value="${escapeHTML(data.profile.timezone||Intl.DateTimeFormat().resolvedOptions().timeZone)}"></div><div class="field"><label>Evening reminder time</label><input type="time" name="reminderTime" value="${data.settings.reminderTime||'20:00'}"></div><div class="field"><label class="checkbox-row"><input type="checkbox" name="reminderEnabled" ${data.settings.reminderEnabled?'checked':''}><span>Show an in-app reminder while the app is open</span></label></div><div class="field full"><div class="notice notice-info"><p>Browser-only reminders cannot be guaranteed while the browser and app are completely closed.</p></div></div><div class="field full form-actions"><button type="button" class="btn btn-secondary" data-skip-onboarding>Skip for now</button><button class="btn btn-primary">Continue to Values Quiz</button></div></form></section></main>`;
  const form=document.querySelector('#onboarding-form');
  form.addEventListener('submit',e=>{e.preventDefault();const fd=getFormData(form);updateData(d=>{d.profile.name=fd.name.trim();d.profile.timezone=fd.timezone.trim()||d.profile.timezone;d.settings.reminderTime=fd.reminderTime||'20:00';d.settings.reminderEnabled=!!fd.reminderEnabled;d.onboarding={started:true,completed:false,skipped:false,step:1};return d;});startApplication('values');});
  document.querySelector('[data-skip-onboarding]').addEventListener('click',()=>{updateData(d=>{d.onboarding.started=false;d.onboarding.skipped=true;return d;});startApplication('dashboard');});
};

const shellHTML=()=>`<div class="layout"><aside class="sidebar" id="sidebar"><div class="brand"><div class="brand-mark">PP</div><div><strong>Purposeful Progress</strong><small>Private browser workspace</small></div></div><nav class="nav-list" aria-label="Main navigation">${routes.map(([route,label,icon])=>`<button class="nav-link" data-route="${route}"><i data-lucide="${icon}"></i><span>${label}</span></button>`).join('')}</nav><div class="sidebar-footer"><p><strong>Local-first privacy</strong></p><p>Data remains in this browser unless exported.</p></div></aside><div class="main-column"><header class="topbar"><div style="display:flex;align-items:center;gap:10px"><button class="btn btn-ghost btn-icon mobile-menu-button" data-menu aria-label="Open navigation"><i data-lucide="menu"></i></button><div><h1 id="route-title">Dashboard</h1><span class="small muted" id="user-greeting"></span></div></div><div class="topbar-actions"><button class="btn btn-ghost" data-theme-toggle aria-label="Change theme"><i data-lucide="sun-moon"></i><span class="topbar-label">Theme</span></button></div></header><div id="onboarding-host"></div><div id="reminder-host"></div><main id="main-content" class="page" tabindex="-1"></main></div></div>`;

const buildShell=()=>{
  document.querySelector('#app').innerHTML=shellHTML();
  document.querySelectorAll('[data-route]').forEach(btn=>btn.addEventListener('click',()=>navigate(btn.dataset.route)));
  document.querySelector('[data-menu]').addEventListener('click',()=>document.querySelector('#sidebar').classList.toggle('open'));
  document.addEventListener('click',e=>{const sidebar=document.querySelector('#sidebar');if(innerWidth<=860&&sidebar?.classList.contains('open')&&!sidebar.contains(e.target)&&!e.target.closest('[data-menu]'))sidebar.classList.remove('open');});
  document.querySelector('[data-theme-toggle]').addEventListener('click',()=>{const current=getData().settings.theme;const next=current==='system'?'light':current==='light'?'dark':'system';updateData(d=>{d.settings.theme=next;return d;});applyTheme();toast(`Theme set to ${titleCase(next)}.`,'success');if(location.hash==='#dashboard'||location.hash==='')renderRoute('dashboard',{});});
  window.lucide?.createIcons(); updateGreeting(); updateOnboardingBanner(); renderReminder(); checkBrowserNotification();
};

const updateGreeting=()=>{const el=document.querySelector('#user-greeting');if(el){const name=getData().profile.name;el.textContent=name?`Welcome, ${name}`:'Values-led planning and learning';}};
const updateOnboardingBanner=()=>{
  const host=document.querySelector('#onboarding-host');if(!host)return;const data=getData();
  if(data.onboarding.completed||data.onboarding.skipped||!data.onboarding.started){host.innerHTML='';return;}
  if(data.values.selected.length&&data.actionPlans.some(x=>!x.deletedAt)){
    updateData(d=>{d.onboarding.completed=true;d.onboarding.step=3;return d;});host.innerHTML='';toast('Onboarding completed. Your planning workspace is ready.','success');return;
  }
  const needsValues=!data.values.selected.length;const route=needsValues?'values':'action-plan';const label=needsValues?'Complete Values Quiz':'Create First Action Plan';const step=needsValues?2:3;
  host.innerHTML=`<div class="reminder-banner" style="background:var(--primary-soft);border-color:var(--primary)"><div><strong>Onboarding step ${step} of 3</strong><p class="small">${needsValues?'Complete the reflective quiz and confirm your current values.':'Create a Heart–Head–Hands plan connected to at least one value.'}</p></div><button class="btn btn-primary btn-sm" data-continue-onboarding>${label}</button></div>`;
  host.querySelector('[data-continue-onboarding]').addEventListener('click',()=>navigate(route,needsValues?{quiz:'1'}:{new:'1'}));
};

const startApplication=(initialRoute)=>{
  buildShell();
  if(!routerStarted){routerStarted=true;initRouter(renderRoute);}
  if(initialRoute)navigate(initialRoute);
};

const summaryCard=(label,value,subtext='')=>`<article class="card summary-card"><span class="label">${escapeHTML(label)}</span><strong class="value">${escapeHTML(String(value))}</strong><span class="subtext">${escapeHTML(subtext)}</span></article>`;
const riskRows=(data)=>data.goals.filter(g=>!g.deletedAt&&g.status==='active').map(g=>({g,r:importedRisk(g)})).filter(x=>x.r.available).sort((a,b)=>b.r.score-a.r.score).slice(0,5);
const importedRisk=(g)=>{
  const deadline=g.deadline?window.dayjs(g.deadline).startOf('day').diff(window.dayjs().startOf('day'),'day'):null;
  if(deadline==null)return{available:false};const progress=toNumber(g.progress);const confidence=toNumber(g.confidence,5);const blockers=Array.isArray(g.blockers)?g.blockers.filter(Boolean).length:0;const score=Math.min(100,Math.max(0,Math.round((100-progress)*.35+(deadline<0?100:deadline<=3?85:deadline<=7?60:deadline<=14?35:10)*.25+toNumber(g.missedCheckIns)*25*.15+(10-confidence)*10*.15+blockers*30*.1)));return{available:true,score,label:score>=65?'At risk':score>=35?'Needs attention':'On track'};
};

const renderDashboard=(container)=>{
  const data=getData();const m=dashboardMetrics(data);const progress=overallProgress(data);const previous=overallProgress(data,window.dayjs().subtract(30,'day'));const previousScore=previous.dataPoints>=3?previous.score:'—';const cdata=chartData(data);const insights=generatedInsights(data);const risks=riskRows(data);const tomorrow=m.tomorrow;
  container.innerHTML=`<div class="page-header"><div><h2>Dashboard</h2><p>A transparent summary of recorded activity, follow-through and learning. Scores do not measure intelligence, ability, morality or personal worth.</p></div><div class="page-actions"><button class="btn btn-primary" data-dashboard-plan><i data-lucide="calendar-plus"></i>Plan Tomorrow</button><button class="btn btn-secondary" data-dashboard-revision><i data-lucide="brain"></i>Log Revision</button></div></div>
  <section class="grid summary-grid">${summaryCard('Current top values',m.topValues,'Confirmed ranking')}${summaryCard('Heart–Head–Hands balance',`${m.hhhBalance}%`,'Average completeness')}${summaryCard('Active WOOPs',m.activeWoops,'Current wishes')}${summaryCard('Active SMART goals',m.activeGoals,'In progress')}${summaryCard('Goals at risk',m.goalsAtRisk,'Explainable rule')}${summaryCard('Goals completed this week',m.completedWeek,'Based on completion dates')}${summaryCard("Tomorrow's goal",tomorrow?tomorrow.mainPriority:'Not set',tomorrow?formatDate(tomorrow.goalDate||tomorrow.planDate):'Create before the evening ends')}${summaryCard('Revision due today',m.dueToday,'Scheduled reviews')}${summaryCard('Overdue revisions',m.overdue,'Need rescheduling or completion')}${summaryCard('Classroom entries this week',m.weekClasses,'Recorded sessions')}${summaryCard('Planning streak',`${m.planningStreak} day${m.planningStreak===1?'':'s'}`,'Completed daily goals')}${summaryCard('Revision streak',`${m.revisionStreak} day${m.revisionStreak===1?'':'s'}`,'Logged sessions')}${summaryCard('Average revision accuracy',`${m.averageAccuracy}%`,'Sessions with test data')}${summaryCard('Average confidence change',`${m.confidenceImprovement>=0?'+':''}${m.confidenceImprovement}`,'After minus before')}${summaryCard('Focused learning time',durationText(m.focusedMinutes),'Classroom plus revision')}</section>
  <section class="card"><div class="card-header"><div><h3>Overall recorded progress: ${progress.score}/100</h3><p>Available components are normalised using your configured weights. Previous-period score: <strong>${previousScore}</strong>${previousScore==='—'?' until enough older records exist.':'.'}</p></div></div><div class="grid grid-2"><div>${Object.entries(progress.components).map(([key,value])=>`<div class="score-row"><span>${escapeHTML(titleCase(key.replace(/([A-Z])/g,' $1')))}</span><div class="progress"><span style="width:${value??0}%"></span></div><strong>${value==null?'—':Math.round(value)}</strong></div>`).join('')}</div><div><h4>Formula</h4><ul>${Object.entries(progress.weights).map(([k,v])=>`<li>${v}% ${escapeHTML(titleCase(k.replace(/([A-Z])/g,' $1')))}</li>`).join('')}</ul><p class="small muted"><strong>Available:</strong> ${progress.available.map(titleCase).join(', ')||'None'}.<br><strong>Missing:</strong> ${progress.missing.map(titleCase).join(', ')||'None'}.</p></div></div></section>
  <div class="grid grid-2"><section class="card"><div class="card-header"><h3>Generated insights</h3></div><ul>${insights.map(x=>`<li>${escapeHTML(x)}</li>`).join('')}</ul><p class="small muted">Insights use recorded associations and rules. They do not claim causation.</p></section><section class="card"><div class="card-header"><h3>Goals needing attention</h3></div>${risks.length?`<div class="record-list">${risks.map(({g,r})=>`<div class="record-card"><div class="record-card-top"><div><strong>${escapeHTML(g.title)}</strong><div class="meta">${statusBadge(r.label)}<span>${g.progress||0}% complete</span><span>Deadline ${formatDate(g.deadline)}</span></div></div><button class="btn btn-secondary btn-sm" data-open-goal="${g.id}">Review</button></div></div>`).join('')}</div>`:renderNoRisk()}</section></div>
  <section class="grid grid-2"><article class="card chart-card"><div class="card-header"><h3>Goal completion over time</h3></div><canvas id="chart-goal-completion" aria-label="Goal completion over time"></canvas><p class="chart-summary" data-chart-summary="completion" data-label="Goal progress"></p></article><article class="card chart-card"><div class="card-header"><h3>Planned versus completed daily goals</h3></div><canvas id="chart-daily-plans" aria-label="Planned versus completed daily goals"></canvas><p class="chart-summary" data-chart-summary="plans" data-label="Daily plans"></p></article><article class="card chart-card"><div class="card-header"><h3>WOOP status distribution</h3></div><canvas id="chart-woop-status" aria-label="WOOP status distribution"></canvas><p class="chart-summary" data-chart-summary="woops" data-label="WOOP statuses"></p></article><article class="card chart-card"><div class="card-header"><h3>Revision time by subject</h3></div><canvas id="chart-revision-subject" aria-label="Revision time by subject"></canvas><p class="chart-summary" data-chart-summary="subjects" data-label="Revision time"></p></article><article class="card chart-card"><div class="card-header"><h3>Revision-strategy usage</h3></div><canvas id="chart-strategy-usage" aria-label="Revision strategy usage"></canvas><p class="chart-summary" data-chart-summary="strategies" data-label="Strategy sessions"></p></article><article class="card chart-card"><div class="card-header"><h3>Accuracy by revision strategy</h3></div><canvas id="chart-strategy-accuracy" aria-label="Accuracy by revision strategy"></canvas><p class="chart-summary" data-chart-summary="accuracy" data-label="Strategy accuracy"></p></article><article class="card chart-card"><div class="card-header"><h3>Classroom understanding trend</h3></div><canvas id="chart-classroom-understanding" aria-label="Classroom understanding trend"></canvas><p class="chart-summary" data-chart-summary="classroom" data-label="Classroom understanding"></p></article><article class="card chart-card"><div class="card-header"><h3>Goals by personal value</h3></div><canvas id="chart-goals-values" aria-label="Goals by personal value"></canvas><p class="chart-summary" data-chart-summary="values" data-label="Goals by value"></p></article><article class="card chart-card"><div class="card-header"><h3>Activity by week</h3></div><canvas id="chart-activity-week" aria-label="Significant activity by week"></canvas><p class="chart-summary" data-chart-summary="activity" data-label="Weekly activity"></p></article><article class="card chart-card"><div class="card-header"><h3>Confidence before versus after revision</h3></div><canvas id="chart-confidence" aria-label="Confidence before versus after revision"></canvas><p class="chart-summary" data-chart-summary="confidence" data-label="Revision confidence"></p></article><article class="card chart-card"><div class="card-header"><h3>Completion rate by value</h3></div><canvas id="chart-completion-value" aria-label="Goal completion rate by personal value"></canvas><p class="chart-summary" data-chart-summary="valueCompletion" data-label="Completion by value"></p></article><article class="card chart-card"><div class="card-header"><h3>Heart–Head–Hands balance</h3></div><canvas id="chart-hhh-balance" aria-label="Heart Head Hands completeness balance"></canvas><p class="chart-summary" data-chart-summary="hhh" data-label="Heart Head Hands"></p></article><article class="card chart-card"><div class="card-header"><h3>Planned versus actual revision duration</h3></div><canvas id="chart-duration" aria-label="Planned versus actual revision duration"></canvas><p class="chart-summary" data-chart-summary="duration" data-label="Revision duration"></p></article></section>
  <section class="card"><div class="card-header"><div><h3>Activity heatmap</h3><p>Recorded significant actions during the last 140 days.</p></div></div>${heatmap(data.activityLog)}</section>`;
  container.querySelector('[data-dashboard-plan]').addEventListener('click',()=>navigate('daily-plan',{new:'1'}));container.querySelector('[data-dashboard-revision]').addEventListener('click',()=>navigate('revision',{new:'1'}));container.querySelectorAll('[data-open-goal]').forEach(b=>b.addEventListener('click',()=>navigate('goals',{edit:b.dataset.openGoal})));
  window.lucide?.createIcons();requestAnimationFrame(()=>renderDashboardCharts(cdata));
};
const renderNoRisk=()=>`<div class="empty-state"><i data-lucide="shield-check"></i><h3>No active risk classifications</h3><p>Add deadlines, progress and confidence to active goals for explainable estimates.</p></div>`;
const heatmap=activity=>{const counts={};activity.forEach(x=>{const d=window.dayjs(x.createdAt).format('YYYY-MM-DD');counts[d]=(counts[d]||0)+1;});const days=[...Array(140)].map((_,i)=>window.dayjs().subtract(139-i,'day'));return`<div class="heatmap" role="img" aria-label="Activity heatmap for the last 140 days">${days.map(d=>{const n=counts[d.format('YYYY-MM-DD')]||0;const level=n===0?0:n===1?1:n<=3?2:n<=6?3:4;return`<span class="heat-cell" data-level="${level}" title="${d.format('D MMM YYYY')}: ${n} actions"></span>`;}).join('')}</div>`;};

const renderRoute=async(route,params={})=>{
  destroyCharts();const container=document.querySelector('#main-content');if(!container)return;
  document.querySelector('#route-title').textContent=routeLabels[route]||'Purposeful Progress';document.querySelectorAll('.nav-link').forEach(x=>x.classList.toggle('active',x.dataset.route===route));container.innerHTML='<div class="empty-state"><p>Loading…</p></div>';
  try{
    if(route==='dashboard')renderDashboard(container);
    else if(route==='values')await renderValues(container,params);
    else if(route==='action-plan')renderActionPlans(container,params);
    else if(route==='woop')renderWoop(container,params);
    else if(route==='goals')renderGoals(container,params);
    else if(route==='daily-plan')renderDailyPlan(container,params);
    else if(route==='classroom')renderClassroom(container,params);
    else if(route==='revision')await renderRevision(container,params);
    else if(route==='history')renderHistory(container,params);
    else if(route==='settings')renderSettings(container,params);
  }catch(error){console.error(error);container.innerHTML=`<div class="notice notice-danger"><p><strong>This section could not be rendered.</strong> ${escapeHTML(error.message||'Unknown error')}</p></div>`;}
  updateGreeting();updateOnboardingBanner();renderReminder();checkBrowserNotification();window.lucide?.createIcons();container.focus({preventScroll:true});
};

const initialise=()=>{
  loadData();applyTheme();
  window.addEventListener('app:datachange',()=>{updateGreeting();updateOnboardingBanner();renderReminder();});
  window.addEventListener('app:themechange',applyTheme);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(getData().settings.theme==='system'){applyTheme();if(location.hash==='#dashboard')renderRoute('dashboard',{});}});
  const data=getData();if(!data.onboarding.started&&!data.onboarding.skipped)renderOnboardingSplash();else startApplication();
};

initialise();
