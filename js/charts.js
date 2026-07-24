import { accessibleChartSummary, titleCase } from './utils.js';

const charts = new Map();
const chartColors = () => {
  const css=getComputedStyle(document.documentElement); return {text:css.getPropertyValue('--text').trim(),muted:css.getPropertyValue('--muted').trim(),border:css.getPropertyValue('--border').trim(),primary:css.getPropertyValue('--primary').trim(),success:css.getPropertyValue('--success').trim(),warning:css.getPropertyValue('--warning').trim(),danger:css.getPropertyValue('--danger').trim()};
};
const make = (id,config) => {
  const canvas=document.getElementById(id); if(!canvas||!window.Chart)return;
  charts.get(id)?.destroy(); const c=chartColors();
  config.options={responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:c.text}},tooltip:{enabled:true},...(config.options?.plugins||{})},scales:config.type==='doughnut'?undefined:{x:{ticks:{color:c.muted},grid:{color:c.border}},y:{beginAtZero:true,ticks:{color:c.muted},grid:{color:c.border}},...(config.options?.scales||{})},...config.options};
  charts.set(id,new window.Chart(canvas,config));
};
export const destroyCharts = () => {charts.forEach(c=>c.destroy());charts.clear();};
export const renderDashboardCharts = data => {
  const c=chartColors();
  make('chart-goal-completion',{type:'line',data:{labels:data.completionOverTime.map(x=>x.label),datasets:[{label:'Average progress %',data:data.completionOverTime.map(x=>x.value),borderColor:c.primary,backgroundColor:c.primary,tension:.25}]},options:{scales:{y:{min:0,max:100}}}});
  make('chart-daily-plans',{type:'bar',data:{labels:data.planWeeks.map(x=>x.label),datasets:[{label:'Planned',data:data.planWeeks.map(x=>x.planned),backgroundColor:c.warning},{label:'Completed',data:data.planWeeks.map(x=>x.completed),backgroundColor:c.success}]}});
  make('chart-woop-status',{type:'doughnut',data:{labels:Object.keys(data.statusCounts).map(titleCase),datasets:[{data:Object.values(data.statusCounts),backgroundColor:[c.primary,c.success,c.warning,c.danger,c.muted]}]}});
  make('chart-activity-week',{type:'bar',data:{labels:data.activityByWeek.map(x=>x.label),datasets:[{label:'Significant actions',data:data.activityByWeek.map(x=>x.value),backgroundColor:c.primary}]}});
  make('chart-revision-subject',{type:'bar',data:{labels:Object.keys(data.subjectMinutes),datasets:[{label:'Minutes',data:Object.values(data.subjectMinutes),backgroundColor:c.primary}]},options:{indexAxis:'y'}});
  make('chart-strategy-usage',{type:'bar',data:{labels:Object.keys(data.strategyUsage).map(titleCase),datasets:[{label:'Sessions',data:Object.values(data.strategyUsage),backgroundColor:c.success}]}});
  make('chart-strategy-accuracy',{type:'bar',data:{labels:Object.keys(data.strategyAccuracy).map(titleCase),datasets:[{label:'Average accuracy %',data:Object.values(data.strategyAccuracy),backgroundColor:c.warning}]},options:{scales:{y:{min:0,max:100}}}});
  make('chart-confidence',{type:'line',data:{labels:data.confidenceByWeek.map(x=>x.label),datasets:[{label:'Before',data:data.confidenceByWeek.map(x=>x.before),borderColor:c.warning,backgroundColor:c.warning,tension:.25},{label:'After',data:data.confidenceByWeek.map(x=>x.after),borderColor:c.success,backgroundColor:c.success,tension:.25}]},options:{scales:{y:{min:0,max:10}}}});
  make('chart-classroom-understanding',{type:'line',data:{labels:data.classByWeek.map(x=>x.label),datasets:[{label:'Average understanding',data:data.classByWeek.map(x=>x.value),borderColor:c.primary,backgroundColor:c.primary,tension:.25}]},options:{scales:{y:{min:0,max:10}}}});
  make('chart-goals-values',{type:'bar',data:{labels:Object.keys(data.goalByValue),datasets:[{label:'Goals',data:Object.values(data.goalByValue),backgroundColor:c.primary}]},options:{indexAxis:'y'}});
  make('chart-completion-value',{type:'bar',data:{labels:Object.keys(data.completionByValue),datasets:[{label:'Average completion %',data:Object.values(data.completionByValue),backgroundColor:c.success}]},options:{indexAxis:'y',scales:{x:{min:0,max:100}}}});
  make('chart-hhh-balance',{type:'bar',data:{labels:Object.keys(data.hhhBalance),datasets:[{label:'Completeness %',data:Object.values(data.hhhBalance),backgroundColor:[c.danger,c.primary,c.success]}]},options:{scales:{y:{min:0,max:100}}}});
  make('chart-duration',{type:'line',data:{labels:data.durationByWeek.map(x=>x.label),datasets:[{label:'Planned minutes',data:data.durationByWeek.map(x=>x.planned),borderColor:c.warning,backgroundColor:c.warning,tension:.25},{label:'Actual minutes',data:data.durationByWeek.map(x=>x.actual),borderColor:c.primary,backgroundColor:c.primary,tension:.25}]}});
  document.querySelectorAll('[data-chart-summary]').forEach(el=>{
    const key=el.dataset.chartSummary; const map={completion:data.completionOverTime.map(x=>[x.label,`${x.value}%`]),plans:data.planWeeks.map(x=>[x.label,`${x.completed} of ${x.planned}`]),woops:Object.entries(data.statusCounts),activity:data.activityByWeek.map(x=>[x.label,x.value]),subjects:Object.entries(data.subjectMinutes).map(([k,v])=>[k,`${v} minutes`]),strategies:Object.entries(data.strategyUsage),accuracy:Object.entries(data.strategyAccuracy).map(([k,v])=>[k,`${v}%`]),confidence:data.confidenceByWeek.map(x=>[x.label,`${x.before.toFixed(1)} before and ${x.after.toFixed(1)} after`]),classroom:data.classByWeek.map(x=>[x.label,x.value.toFixed(1)]),values:Object.entries(data.goalByValue),valueCompletion:Object.entries(data.completionByValue).map(([k,v])=>[k,`${v}%`]),hhh:Object.entries(data.hhhBalance).map(([k,v])=>[k,`${v}%`]),duration:data.durationByWeek.map(x=>[x.label,`${x.planned.toFixed(0)} planned and ${x.actual.toFixed(0)} actual minutes`])}; el.textContent=accessibleChartSummary(el.dataset.label||'Chart summary',map[key]||[]);
  });
};
