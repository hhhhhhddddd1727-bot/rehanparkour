const S=20,L=5,TILE=2,HEIGHT=6,STEP=10,HALF=S*TILE/2;
const MAX_CATCHUP=1000, GRAVITY=22, WALK=6.0, SPRINT=8.8, JUMP=7.5, BOOST=7.0;
export const TNT_RULES=Object.freeze({size:S,layers:L,tileSize:TILE,layerHeight:HEIGHT,stepMs:STEP,
  baseDelayMs:400,minDelayMs:110,doubleJumps:3,walkSpeed:WALK,sprintSpeed:SPRINT});
const finite=(x,fallback=0)=>Number.isFinite(x)?x:fallback;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const layerY=layer=>layer===0?0:-layer*HEIGHT;
export const collapseDelay=elapsed=>Math.max(110,400-Math.floor(Math.max(0,elapsed)/1000)*3);
export function tileIndex(layer,col,row){
  return Number.isInteger(layer)&&Number.isInteger(col)&&Number.isInteger(row)&&
    layer>=0&&layer<L&&col>=0&&col<S&&row>=0&&row<S?(layer*S+row)*S+col:-1;
}
export function tilePosition(index){
  if(!Number.isInteger(index)||index<0||index>=L*S*S)return null;
  const layer=Math.floor(index/(S*S)), col=index%S, row=Math.floor(index/S)%S;
  return {layer,col,row,x:(col+0.5)*TILE-HALF,y:layerY(layer),z:(row+0.5)*TILE-HALF};
}
const cellAt=(layer,x,z)=>tileIndex(layer,Math.floor((x+HALF)/TILE),Math.floor((z+HALF)/TILE));
function standingLayer(y){return clamp(-Math.ceil((y-1e-7)/HEIGHT),0,L-1);}
export function createMatch({players,startAt=0,seed=1}={}){
  if(!Array.isArray(players)||players.length<2||players.length>6)throw new RangeError("TNT Run requires 2–6 players");
  if(!Number.isFinite(startAt))throw new TypeError("startAt must be finite");
  const ids=new Set();
  const phase=Math.floor(finite(seed))>>>0;
  const turn=(((phase^0x9e3779b9)*0x85ebca6b)>>>0)/0x100000000*Math.PI*2;
  const contenders=players.map((p,i)=>{
    if(typeof p?.id!=="string"||!p.id.length||ids.has(p.id))throw new TypeError("Player IDs must be unique strings");
    ids.add(p.id);
    const a=turn+i*2*Math.PI/players.length;
    const pos=tilePosition(cellAt(0,Math.sin(a)*10,Math.cos(a)*10));
    return {id:p.id,name:typeof p.name==="string"?p.name:p.id,skin:p.skin??null,
      x:pos.x,y:pos.y,z:pos.z,vx:0,vy:0,vz:0,yaw:Math.atan2(-pos.x,-pos.z),
      grounded:true,layer:0,alive:true,doubleJumps:3,eliminatedAt:null,
      seq:-1,controlUntil:null,control:{x:0,z:0,yaw:0,sprint:false},jumpHeld:false,jumpPending:0,jumpCount:0,nextJumpAt:startAt};
  });
  return {players:contenders,tileLookup:{},tiles:[],startAt,
    nowMs:startAt,clockMs:null,phase:"countdown",winnerId:null,endedAt:null,seed};
}
export function input(match,id,packet,receivedAt=null){
  const p=match.players.find(p=>p.id===id);
  if(!p?.alive||match.phase==="ended"||!packet||typeof packet!=="object")return false;
  if(!Number.isSafeInteger(packet.seq)||packet.seq<0||packet.seq<=p.seq)return false;
  p.seq=packet.seq;
  p.controlUntil=Number.isFinite(receivedAt)?receivedAt+500:null;
  let x=clamp(finite(packet.x),-1,1),z=clamp(finite(packet.z),-1,1);
  const len=Math.hypot(x,z);
  if(len>1){x/=len;z/=len;}
  p.control={x,z,yaw:finite(packet.yaw)%(2*Math.PI),sprint:packet.sprint===true};
  if(match.phase==="countdown")return true;
  const pressed=packet.jump===true;
  if(Number.isSafeInteger(packet.jumpCount)&&packet.jumpCount>=0){
    if(packet.jumpCount>p.jumpCount){
      p.jumpPending=Math.min(4,p.jumpPending+Math.min(4,packet.jumpCount-p.jumpCount));
      p.jumpCount=packet.jumpCount;
    }
  }else if(pressed&&!p.jumpHeld){p.jumpPending=Math.min(4,p.jumpPending+1);}
  p.jumpHeld=pressed;
  return true;
}
function exists(m,index,at){return index>=0&&(m.tileLookup[index]??Infinity)>at;}
function touch(m,index,at){
  if(index>=0&&!m.tileLookup[index]){
    const event={index,crackAt:at,breakAt:at+collapseDelay(at-m.startAt)};
    m.tileLookup[index]=event.breakAt;m.tiles.push(event);
  }
}
function outcome(m,at){
  const survivors=m.players.filter(p=>p.alive);
  if(survivors.length>1)return;
  m.phase="ended";m.winnerId=survivors[0]?.id??null;m.endedAt=at;
}
function eliminate(p,at){
  p.alive=false;p.grounded=false;p.eliminatedAt=at;p.vx=p.vy=p.vz=0;p.jumpPending=0;
}
export function forfeitMany(m,ids,stamp=m.nowMs){
  if(m.phase==="ended")return 0;
  const wanted=new Set(ids);
  const at=Math.max(m.startAt,m.nowMs,finite(stamp,m.nowMs));
  let count=0;
  for(const p of m.players)if(p.alive&&wanted.has(p.id)){eliminate(p,at);count++;}
  if(count&&m.phase==="active")outcome(m,at);
  return count;
}
export function forfeit(m,id,stamp=m.nowMs){return forfeitMany(m,[id],stamp)>0;}
function velocity(m,p,at){
  const ground=exists(m,cellAt(p.layer,p.x,p.z),at);
  if(p.grounded&&!ground)p.grounded=false;
  const {yaw}=p.control;
  const {x,z,sprint}=p.controlUntil!==null&&at>=p.controlUntil?{x:0,z:0,sprint:false}:p.control;
  const s=Math.sin(yaw),c=Math.cos(yaw);
  const mx=-z*s+x*c,mz=-z*c-x*s;
  const speed=sprint?SPRINT:WALK, tx=mx*speed,tz=mz*speed;
  const dx=tx-p.vx,dz=tz-p.vz;
  const accel=p.grounded?(x===0&&z===0?42:33):15;
  const blend=Math.min(1,accel*STEP/1000/(Math.hypot(dx,dz)||1));
  p.vx+=dx*blend;p.vz+=dz*blend;
  if(Math.hypot(mx,mz)>0.05)p.yaw=Math.atan2(mx,mz);
  if(p.jumpPending&&at>=p.nextJumpAt){
    if(p.grounded){p.grounded=false;p.vy=JUMP;}
    else if(p.doubleJumps>0){p.doubleJumps--;p.vy=BOOST;}
    p.jumpPending--;p.nextJumpAt=at+110;
  }
}
function step(m,p,at){
  velocity(m,p,at);
  const dt=STEP/1000,oldX=p.x,oldY=p.y,oldZ=p.z;
  p.x+=p.vx*dt;p.z+=p.vz*dt;
  if(p.grounded){
    const support=cellAt(p.layer,p.x,p.z);
    if(exists(m,support,at)){touch(m,support,at);return;}
    p.grounded=false;
  }
  p.vy-=GRAVITY*dt;p.y+=p.vy*dt;
  if(p.vy<=0){
    for(let layer=0;layer<L;layer++){
      const y=layerY(layer);
      if(oldY<y||p.y>y)continue;
      const ratio=(oldY-y)/Math.max(1e-8,oldY-p.y);
      const hit=cellAt(layer,oldX+(p.x-oldX)*ratio,oldZ+(p.z-oldZ)*ratio);
      if(!exists(m,hit,at))continue;
      touch(m,hit,at);
      const support=cellAt(layer,p.x,p.z);
      p.y=y;p.vy=0;p.layer=layer;p.grounded=exists(m,support,at);
      if(p.grounded)touch(m,support,at);
      break;
    }
  }
  if(!p.grounded)p.layer=standingLayer(p.y);
  if(p.y<layerY(L-1)-7)eliminate(p,at);
}
export function advance(m,nowMs){
  if(!Number.isFinite(nowMs)||(m.clockMs!==null&&nowMs<m.clockMs)||m.phase==="ended")return m;
  m.clockMs=nowMs;
  if(m.phase==="countdown"){
    if(nowMs<m.startAt)return m;
    m.phase="active";
    for(const p of m.players)if(p.alive)touch(m,cellAt(0,p.x,p.z),m.startAt);
    outcome(m,m.startAt);
  }
  // No variable-delta skips: catch-up processes each physics step; leave extreme debt
  // for subsequent calls rather than teleport through floors.
  const target=Math.min(nowMs,m.nowMs+MAX_CATCHUP*STEP);
  while(m.phase==="active"&&m.nowMs+STEP<=target){
    m.nowMs+=STEP;
    for(const p of m.players)if(p.alive)step(m,p,m.nowMs);
    outcome(m,m.nowMs);
  }
  return m;
}
export function snapshot(m,{afterTileSeq=0}={}){
  const remaining=m.players.reduce((n,p)=>n+(p.alive?1:0),0);
  return {phase:m.phase,elapsedMs:Math.max(0,m.nowMs-m.startAt),
    nowMs:m.phase==="countdown"?Math.min(m.clockMs??m.startAt,m.startAt):m.nowMs,
    startAt:m.startAt,endedAt:m.endedAt,winnerId:m.winnerId,remaining,
    players:m.players.map(({id,name,skin,x,y,z,vx,vy,vz,yaw,grounded,layer,alive,doubleJumps,eliminatedAt,seq,jumpCount})=>
    ({id,name,skin,x,y,z,vx,vy,vz,yaw,grounded,layer,alive,doubleJumps,eliminatedAt,inputSeq:seq,inputJumpCount:jumpCount})),
    tileSeq:m.tiles.length,tiles:m.tiles.slice(clamp(finite(afterTileSeq),0,m.tiles.length)).map(tile=>({...tile}))};
}

