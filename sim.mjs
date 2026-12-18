// Frame-rate independent, deterministic pursuit. Rendering never decides a hit.
import {resetEncounters,checkpointEvents,updateEncounters} from './encounters.mjs';
import {createTrack,LEVELS} from './levels.mjs?v=challenge25';
import {hasPrecisionDeck,precisionSurface} from './precision-render.mjs?v=31';

import {CITADEL_LEVEL,CITADEL_RUNOUT,beginDuel,duelAction,armParry,landStrike,tickDuel} from './citadel-duel.mjs?v=37';
const STEP=1/120;
const JUMP=.84, SLIDE=.69, LANE=.20;
const BOSS_LEVELS=new Set([6,16]);
const ITEMS=new Set(['coin','shield','magnet','boost']);
const WARN=new Set(['turn','block','low','high','slam','charge','roar','armor','final','precision','precisionLand']);
const TIMERS=['jam','banana','invincible','recovery','slide','turn','stumble','shield','magnet','boost','armor','charge','roar','final','shake','glint','slam','counter'];
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const ease=t=>t*t*(3-2*t);
const occupied=(r,x,w=.93)=>!r.lanes?.length || r.lanes.some(i=>Math.abs(x-2*i)<=w);
const hasGround=s=>s.jump<=0;
// Preserve the first six levels' timings. For the expansion, increase
// opening speed gradually rather than starting beyond the 17 m/s speed cap.
const raceRamp=d=>1-Math.exp(-Math.max(0,d)/440);
const hardRaceRamp=d=>1-Math.exp(-Math.max(0,d)/350);
const racePace=(d,ruleset)=>ruleset===3?13.9+11.7*hardRaceRamp(d):12.65+(ruleset===2?10.75*raceRamp(d):6.7*(1-Math.exp(-d/1150)));
const basePace=(l,d,L)=>l===0 ? 9.75+5.95*(1-Math.exp(-d/1600))
  : l<=6 ? 9.05+1.03*(l-1)+2.7*d/L
  : 14.6+.23*(l-7)+2.0*d/L;

export function createSim(level=1,seed=1234,{race=false,spawn=2,raceMode='survival',raceRuleset=1}={}){
  if(!Number.isInteger(level)||level<0||level>LEVELS.length)throw new RangeError(`Course id must be 0..${LEVELS.length}`);
  return new Pursuit(level,seed>>>0,level===0&&race===true,spawn,raceMode,raceRuleset);
}

class Pursuit {
  constructor(level,seed,race,spawn,raceMode,raceRuleset){
    this.level=level;this.seed=seed;this.race=race;
    this.raceMode=!race?'':raceMode==='score'?'score':'survival';
    this.raceRuleset=race&&[2,3].includes(raceRuleset)?raceRuleset:1;
    this.spawn=Number.isInteger(spawn)?clamp(spawn,0,5):2;
    this._init(null);
  }
  _init(cp){
    const s=this;
    s.track=createTrack(s.level,s.seed,{race:s.race,raceRuleset:s.raceRuleset});
    s.length=s.track.length;
    s.distance=cp?.distance??0;
    s.track.ensure(s.distance);
    s.theme=s.track.themeAt(s.distance);
    s.coinGoal=s.level?Math.ceil(.6*(s.track.totalCoins??s.track.coins??s.track.rows.filter(r=>r.type==='coin').length)):Infinity;
    s.status='running';s.endTime=0;s.stars=0;s.endReason=null;
    s.time=cp?.time??0;s.coins=cp?.coins??0;
    s.score=cp?.score??0;s._bonus=cp?.bonus??0;
    s.hits=cp?.hits??0;
    s._save=cp;s.checkpoint=s.distance;
    s.retried=!!cp;
    s.speed=s.race?racePace(s.distance,s.raceRuleset):basePace(s.level,s.distance,s.length);
    s.gap=cp?5.6:BOSS_LEVELS.has(s.level)?3.75:4.25;
    s.lane=s.race?s.track.lanes[s.spawn]:0;s.x=s.lane*2;s._origin=s.x;s._change=0;s.lean=0;
    s.jump=0;s.jumpHeight=0;s._drop=false;s._buffer=0;s.spin=0;s._precision=null;s._clearedPrecision=new Set();
    s.move=null;s.moveLeft=0;s.cooldown=0;s.attackCount=0;
    s.warning=null;s._warnId=null;s._commit=null;s._chargeTarget=0;
    s.turnDir=0;s._threat=0;s._relief=0;s._rush=0;s._step=0;s._stomp=0;
    s.bossX=-.78;s.bossDistance=s.distance-s.gap;s.bossPace=s.speed;
    s.events=[];s.bout=null;
    if(cp?.duel)s._enterCitadel();
    resetEncounters(s,cp?.encounters);
    for(const key of TIMERS)s[key]=0;
    if(cp)for(const r of s.track.rows)if(r.d<=s.distance){r.done=true;if(ITEMS.has(r.type))r.hit=true}
    s._look();
  }
  get y(){return this.jumpHeight}
  // Optional counters are confined to the two authored Jayden finales.
  get bossAction(){
    if(this.status!=='running'||!BOSS_LEVELS.has(this.level))return '';
    if(this.bout)return duelAction(this.bout);
    if(this.level===CITADEL_LEVEL)return '';
    if(this.warning?.type==='charge'&&!this.warning.committed)return 'parry';
    return this.counter>0?'strike':'';
  }
  get sliding(){return this.slide>0}
  get phase(){
    return this.status==='caught'?'capture':this.status==='won'?'won':
      this.jump>0?'jump':this.slide>0?'slide':this.stumble>0?'stumble':this.turn>0?'turn':'run';
  }
  retry(){
    this._init(this.status==='caught'?this._save:null);
    return this;
  }
  _emit(type,detail){
    if(this.events.length===96)this.events.splice(0,48);
    this.events.push(detail?{type,...detail}:{type});
  }
  drain(){return this.events.splice(0)}
  input(action){
    const s=this;
    if(s.status!=='running')return false;
    if(s.bout&&['arrival','rally','victory','defeat'].includes(s.bout.state))return false;
    if(s.bout&&(action==='strike'||action==='parry')){
      if(s.bossAction!==action||!hasGround(s)||s.slide>0)return false;
      if(action==='parry'){
        if(!armParry(s.bout))return false;
        s.move='parry';s.moveLeft=.36;s._emit('attackStart',{move:s.move});
      }else{
        if(!landStrike(s.bout))return false;
        s.move='punch';s.moveLeft=.37;s.attackCount++;s._bonus+=250;
        s._emit('attackHit',{move:'punch',kind:'bossStrike',points:250});
        if(!s.bout.hp)s._emit('duel-victory');
      }
      return true;
    }
    if(action==='strike'||action==='parry'){
      if(s.bossAction!==action||s.cooldown>0||s.slide>0||s.stumble>0||!hasGround(s))return false;
      const move=action==='parry'?'parry':'punch';
      s.move=move;s.moveLeft=move==='parry'?.30:.32;s.cooldown=.48;
      s._emit('attackStart',{move});
      if(action==='strike'){
        s.counter=0;s._rush=0;s._bonus+=125;s.attackCount++;
        s._relief+=s.armor ? .30 : .86;
        s._emit('attackHit',{move,kind:'bossStrike',points:125});
      }
      return true;
    }
    if(action==='left'||action==='right'){
      const dir=action==='left'?-1:1;
      // Deliberate direction commitment, with time to correct a wrong gesture.
      if(s.warning?.type==='turn'){
        if(dir!==s.warning.dir)return false;
        if(s._commit!==s._warnId){s._commit=s._warnId;s.warning.committed=true;s._emit('lane',{dir,commit:true});}
        return true;
      }
      const edge=s.race?2.5:1;
      const lane=clamp(s.lane+dir,-edge,edge);
      if(lane===s.lane)return false;
      s._origin=s.x;s._change=LANE*Math.max(.55,Math.abs(lane*2-s.x)/2);
      s._duration=s._change;s.lane=lane;
      if(s._precision&&s.jump>0&&dir===s._precision.course.dir&&!s._precision.shifted){s._precision.shifted=true;s._precision.spinAt=s.time;}
      s._emit('lane',{dir});return true;
    }
    if(action==='jump'){
      if(!hasGround(s)){
        if(s.jump<=.112){s._buffer=.13;return true}
        return false;
      }
      s.slide=0;s.jump=JUMP;s._drop=false;s._buffer=0;s._emit('jump');return true;
    }
    if(action==='slide'){
      if(s.slide>0)return false;
      if(s.jump>0){s._drop=true;s.jump=Math.min(s.jump,JUMP-s.jump);s._buffer=0;if(!s.jump){s._drop=false;return s.input(action)}return true}
      s.slide=SLIDE;s._emit('slide');return true;
    }
    return false;
  }
  update(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    // The browser uses a fixed-step accumulator. Subdivide independent callers too.
    let remaining=dt;
    while(remaining>1e-10 && this.status==='running'){
      const part=Math.min(STEP,remaining);
      this._tick(part);remaining-=part;
    }
    if(this.status!=='running')this.endTime+=remaining;
  }
  resumeRaceAfterCatch(){
    const s=this;
    if(s.raceMode!=='score'||s.status!=='caught')return false;
    // Revive the existing run, not a fresh track: row identity, collected
    // gems, points and the exact distance never rewind or reset.
    s.status='running';s.endTime=0;s.recovery=1.35;
    s.gap=4.8;s.bossDistance=s.distance-s.gap;s.bossX=s.x;
    s.speed=racePace(s.distance,s.raceRuleset);s.bossPace=s.speed;
    s._threat=s._relief=s._rush=0;
    s.jump=s.jumpHeight=s.slide=s.stumble=s.turn=s.shake=s.banana=s.jam=0;
    s._drop=false;s._buffer=0;
    // Keep lane identity and picks, but don't restart an interrupted lean.
    s._change=0;s.x=s._origin=s.lane*2;s.lean=0;
    s._look();s._emit('race-recovered');return true;
  }
  applyRaceItem(kind){
    if(!this.race||this.status!=='running')return false;
    if(kind==='boost'||kind==='boots'){
      this.boost=Math.max(this.boost,kind==='boots'?4.1:3.2);this.jam=this.banana=0;
    }else if(kind==='invincible'){
      this.invincible=Math.max(this.invincible,5);
      this._threat=this._rush=this.jam=this.banana=this.stumble=0;
      this.gap=Math.max(this.gap,2.7);this.glint=.42;
    }else if(kind==='banana'){
      if(this.invincible>0||this.recovery>0){
        this._emit('race-item-blocked',{kind});return true;
      }
      if(this.shield>0){this.shield=0;this.glint=.42;this._emit('race-item-blocked',{kind});return true;}
      this.banana=Math.max(this.banana,1.45);
      this.stumble=Math.max(this.stumble,.56);this.shake=Math.max(this.shake,.26);
    }else if(kind==='shield')this.shield=Math.max(this.shield,7);
    else if(kind==='jam'){
      if(this.invincible>0||this.recovery>0){this._emit('race-item-blocked',{kind});return true;}
      if(this.shield>0){this.shield=0;this.glint=.42;this._emit('race-item-blocked',{kind});return true;}
      this.jam=Math.max(this.jam,1.8);
    }else return false;
    this._emit('race-item-effect',{kind});
    return true;
  }
  _tick(dt){
    const s=this;
    s.time+=dt;
    s.moveLeft=Math.max(0,s.moveLeft-dt);s.cooldown=Math.max(0,s.cooldown-dt);
    if(!s.moveLeft)s.move=null;
    for(const k of TIMERS)if(s[k]>0)s[k]=Math.max(0,s[k]-dt);
    const oldX=s.x,oldDistance=s.distance;
    if(s._change>0){
      s._change=Math.max(0,s._change-dt);
      const t=1-s._change/s._duration;
      s.x=s._origin+(2*s.lane-s._origin)*ease(t);
      s.lean=Math.sign(2*s.lane-s._origin)*Math.sin(Math.PI*t);
    } else s.lean=0;
    s._buffer=Math.max(0,s._buffer-dt);
    let touchdown=null;
    if(s.jump>0){
      const rate=s._drop?7:1, before=s.jump;
      s.jump=Math.max(0,before-dt*rate);
      if(s.jump<1e-9)s.jump=0;
      const p=s.jump/JUMP;
      s.jumpHeight=1.5*4*p*(1-p);
      if(!s.jump)touchdown=clamp(before/(dt*rate),0,1);
    }
    if(s.bout){s._tickCitadel(dt);return;}
    const pace=s.race?racePace(s.distance,s.raceRuleset):basePace(s.level,s.distance,s.length);
    const speedCap=!s.race?(s.level?19:17):s.raceRuleset===3?26.4:s.raceRuleset===2?24.9:22;
    const goal=Math.min(speedCap,pace*(s.boost?1.20:1))*(s.stumble>0?.70:1)*(s.jam>0?.71:s.banana>0?.86:1);
    s.speed+=(goal-s.speed)*(1-Math.exp(-8*dt));
    const stride=s.speed*dt;
    s.distance=Math.min(s.length,s.distance+stride);
    s.track.ensure(s.distance);
    s.theme=s.track.themeAt(s.distance);
    // A jump clears an edge while airborne. Judge the footprint at actual
    // touchdown, not the frame before it or a marker crossed in midair.
    if(touchdown!==null){
      const d=oldDistance+(s.distance-oldDistance)*touchdown;
      const x=oldX+(s.x-oldX)*touchdown;
      const surface=precisionSurface(s.track,d,x);
      if(!surface){s.distance=d;s._fallPrecision();return;}
      const p=surface==='landing'
        ?s.track.precision.find(course=>d>=course.end&&d<course.center+12)
        :s._precision?.linedUp?s._precision.course:null;
      if(p&&!s._clearedPrecision.has(p)){
        s._clearedPrecision.add(p);
        s._clear('precision',Math.abs(x-2*p.to)>.28);
      }
      s._precision=null;s.spin=0;
      if(s._drop){s._drop=false;s.input('slide')}
      else if(s._buffer>0)s.input('jump');
    }
    const prevBoss=s.bossDistance;
    // P1 and P2 sample the same travelled curve at DIFFERENT arclengths. P2
    // runs through corners and catches up rather than teleporting behind P1.
    const surge=Math.min(s._threat,dt*5.8);
    s._threat-=surge;
    const rush=s.charge>0?s._rush*dt:0;
    const recover=s.stumble>0?0:(s.boost>0?.60:0)+(s.final>0?0:.039)*(s.level?1:Math.max(.1,1-s.distance/2500));
    const relief=Math.min(s._relief,dt*2);
    s._relief-=relief;
    const limit=s.level?(BOSS_LEVELS.has(s.level)?(s.final?2.95:3.7):4.5-.75*s.distance/s.length):s.raceRuleset===3?4.3-.9*hardRaceRamp(s.distance):(s.final?3.85:4.7-Math.min(.55,s.distance/3500));
    // A chase can close the gap, but cannot catch a runner on its own.
    const sprint=s.encounter?.kind==='chase'?Math.max(0,s.gap-2.65)*1.25:0;
    const catchUp=s.boost?0:sprint+Math.max(0,s.gap-limit)*.64;
    s.gap=Math.min(8,s.gap+(recover-catchUp)*dt+relief-surge-rush);
    if(s.gap<=0){
      if(s.invincible>0||s.recovery>0){s.gap=2.7;s._threat=s._rush=0;}
      else if(s.shield>0)s._protect();
      else {s.gap=0;s.status='caught';s._emit('caught')}
    }
    s.bossDistance=s.distance-s.gap;
    s.bossPace=(s.bossDistance-prevBoss)/dt;
    const pressure=clamp((3-s.gap)/3,0,1);
    const target=s.charge>0?2*s._chargeTarget:s.x*(.52+.48*pressure)-(.85+.18*Math.sin(2.25*s.time))*(1-pressure);
    s.bossX+=(clamp(target,s.race?-5:-2,s.race?5:2)-s.bossX)*(1-Math.exp(-dt*(s.final>0?5:3.7)));
    if(s.status!=='running')return;
    s.spin=s._precision?.spinAt&&s.jump>0?s._precision.course.dir*2*Math.PI*ease(clamp((s.time-s._precision.spinAt)/.40,0,1)):0;
    s._step+=stride;s._stomp+=Math.max(0,s.bossDistance-prevBoss);
    if(s._step>=2.85){s._step%=2.85;if(hasGround(s)&&s.slide<=0)s._emit('step')}
    if(s._stomp>=3.7){s._stomp%=3.7;s._emit('stomp',{gap:s.gap})}
    // Swept longitudinal crossing, not a frame overlap; each row resolves once.
    for(const r of s.track.rows){
      if(r.d>s.distance+1e-8)break;
      if(!r.done){r.done=true;s._cross(r);if(s.status!=='running')break;}
    }
    // Preserve credit for clearing the platform to the safe runoff. Only
    // record alignment here; award the clear after a supported touchdown.
    if(s._precision&&s.jump>0&&precisionSurface(s.track,s.distance,s.x)==='landing')s._precision.linedUp=true;
    // Shared platform footprint: grounding in a gap or off the narrow landing is fatal.
    if(s.status==='running'&&hasGround(s)&&!hasPrecisionDeck(s.track,s.distance,s.x))s._fallPrecision();
    if(s.status!=='running'){s.score=Math.floor(s.distance*10)+s.coins*25+s._bonus;return;}
    if(s.level===CITADEL_LEVEL&&s.distance>=s.length-CITADEL_RUNOUT){
      s.distance=s.length-CITADEL_RUNOUT;s._enterCitadel();return;
    }
    if(!s.race)updateEncounters(s);
    s.score=Math.floor(s.distance*10)+s.coins*25+s._bonus;
    if(s.distance>=s.length){
      s.status='won';s.stars=1+Number(!s.hits&&!s.retried)+Number(s.coins>=s.coinGoal);
      s.warning=null;s._emit('won',{stars:s.stars});return;
    }
    s._look();
  }
  _enterCitadel(){
    const s=this;
    s.bout=beginDuel();
    s._save={duel:true,distance:s.distance,time:s.time,coins:s.coins,hits:s.hits,bonus:s._bonus,
      score:Math.floor(s.distance*10)+s.coins*25+s._bonus};
    s.checkpoint=s.distance;s.warning=s.encounter=null;
    s.speed=s.jump=s.jumpHeight=s.slide=s.stumble=s.turn=s._change=s.lean=s._buffer=s._relief=s._threat=s._rush=0;
    s._precision=null;s._drop=false;s.lane=s.x=s._origin=0;
    s.shield=s.boost=s.magnet=s.final=0;
    s.bossDistance=s.distance+5.5;s.bossX=0;s.bossPace=0;
    s._emit('duel-start');
  }
  _tickCitadel(dt){
    const s=this,b=s.bout;
    const e=tickDuel(b,dt,{lane:s.lane,x:s.x,y:s.jumpHeight,sliding:s.slide>.025});
    if(e==='warn'||e==='echo'||e==='phase'||e==='open')s._emit('duel-'+e,{kind:b.kind,phase:b.phase,parried:b.parried});
    if(e==='hurt'||e==='defeat'){s.hits++;s.shake=.36;s._emit('duel-hurt');}
    const charge=b.kind==='charge'&&b.state==='windup'?(1-b.left/b.duration)**5:0;
    const target=charge>0?2*b.target:0;
    s.bossX+=(target-s.bossX)*(1-Math.exp(-9*dt));
    const titan=b.phase===3;
    const goal=titan?(b.state==='open'?8.2:b.state==='victory'?12.7:13.0-6.4*charge):b.state==='open'?2.25:b.state==='victory'?4.1:5.4-3.35*charge;
    s.bossDistance+=(s.distance+goal-s.bossDistance)*(1-Math.exp(-6*dt));
    s.score=Math.floor(s.distance*10)+s.coins*25+s._bonus;
    if(e==='lost'){
      s.endReason='duel-defeat';s.status='caught';s._emit('caught',{kind:'duel'});return;
    }
    if(e==='won'){
      s.distance=s.length;s.score=Math.floor(s.distance*10)+s.coins*25+s._bonus;
      s.stars=1+Number(!s.hits&&!s.retried)+Number(s.coins>=s.coinGoal);
      s.status='won';s._emit('won',{stars:s.stars});return;
    }
  }
  _look(){
    const s=this;
    if(s.bout)return;
    let next=null;
    for(const r of s.track.rows){
      const ahead=r.d-s.distance;
      if(ahead>36)break;
      if(r.done||!WARN.has(r.type))continue;
      // The longer boss warning is deliberate. Low-speed players should not
      // be asked for a jump before it is possible to land on the other side.
      const lead=r.type==='turn'?1.82:r.type==='slam'?1.8:r.type==='charge'?1.62:r.type==='precision'||r.type==='precisionLand'?1.95:1.36;
      if(ahead<=Math.max(11,s.speed*lead)||s._warnId===r.id)next=r;
      break;
    }
    if(!next){s.warning=null;s._warnId=null;return}
    const r=next;
    if(s._warnId!==r.id){
      s._warnId=r.id;
      if(r.type==='charge')s._chargeTarget=s.lane;
      s.warning={type:r.type,dir:r.dir||0,lanes:r.lanes??[],committed:false};
      s._emit('warn',{kind:r.type,dir:r.dir||0,lanes:s.warning.lanes});
    }
    if(r.type==="charge"){s.warning.targetLane=s._chargeTarget;s.warning.committed=Math.abs(s.x-2*s._chargeTarget)>1.0;}
    if(r.hazard)s.warning.hazard=r.hazard;
    if(r.precision){s.warning.from=r.precision.from;s.warning.to=r.precision.to;s.warning.gap=r.precision.gap;s.warning.ready=s.warning.lanes.includes(s.lane);}
    s.warning.distance=Math.max(0,r.d-s.distance);
    s.warning.seconds=s.warning.distance/s.speed;
  }
  _protect(){
    const s=this;
    if(s.encounter?.kind==='guard')s.encounter.broken=true;
    s.shield=0;s.glint=.65;s._threat=0;s._rush=0;s.gap=Math.max(.001,s.gap);s._relief=Math.max(s._relief,3.8-s.gap);
    s._emit('save');
  }
  _hit(kind){
    const s=this;
    if(s.invincible>0||s.recovery>0){s.glint=.32;return;}
    if(s.shield>0){s._protect();return}
    s.hits++;s.stumble=.64;s.shake=.33;
    s._threat+=(kind==='turn'?3.0:2.38)+(s.final>0?.54:0)+(s.level===0?Math.min(.56,s.distance/4500):0)+(s.raceRuleset===3 ? .42+1.30*hardRaceRamp(s.distance) : s.raceRuleset===2 ? .85*raceRamp(s.distance) : 0)+(s.level ? .22+.50*s.distance/s.length : 0);
    s._emit('hit',{kind});
  }
  _clear(kind,near=false){
    const s=this;
    s._bonus+=kind==='turn'?120:60;
    if(!s.armor)s._relief+=s.final>0?.24:s.raceRuleset===3?.54-.21*hardRaceRamp(s.distance):s.raceRuleset===2 ? .62-.23*raceRamp(s.distance) : .62;
    s._emit('clear',near?{kind,near:true}:{kind});
  }
  _fallPrecision(){
    this.status='caught';this.endReason='precision-fall';this.warning=null;
    this._precision=null;this.spin=0;this.hits++;
    this._emit('caught',{kind:'precision-fall'});
  }
  _cross(r){
    const s=this,t=r.type;
    if(t==='precision'){
      // This row controls the aerial spin cue only. The road footprint,
      // not a marker or a target lane flag, decides a fall.
      const p=r.precision;
      if(!hasGround(s))s._precision={course:p,shifted:!p.dir,spinAt:0};
      return;
    }
    if(t==='precisionLand')return;
    if(t==='raceGem'){
      if(s.jumpHeight>.64&&occupied(r,s.x,.99)){
        r.hit=true;s.glint=.24;s._emit('race-air-gem',{id:r.id});
      }
      return;
    }
    if(ITEMS.has(t)){
      if(!occupied(r,s.x,.94)&&!(s.magnet>0&&t==='coin'))return;
      r.hit=true;
      if(t==='coin'){s.coins++;if(s.encounter?.kind==='gold')s._bonus+=25}
      else if(t==='shield')s.shield=8;
      else if(t==='magnet')s.magnet=8;
      else if(t==='boost')s.boost=4.5;
      s._emit(t);return;
    }
    if(t==='checkpoint'){
      if(s.level){
        s.checkpoint=r.d;
        s._save={encounters:checkpointEvents(s),distance:r.d,time:s.time,coins:s.coins,hits:s.hits,score:Math.floor(r.d*10)+s.coins*25+s._bonus,bonus:s._bonus};
        s._emit(t);
      }
      return;
    }
    if(t==='turn'){
      s.turnDir=r.dir;s.turn=.40;
      if(s._commit===r.id){s._clear(t);s._emit(t,{dir:r.dir})}else s._hit(t);
      s._commit=null;return;
    }
    if(t==='slam'){s.slam=.42;s.shake=.26;s._emit('slam')}
    if(t==='block'||t==='low'||t==='high'||t==='slam'){
      const overlap=t==='slam'||occupied(r,s.x,1.02);
      const evaded=!overlap||((t==='low'||t==='slam')&&s.jumpHeight>=.58)||(t==='high'&&s.slide>.028&&s.slide<=SLIDE-.028);
      // Presentation metadata only, measured at the original crossing tick.
      // No second collision test, score change, or influence on movement.
      if(evaded){
        const near=t==='block'?r.lanes.some(i=>Math.abs(s.x-2*i)<1.43)
          :t==='high'?s.slide<.15||s.slide>.54:s.jumpHeight<1;
        s._clear(t,near);
      }else s._hit(t);
      return;
    }
    if(t==='charge'){
      s.charge=1.60;
      const dodged=Math.abs(s.x-2*s._chargeTarget)>1.0||s.invincible>0||s.recovery>0;
      const parried=BOSS_LEVELS.has(s.level)&&!dodged&&s.move==='parry'&&s.moveLeft>0&&hasGround(s);
      s._rush=dodged||parried?0:BOSS_LEVELS.has(s.level)?(s.final>0?2.45:1.92):s.raceRuleset===3?(1.6+.43*hardRaceRamp(s.distance)):(s.final>0?1.48:1.08);
      if(dodged||parried){
        s._clear(t);
        if(BOSS_LEVELS.has(s.level)){s.counter=.76;s.cooldown=0;}
      }
      if(parried){
        s.attackCount++;s.moveLeft=0;s._bonus+=125;
        s._emit('attackHit',{move:'parry',kind:'bossParry',points:125});
      }
      s._emit(t,{dodged,parried});return;
    }
    if(t==='armor'){s.armor=5;s._emit(t);return}
    if(t==='roar'){s.roar=1.35;s.shake=.45;s._emit(t);return}
    if(t==='final'){s.final=10;s._emit(t)}
  }
}



