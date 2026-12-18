import {showLocation,hideLocation} from './location-intro.mjs';
import {LEVELS} from './levels.mjs';
import {createSim} from './sim.mjs?v=40';
import {createUI} from './ui.mjs?v=40';
import {createRace} from './race.mjs?v=41';
import {createTnt} from './tnt.mjs?v=36';
import {createRaceFX} from './race-fx.mjs';

const canvas=document.querySelector('#game'), boot=document.querySelector('#boot');
const qa=new URLSearchParams(location.search).get('qa')==='1';
let state=createSim(1,0x5011), screen='menu', view, finished=false, prev=0, accumulator=0, hudElapsed=0;
const STEP=1/120;
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const introDuration=2.8;
let opening=0, transition=0, raceEnd=0, raceSkin='';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const painted=()=>Promise.race([new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),wait(110)]);
const skip=document.createElement('button');
skip.id='skip-chase';skip.hidden=true;document.body.append(skip);
function endOpening(play=true){
  if(!opening)return;
  opening=0;skip.hidden=true;document.body.classList.remove('chase-opening');
  if(play)showLocation(state.level,ui.settings.motion);
}
skip.onclick=()=>endOpening();
window.addEventListener('keydown',e=>{
  if(opening&&e.code==='Enter'){e.preventDefault();endOpening()}
});
async function enterLevel(next,{intro,online=false,skin}={}){
  const token=++transition;
  endOpening(false);hideLocation();screen='stage-loading';finished=false;accumulator=hudElapsed=0;
  state=next;
  const artwork=ui.loadingLevel(state.level);
  const minimum=wait(920);
  // A fast course build must not skip a portrait that arrives a little later.
  // Cap the wait so an unavailable image never prevents playing.
  const photoHold=Promise.race([artwork,wait(2500).then(()=>false)]).then(async visible=>{
    if(!visible||token!==transition)return;
    await painted();
    if(token===transition)await wait(500);
  });
  try{
    // Give the loading card a paint before allocating the new environment.
    await painted();
    if(token!==transition)return;
    if(online){
      raceSkin=skin||'classic';
      view.prepareRaceCast?.(race.rivals()); // Parallel asset fetch, never an extra countdown gate.
      await view.setSkin(raceSkin);if(token!==transition)return;
    }
    const [ready]=await Promise.all([view.prepare(state,{menu:false}),photoHold,minimum]);
    if(token!==transition)return;
    if(ready===false)throw Error('Course preparation did not complete');
  }catch(error){
    if(token===transition){console.error(error);if(online)race.exit();else{screen='stage-load-error';ui.loadingLevelError(state.level);}}
    return;
  }
  prev=0;
  if(online){screen='race-wait';ui.lineup();race.countdown(!race.outcome);return;}
  screen='play';ui.resume();ui.collectPicture(state.level);
  if(intro&&ui.settings.motion){
    opening=introDuration;
    document.body.classList.add('chase-opening');
    skip.textContent=document.documentElement.lang.startsWith('zh')?'跳过开场':'Skip intro';
    skip.hidden=false;
  }else if(intro)showLocation(state.level,false);
}
function start(level){
  if(!view||!Number.isInteger(level)||level<0||level>LEVELS.length)return;
  void enterLevel(createSim(level,seed()),{intro:true});
}
function pause(){if(race.active){race.pause();return;}if(screen==='play'&&state.status==='running'){endOpening(false);hideLocation(); screen='pause'; ui.pause();}}
function resume(){if(screen==='pause'){screen='play'; accumulator=0; ui.resume();}}
async function menu(){
  if(!view)return;
  const token=++transition;
  endOpening(false);hideLocation();screen='stage-loading';accumulator=hudElapsed=0;
  state=createSim(1,0x5011);raceEnd=0;raceSkin='';view.setSkin(ui.equipped);
  ui.loadingHome();
  try{
    await painted();
    if(token!==transition)return;
    const ready=await view.prepare(state,{menu:true});
    if(token!==transition)return;
    if(ready===false)throw Error('Menu preparation did not complete');
    prev=0;screen='menu';ui.menu();
  }catch(error){
    if(token===transition){console.error(error);screen='stage-load-error';ui.loadingLevelError(1);}
  }
}
function retry(){
  if(!view)return;
  state.retry();
  void enterLevel(state,{intro:false});
}
const ui=createUI({
  skin:(id,preview)=>view?.setSkin(id,preview),
  start,race:()=>race.open(),modal:()=>race.dialogOpen,racing:()=>race.active, action:(name)=>{ if(screen==='play'&&state.status==='running'&&!race.outcome){endOpening();state.input(name)} },
  pause,resume,menu:()=>race.active?race.exit():menu(),retry,
  settings:(opts)=>{ raceMotion=opts.motion;rearEnabled=opts.rearView;if(!rearEnabled)stopRear();if(view){ view.setQuality(opts.quality); view.setMotion?.(opts.motion); } }
});
let raceMotion=ui.settings.motion,rearEnabled=ui.settings.rearView,rearHeld=false,rearTimer=0;
const rearPanel=document.createElement('aside'),rearHeading=document.createElement('span'),rearLens=document.createElement('div'),rearStatus=document.createElement('div');
rearPanel.className='race-rear';rearPanel.hidden=true;
rearHeading.className='race-rear-title';rearLens.className='race-rear-lens';rearStatus.className='race-rear-status';
rearPanel.append(rearHeading,rearLens,rearStatus);canvas.after(rearPanel);
const hello=document.createElement('div');
hello.className='race-lineup-hello';hello.hidden=true;hello.setAttribute('aria-hidden','true');canvas.after(hello);
let lastGreetingStart=null;
const greet=()=>{
  if(!ui.settings.sfx)return;
  const lang=ui.settings.lang==='zh'?'zh':'en';
  const voice=new Audio(new URL('./assets/audio/race-hi-'+lang+'.mp3',import.meta.url));
  voice.volume=.72;voice.play().catch(()=>{}); // Text stays visible if a browser blocks audio.
};
const victoryBanner=document.createElement('aside'),victoryKicker=document.createElement('span'),victoryName=document.createElement('strong'),victoryTeam=document.createElement('span');
victoryBanner.className='race-victory-banner';victoryBanner.hidden=true;
victoryBanner.append(victoryKicker,victoryName,victoryTeam);canvas.after(victoryBanner);
function paintVictory(winner){
  if(victoryBanner.hidden){
    const zh=ui.settings.lang==='zh';
    victoryKicker.textContent=winner.coWinners.length?(zh?'\u5171\u540c\u83b7\u80dc':'SURVIVAL WINNERS'):(zh?'\u51a0\u519b':'RACE WINNER');
    victoryName.textContent=winner.name;
    victoryTeam.textContent=winner.coWinners.length?'+ '+winner.coWinners.join(' \u00b7 '):'';
    victoryBanner.hidden=false;
  }
}
function stopRear(){rearHeld=false;rearPanel.hidden=true}
function canRear(){return rearEnabled&&screen==='play'&&ui.screen==='running'&&race.active&&!race.outcome&&!race.dialogOpen&&!document.hidden}
window.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==2||!canRear())return;
  e.preventDefault();rearHeld=true;rearTimer=0;
},true);
window.addEventListener('pointerup',e=>{if(e.button===2)stopRear()},true);
window.addEventListener('mouseup',e=>{if(e.button===2&&rearHeld)stopRear()},true);
window.addEventListener('pointermove',e=>{if(rearHeld&&e.pointerType==='mouse'&&!(e.buttons&2))stopRear()},true);
window.addEventListener('pointercancel',stopRear);
window.addEventListener('blur',stopRear);
document.addEventListener('visibilitychange',stopRear);
window.addEventListener('contextmenu',e=>{if(canRear()&&e.button===2)e.preventDefault()},true);
function paintRear(timestamp,rivals){
  if(!rearHeld||!canRear()){if(!rearPanel.hidden||rearHeld)stopRear();return}
  if(rearPanel.hidden||timestamp>=rearTimer){
    const zh=ui.settings.lang==='zh';
    const positions=rivals.filter(p=>p.status!=='dnf').map(p=>({p,delta:(Number(p.distance)||0)-state.distance})).sort((a,b)=>Math.abs(a.delta)-Math.abs(b.delta));
    rearHeading.textContent=zh?'后视镜':'REAR VIEW';
    const names=positions.map(({p,delta})=>p.name+' '+(delta>1?'↑':delta<-1?'↓':'·')+Math.round(Math.abs(delta))+'m'+(p.sampleAt&&race.now()-p.sampleAt>2000?'…':''));
    const label=names.join('  ·  ')||(zh?'无队友':'No rivals');
    rearStatus.textContent=label;rearStatus.title=label;
    rearTimer=timestamp+200;
  }
  rearPanel.hidden=false;
  view.renderRear?.(state,rearLens);
}
const raceFX=createRaceFX();
const tnt=createTnt({lang:()=>ui.settings.lang,onBack:()=>{race.open();void bootRunner()},getVolume:()=>ui.settings.sfx ? .65 : 0,qa});
function openTntLobby(){
  if(location.hostname==='hhhhhhddddd1727-bot.github.io'){
    location.assign('https://rehanparkour.hhhhhhddddd1727.chatgpt.site/?tnt=');
    return;
  }
  // Mobile enters the standalone arena route so its GPU and asset budget
  // does not have to share a page with the legacy runner scene.
  if(matchMedia('(pointer:coarse)').matches){
    const target=new URL(location.href);
    target.searchParams.set('tnt','');
    location.assign(target.href);
    return;
  }
  tnt.open();
}
let lava;
function openLavaLobby(){
  const target=location.hostname==='hhhhhhddddd1727-bot.github.io'
    ? new URL('https://rehanparkour.hhhhhhddddd1727.chatgpt.site/')
    : new URL(location.pathname,location.origin);
  target.searchParams.set('lava','');
  location.assign(target.href);
}
async function bootLava(){
  if(location.hostname==='hhhhhhddddd1727-bot.github.io'){
    location.replace('https://rehanparkour.hhhhhhddddd1727.chatgpt.site/?lava='+encodeURIComponent(invite.get('lava')||''));
    return;
  }
  try{
    const {createLava}=await import('./lava.mjs?v=41');
    lava=createLava({lang:()=>ui.settings.lang,onBack:()=>{race.open();void bootRunner()},getVolume:()=>ui.settings.music ? .65 : 0,qa});
    boot.hidden=true;
    lava.boot();
  }catch(err){
    console.error(err);
    boot.hidden=false;
    boot.textContent='岩浆攀升未能加载。请刷新重试。 | Rising Lava could not load. Refresh to retry.';
  }
}
const race=createRace({openTnt:openTntLobby,openLava:openLavaLobby,lang:()=>ui.settings.lang,menu,ruleset:3,
  prepare:async(seed,skin,spawn,raceMode,raceRuleset)=>{
    // A direct TNT invite can return to the classic lobby before the runner downloads.
    await bootRunner();
    if(race.active&&view)void enterLevel(createSim(0,seed,{race:true,spawn,raceMode,raceRuleset}),{online:true,skin});
  },
  finish:()=>{raceEnd=0;},applyItem:kind=>state.applyRaceItem?.(kind)
});
if(qa) Object.defineProperty(window,'__runner',{get:()=>Object.freeze({
  screen,opening,race:race.active?{active:true,outcome:race.outcome,mode:race.mode,skin:raceSkin,runnerViews:view?.rivalCount??0,rivalModels:view?.rivalDebug?.()??[]}:null,stream:view?.streamStats?.(),encounter:state.encounter?.kind,status:state.status,endReason:state.endReason, level:state.level, lane:state.lane, distance:state.distance, coins:state.coins,
  score:state.score, raceDifficulty:state.track?.difficultyAt?.(state.distance)??null, bossAction:state.bossAction,bout:state.bout?{...state.bout}:null, attacks:state.attackCount, move:state.move, cooldown:state.cooldown, hits:state.hits, time:state.time, gap:state.gap, shield:state.shield, boost:state.boost,
  magnet:state.magnet, warning:state.warning?{...state.warning,lanes:state.warning.lanes?.slice()}:null, checkpoint:state.checkpoint,
  length:state.length, speed:state.speed, theme:state.theme, stars:state.stars, endTime:state.endTime,
  x:state.x, spin:state.spin, jumpHeight:state.jumpHeight??state.y, slide:state.slide??state.sliding,
  rows:state.track?.rows?.filter(r=>r.d>=state.distance-3&&r.d<state.distance+62).map(({id,d,type,lanes,dir,done,hit})=>({id,d,type,lanes:lanes?.slice(),dir,done,hit})),
  turn:state.turn, phase:state.phase, y:state.y, sliding:state.sliding, waiting:view?.waiting?.slice(),
  loaded:view?.loaded,runner:view?.actors.rehan?.name,pose:view?.actors.rehan?.current, renderer:view?.renderer?{...view.renderer.info.render,...view.renderer.info.memory}:null
})});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!race.active)pause();prev=0;});
window.addEventListener('resize',()=>view?.resize());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); pause(); boot.hidden=false; boot.textContent='图形暂不可用 · Graphics context lost. Reload to continue.';});
function loop(timestamp){
  const dt=prev?Math.min(.075,Math.max(0,(timestamp-prev)/1000)):0; prev=timestamp;
  if(lava?.opened||tnt.opened||document.hidden){requestAnimationFrame(loop);return;}
  if(screen==='stage-loading'||screen==='stage-load-error'){
      hello.hidden=true;
    stopRear();victoryBanner.hidden=true;
    requestAnimationFrame(loop);return;
  }
  if(screen==='race-wait'){
    const left=race.startAt()-race.now();
    if(race.outcome||left<=0){hello.hidden=true;screen='play';accumulator=0;ui.resume();race.countdown(false,!race.outcome&&left>-1400);}
    else{
      hello.textContent=ui.settings.lang==='zh'?'你好！':'Hi!';
      hello.hidden=left<5500;
      if(!hello.hidden&&lastGreetingStart!==race.startAt()){
        lastGreetingStart=race.startAt();greet();
      }
      view.renderRaceIntro?.(race.rivals(),dt,left/1000,state);
      requestAnimationFrame(loop);return;
    }
  }
  if(opening>dt){
    const beat=Math.floor((introDuration-opening)*3.6);
    opening-=dt;
    const progress=1-opening/introDuration;
    if(Math.floor((introDuration-opening)*3.6)!==beat)ui.event({type:beat%2?'step':'stomp',gap:3});
    // A view-only lead-in leaves the race clock, power-ups and collision rows untouched.
    const shot=Object.create(state);
    shot.time=-opening;shot.distance=-opening*state.speed;
    shot.gap=4.25-2.25*Math.sin(Math.PI*progress)**2;
    shot.bossDistance=shot.distance-shot.gap;
    shot.bossX=1.28-2.06*(progress*progress*(3-2*progress));
    shot.opening=progress;
    view.render(shot,dt);
    requestAnimationFrame(loop);return;
  }
  if(opening)endOpening();
  if(screen==='play'&&race.outcome){
    raceEnd+=dt;
    const winner=race.podium;
    if(winner&&raceEnd<3.35&&view.renderVictory?.(winner,dt,raceEnd,state)){
      stopRear();paintVictory(winner);
      requestAnimationFrame(loop);return;
    }
    if(!winner&&state.status==='caught'&&state.endTime<2.5)state.update(dt);
    if(raceEnd>=(winner?3.35:1.15)){victoryBanner.hidden=true;screen='result';race.display();}
  }else if(screen==='play'){
    accumulator+=dt;
    while(accumulator>=STEP){state.update(STEP); accumulator-=STEP;}
    const events=state.drain();
    if(race.active){race.frame(state);race.revive(state);}
    for(const e of events){
      if(race.active&&e.type==='race-air-gem')race.gem(e.id);
      if(race.active&&e.type==='race-item-blocked'&&e.kind==='banana')raceFX.announce('blocked');
      ui.event(e);
    }
    hudElapsed+=dt; if(hudElapsed>=.055){ui.hud(state);hudElapsed=0;}
    if(!race.active&&!finished&&(state.status==='won'||(state.status==='caught'&&state.endTime>=(state.endReason==='precision-fall'?1.05:2.5)))){
      finished=true; screen='result'; ui.hud(state);ui.finish(state,state.status==='won');
    }
  }
  raceFX.update(state,{active:race.active&&state.raceMode==='score',motion:raceMotion,outcome:race.outcome});
  const opponents=race.active?race.rivals():[];
  if(race.active)view.placeRivals?.(opponents,state,dt,race.outcome,race.now());
  view.render(state,screen==='pause'||screen==='result'?0:dt,screen==='menu',ui.screen==='menu',race.outcome,raceEnd);
  paintRear(timestamp,opponents);
  if(race.active)view.renderRivals?.(opponents,race.viewport,dt,race.outcome,race.now());else if(view.rivalCount)view.clearRivals();
  requestAnimationFrame(loop);
}
let runnerBoot;
function bootRunner(){
  return runnerBoot??=(async()=>{
    try{
      const {createView}=await import('./scene.mjs?v=40');
      view=await createView(canvas,ui.settings.quality);
      view.setMotion?.(ui.settings.motion);view.setSkin(ui.equipped);
      if(!qa&&view.assetsReady){
        await view.assetsReady;
        if(view.waiting?.length)throw Error('Missing game characters: '+view.waiting.join(', '));
      }
      if(await view.prepare(state,{menu:true})===false)throw Error('Menu preparation did not complete');
      boot.hidden=true;ui.ready();race.boot();
      requestAnimationFrame(loop);
    }catch(err){
      console.error(err);
      boot.hidden=false;boot.textContent='无法启动 | Game could not start. Refresh the page in a WebGL 2 browser.';
      ui.error(boot.textContent);
    }
  })();
}
const invite=new URL(location.href).searchParams;
if(invite.has('lava')){
  void bootLava();
}else if(invite.has('tnt')){
  if(location.hostname==='hhhhhhddddd1727-bot.github.io'){
    location.replace('https://rehanparkour.hhhhhhddddd1727.chatgpt.site/?tnt='+encodeURIComponent(invite.get('tnt')||''));
  }else{
    boot.hidden=true;
    tnt.boot();
  }
}else void bootRunner();
