import { setState } from './state.js';

const validRoutes = new Set(['dashboard','values','action-plan','woop','goals','daily-plan','classroom','revision','history','settings']);
export const parseRoute = () => {
  const raw=(location.hash||'#dashboard').slice(1); const [path,query='']=raw.split('?'); const route=validRoutes.has(path)?path:'dashboard'; const params=Object.fromEntries(new URLSearchParams(query)); return {route,params};
};
export const navigate = (route,params={}) => { const query=new URLSearchParams(params).toString(); location.hash=`#${route}${query?`?${query}`:''}`; };
export const initRouter = (render) => {
  const apply=()=>{const {route,params}=parseRoute(); sessionStorage.setItem('activeSection',route); setState({route,routeParams:params,sidebarOpen:false},true); render(route,params); window.scrollTo({top:0,behavior:'instant'});};
  window.addEventListener('hashchange',apply); if(!location.hash)location.hash=`#${sessionStorage.getItem('activeSection')||'dashboard'}`; else apply();
};
