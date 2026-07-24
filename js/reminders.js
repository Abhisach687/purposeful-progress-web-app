import { getData, updateData } from './storage.js';
import { navigate } from './router.js';
import { todayISO, tomorrowISO, toast } from './utils.js';

export const shouldShowTomorrowReminder = data => {
  if(!data.settings.reminderEnabled)return false;
  const now=window.dayjs(); const [hour,minute]=(data.settings.reminderTime||'20:00').split(':').map(Number); const threshold=now.hour(hour).minute(minute).second(0);
  if(now.isBefore(threshold))return false;
  const exists=data.dailyPlans.some(x=>!x.deletedAt&&(x.goalDate||x.planDate)===tomorrowISO());
  if(exists)return false;
  if(sessionStorage.getItem(`reminderSnooze:${todayISO()}`)){const until=window.dayjs(sessionStorage.getItem(`reminderSnooze:${todayISO()}`));if(now.isBefore(until))return false;}
  return data.settings.dismissedReminderDate!==todayISO();
};

export const renderReminder = () => {
  const host=document.querySelector('#reminder-host'); if(!host)return; const data=getData();
  if(!shouldShowTomorrowReminder(data)){host.innerHTML='';return;}
  host.innerHTML=`<div class="reminder-banner" role="status"><div><strong>Set tomorrow's main goal</strong><p class="small">A short evening plan can connect your values, obstacle response and first action.</p></div><div class="reminder-actions"><button class="btn btn-primary btn-sm" data-reminder-action="set">Set Tomorrow's Goal</button><button class="btn btn-secondary btn-sm" data-reminder-action="snooze">Remind Me Later</button><button class="btn btn-ghost btn-sm" data-reminder-action="dismiss">Dismiss for Today</button></div></div>`;
  host.querySelectorAll('[data-reminder-action]').forEach(btn=>btn.addEventListener('click',()=>{
    const action=btn.dataset.reminderAction;
    if(action==='set')navigate('daily-plan',{new:'1',date:tomorrowISO()});
    if(action==='snooze'){sessionStorage.setItem(`reminderSnooze:${todayISO()}`,window.dayjs().add(60,'minute').toISOString());toast('Reminder snoozed for one hour.','info');}
    if(action==='dismiss')updateData(d=>{d.settings.dismissedReminderDate=todayISO();return d;});
    renderReminder();
  }));
};

export const requestNotifications = async () => {
  if(!('Notification' in window))throw new Error('This browser does not support notifications.');
  const data=getData(); if(Notification.permission==='denied')throw new Error('Notification permission is blocked in the browser.');
  let permission=Notification.permission;
  if(permission==='default')permission=await Notification.requestPermission();
  updateData(d=>{d.settings.notificationPermissionAsked=true;d.settings.notificationsEnabled=permission==='granted';return d;});
  return permission;
};
export const checkBrowserNotification = () => {
  const data=getData(); if(!data.settings.notificationsEnabled||Notification.permission!=='granted'||!shouldShowTomorrowReminder(data))return;
  const key=`notificationSent:${todayISO()}`;if(sessionStorage.getItem(key))return;
  new Notification("Set tomorrow's main goal",{body:'Open Purposeful Progress to create a value-aligned next action.'});sessionStorage.setItem(key,'1');
};
