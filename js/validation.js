import { arrayify, daysUntil, isEmptyRichText, toNumber } from './utils.js';

const vagueWords = ['more','better','improve','some','regularly','often','soon','try','work on','study'];
const actionVerbs = ['complete','write','submit','practise','practice','review','read','create','deliver','exercise','attend','record','solve','score','finish','run','walk','study','learn','revise','prepare','teach','reduce','increase'];

export const validateGoal = (goal, data) => {
  const errors=[];
  if(!goal.title?.trim())errors.push('Goal title is required.');
  if(!goal.woopId || !data.woops.some(x=>x.id===goal.woopId&&!x.deletedAt))errors.push('Select an existing WOOP.');
  if(!arrayify(goal.valueLinks).length)errors.push('Connect the goal to at least one selected value.');
  if(goal.startDate && goal.deadline && window.dayjs(goal.deadline).isBefore(window.dayjs(goal.startDate),'day'))errors.push('Deadline cannot be before the start date.');
  if(toNumber(goal.progress)<0 || toNumber(goal.progress)>100)errors.push('Progress must be between 0 and 100.');
  if(goal.status==='completed' && !goal.completedAt)errors.push('A completed goal needs a completion date.');
  return errors;
};

export const goalQuality = (goal, data) => {
  const text=[goal.title,goal.specificResult,goal.completionCriteria].filter(Boolean).join(' ').toLowerCase();
  const issues=[];
  if(!actionVerbs.some(v=>new RegExp(`\\b${v}\\b`).test(text)))issues.push({code:'verb',message:'No clear action verb was detected.',suggestion:'Begin with an observable verb such as complete, write, practise, submit or score.'});
  if(!/\d/.test(text) && !goal.targetValue && !goal.completionCriteria)issues.push({code:'measure',message:'No number or completion criterion was detected.',suggestion:'Add a quantity, frequency, score or clear evidence of completion.'});
  if(!goal.deadline)issues.push({code:'deadline',message:'The deadline is missing.',suggestion:'Choose a specific date for completion or review.'});
  if(goal.startDate&&goal.deadline&&window.dayjs(goal.deadline).isBefore(window.dayjs(goal.startDate),'day'))issues.push({code:'dates',message:'The deadline is before the start date.',suggestion:'Move the deadline after the start date.'});
  if(vagueWords.some(v=>new RegExp(`\\b${v}\\b`).test(text)))issues.push({code:'vague',message:'Some wording may be difficult to measure.',suggestion:'Replace vague wording with a visible result and frequency.'});
  if(!arrayify(goal.valueLinks).length)issues.push({code:'value',message:'No personal value is connected.',suggestion:'Select a value and explain how the goal supports it.'});
  if(!goal.woopId)issues.push({code:'woop',message:'No WOOP is connected.',suggestion:'Link the goal to the wish and obstacle it is designed to support.'});
  if(!goal.firstAction)issues.push({code:'firstAction',message:'No first action is scheduled.',suggestion:'Name one physical or observable action you can start within 24 hours.'});
  if(goal.expectedWeeklyEffort && goal.deadline && goal.startDate){
    const weeks=Math.max(1,window.dayjs(goal.deadline).diff(window.dayjs(goal.startDate),'week',true));
    if(toNumber(goal.expectedWeeklyEffort)*weeks>200)issues.push({code:'scope',message:'The recorded effort is very large for the available period.',suggestion:'Check the units, reduce scope, or create milestones.'});
  }
  const score=Math.max(0,100-issues.length*12);
  return {score,issues};
};

export const validateRevision = record => {
  const errors=[];
  if(!record.date)errors.push('Date is required.');
  if(!record.subject?.trim())errors.push('Subject is required.');
  if(!record.topic?.trim())errors.push('Topic is required.');
  if(toNumber(record.actualDuration)<0)errors.push('Actual duration cannot be negative.');
  if(toNumber(record.correctAnswers)>toNumber(record.questionsAttempted))errors.push('Correct answers cannot exceed attempted questions.');
  if(toNumber(record.accuracy)>100)errors.push('Accuracy cannot exceed 100%.');
  if(!record.strategy)errors.push('Confirm the primary revision strategy used.');
  return errors;
};
export const validateClassroom = record => {
  const errors=[]; if(!record.date)errors.push('Date is required.'); if(!record.subject?.trim())errors.push('Subject is required.'); if(!record.topic?.trim())errors.push('Topic is required.');
  ['summary','keyConcepts','questions'].forEach(key=>{ if(record[key] && !isEmptyRichText(record[key]) && /<script/i.test(record[key]))errors.push('Rich text contains unsupported content.'); });
  return errors;
};
export const validateRating = (value,min=1,max=10) => toNumber(value)>=min&&toNumber(value)<=max;

export const goalRisk = goal => {
  if(!goal.deadline || goal.status!=='active')return {available:false,label:'Not available',score:null,reasons:['A deadline and active status are required.']};
  const remaining=daysUntil(goal.deadline); const progress=toNumber(goal.progress); const totalDays=Math.max(1,window.dayjs(goal.deadline).diff(window.dayjs(goal.startDate||goal.createdAt),'day')); const elapsed=Math.max(0,totalDays-remaining); const expected=Math.min(100,Math.round((elapsed/totalDays)*100));
  const insufficient=Math.max(0,expected-progress); const progressRisk=Math.min(100,insufficient*2);
  const deadlineRisk=remaining<0?100:remaining<=3?85:remaining<=7?60:remaining<=14?35:10;
  const missed=toNumber(goal.missedCheckIns); const missedRisk=Math.min(100,missed*25);
  const confidence=toNumber(goal.confidence,5); const confidenceRisk=Math.max(0,(10-confidence)*10);
  const blockers=arrayify(goal.blockers).filter(Boolean).length; const blockerRisk=Math.min(100,blockers*30);
  const score=Math.round(progressRisk*.35+deadlineRisk*.25+missedRisk*.15+confidenceRisk*.15+blockerRisk*.10);
  const label=score>=65?'At risk':score>=35?'Needs attention':'On track';
  const reasons=[];
  if(progress<expected)reasons.push(`${progress}% is complete; about ${expected}% would match an even pace.`);
  reasons.push(remaining<0?`${Math.abs(remaining)} day(s) past the deadline.`:`${remaining} day(s) remain.`);
  if(missed)reasons.push(`${missed} planned check-in(s) were missed.`);
  if(confidence<=5)reasons.push(`Confidence is ${confidence} out of 10.`);
  if(blockers)reasons.push(`${blockers} unresolved blocker(s) are recorded.`);
  return {available:true,label,score,reasons,components:{progressRisk,deadlineRisk,missedRisk,confidenceRisk,blockerRisk}};
};
