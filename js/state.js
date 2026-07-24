import { deepClone } from './utils.js';

let state = { data:null, route:'dashboard', routeParams:{}, sidebarOpen:false };
const listeners = new Set();

export const getState = () => state;
export const setState = (patch, silent=false) => {
  state = {...state, ...patch};
  if (!silent) listeners.forEach(fn => fn(state));
  return state;
};
export const setData = (data, silent=false) => setState({data:deepClone(data)}, silent);
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
