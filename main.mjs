import {showLocation,hideLocation} from './location-intro.mjs';
import {LEVELS} from './levels.mjs';
import {createSim} from './sim.mjs';
import {createView} from './scene.mjs';
import {createUI} from './ui.mjs';

const canvas=document.querySelector('#game'), boot=document.querySelector('#boot');
const qa=new URLSearchParams(location.search).get('qa')==='1';
let state=createSim(1,0x5011), screen='menu', view, finished=false, prev=0, accumulator=0, hudElapsed=0;
const STEP=1/120;
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const introDuration=2.8;
let opening=0, transition=0;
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
async function enterLevel(next,{intro}){
  const token=++transition;
  endOpening(false);hideLocation();screen='stage-loading';finished=false;accumulator=hudElapsed=0;
  state=next;
  const artwork=ui.loadingLevel(state.level);
  const minimum=wait(420);
  try{
    // Give the loading card a paint before allocating the new environment.
    await painted();
    if(token!==transition)return;
    const [ready]=await Promise.all([view.prepare(state,{menu:false}),Promise.race([artwork,wait(850)]),minimum]);
    if(token!==transition)return;
    if(ready===false)throw Error('Course preparation did not complete');
  }catch(error){
    if(token===transition){console.error(error);screen='stage-load-error';ui.loadingLevelError(state.level);}
    return;
  }
  prev=0;screen='play';ui.resume();ui.collectPicture(state.level);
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
function pause(){if(screen==='play'&&state.status==='running'){endOpening(false);hideLocation(); screen='pause'; ui.pause();}}
function resume(){if(screen==='pause'){screen='play'; accumulator=0; ui.resume();}}
async function menu(){
  if(!view)return;
  const token=++transition;
  endOpening(false);hideLocation();screen='stage-loading';accumulator=hudElapsed=0;
  state=createSim(1,0x5011);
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
  start, action:(name)=>{ if(screen==='play'&&state.status==='running'){endOpening();state.input(name)} },
  pause,resume,menu,retry,
  settings:(opts)=>{ if(view){ view.setQuality(opts.quality); view.setMotion?.(opts.motion); } }
});
if(qa) Object.defineProperty(window,'__runner',{get:()=>Object.freeze({
  screen,opening,stream:view?.streamStats?.(),encounter:state.encounter?.kind,status:state.status, level:state.level, lane:state.lane, distance:state.distance, coins:state.coins,
  score:state.score, bossAction:state.bossAction, attacks:state.attackCount, move:state.move, cooldown:state.cooldown, hits:state.hits, time:state.time, gap:state.gap, shield:state.shield, boost:state.boost,
  magnet:state.magnet, warning:state.warning?{...state.warning,lanes:state.warning.lanes?.slice()}:null, checkpoint:state.checkpoint,
  length:state.length, speed:state.speed, theme:state.theme, stars:state.stars, endTime:state.endTime,
  x:state.x, jumpHeight:state.jumpHeight??state.y, slide:state.slide??state.sliding,
  rows:state.track?.rows?.filter(r=>r.d>=state.distance-3&&r.d<state.distance+62).map(({id,d,type,lanes,dir,done,hit})=>({id,d,type,lanes:lanes?.slice(),dir,done,hit})),
  turn:state.turn, phase:state.phase, y:state.y, sliding:state.sliding, waiting:view?.waiting?.slice(),
  loaded:view?.loaded,runner:view?.actors.rehan?.name,pose:view?.actors.rehan?.current, renderer:view?.renderer?{...view.renderer.info.render,...view.renderer.info.memory}:null
})});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();prev=0;});
window.addEventListener('resize',()=>view?.resize());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault(); pause(); boot.hidden=false; boot.textContent='图形暂不可用 · Graphics context lost. Reload to continue.';});
function loop(timestamp){
  const dt=prev?Math.min(.075,Math.max(0,(timestamp-prev)/1000)):0; prev=timestamp;
  if(screen==='stage-loading'||screen==='stage-load-error'){
    requestAnimationFrame(loop);return;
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
  if(screen==='play'){
    accumulator+=dt;
    while(accumulator>=STEP){state.update(STEP); accumulator-=STEP;}
    for(const e of state.drain())ui.event(e);
    hudElapsed+=dt; if(hudElapsed>=.055){ui.hud(state);hudElapsed=0;}
    if(!finished&&(state.status==='won'||(state.status==='caught'&&state.endTime>=2.5))){
      finished=true; screen='result'; ui.hud(state);ui.finish(state,state.status==='won');
    }
  }
  view.render(state,screen==='pause'||screen==='result'?0:dt,screen==='menu',ui.screen==='menu');
  requestAnimationFrame(loop);
}
try{
  view=await createView(canvas,ui.settings.quality);view.setMotion?.(ui.settings.motion);view.setSkin(ui.equipped);
  if(!qa&&view.assetsReady){
    await view.assetsReady;
    if(view.waiting?.length) throw new Error('Missing game characters: '+view.waiting.join(', '));
  }
  if(await view.prepare(state,{menu:true})===false)throw Error('Menu preparation did not complete');
  boot.hidden=true;ui.ready();
  requestAnimationFrame(loop);
}catch(err){
  console.error(err);
  boot.hidden=false;boot.textContent='无法启动 · Game could not start. Refresh the page in a WebGL 2 browser.';
  ui.error(boot.textContent);
}

