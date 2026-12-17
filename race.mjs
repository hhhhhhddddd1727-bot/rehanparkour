// Private Infinite Mode rooms: transient data, no campaign writes.
import {skinById} from './skins.mjs';
export function createRace({prepare,menu,finish,applyItem,lang,ruleset=1}){
  const t=(zh,en)=>lang()==='zh'?zh:en;
  const CODE=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/i, LEGACY=/^[a-f0-9]{32}$/i;
  const NAME_KEY='rehanparkour.multiplayer.name.v1';
  let rememberedName;
  function readName(){
    if(rememberedName===undefined){try{rememberedName=(localStorage.getItem(NAME_KEY)||'').trim().slice(0,20)}catch{rememberedName=''}}
    return rememberedName;
  }
  function storeName(name){
    rememberedName=name;
    try{if(name)localStorage.setItem(NAME_KEY,name);else localStorage.removeItem(NAME_KEY)}catch{}
  }
  function roomKey(value){
    const key=String(value??'').trim().replace(/[\s-]/g,'');
    return LEGACY.test(key)?key.toLowerCase():CODE.test(key)?key.toUpperCase():'';
  }
  const q=(key,root=d)=>root.querySelector('[data-race-'+key+']');
  const d=document.createElement('dialog'), o=document.createElement('aside');
  d.className='race-dialog';d.setAttribute('aria-labelledby','race-title');
  o.className='race-overlay';o.hidden=true;document.body.append(d,o);
  const url=new URL(location.href);
  let invite=url.searchParams.get('race')?.trim().slice(0,32)||'', seat=null, sample=null, epoch=0, busy=false, pending=false,
    activated=false, offset=0, fetchTimer=0, countTimer=0, result='', podium=null, shown=false, note='', last='', copyUntil=0;
  let clockRtt=Infinity,clockSample=0;
  let pickup=null, useId=null, item=null, itemId=null,respawnAt=0,caughtId=null,caughtAcknowledged=false, hiddenAt=0, hideTimer=0;
  const effectsSeen=new Set();
  const itemLabel=()=>({boost:t('冲刺','Boost'),shield:t('护盾','Shield'),jam:t('干扰领先者','Slow leader'),banana:t('香蕉皮','Banana peel'),boots:t('加速靴','Speed boots'),invincible:t('无敌','Invincibility')})[item]||'';
  const ended=r=>!!(r?.loserId||r?.timedOut||r?.winnerIds?.length);
  const round=r=>r?.round??1;
  const show=()=>{if(!d.open)d.showModal()};
  const close=()=>{if(d.open)d.close()};
  function cleanUrl(){const u=new URL(location.href);if(u.searchParams.has('race')){u.searchParams.delete('race');history.replaceState(null,'',u)}}
  async function api(action,body,keepalive=false){
    const sent=Date.now(), res=await fetch(new URL('./api/race/'+action,location.href),{
      method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive,
      signal:keepalive?undefined:AbortSignal.timeout(4500)
    });
    const data=await res.json().catch(()=>{throw Error(t('此版本没有连接联机服务。','This build isn’t connected to online rooms.'))});
    if(Number.isFinite(data.serverNow)){
      const got=Date.now(),rtt=got-sent,candidate=data.serverNow-(sent+got)/2;
      // A held response should not jump the shared countdown or make a live
      // runner's animation look stale. Relearn after sleep or clock changes.
      if(rtt>=0&&(rtt<=clockRtt+110||got-clockSample>30000)){
        offset=clockSample&&got-clockSample<30000
          ?offset+Math.max(-45,Math.min(45,(candidate-offset)*.42)):candidate;
        clockRtt=Math.min(rtt,clockRtt+12);clockSample=got;
      }
    }
    if(!res.ok)throw Object.assign(Error(data.error),{server:data.error,status:res.status,room:data.room});
    return data;
  }
  const send=(a,more={},keep=false,s=seat)=>api(a,{room:s.room.code,token:s.token,...more,round:round(s.room)},keep);
  function recoverRound(e){
    if(e.server!=='stale_round'||!e.room)return false;
    accept(e.room);return true;
  }
  function message(e){
    if(e.server==='room_full')return t('房间已满。','This room is full.');
    if(e.server==='already_started')return t('比赛已开始。','That race has already started.');
    if(e.server==='room_not_found')return t('找不到可加入的房间。请一起刷新游戏，然后检查房间码或创建新房间。','No joinable room found. Both players should refresh the game, then check the code or create a new room.');
    if(e.server==='ruleset_mismatch'||e.status===503)return t('联机版本暂不一致。请一起刷新游戏，并创建新房间。','Multiplayer versions may differ. Both players should refresh the game and create a new room.');
    if(e.server==='need_two_players')return t('至少需要两位在线玩家。','At least two connected runners are needed.');
    return e.server?t('房间操作失败，请重试。','Room request failed. Try again.'):e.message||t('连接失败。','Connection failed.');
  }
  const header=(title,sub='')=>'<p class="race-kicker">REHANPARKOUR · LIVE</p><h2 id="race-title">'+title+'</h2><p class="race-intro">'+sub+'</p>';
  const button=(id,label)=>'<button type="button" data-race-'+id+'>'+label+'</button>';
  function open(kind=invite?'join':'create',prev=readName()){
    if(seat)return;
    d.dataset.phase='setup';
    d.innerHTML=header(t('好友联机','Multiplayer'),t('和好友在同一条随机无尽赛道竞速。','Race friends on the same randomly generated endless course.'))+
      '<nav class="race-tabs" aria-label="'+t('联机操作','Multiplayer actions')+'">'+['create','join'].map(k=>'<button type="button" data-race-kind="'+k+'" aria-pressed="'+(kind===k)+'">'+(k==='create'?t('创建房间','Create room'):t('输入房间码加入','Join by code'))+'</button>').join('')+'</nav>'+
      '<form class="race-form">'+(kind==='join'?'<label>'+t('六位房间码','Six-character room code')+
        '<input data-race-code maxlength="32" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="ABC234" required></label>':'')+
      '<label>'+t('昵称','Nickname')+'<input data-race-name maxlength="20" autocomplete="off" placeholder="'+t('跑者','Runner')+'"></label>'+
      (kind==='create'?'<label>'+t('比赛模式','Game mode')+'<select data-race-mode><option value="survival">'+t('生存竞速','Survival')+'</option><option value="score">'+t('积分冲刺 · 10,000 分','Score Sprint · 10,000 points')+'</option></select></label>':'')+
      '<p class="race-note" data-race-note role="status"></p><div class="race-actions">'+button('leave',t('返回','Back'))+
      '<button type="submit" data-race-submit>'+(kind==='create'?t('创建房间','Create room'):t('加入房间','Join room'))+'</button></div></form>';
    const name=q('name'), input=q('code');name.value=prev;if(input)input.value=roomKey(invite)||invite;
    show();
    if(input&&!roomKey(invite))input.focus();
    else if(name.value)q('submit').focus();
    else name.focus();
    if(input)input.addEventListener('blur',()=>{const key=roomKey(input.value);if(key)input.value=key});
    d.querySelectorAll('[data-race-kind]').forEach(b=>b.onclick=()=>{if(!busy){if(input)invite=input.value.trim().slice(0,32);open(b.dataset.raceKind,name.value)}});
    q('leave').onclick=exit;
    d.querySelector('form').onsubmit=async event=>{
      event.preventDefault();if(busy)return;
      const room=roomKey(input?.value), nickname=name.value.trim().slice(0,20);
      if(kind==='join'&&!room){q('note').textContent=t('请输入好友分享的六位房间码。','Enter the six-character code from your friend.');input.focus();return}
      const token=++epoch, submit=q('submit');busy=true;submit.disabled=true;q('note').textContent=t('正在连接…','Connecting…');
      try{
        const data=await api(kind,kind==='create'?{name:nickname,level:0,mode:q('mode').value,ruleset}:{name:nickname,room,ruleset});
        if(epoch!==token||!data.room||(data.room.ruleset??1)!==ruleset){
          if(data.room?.code&&data.token)void send('leave',{},true,data).catch(()=>{});
          if(epoch!==token)return;
          throw Object.assign(Error('ruleset_mismatch'),{server:'ruleset_mismatch'});
        }
        storeName(nickname);seat=data;busy=false;cleanUrl();invite='';accept(data.room);schedule(0);
      }catch(e){if(epoch===token)q('note').textContent=message(e)}
      finally{if(epoch===token){busy=false;submit.disabled=false}}
    };
  }
  function row(p,outcome=false){
    const li=document.createElement('li');li.dataset.racePlayer=p.id;li.dataset.skin=p.skin||'';
    const name=document.createElement('strong'), small=document.createElement('span');
    name.textContent=p.name+(p.id===seat.playerId?t('（你）',' (you)'):'');
    const skin=skinById(p.skin),scoreMode=seat.room.mode==='score',won=seat.room.winnerIds?.includes(p.id);
    small.textContent=outcome?(seat.room.timedOut?t('平局','Draw'):scoreMode?(won?t('冠军','Winner'):t('完赛','Race ended')):p.id===seat.room.loserId?t('出局','Out'):t('获胜','Won'))+' · '+Math.floor((scoreMode?p.score:p.distance)||0)+(scoreMode?t(' 分',' pts'):' m'):
      (p.id===seat.room.hostId?t('房主','Host'):t('已加入','Joined'))+(skin?' · '+skin.name[lang()==='zh'?0:1]:'');
    li.append(name,small);return li;
  }
  async function copy(field, success){
    const target=q('note');
    let copied=false;
    try{await navigator.clipboard.writeText(field.value);copied=true}catch{}
    if(!d.open||d.dataset.phase!=='lobby'||q('note')!==target)return;
    if(copied)target.textContent=success;
    else{field.focus();field.select();target.textContent=t('已选中，请手动复制。','Selected. Copy it from the field.')}
    copyUntil=Date.now()+4500;
  }
  function lobby(){
    if(d.dataset.phase!=='lobby'){
      d.dataset.phase='lobby';d.innerHTML=header(seat.room.mode==='score'?t('万分冲刺','Score Sprint'):t('生存赛房间','Survival room'),seat.room.mode==='score'?
        t('率先达到 10,000 分获胜。被抓住会停跑五秒。','First to 10,000 wins. Getting caught stops you for five seconds.'):
        t('分享房间码或邀请链接。房主可在 2–6 人加入后开始。','Share the code or invite link. The host can start with 2–6 runners.'))+
        '<div class="race-room-key" data-race-key-panel hidden><div><label data-race-code-label for="race-short-code">'+t('房间码','Room code')+'</label>'+
        '<input id="race-short-code" data-race-room-code readonly></div>'+button('copy-code',t('复制房间码','Copy code'))+'</div>'+
        '<div class="race-invite"><label for="race-link">'+t('邀请链接','Invite link')+'</label><div><input id="race-link" data-race-invite readonly>'+
        '<button type="button" data-race-copy data-race-copy-link>'+t('复制链接','Copy link')+'</button></div></div>'+
        '<ol class="race-players" data-race-list></ol><p class="race-note" data-race-note role="status"></p>'+
        '<div class="race-actions">'+button('leave',t('离开','Leave room'))+button('start',t('开始比赛','Start race'))+'</div>';
      const link=new URL(location.href);link.search='';link.hash='';link.searchParams.set('race',seat.room.code);
      q('invite').value=link.href;
      q('copy').onclick=()=>copy(q('invite'),t('邀请链接已复制。','Invite link copied.'));
      q('copy-code').onclick=()=>copy(q('room-code'),t('房间码已复制。','Room code copied.'));
      q('room-code').onclick=()=>q('room-code').select();
      q('leave').onclick=exit;
      q('start').onclick=async()=>{
        if(!seat||busy)return;
        if(ended(seat.room)){void rematch();return;}
        const s=seat;busy=true;note='';lobby();
        try{const data=await send('start');if(seat===s)accept(data.room)}
        catch(e){if(seat===s&&!recoverRound(e))note=message(e)}
        finally{if(seat===s){busy=false;if(!activated&&d.dataset.phase==='lobby')lobby()}}
      };
    }
    const r=seat.room, list=q('list'), key=JSON.stringify([r.hostId,...r.players.map(p=>[p.id,p.name,p.skin])]);
    d.dataset.raceRound=round(r);
    const joinCode=CODE.test(r.joinCode??'')?r.joinCode.toUpperCase():'';
    const roomCode=q('room-code');if(roomCode.value!==joinCode)roomCode.value=joinCode;
    q('key-panel').hidden=!joinCode;
    if(list.dataset.key!==key){list.dataset.key=key;list.replaceChildren(...r.players.map(p=>row(p)))}
    const host=r.hostId===seat.playerId, done=ended(r), start=q('start');
    start.hidden=!host;start.disabled=busy||!done&&r.players.length<2;
    start.textContent=done?t('开启下一轮房间','Open next round'):round(r)>1?t('开始下一轮','Start next race'):t('开始比赛','Start race');
    if(Date.now()>=copyUntil||note)q('note').textContent=note||(done?
      (host?(busy?t('正在开启下一轮…','Opening the next round…'):t('开启下一轮后，好友仍留在房间内。','Open the next round to keep playing in this room.')):
        t('你仍在房间内，等待房主开启下一轮。','You’re still in the room. Waiting for the host to open the next round.')):
      r.players.length<2?t('等待好友加入…','Waiting for friends…'):r.players.length+' / 6');
    show();
  }
  function stopRoundView(){
    if(!activated)return;
    activated=false;window.clearInterval(countTimer);window.clearTimeout(hideTimer);hiddenAt=0;
    o.hidden=true;o.classList.remove('race-lineup');o.replaceChildren();last='';
    menu();
  }
  function resetRound(){
    stopRoundView();sample=null;pickup=useId=item=itemId=caughtId=null;
    respawnAt=0;effectsSeen.clear();caughtAcknowledged=shown=false;
    result=note='';podium=null;copyUntil=0;delete d.dataset.raceOutcome;
  }
  async function rematch(){
    if(!seat||busy||!ended(seat.room)||seat.room.hostId!==seat.playerId)return;
    const s=seat;busy=true;note='';lobby();
    try{const data=await send('rematch');if(seat===s)accept(data.room)}
    catch(e){if(seat===s&&!recoverRound(e))note=message(e)}
    finally{if(seat===s){busy=false;if(!activated&&d.dataset.phase==='lobby')lobby()}}
  }
  function backRoom(){
    if(!seat||!result)return;
    stopRoundView();delete d.dataset.raceOutcome;note='';lobby();
    if(seat.room.hostId===seat.playerId)void rematch();
    nudge();
  }
  const rivals=()=>activated&&seat?seat.room.players.filter(p=>p.id!==seat.playerId).sort((a,b)=>a.id.localeCompare(b.id)):[];
  function overlay(){
    if(!activated||!seat)return;
    o.hidden=false;
    const others=rivals(), key=others.map(p=>p.id).join('|');
    if(last!==key||!q('hud',o)){
      last=key;o.innerHTML='<div data-race-countdown hidden></div><div data-race-respawn hidden></div><div class="race-hud" data-race-hud><div data-race-window></div><div data-race-rivals></div><small data-race-connection></small></div><button type="button" data-race-item disabled hidden></button>';
      q('item',o).onclick=useItem;
      const list=q('rivals',o);
      for(const p of others){
        const box=document.createElement('div');box.dataset.raceRival=p.id;box.dataset.skin=p.skin||'';
        box.style.setProperty('--runner',skinById(p.skin)?.swatch||'#eab969');
        const name=document.createElement('strong');name.textContent=p.name;const gap=document.createElement('span');gap.className='race-rival-gap';box.append(name,gap,document.createElement('span'));list.append(box);
      }
    }
    const list=q('rivals',o),myDistance=sample?.distance??seat.room.players.find(p=>p.id===seat.playerId)?.distance??0;
    others.forEach((p,i)=>{
      const box=list.children[i],gap=box.querySelector('.race-rival-gap');
      const delta=Math.round((p.distance||0)-myDistance), stale=Number.isFinite(p.sampleAt)&&now()-p.sampleAt>2500;
      const symbol=delta>1?'\u2191':delta<-1?'\u2193':'\u00b7';
      const label=stale?t('\u66f4\u65b0\u4e2d','Updating'):p.status==='dnf'?'\u2014':symbol+Math.abs(delta)+' m';
      if(gap.textContent!==label)gap.textContent=label;
      gap.title=stale?t('\u7b49\u5f85\u4f4d\u7f6e\u66f4\u65b0','Waiting for a position update'):label;
      box.lastElementChild.textContent=p.id===seat.room.loserId||p.status==='dnf'?t('出局','Out'):
      seat.room.mode==='score'?Math.floor(p.score||0)+t(' 分',' pts'):Math.floor(p.distance||0)+' m';
    });
    q('connection',o).textContent=note;
    const itemButton=q('item',o);
    itemButton.hidden=!item||!!result;
    itemButton.disabled=!!useId||!!caughtId;
    itemButton.textContent=itemLabel()+' · Q';
    itemButton.setAttribute('aria-label',t('使用道具：','Use item: ')+itemLabel());
  }
  function accept(room){
    if(!seat||!room||seat.room.code!==room.code)return;
    const previous=seat.room;
    if(round(room)<round(previous)||round(room)===round(previous)&&
        (ended(previous)&&!ended(room)||previous.startAt&&!room.startAt))return;
    if(round(room)>round(previous))resetRound();
    seat.room=room;
    const own=room.players.find(p=>p.id===seat.playerId);
    if(own&&room.startAt&&!ended(room)){item=own.item??null;itemId=own.itemId??null;
      if(caughtId&&own.caughtId===caughtId){caughtAcknowledged=true;respawnAt=own.respawnAt||0;}
      for(const effect of own.effects??[own.effect]){
        if(effect?.id==null||effectsSeen.has(effect.id))continue;
        effectsSeen.add(effect.id);if(effectsSeen.size>128)effectsSeen.delete(effectsSeen.keys().next().value);
        applyItem?.(effect.kind);
      }
    }
    if(room.startAt&&!activated&&!ended(room)){activated=true;overlay();close();d.dataset.phase='racing';if(document.hidden){hiddenAt=Date.now();checkBackground()}prepare(room.seed>>>0,own?.skin,own?.lane,room.mode,room.ruleset??1)}
    if(ended(room)&&!result){
      const ids=room.winnerIds??[];
      const winners=room.players.filter(p=>ids.includes(p.id))
        .sort((a,b)=>b.distance-a.distance||a.id.localeCompare(b.id));
      const lead=winners.find(p=>p.id===room.winnerId)??winners[0];
      podium=lead?{...lead,local:lead.id===seat.playerId,coWinners:winners.filter(p=>p.id!==lead.id).map(p=>p.name),crew:[lead,...winners.filter(p=>p.id!==lead.id)].map(p=>({id:p.id,skin:p.skin,name:p.name,local:p.id===seat.playerId}))}:null;
      result=room.timedOut?'draw':ids.includes(seat.playerId)?'win':'loss';
      close();finish(result);if(!activated)display()
    }
    else if(!room.startAt||ended(room)&&d.dataset.phase==='lobby')lobby();
    overlay();
  }
  function schedule(ms){clearTimeout(fetchTimer);if(seat)fetchTimer=setTimeout(sync,ms)}
  function nudge(){if(seat&&!pending)schedule(0)}
  function syncNote(){
    if(d.dataset.phase==='lobby'||d.dataset.phase==='result'){
      if(d.dataset.phase==='lobby')lobby();
      else if(q('note'))q('note').textContent=note;
    }
    overlay();
  }
  async function sync(){
    if(!seat||pending)return;const s=seat, sentRound=round(s.room);pending=true;
    const gem=pickup, using=useId, wasResult=!!result,sentSample=sample;
    try{
      const data=await send('sync',wasResult?{}:{...sample,...(using?{useItem:true,useItemId:using}:gem!==null?{pickup:gem}:{})});
      if(seat===s){
        if(sentRound===round(s.room)){if(using&&useId===using)useId=null;if(!using&&pickup===gem)pickup=null;}
        const hadNote=note;note='';accept(data.room);if(hadNote)syncNote();
      }
    }
    catch(e){
      if(seat!==s||recoverRound(e))return;
      if([401,403,404,410].includes(e.status)){exit();return}
      note=t('正在重新连接…','Reconnecting…');syncNote();
    }finally{
      if(seat===s){pending=false;schedule(result?(document.hidden?2600:1400):
        (!sentSample&&sample)||useId||pickup!==null||sample?.status==='dnf'||sample?.caughtId||sample?.score>=10000?120:activated?650:900)}
    }
  }
  function frame(state){
    if(!seat||result)return;
    const dead=state.status==='caught',scoreMode=seat.room.mode==='score';
    if(scoreMode&&dead&&!caughtId){caughtAcknowledged=false;caughtId=crypto.randomUUID().replaceAll('-','');}
    const first=dead&&(scoreMode?sample?.caughtId!==caughtId&&!caughtAcknowledged:sample?.status!=='dnf');
    const firstLiveSample=!sample;
    const score=Math.floor(state.score), threshold=scoreMode&&score>=10000&&!(sample?.score>=10000);
    sample={...(scoreMode?{score,...(dead&&!caughtAcknowledged?{caughtId}:{})}:{status:dead?'dnf':'running'}),
      distance:Math.floor(state.distance),x:state.x,y:state.y,move:['jump','slide','capture'].includes(state.phase)?state.phase:'run'};
    if((firstLiveSample||first||threshold)&&!pending){clearTimeout(fetchTimer);void sync()}
  }
  function useItem(){
    if(!activated||result||!itemId||useId||caughtId||d.open)return;
    useId=itemId;overlay();if(!pending){clearTimeout(fetchTimer);void sync()}
  }
  function gem(id){
    if(!activated||result||pickup!==null||itemId||!Number.isSafeInteger(id))return;
    pickup=id;if(!pending){clearTimeout(fetchTimer);void sync()}
  }
  window.addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat&&activated&&!d.open){e.preventDefault();useItem()}});
  function revive(state){
    const box=q('respawn',o);
    if(!box)return;
    const waiting=seat?.room.mode==='score'&&state.status==='caught'&&!result;
    box.hidden=!waiting;
    if(!waiting)return;
    const left=respawnAt?Math.max(0,respawnAt-now()):5000;
    const number=Math.ceil(left/1000);
    if(box.dataset.count!==String(number)){box.dataset.count=number;box.textContent=t('重新起跑 · ','Back in · ')+number;}
    if(caughtAcknowledged&&left<=0&&state.resumeRaceAfterCatch?.()){
      caughtId=null;caughtAcknowledged=false;respawnAt=0;box.hidden=true;
    }
  }
  const now=()=>Date.now()+offset, startAt=()=>seat?.room.startAt??Infinity;
  function countdown(active,started=false){
    clearInterval(countTimer);overlay();
    const n=q('countdown',o);if(!n)return;
    n.hidden=!active&&!started;
    o.classList.toggle('race-lineup',active);
    n.classList.toggle('race-started',started);
    if(started){
      n.textContent='START';
      countTimer=setTimeout(()=>{n.hidden=true;n.classList.remove('race-started')},650);
    }
    if(active){
      const update=()=>{
        const n=q('countdown',o);if(!n)return;
        n.hidden=false;
        const left=Math.ceil((startAt()-now())/1000);
        const text=left>5?t('READY','READY'):left>0?String(left):'START';
        if(n.textContent!==text)n.textContent=text;
      };
      update();countTimer=setInterval(update,55);
    }
  }
  function display(){
    if(!seat||shown||!result)return;shown=true;close();
    d.dataset.phase='result';d.dataset.raceOutcome=result;
    const win=result==='win',draw=result==='draw',scoreMode=seat.room.mode==='score',endedEarly=scoreMode&&seat.room.players.find(p=>p.id===seat.room.winnerId)?.score<10000;
    d.innerHTML='<div class="race-result-fx" aria-hidden="true"></div>'+header(draw?t('平局','Draw'):scoreMode?(win?t('万分冲刺冠军！','Score Sprint winner!'):t('比赛结束','Race over')):win?t('生存成功！','You survived!'):t('你出局了','You’re out'),
      draw?t('时间到，没有胜者。','Time ran out without a winner.'):scoreMode?(endedEarly?t('其他跑者已退出。','The other runners forfeited.'):t('本轮率先达到 10,000 分的玩家获胜。','The first runner to reach 10,000 points wins.')):win?t('你坚持到了最后。','You outlasted the first runner out.'):t('你是本轮最先出局的跑者。','You were the first runner out.'))+
      '<ol class="race-players" data-race-results></ol><p class="race-note" data-race-note role="status"></p>'+
      '<div class="race-actions">'+button('leave',t('离开房间','Leave room'))+button('back-room',t('返回房间','Back to room'))+'</div>';
    q('results').append(...seat.room.players.map(p=>row(p,true)));
    q('leave').onclick=exit;q('back-room').onclick=backRoom;show();q('back-room').focus();
  }
  function pause(){
    if(!activated||result||document.hidden)return;
    if(d.open){close();return}
    d.dataset.phase='leave';d.innerHTML=header(t('退出比赛？','Leave the race?'),t('联机比赛无法暂停。退出会判负。','Online races don’t pause. Leaving counts as a loss.'))+
      '<div class="race-actions">'+button('continue',t('继续跑','Keep running'))+button('leave',t('退出比赛','Forfeit'))+'</div>';
    q('continue').onclick=close;q('leave').onclick=exit;show();
  }
  function exit(){
    const old=seat, wasActive=activated;epoch++;clearTimeout(fetchTimer);clearInterval(countTimer);
    copyUntil=0;const wasLobby=d.dataset.phase==='lobby';seat=sample=null;pickup=useId=item=itemId=caughtId=null;respawnAt=hiddenAt=0;clearTimeout(hideTimer);effectsSeen.clear();caughtAcknowledged=false;busy=pending=activated=shown=false;result=note=last=invite='';podium=null;
    o.hidden=true;o.classList.remove('race-lineup');o.replaceChildren();delete d.dataset.raceOutcome;cleanUrl();close();
    if(old)void send('leave',{},true,old).catch(()=>{});
    if(wasActive)menu();
    if(wasLobby)delete d.dataset.phase;
  }
  d.addEventListener('cancel',e=>{
    e.preventDefault();
    if(d.dataset.phase==='leave')close();
    else if(d.dataset.phase==='result')backRoom();
    else exit();
  });
  const HIDDEN_GRACE=12000;
  function checkBackground(){
    if(!activated||result||!hiddenAt)return;
    const elapsed=Date.now()-Math.max(hiddenAt,startAt()-offset);
    if(elapsed>=HIDDEN_GRACE){exit();return;}
    if(document.hidden)hideTimer=setTimeout(checkBackground,Math.max(100,HIDDEN_GRACE-elapsed));
  }
  document.addEventListener('visibilitychange',()=>{
    clearTimeout(hideTimer);
    if(!document.hidden)nudge();
    if(!activated||result)return;
    if(document.hidden){hiddenAt=Date.now();checkBackground();}
    else{checkBackground();hiddenAt=0;}
  });
  window.addEventListener('focus',nudge);
  window.addEventListener('online',nudge);
  window.addEventListener('pagehide',()=>{if(seat)void send('leave',{},true).catch(()=>{})});
  // The static mirror sends online players to the one shared room server.
  function openOnMainSite(){
    const live=new URL('https://rehanparkour.hhhhhhddddd1727.chatgpt.site/');
    const requestedRoom=roomKey(invite);
    if(requestedRoom)live.searchParams.set('race',requestedRoom);
    location.assign(live.href);
  }
  return {open:openOnMainSite,boot(){if(invite)openOnMainSite()},frame,pause,display,countdown,exit,now,startAt,rivals,gem,revive,
    get mode(){return seat?.room.mode??''},
    get active(){return activated},get outcome(){return result},get podium(){return podium},get dialogOpen(){return d.open},get viewport(){return q('window',o)}};
}
