
const keys=Object.freeze(['left','right','slide','jump','strike','parry']);
export const touchKeys=keys;
export const bossTouchKeys=Object.freeze(['strike','parry']);
const slots=[[.045,1],[.30,1],[.70,1],[.955,1],[.70,.45],[.955,.45]];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const unit=v=>typeof v==='number'&&Number.isFinite(v);
export const touchMode=()=>innerWidth>innerHeight?'landscape':'portrait';
export const touchDefaults=()=>Object.fromEntries(keys.map((k,i)=>[k,{x:slots[i][0],y:slots[i][1],size:50}]));
export function readTouchLayouts(source){
  const layouts={};
  for(const mode of ['portrait','landscape']){
    if(!source?.[mode]||typeof source[mode]!=='object')continue;
    const draft=touchDefaults();
    for(const key of keys){
      const p=source[mode][key];
      if(unit(p?.x)&&unit(p.y)&&unit(p.size))draft[key]={x:clamp(p.x,0,1),y:clamp(p.y,0,1),size:clamp(Math.round(p.size),44,96)};
    }
    layouts[mode]=draft;
  }
  return layouts;
}
export function touchCenter(p,w,h){
  return {x:p.size/2+p.x*Math.max(0,w-p.size),y:p.size/2+p.y*Math.max(0,h-p.size)};
}
export function moveTouch(draft,key,next,w,h,activeKeys=keys){
  const p={x:clamp(next.x,0,1),y:clamp(next.y,0,1),size:clamp(Math.round(next.size),44,96)};
  const center=touchCenter(p,w,h);
  if(activeKeys.some(k=>{if(k===key)return false;const q=draft[k],c=touchCenter(q,w,h),gap=(p.size+q.size)/2+4;
    return Math.abs(center.x-c.x)<gap&&Math.abs(center.y-c.y)<gap;}))return false;
  draft[key]=p;return true;
}
export function positionTouch(button,p){
  button.style.setProperty('--touch-x',(p.x*100)+'%');
  button.style.setProperty('--touch-y',(p.y*100)+'%');
  button.style.setProperty('--touch-size',p.size+'px');
  // A fractional margin after subtracting the button size keeps the whole hit target on-screen.
  button.style.setProperty('--touch-dx',(-p.size*p.x)+'px');
  button.style.setProperty('--touch-dy',(-p.size*p.y)+'px');
}
