 // Deterministic movement-only Citadel encounter. No renderer-dependent collisions.
export const CITADEL_LEVEL=16,CITADEL_RUNOUT=19,PHASE_SEALS=[3,3,4],DUEL_HP=10,RUNNER_HP=4;
const patterns=[
 [['slam'],['charge'],['slam','sweep']],
 [['sweep','charge'],['slam','slam'],['charge','sweep','slam']],
 [['slam','slam','charge'],['sweep','slam','charge'],['charge','charge','sweep'],['slam','slam','sweep','charge']]
];
const wind=[
 {slam:1.46,charge:1.57,sweep:1.27},
 {slam:1.28,charge:1.35,sweep:1.20},
 {slam:1.20,charge:1.18,sweep:1.12}
];
export function beginDuel(){
  return {hp:DUEL_HP,player:RUNNER_HP,phase:1,phaseTurn:0,count:0,kind:'',state:'arrival',
    left:2.65,duration:2.65,target:0,seal:null,flash:0,impact:0,impactKind:'',impactLane:0,
    combo:0,comboSize:1,sweepSide:1,follow:false};
}
const state=(b,tag,s)=>{b.state=tag;b.left=b.duration=s};
const deck=b=>patterns[b.phase-1][b.phaseTurn];
const phaseLimit=b=>DUEL_HP-PHASE_SEALS.slice(0,b.phase).reduce((a,c)=>a+c,0);
function attack(b,lane,step=0){
  const series=deck(b);b.kind=series[step];b.count++;b.target=lane;b.seal=null;
  b.combo=step;b.comboSize=series.length;b.follow=step>0;b.sweepSide=b.count%2?1:-1;
  const echo=b.follow&&b.kind==='slam'&&series[step-1]==='slam';
  state(b,'windup',echo?1.03:wind[b.phase-1][b.kind]);
}
export function tickDuel(b,dt,{lane,x,y,sliding}){
  b.flash=Math.max(0,b.flash-dt);b.impact=Math.max(0,b.impact-dt);
  b.left=Math.max(0,b.left-dt);
  if(b.state==='seal'&&b.left>0&&Math.abs(x-2*b.seal)<=.48&&y<=.045){
    b.hp--;b.flash=.51;
    state(b,b.hp?'burst':'victory',b.hp?.84:2.05);
    return 'seal-hit';
  }
  if(b.left>1e-9)return '';
  if(b.state==='windup'){
    b.impact=.56;b.impactKind=b.kind;b.impactLane=b.target;
    const safe=b.kind==='slam'?y>=(b.phase===3?.67:.54):
      b.kind==='sweep'?sliding:Math.abs(x-2*b.target)>1.13;
    if(!safe){
      b.player--;b.flash=.28;state(b,b.player?'hurt':'defeat',b.player?.88:1.10);
      return b.player?'hurt':'defeat';
    }
    if(b.combo+1<b.comboSize){
      // Brief follow-through; the next beat then marks a fresh lane if needed.
      state(b,'link',.19);return 'impact';
    }
    b.seal=lane===0?(b.phaseTurn%2===0?-1:1):-lane;
    state(b,'seal',[2.12,1.82,1.55][b.phase-1]);return 'seal-open';
  }
  if(b.state==='link'){attack(b,lane,b.combo+1);return 'echo';}
  if(b.state==='defeat'||b.state==='victory')return b.state==='victory'?'won':'lost';
  if(b.state==='burst'){
    if(b.hp===phaseLimit(b)){
      b.phase++;b.phaseTurn=0;b.seal=null;state(b,'rally',1.60);return 'phase';
    }
    b.phaseTurn++;
  }
  if(b.state==='seal'){b.seal=null;state(b,'rest',.50);return 'missed'}
  attack(b,lane);return 'warn';
}
