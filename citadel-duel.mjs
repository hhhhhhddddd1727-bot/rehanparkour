// Deterministic final encounter; simulation, UI and effects share this clock.
export const CITADEL_LEVEL=16,CITADEL_RUNOUT=19,DUEL_HP=9,RUNNER_HP=4;
export const PARRY_WINDOW=.44;
const pattern=[['slam','charge','slam'],['sweep','charge','slam'],['volley','sweep','charge']];
const times=[{slam:1.46,charge:1.57},{slam:1.23,charge:1.33,sweep:1.25},{charge:1.11,sweep:1.13,volley:1.22}];
export function beginDuel(){
  return {hp:DUEL_HP,player:RUNNER_HP,phase:1,phaseTurn:0,count:0,kind:'',state:'arrival',
    left:2.25,duration:2.25,target:0,flash:0,parried:false,follow:false,strike:false};
}
const state=(b,tag,s)=>{b.state=tag;b.left=b.duration=s};
export const duelAction=b=>!b?'':b.state==='open'?'strike':
  b.state==='windup'&&b.kind==='charge'&&b.left<=PARRY_WINDOW&&!b.parried?'parry':'';
export function armParry(b){
  if(duelAction(b)!=='parry')return false;
  b.parried=true;return true;
}
export function landStrike(b){
  if(duelAction(b)!=='strike')return false;
  b.hp--;b.flash=.33;b.strike=true;
  state(b,b.hp?'recoil':'victory',b.hp ? .57 : 1.65);
  return true;
}
function attack(b,lane){
  const deck=pattern[b.phase-1];
  b.kind=deck[b.phaseTurn++%deck.length];
  b.count++;b.target=lane;b.parried=b.follow=b.strike=false;
  state(b,'windup',times[b.phase-1][b.kind]);
}
export function tickDuel(b,dt,{lane,x,y,sliding}){
  b.flash=Math.max(0,b.flash-dt);b.left=Math.max(0,b.left-dt);
  if(b.left>1e-9)return '';
  if(b.state==='windup'){
    const safe=b.kind==='slam'||b.kind==='volley'?y>=.52:
      b.kind==='sweep'?sliding:Math.abs(x-2*b.target)>1.04||b.parried;
    if(!safe){
      b.player--;b.flash=.30;state(b,b.player?'recoil':'defeat',b.player ? .85 : 1.08);
      return b.player?'hurt':'defeat';
    }
    if(b.kind==='volley'&&!b.follow){
      b.follow=true;state(b,'windup',.99);return 'echo';
    }
    state(b,'open',b.phase===3?1.08:1.26);return 'open';
  }
  if(b.state==='defeat'||b.state==='victory')return b.state==='victory'?'won':'lost';
  if(b.state==='recoil'&&b.strike&&b.hp%3===0){
    b.phase++;b.phaseTurn=0;b.strike=false;
    state(b,'rally',1.35);return 'phase';
  }
  if(b.state==='open'){state(b,'rest',.52);return 'missed'}
  attack(b,lane);return 'warn';
}

