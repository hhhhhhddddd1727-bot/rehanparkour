const z=(a,b,f)=>Math.min(1,Math.max(0,(f-a)/(b-a)));
const smooth=t=>t*t*(3-2*t);
const ease=(a,b,t)=>smooth(z(a,b,t));
const sin=Math.sin, PI=Math.PI;
const recovering=d=>d.state==='link'||d.state==='seal'||d.state==='hurt'||d.state==='defeat';
// Readable hold, sharp contact, slow follow-through. Keyed from the same
// simulation beat as the damage; an animation callback never decides damage.
export function bossChoreography(d){
  const q=1-d.left/d.duration, sign=d.sweepSide||1;
  const v=(clip='Idle',sample=null,extra={})=>({clip,sample,yaw:0,pitch:0,roll:0,lift:0,twist:0,...extra});
  if(d.state==='arrival'||d.state==='rally'){
    const rise=ease(.04,.48,q)*(1-ease(.75,1,q));
    return v('Roar',.08+.87*q,{pitch:-.10*rise,roll:.025*sin(PI*q),twist:.14*rise});
  }
  if(d.state==='victory'){
    const sink=ease(.10,.87,q);
    return v('Slam',.535,{pitch:.18+.75*sink,roll:.46*sink,lift:-1.44*sink,twist:-.25*sink});
  }
  if(d.state==='burst'){
    const hit=ease(0,.17,q)*(1-ease(.30,1,q));
    return v('Shield',.22+.70*q,{pitch:-.33*hit,roll:sign*.27*hit,twist:.37*hit});
  }
  if(d.state==='windup'){
    const anticipation=ease(0,.60,q), strike=ease(.73,1,q);
    if(d.kind==='slam')return v('Slam',.03+.236*anticipation+.269*strike,
      {pitch:-.16*anticipation+.25*strike,lift:.11*anticipation*(1-strike),twist:.08*sin(PI*q)});
    if(d.kind==='sweep'){
      const arm=ease(.06,.69,q), slice=ease(.76,1,q), sweep=sign*(-.52*arm+1.08*slice);
      return v('Roar',.10+.31*arm+.11*slice,{yaw:sweep,twist:sweep*.60,roll:-sign*.14*arm+sign*.19*slice,pitch:.12*slice});
    }
    if(d.kind==='charge'){
      const drive=ease(.47,1,q), brace=anticipation*(1-drive);
      return q<.42?v('Slam',.31+.10*brace,{pitch:.18*brace,lift:-.05*brace}):
        v('Charge',null,{pitch:.20+.18*drive,roll:.09*d.target*drive,lift:.10*sin(PI*drive)});
    }
  }
  if(recovering(d)&&d.impact>0){
    const t=1-d.impact/.56, stop=ease(0,1,t);
    if(d.impactKind==='slam')return v('Slam',.535+.465*stop,{pitch:.09*(1-stop)});
    if(d.impactKind==='sweep')return v('Roar',.52+.48*stop,{yaw:sign*.56*(1-stop),twist:sign*.34*(1-stop),roll:sign*.05*(1-stop)});
    if(d.impactKind==='charge')return v('Charge',.53+.34*stop,{pitch:.38*(1-stop),roll:.09*d.impactLane*(1-stop)});
  }
  return v();
}
