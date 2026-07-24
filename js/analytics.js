import { average, clamp, daysUntil, percent, sum, weekKey, arrayify, toNumber } from './utils.js';
import { goalRisk } from './validation.js';

const active = items => items.filter(x=>!x.deletedAt&&!x.archivedAt);
const completed = item => item.status==='completed' || item.completionStatus==='completed' || item.completed===true;

export const hhhScores = plan => {
  const heartChecks=[arrayify(plan.valueIds).length>0,!!plan.whyImportant?.trim(),!!plan.meaningfulOutcome?.trim(),toNumber(plan.motivation)>0];
  const headChecks=[!!plan.focusArea?.trim(),!!plan.successLooksLike?.trim(),!!plan.constraints?.trim(),!!plan.woopId,!!plan.goalId];
  const handsChecks=[!!plan.firstAction?.trim(),!!plan.next24Hours?.trim()||arrayify(plan.actions).some(x=>x.when),arrayify(plan.ifThenPlans).length>0,arrayify(plan.milestones).length>0,!!plan.reviewDate];
  const calc=checks=>Math.round(checks.filter(Boolean).length/checks.length*100);
  return {heart:calc(heartChecks),head:calc(headChecks),hands:calc(handsChecks),overall:Math.round(average([calc(heartChecks),calc(headChecks),calc(handsChecks)])),checks:{heartChecks,headChecks,handsChecks}};
};

export const planningStreak = plans => {
  const dates=new Set(active(plans).filter(completed).map(x=>x.goalDate||x.planDate||x.date)); let streak=0; let cursor=window.dayjs();
  while(dates.has(cursor.format('YYYY-MM-DD')) || (streak===0 && dates.has(cursor.subtract(1,'day').format('YYYY-MM-DD')))) {
    if(!dates.has(cursor.format('YYYY-MM-DD')))cursor=cursor.subtract(1,'day');
    streak++; cursor=cursor.subtract(1,'day');
  }
  return streak;
};
export const revisionStreak = revisions => {
  const dates=new Set(active(revisions).map(x=>x.date)); let streak=0; let cursor=window.dayjs();
  if(!dates.has(cursor.format('YYYY-MM-DD')))cursor=cursor.subtract(1,'day');
  while(dates.has(cursor.format('YYYY-MM-DD'))){streak++;cursor=cursor.subtract(1,'day');} return streak;
};

const recent = (items,days=30,dateKey='createdAt',reference=window.dayjs()) => active(items).filter(x=>{const d=window.dayjs(x[dateKey]||x.createdAt);return d.isAfter(reference.subtract(days,'day'))&&!d.isAfter(reference);});

export const overallProgress = (data, reference=window.dayjs()) => {
  const weights=data.settings.analyticsWeights;
  const goals=active(data.goals); const recentGoals=goals.filter(g=>g.deadline&&window.dayjs(g.deadline).isAfter(reference.subtract(30,'day'))&&!window.dayjs(g.deadline).isAfter(reference));
  const goalCompletion=recentGoals.length?average(recentGoals.map(g=>completed(g)?100:clamp(g.progress,0,100))):null;
  const plans=recent(data.dailyPlans,30,'planDate',reference); const planningConsistency=plans.length?percent(plans.filter(completed).length,Math.min(30,Math.max(plans.length,1))):null;
  const schedules=active(data.revisionSchedule).filter(x=>window.dayjs(x.reviewDate).isAfter(reference.subtract(30,'day'))&&!window.dayjs(x.reviewDate).isAfter(reference)); const revisionFollowThrough=schedules.length?percent(schedules.filter(completed).length,schedules.length):null;
  const classes=recent(data.classroomEntries,30,'date',reference); const classroomFollowUp=classes.length?percent(classes.filter(x=>x.followUpCompleted||x.followUpAction&&x.followUpConverted).length,classes.length):null;
  const revisions=recent(data.revisionEntries,30,'date',reference); const improvement=revisions.length?clamp(50+average(revisions.map(x=>toNumber(x.confidenceAfter)-toNumber(x.confidenceBefore)))*10,0,100):null;
  const periodGoals=goals.filter(g=>window.dayjs(g.createdAt).isBefore(reference.add(1,'day'))); const valueAlignment=periodGoals.length?average(periodGoals.map(g=>arrayify(g.valueLinks).length?average(arrayify(g.valueLinks).map(v=>toNumber(v.strength,3)/5*100)):0)):null;
  const plansHHH=active(data.actionPlans).filter(p=>window.dayjs(p.createdAt).isBefore(reference.add(1,'day'))); const hhhCompleteness=plansHHH.length?average(plansHHH.map(x=>hhhScores(x).overall)):null;
  const components={goalCompletion,planningConsistency,revisionFollowThrough,classroomFollowUp,improvement,valueAlignment,hhhCompleteness};
  let weighted=0,availableWeight=0; Object.entries(components).forEach(([key,value])=>{if(value!=null){weighted+=value*(weights[key]||0);availableWeight+=(weights[key]||0);}});
  const score=availableWeight?Math.round(weighted/availableWeight):0;
  return {score,components,weights,available:Object.entries(components).filter(([,v])=>v!=null).map(([k])=>k),missing:Object.entries(components).filter(([,v])=>v==null).map(([k])=>k),dataPoints:recentGoals.length+plans.length+schedules.length+classes.length+revisions.length};
};

export const dashboardMetrics = data => {
  const goals=active(data.goals); const revisions=active(data.revisionEntries); const classes=active(data.classroomEntries); const schedules=active(data.revisionSchedule);
  const risks=goals.filter(g=>g.status==='active').map(g=>({...g,risk:goalRisk(g)}));
  const thisWeekStart=window.dayjs().startOf('week').add(1,'day');
  const completedWeek=goals.filter(g=>completed(g)&&g.completedAt&&window.dayjs(g.completedAt).isAfter(thisWeekStart)).length;
  const tomorrow=data.dailyPlans.find(x=>!x.deletedAt&&(x.goalDate||x.planDate)===window.dayjs().add(1,'day').format('YYYY-MM-DD'));
  const dueToday=schedules.filter(x=>!completed(x)&&window.dayjs(x.reviewDate).isSame(window.dayjs(),'day')).length;
  const overdue=schedules.filter(x=>!completed(x)&&window.dayjs(x.reviewDate).isBefore(window.dayjs(),'day')).length;
  const weekClasses=classes.filter(x=>window.dayjs(x.date).isAfter(thisWeekStart)).length;
  return {
    topValues:data.values.selected.slice(0,5).map(x=>x.name).join(', ')||'Not selected',
    hhhBalance:data.actionPlans.length?Math.round(average(active(data.actionPlans).map(x=>hhhScores(x).overall))):0,
    activeWoops:active(data.woops).filter(x=>x.status==='active').length,
    activeGoals:goals.filter(x=>x.status==='active').length,
    goalsAtRisk:risks.filter(x=>x.risk.label==='At risk').length,
    completedWeek,tomorrow,dueToday,overdue,weekClasses,
    planningStreak:planningStreak(data.dailyPlans), revisionStreak:revisionStreak(revisions),
    averageAccuracy:Math.round(average(revisions.filter(x=>x.accuracy!=null).map(x=>toNumber(x.accuracy)))),
    confidenceImprovement:Number(average(revisions.map(x=>toNumber(x.confidenceAfter)-toNumber(x.confidenceBefore))).toFixed(1)),
    focusedMinutes:sum(revisions.map(x=>toNumber(x.actualDuration)))+sum(classes.map(x=>toNumber(x.duration)))
  };
};

export const chartData = data => {
  const goals=active(data.goals), plans=active(data.dailyPlans), woops=active(data.woops), revisions=active(data.revisionEntries), classes=active(data.classroomEntries), actions=active(data.activityLog);
  const weeks=[...Array(8)].map((_,i)=>window.dayjs().subtract(7-i,'week').startOf('week').add(1,'day'));
  const completionOverTime=weeks.map(w=>{const end=w.add(6,'day'); const due=goals.filter(g=>g.deadline&&!window.dayjs(g.deadline).isBefore(w)&&!window.dayjs(g.deadline).isAfter(end));return {label:w.format('D MMM'),value:due.length?Math.round(average(due.map(g=>completed(g)?100:toNumber(g.progress)))):0};});
  const planWeeks=weeks.map(w=>{const end=w.add(6,'day');const group=plans.filter(p=>{const d=window.dayjs(p.planDate||p.goalDate);return !d.isBefore(w)&&!d.isAfter(end)});return{label:w.format('D MMM'),planned:group.length,completed:group.filter(completed).length};});
  const statusCounts={}; woops.forEach(w=>statusCounts[w.status]=(statusCounts[w.status]||0)+1);
  const activityByWeek=weeks.map(w=>{const end=w.add(6,'day');return{label:w.format('D MMM'),value:actions.filter(a=>{const d=window.dayjs(a.createdAt);return !d.isBefore(w)&&!d.isAfter(end)}).length};});
  const subjectMinutes={}; revisions.forEach(r=>subjectMinutes[r.subject]=(subjectMinutes[r.subject]||0)+toNumber(r.actualDuration));
  const strategyUsage={}; const strategyAccuracy={}; revisions.forEach(r=>{if(!r.strategy)return;strategyUsage[r.strategy]=(strategyUsage[r.strategy]||0)+1;strategyAccuracy[r.strategy]=strategyAccuracy[r.strategy]||[];if(r.accuracy!=null)strategyAccuracy[r.strategy].push(toNumber(r.accuracy));});
  const confidenceByWeek=weeks.map(w=>{const end=w.add(6,'day');const group=revisions.filter(r=>{const d=window.dayjs(r.date);return !d.isBefore(w)&&!d.isAfter(end)});return{label:w.format('D MMM'),before:group.length?average(group.map(r=>toNumber(r.confidenceBefore))):0,after:group.length?average(group.map(r=>toNumber(r.confidenceAfter))):0};});
  const durationByWeek=weeks.map(w=>{const end=w.add(6,'day');const group=revisions.filter(r=>{const d=window.dayjs(r.date);return !d.isBefore(w)&&!d.isAfter(end)});return{label:w.format('D MMM'),planned:group.length?average(group.map(r=>toNumber(r.plannedDuration))):0,actual:group.length?average(group.map(r=>toNumber(r.actualDuration))):0};});
  const classByWeek=weeks.map(w=>{const end=w.add(6,'day');const group=classes.filter(c=>{const d=window.dayjs(c.date);return !d.isBefore(w)&&!d.isAfter(end)});return{label:w.format('D MMM'),value:group.length?average(group.map(c=>toNumber(c.understanding))):0};});
  const goalByValue={}; const completionByValue={}; goals.forEach(g=>arrayify(g.valueLinks).forEach(v=>{const name=v.name||data.values.selected.find(x=>x.id===v.valueId)?.name||'Other';goalByValue[name]=(goalByValue[name]||0)+1;completionByValue[name]=completionByValue[name]||[];completionByValue[name].push(completed(g)?100:toNumber(g.progress));}));
  const hhh=active(data.actionPlans).map(hhhScores); const hhhBalance={Heart:Math.round(average(hhh.map(x=>x.heart))),Head:Math.round(average(hhh.map(x=>x.head))),Hands:Math.round(average(hhh.map(x=>x.hands)))};
  return {completionOverTime,planWeeks,statusCounts,activityByWeek,subjectMinutes,strategyUsage,strategyAccuracy:Object.fromEntries(Object.entries(strategyAccuracy).map(([k,v])=>[k,Math.round(average(v))])),confidenceByWeek,durationByWeek,classByWeek,goalByValue,completionByValue:Object.fromEntries(Object.entries(completionByValue).map(([k,v])=>[k,Math.round(average(v))])),hhhBalance};
};

export const generatedInsights = data => {
  const insights=[]; const goals=active(data.goals); const revisions=active(data.revisionEntries); const plans=active(data.actionPlans);
  const urgent=goals.filter(g=>g.status==='active'&&g.deadline&&daysUntil(g.deadline)<=7&&daysUntil(g.deadline)>=0&&toNumber(g.progress)<30); if(urgent.length)insights.push(`${urgent.length} active goal(s) have deadlines within seven days and progress below 30%.`);
  const confidenceWins=revisions.slice(0,8).filter(r=>toNumber(r.confidenceAfter)>toNumber(r.confidenceBefore)).length; if(revisions.length>=4)insights.push(`Confidence improved after ${confidenceWins} of the last ${Math.min(8,revisions.length)} recorded revision sessions.`);
  const durations=revisions.filter(r=>r.plannedDuration&&r.actualDuration); if(durations.length>=3){const delta=average(durations.map(r=>toNumber(r.plannedDuration)-toNumber(r.actualDuration))); if(Math.abs(delta)>=5)insights.push(delta>0?`Planned revision sessions are about ${Math.round(delta)} minutes longer than actual sessions.`:`Actual revision sessions are about ${Math.round(Math.abs(delta))} minutes longer than planned.`);}
  if(plans.length){const scores=plans.map(hhhScores); const h=average(scores.map(x=>x.heart)),d=average(scores.map(x=>x.head)),a=average(scores.map(x=>x.hands)); if(h>a+15)insights.push('Recorded Heart sections are stronger than Hands sections; more actions may need dates or obstacle-linked responses.'); if(d<h-15)insights.push('Recorded plans show clear meaning, while measurable Head definitions need more detail.');}
  const byStrategy={}; revisions.forEach(r=>{if(r.strategy&&r.accuracy!=null){byStrategy[r.strategy]=byStrategy[r.strategy]||[];byStrategy[r.strategy].push(toNumber(r.accuracy));}}); const eligible=Object.entries(byStrategy).filter(([,v])=>v.length>=3).sort((a,b)=>average(b[1])-average(a[1])); if(eligible.length>=2)insights.push(`In recorded sessions, ${eligible[0][0]} has been associated with higher average self-test accuracy (${Math.round(average(eligible[0][1]))}%), based on ${eligible[0][1].length} sessions.`);
  if(!insights.length)insights.push('Add more completed plans, check-ins and revision sessions to generate careful trend insights.'); return insights;
};
