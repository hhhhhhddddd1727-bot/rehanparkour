// Separate multiplayer arena. Existing runner controls do not participate.
const NAME='rehanparkour.multiplayer.name.v1';
const SEAT='rehanparkour.tnt.seat.v1';
const normalize=s=>String(s??'').trim().toUpperCase().replace(/[\s-]+/g,'').slice(0,6);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createTnt({lang,onBack,getVolume,qa=false}){
 const t=(en,zh)=>lang()==='zh'?zh:en;
 const dialog=document.createElement('dialog');
 dialog.className='tnt-panel'; dialog.setAttribute('aria-labelledby','tnt-title');
 const game=document.createElement('section'); game.className='tnt-game';game.hidden=true;
 game.setAttribute('aria-label','TNT Run');
 const stage=document.createElement('div');stage.className='tnt-stage';stage.tabIndex=0;
 const overlay=document.createElement('div');overlay.className='tnt-interface';
 game.append(stage,overlay);document.body.append(game,dialog);
 const storage=(s,k,value)=>{try{if(value===undefined)return s.getItem(k);if(value===null)s.removeItem(k);else s.setItem(k,value)}catch{}return null};
 const el=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;return n};
 const btn=(key,txt,fn)=>{const b=el('button',txt);b.type='button';b.dataset.tnt=key;b.onclick=fn;return b};
 const rate={idle:850,active:110};
 let room=null,seat=null,epoch=0,opened=false,requesting=false,timer=0,clockAnchor=0,perfAnchor=0,lastFrame=0,raf=0;
 let scene=null,viewRequest=0,error='',round=0,seq=0,jumpCount=0,playerTarget=null,yaw=0,pitch=.33;
 let keys=new Set(),sticks={},drag={},touchMode=matchMedia('(pointer: coarse)').matches;
 let noContact=0,notice='', publicRooms=[], lobbyPhase='',hudRef=null, justFinished=false;
 let tileSeq=0,tiles=new Map();
 const serverTime=()=>clockAnchor+(performance.now()-perfAnchor);
 function provision(){
  if(document.querySelector('link[data-tnt-css]'))return;
  const link=el('link');link.dataset.tntCss='1';link.rel='stylesheet';link.href=new URL('./tnt.css?v=29',import.meta.url);document.head.append(link);
 }
 function status(key){return ({
  not_found:t('Room not found. Check the code.','找不到房间，请检查房间码。'),
  room_not_found:t('Room not found. Check the code.','找不到房间，请检查房间码。'),
  room_full:t('That room is full.','房间已满。'),
  host_only:t('Only the host can start or restart.','只有房主可以开始或重开。'),
  need_more_players:t('At least two players are needed.','至少需要两位玩家。'),
  match_started:t('This match has started. Try another room.','比赛已开始，请加入其他房间。'),
  not_host:t('Only the host can start the match.','仅房主可开始比赛。'),
  not_enough_players:t('At least two players are needed.','至少需要两位玩家。'),
  room_started:t('This match has started. Join to watch if available.','比赛已开始，可尝试加入观战。'),
  stale_round:t('The room started a new round. Reconnecting…','房间已开始新一局，正在重连…'),
  bad_code:t('Enter a six-character room code.','请输入六位房间码。'),
  unauthenticated:t('Your seat expired. Rejoin with your room code.','席位已过期，请用房间码重新加入。'),
  offline:t('Connection interrupted. Retrying…','连接已中断，正在重试…')
 })[key]||t('Unable to complete that action. Please try again.','未能完成操作，请重试。')}
 function panel(which){
  if(lobbyPhase===which)return;
  lobbyPhase=which;dialog.replaceChildren();
  const kicker=el('div','REHANPARKOUR  /  MULTIPLAYER');kicker.className='tnt-kicker';
  const h=el('h2','TNT Run');h.id='tnt-title';
  const summary=el('p',which==='setup'?t('Five floors. Every step leaves a crack. Last player standing wins.','五层赛场，步步碎裂。存活到最后即获胜。'):
    t('Share the room code or invite link. Start with 2–6 players.','分享房间码或邀请链接，2–6 位玩家即可开始。'));
  dialog.append(kicker,h,summary);
 }
 function renderLobby(){
  if(!opened)return;
  if(!room){
   if(lobbyPhase!=='setup'){
    panel('setup');
    const form=el('form');form.onsubmit=e=>e.preventDefault();form.className='tnt-form';
    function field(label,type,id,max,placeholder){
     const l=el('label',label),n=el('input');n.type=type;n.id=id;l.htmlFor=id;
     if(max)n.maxLength=max;if(placeholder)n.placeholder=placeholder;form.append(l);l.append(n);return n;
    }
    const name=field(t('Nickname','昵称'),'text','tnt-name',20,'Runner');
    name.value=storage(localStorage,NAME)||'';name.autocomplete='nickname';
    const code=field(t('Room code','房间码'),'text','tnt-code',12,'ABC234');
    code.value=normalize(new URL(location.href).searchParams.get('tnt'));code.autocomplete='off';code.autocapitalize='characters';
    code.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();void choose('join')}};
    const pub=field(t('List my room publicly','在大厅公开我的房间'),'checkbox','tnt-public');
    async function choose(which){
     const value=normalize(code.value);
     if(which==='join'&&!/^[A-Z0-9]{6}$/.test(value)){error=status('bad_code');renderLobby();return}
     const nickname=name.value.trim().slice(0,20);storage(localStorage,NAME,nickname);
     await invoke(which,which==='join'?{name:nickname,code:value}:{name:nickname,public:pub.checked});
    }
    const buttons=el('div');buttons.className='tnt-actions';
    buttons.append(btn('create',t('Create room','创建房间'),()=>choose('create')),btn('join',t('Join by code','输入房间码加入'),()=>choose('join')),btn('browse',t('Public rooms','公开房间'),()=>invoke('list')));
    const list=el('div');list.className='tnt-public-list';
    const message=el('p');message.className='tnt-note';message.setAttribute('role','status');
    const back=btn('leave',t('Back to multiplayer','返回多人大厅'),()=>exit(true));
    form.append(buttons,list,message,back);dialog.append(form);
   }
   const list=dialog.querySelector('.tnt-public-list');
   list.replaceChildren(...publicRooms.map(r=>{
    const b=btn('public-join',r.code+' · '+r.players+'/'+r.maxPlayers,()=>{
     dialog.querySelector('#tnt-code').value=r.code;dialog.querySelector('[data-tnt=join]').click();
    });
    b.dataset.tntPublicCode=r.code;return b;
   }));
  }else{
   if(lobbyPhase!=='room'){
    panel('room');
    const code=el('output');code.className='tnt-code';
    const copy=btn('copy',t('Copy invite','复制邀请链接'),async()=>{
     const u=new URL(location.href);u.searchParams.delete('race');u.searchParams.set('tnt',room.code);
     try{await navigator.clipboard.writeText(u.href);notice=t('Invite copied.','邀请链接已复制。')}catch{notice=u.href}
     renderLobby();
    });
    const rows=el('ul');rows.className='tnt-seats';
    const message=el('p');message.className='tnt-note';message.setAttribute('role','status');
    const buttons=el('div');buttons.className='tnt-actions';
    buttons.append(btn('start',t('Start match','开始比赛'),()=>invoke('start')),btn('leave',t('Leave room','离开房间'),()=>exit(true)));
    dialog.append(code,copy,rows,message,buttons);
   }
   dialog.querySelector('.tnt-code').textContent=room.code+(room.public?'  ·  PUBLIC':'  ·  PRIVATE');
   const seats=Array.isArray(room.seats)?room.seats:[];
   dialog.querySelector('.tnt-seats').replaceChildren(...seats.map(p=>el('li',p.name+
    (p.id===seat?.seatId?t(' (you)','（你）'):'')+(p.id===room.hostId?t(' · host',' · 房主'):'')+
    (p.connected===false?t(' · reconnecting',' · 重连中'):''))));
   const start=dialog.querySelector('[data-tnt=start]');
   start.hidden=seat?.seatId!==room.hostId;start.disabled=requesting||seats.filter(p=>p.connected!==false).length<2;
  }
  dialog.querySelector('.tnt-note').textContent=error||notice;
 }
 function fillGame(){
  overlay.replaceChildren();
  const top=el('header');top.className='tnt-hud';
  const title=el('strong','TNT RUN');
  const stats=el('div');stats.className='tnt-stats';
  const fields=['survivors','time','layer','jumps'].map(id=>{const n=el('output');n.dataset.tntStat=id;stats.append(n);return n});
  const about=btn('help','?',()=>{help.hidden=!help.hidden;if(!help.hidden)resetInputs();else stage.focus({preventScroll:true})});about.setAttribute('aria-label',t('Controls','操作说明'));
  const leave=btn('leave',t('Leave','离开'),()=>exit(true));
  top.append(title,stats,about,leave);
  const help=el('p');help.className='tnt-help';help.hidden=true;
  help.textContent=t('WASD · Space jump · Shift sprint · Click the arena to lock the mouse or drag to look. On touch, use the left stick, drag on the right and tap Jump. Three air jumps per match.','WASD 移动 · 空格跳跃 · Shift 冲刺 · 点击锁定鼠标，也可拖动视角。触屏用左摇杆、右侧拖动和跳跃键。每局三次空中跳。');
  const count=el('div');count.className='tnt-count';count.dataset.tnt='countdown';count.setAttribute('aria-live','polite');
  const signal=el('p');signal.className='tnt-link';
  const result=el('section');result.className='tnt-result';result.hidden=true;
  const message=el('h2');message.dataset.tnt='winner';const standings=el('p');
  const spectate=btn('spectate',t('Next survivor','下一位幸存者'),()=>cycleSpectator());spectate.className='tnt-spectate';spectate.hidden=true;
  const again=btn('rematch',t('Rematch','再来一局'),()=>invoke('rematch'));
  result.append(message,standings,again);
  const look=el('div');look.dataset.tnt='look';look.className='tnt-look';look.setAttribute('aria-hidden','true');
  const stick=el('div');stick.dataset.tnt='joystick';stick.className='tnt-stick';stick.setAttribute('aria-label',t('Move with joystick','摇杆移动'));
  const knob=el('span');stick.append(knob);
  const jump=btn('jump',t('Jump','跳跃'),null);jump.className='tnt-jump';
  overlay.append(look,top,help,count,signal,result,spectate,stick,jump);
  hudRef={fields,help,count,signal,result,message,standings,again,spectate,knob,stick,look,jump};
  const reset=()=>{sticks={};knob.style.transform='';};
  function moveStick(e){if(sticks.id!==e.pointerId)return;const r=stick.getBoundingClientRect(),rad=Math.max(1,r.width*.36);
   const dx=(e.clientX-(r.x+r.width/2))/rad,dy=(e.clientY-(r.y+r.height/2))/rad,m=Math.max(1,Math.hypot(dx,dy));
   sticks.x=dx/m;sticks.z=-dy/m;knob.style.transform='translate('+sticks.x*rad+'px,'+(-sticks.z*rad)+'px)';
  }
  stick.onpointerdown=e=>{if(sticks.id!==undefined)return;e.preventDefault();scene?.unlock?.();touchMode=true;sticks={id:e.pointerId,x:0,z:0};stick.setPointerCapture(e.pointerId);moveStick(e)};
  stick.onpointermove=moveStick;stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(sticks.id===e.pointerId)reset()};
  look.onpointerdown=e=>{if(drag.id!==undefined)return;e.preventDefault();touchMode=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};look.setPointerCapture(e.pointerId)};
  look.onpointermove=e=>{if(drag.id===e.pointerId){camera(e.clientX-drag.x,e.clientY-drag.y,0.005);drag.x=e.clientX;drag.y=e.clientY}};
  look.onpointerup=look.onpointercancel=look.onlostpointercapture=e=>{if(drag.id===e.pointerId)drag={}};
  jump.onpointerdown=e=>{e.preventDefault();if(isPlaying())jumpCount++};
  jump.onclick=e=>{if(e.detail===0&&isPlaying())jumpCount++};
 }
 function camera(dx,dy,s){yaw=(yaw-dx*s)%(2*Math.PI);pitch=clamp(pitch+dy*s,-.38,1.32)}
 function resetInputs(){keys.clear();sticks={};drag={};if(hudRef)hudRef.knob.style.transform=''}
 const local=()=>room?.match?.players?.find(p=>p.id===seat?.seatId);
 const canMove=()=>opened&&!game.hidden&&!document.hidden&&['countdown','active'].includes(room?.match?.phase)&&local()?.alive;
 const isPlaying=()=>canMove()&&room.match.phase==='active';
 function controls(){
  const x=(+keys.has('KeyD')-keys.has('KeyA'))+(sticks.x||0),z=(+keys.has('KeyW')-keys.has('KeyS'))+(sticks.z||0),s=Math.max(1,Math.hypot(x,z));
  return {x:canMove()?x/s:0,z:canMove()?z/s:0,sprint:canMove()&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||touchMode&&Math.hypot(x,z)>.9),yaw,jump:false,jumpCount,seq:++seq};
 }
 const keyboard=new Set(['KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight']);
 window.addEventListener('keydown',e=>{if(game.hidden||!opened||!keyboard.has(e.code)||e.target?.closest?.('button,input,select,textarea'))return;
  e.preventDefault();e.stopImmediatePropagation();if(!canMove())return;if(e.code==='Space'){if(isPlaying()&&!e.repeat)jumpCount++}else keys.add(e.code);
 },true);
 window.addEventListener('keyup',e=>{if(!game.hidden&&keyboard.has(e.code)){keys.delete(e.code);e.preventDefault();e.stopImmediatePropagation()}},true);
 window.addEventListener('blur',resetInputs);document.addEventListener('visibilitychange',resetInputs);
 stage.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;stage.focus({preventScroll:true});scene?.unlock?.();
  if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{stage.setPointerCapture(e.pointerId)}catch{}
  try{stage.requestPointerLock?.()?.catch?.(()=>{})}catch{}
 });
 stage.addEventListener('pointermove',e=>{if(document.pointerLockElement!==stage&&drag.id===e.pointerId&&e.buttons&1){camera(e.clientX-drag.x,e.clientY-drag.y,.005);drag.x=e.clientX;drag.y=e.clientY}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,()=>{drag={}});
 document.addEventListener('mousemove',e=>{if(document.pointerLockElement===stage&&!game.hidden)camera(e.movementX,e.movementY,.0045)});
 function resetRound(next){
  round=next; seq=0;tileSeq=0;tiles.clear();jumpCount=0;playerTarget=null;justFinished=false;yaw=0;pitch=.33;resetInputs();scene?.setSpectator?.(null);
 }
 function cycleSpectator(){
  const alive=room?.match?.players?.filter(p=>p.alive)||[];if(!alive.length)return;
  playerTarget=alive[(alive.findIndex(p=>p.id===playerTarget)+1)%alive.length].id;scene?.setSpectator?.(playerTarget);
 }
 async function showGame(){
  if(!game.hidden)return;
  game.hidden=false;dialog.close();lobbyPhase='';fillGame();game.dataset.touch=String(touchMode);stage.focus({preventScroll:true});
  const renderEpoch=++viewRequest;lastFrame=0;raf=requestAnimationFrame(frame);
  try{
   const {createTntScene}=await import('./tnt-scene.mjs?v=29');
   if(renderEpoch!==viewRequest||!opened||game.hidden)return;
   scene=createTntScene({container:stage,localId:seat?.seatId,getVolume,onError:()=>{error=t('Cannot render the arena on this device.','这台设备无法渲染赛场。')}});
   if(room?.match)scene.update({...room.match,tiles:[...tiles.values()]});
  }catch(e){if(renderEpoch===viewRequest){error=t('Arena failed to load. Leave or refresh and try again.','赛场加载失败，请退出或刷新重试。');console.error(e)}}
 }
 function hideGame(){
  viewRequest++;game.hidden=true;cancelAnimationFrame(raf);if(document.pointerLockElement===stage)document.exitPointerLock?.();resetInputs();scene?.dispose?.();scene=null;stage.replaceChildren();
 }
 const timeLabel=ms=>{const s=Math.max(0,Math.floor(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 function frame(now){
  if(game.hidden||!opened)return;
  raf=requestAnimationFrame(frame);
  const dt=lastFrame?Math.min(.06,(now-lastFrame)/1000):0;lastFrame=now;
  const snap=room?.match;if(!snap)return;
  const me=local(), finished=snap.phase==='ended',counting=snap.phase==='countdown';
  game.dataset.touch=String(touchMode);
  game.dataset.playing=String(!!canMove());
  const spectator=!me?.alive&&!counting;
  if(spectator&&!finished){
   if(!snap.players?.some(p=>p.alive&&p.id===playerTarget)){playerTarget=snap.players?.find(p=>p.alive)?.id;scene?.setSpectator?.(playerTarget)}
  }
  const who=spectator?snap.players?.find(p=>p.id===playerTarget):me;
  const seconds=Math.max(1,Math.min(5,Math.ceil((snap.startAt-serverTime())/1000)));
  const finishElapsed=snap.elapsedMs??0;
  const values=[t('Alive ','存活 ')+(snap.remaining??0),timeLabel(finished?finishElapsed:counting?0:Math.max(finishElapsed,serverTime()-snap.startAt)),
   t('Floor ','楼层 ')+(Number.isInteger(who?.layer)&&who.layer>=0?(who.layer+1)+'/5':'—'),
   t('Air jumps ','空中跳 ')+(me?.doubleJumps??'—')];
  hudRef.fields.forEach((n,i)=>{if(n.textContent!==values[i])n.textContent=values[i]});
  const countdown=counting?String(seconds):!finished&&serverTime()-snap.startAt<950?t('GO!','开始！'):'';
  if(hudRef.count.textContent!==countdown)hudRef.count.textContent=countdown;
  hudRef.signal.textContent=error||((noContact&&performance.now()-noContact>1200)?status('offline'):
    spectator&&!finished?t('Spectating: '+(who?.name||'…'),'观战：'+(who?.name||'…')):'');
  hudRef.result.hidden=!finished;
  hudRef.spectate.hidden=!(spectator&&!finished);
  if(finished){
   if(!justFinished){justFinished=true;resetInputs();if(document.pointerLockElement===stage)document.exitPointerLock?.()}
   const winner=snap.players?.find(p=>p.id===snap.winnerId);
   hudRef.message.textContent=winner?snap.winnerId===seat?.seatId?t('You win!','你赢了！'):t(winner.name+' wins',winner.name+' 获胜'):t('Draw','平局');
   hudRef.standings.textContent=t('Survived ','本局时长 ')+timeLabel(finishElapsed)+
      (room.hostId!==seat?.seatId?t(' · Waiting for the host to rematch',' · 等待房主开始下一局'):'');
   hudRef.again.hidden=room.hostId!==seat?.seatId;hudRef.again.disabled=requesting;
  }
  const x=(+keys.has('KeyD')-keys.has('KeyA'))+(sticks.x||0),z=(+keys.has('KeyW')-keys.has('KeyS'))+(sticks.z||0);
  scene?.render(yaw,pitch,dt,{x:isPlaying()?x:0,z:isPlaying()?z:0,sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||Math.hypot(sticks.x||0,sticks.z||0)>.9});
 }
 function accept(data){
  if(!data?.room)return;
  if(room&&data.room.code===room.code&&data.room.revision<room.revision)return;
  room=data.room;
  if(data.token&&data.seatId){
   seat={token:data.token,seatId:data.seatId,code:room.code};
   storage(sessionStorage,SEAT,JSON.stringify({...seat,round:room.round}));
   const u=new URL(location.href);u.searchParams.set('tnt',room.code);u.searchParams.delete('race');history.replaceState(null,'',u.href);
  }
  if(room.round!==round){resetRound(room.round);if(seat)storage(sessionStorage,SEAT,JSON.stringify({...seat,round}));}
  if(room.match){
   const self=local();
   if(self){seq=Math.max(seq,self.inputSeq??-1);jumpCount=Math.max(jumpCount,self.inputJumpCount??0)}
   const delta=room.match.tiles||[];
   for(const tile of delta)tiles.set(tile.index,tile);
   tileSeq=room.match.tileSeq??tiles.size;
   if(game.hidden)void showGame();
   scene?.update(room.match);
  }
  else{if(!game.hidden)hideGame();renderLobby();if(!dialog.open)dialog.showModal()}
 }
 function schedule(delay){
  clearTimeout(timer);if(opened&&seat)timer=setTimeout(()=>invoke('sync',{},true),delay);
 }
 async function invoke(action,body={},automatic=false){
  if(!opened||requesting){if(automatic)schedule(75);return}
  const nowEpoch=epoch; const start=performance.now();requesting=true;
  if(!automatic){error='';notice=t('Connecting…','正在连接…');if(!room||!room.match)renderLobby()}
  if(action==='sync')body={...body,afterTileSeq:tileSeq,...(['countdown','active'].includes(room?.match?.phase)?{input:controls()}:{})};
  const endpoint=new URL('./api/tnt/'+action,location.href);
  const envelope=seat?{code:seat.code,token:seat.token,...(round?{round}:{}),...body}:body;
  try{
   const res=await fetch(endpoint,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(envelope),signal:AbortSignal.timeout(3600)});
   const data=await res.json().catch(()=>({error:'offline'}));
   if(nowEpoch!==epoch)return;
   const midpoint=(performance.now()+start)/2;
   if(Number.isFinite(data.serverNow)&&(!clockAnchor||performance.now()-start<650)){
    const delta=clockAnchor?data.serverNow-(clockAnchor+midpoint-perfAnchor):0;
    clockAnchor=clockAnchor?clockAnchor+clamp(delta*.5,-160,160):data.serverNow;
    if(!perfAnchor)perfAnchor=midpoint;
   }
   if(!res.ok){
    if(data.room)accept(data);
    if(automatic&&[401,403,404,410].includes(res.status)){
     seat=null;room=null;storage(sessionStorage,SEAT,null);hideGame();if(!dialog.open)dialog.showModal();error=status('unauthenticated');
    }else if(!automatic)error=status(data.error);
    else if(!noContact)noContact=performance.now();
   }else{
    noContact=0;error='';notice='';
    if(action==='list'){
     publicRooms=Array.isArray(data.rooms)?data.rooms:[];
     if(!publicRooms.length)notice=t('No public rooms are waiting. Create one or join by code.','暂无公开房间。你可以创建或输入房间码。');
    }
    accept(data);
   }
  }catch{if(nowEpoch===epoch){if(!noContact)noContact=performance.now();if(!automatic)error=status('offline')}}
  finally{
   if(nowEpoch===epoch){
    requesting=false;if(!room||!room.match)renderLobby();
    schedule(!game.hidden&&(room?.match?.phase==='active'||room?.match?.phase==='countdown')?
     Math.max(30,rate.active-(performance.now()-start)):rate.idle);
   }
  }
 }
 function exit(back){
  const closing=seat;const oldRound=round;epoch++;opened=false;requesting=false;room=null;seat=null;clearTimeout(timer);hideGame();dialog.close();
  storage(sessionStorage,SEAT,null);const u=new URL(location.href);u.searchParams.delete('tnt');history.replaceState(null,'',u.href);
  if(closing)void fetch(new URL('./api/tnt/leave',location.href),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:closing.code,token:closing.token,round:oldRound}),keepalive:true}).catch(()=>{});
  if(back)onBack?.();
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();exit(true)});
 function open(){
  if(opened)return;provision();opened=true;lobbyPhase='';error='';notice='';publicRooms=[];noContact=0;resetRound(0);
  dialog.showModal();renderLobby();
  try{
   const saved=JSON.parse(storage(sessionStorage,SEAT)||'null');
   const q=normalize(new URL(location.href).searchParams.get('tnt'));
   if(saved?.token&&saved?.seatId&&q&&saved.code===q){seat=saved;round=saved.round||1;void invoke('sync',{},true)}
  }catch{}
 }
 if(qa)Object.defineProperty(window,'__tnt',{get:()=>room?structuredClone({room,local:local(),seatId:seat?.seatId,phase:room.match?.phase,snapshot:room.match?{...room.match,tiles:[...tiles.values()]}:null,yaw,pitch,playing:!!isPlaying(),controls:{touchMode,keys:[...keys],stick:sticks.id!==undefined,drag:drag.id!==undefined,jumpCount},visible:!game.hidden}):null});
 return {open,get opened(){return opened},get playing(){return !game.hidden},boot(){if(new URL(location.href).searchParams.has('tnt'))open()}};
}
