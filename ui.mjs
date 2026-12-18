import {PARRY_WINDOW} from './citadel-duel.mjs?v=37';
import {bossTouchKeys,touchMode,touchDefaults,readTouchLayouts,moveTouch,touchCenter,positionTouch} from './touch-layout.mjs?v=swipe24';
import {createWallet,skins,skinById} from './skins.mjs';
import {LEVELS} from './levels.mjs';
import {createAudio} from './audio.mjs';

const SAVE='syh.runner.v1', pad=n=>String(n).padStart(2,'0');
const integer=v=>Number.isFinite(v)?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v))):0;
const number=v=>integer(v).toLocaleString('en-US');
const bounded=(v,min,max)=>Math.max(min,Math.min(max,v));
const pct=v=>Math.round(1000*bounded(v,0,1))/10+'%';
const zhen=[
 ['无尽模式','Infinite Mode'],['远古神庙','Ancient Temple'],['竹林秘境','Bamboo Forest'],
 ['废弃校园','Abandoned School'],['地下迷宫','Underground Dungeon'],['火山遗迹','Volcanic Ruins'],['Jayden 的领域','Jayden’s Domain'],
 ...LEVELS.slice(6).map(x=>[x.zh,x.en])
];
const icons={
  gallery:'M3 3h18v18H3ZM3 16l5-5 4 4 3-3 6 6M15 8h.01',
  shop:'M4 8h16l1 13H3L4 8Zm4 2V7a4 4 0 1 1 8 0v3',
  jacket:'M8 3 3 6 1 12l4 2 1-3v10h12V11l1 3 4-2-2-6-5-3-4 4-4-4Zm4 4v14',
  temple:'M2 20h20M4 16h16M6 16V8l6-5 6 5v8m-8 0v-5h4v5M3 9h18',
  arrow:'M3 12h17M14 5l7 7-7 7', back:'M21 12H4m6-7-7 7 7 7',
  jump:'M5 11l7-7 7 7M5 19l7-7 7 7', slide:'M5 5l7 7 7-7M5 13l7 7 7-7',
  left:'M19 12H4m8-8-8 8 8 8',right:'M5 12h15m-8-8 8 8-8 8',
  avoid:'M8 6l-6 6 6 6m8-12 6 6-6 6',
  infinite:'M12 12c3-5 4-5 6-5 6 0 6 10 0 10-5 0-7-10-12-10-6 0-6 10 0 10 2 0 3 0 6-5Z',
  levels:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16',
  records:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v2q0 5 4 5m10-7h4v2q0 5-4 5m-5 3v5M8 21h8',
  controls:'M8 6h8c4 0 5 6 6 11q-1 5-7-2H9q-6 7-7 2C3 12 4 6 8 6ZM6 11h4m-2-2v4m7-1h.1M18 10h.1',
  settings:'M4 7h4m4 0h8M4 17h8m4 0h4M8 4h4v6H8zm4 10h4v6h-4z',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v1',
  pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8Z',
  retry:'M4 11a8 8 0 1 1 1 5M4 4v7h6',
  menu:'M3 11l9-8 9 8M5 9v12h5v-7h4v7h5V9',
  checkpoint:'M5 21V4m0 0q4-3 8 0 4 3 7 0v10q-3 3-7 0-4-3-8 0',
  clock:'M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0ZM12 7v5l4 2',
  shield:'M12 2 3 6q0 12 9 16 9-4 9-16ZM8 11l3 3 5-5',
  magnet:'M4 4h5v10a3 3 0 0 0 6 0V4h5v10a8 8 0 0 1-16 0ZM4 9h5m6 0h5',
  boost:'M14 2 4 14h7l-1 8 10-12h-7Z',
  coin:'M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0ZM12 8l4 4-4 4-4-4Z',
  speak:'M4 9h4l5-4v14l-5-4H4ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M4 9h4l5-4v14l-5-4H4Zm12 0 6 6m0-6-6 6',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  danger:'M12 3 2 21h20Zm0 6v5m0 3v.1',
  boss:'M3 11 1 4l7 3 4-3 4 3 7-3-2 7v5l-5 5H8l-5-5ZM7 11l3 2m7-2-3 2m-4 4h4',
  check:'M4 12l5 5L20 6'
};
const ico=(k,cls='')=>`<svg class="ic ic-${k} ${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
const badge=`<svg class="crest" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M0 7 55 0l9 54-54 10z"/><g transform="rotate(-8,32,32)" fill="none" stroke="#1c231f" stroke-width="4.3" stroke-linejoin="miter"><path d="M12 47h40m-36-8h32M15 26 32 13l17 13H15Zm7 0v13m10-13v13m10-13v13"/></g></svg>`;
function stars(n,total=3){
  return `<div class="stars" aria-label="${n} / ${total}">${Array.from({length:total},(_,i)=>ico('star',i<n?'lit':'')).join('')}</div>`;
}
const landscapes=[
 '',
 'M0 44 24 32l12 3 21-18 16 6L96 5l20 18 12-5 20 10 16-10 36 9v53H0zM49 54h80V44H49ZM60 39h58V29H60Zm12-16h34v-7H72Z',
 'M3 80 27 0h7L20 80h33L47 0h9l6 80h28L84 4h8l10 76h38l12-80h7l-9 80h28L172 0h22l6 80ZM20 30Q3 25 2 10Zm8-5Q38 8 62 10ZM91 43Q62 24 55 21zm4-12q17-20 40-19ZM150 40q-21-11-25-28ZM53 55q-22-8-27-15ZM183 36q-7-11-25-15Z',
 'M0 80V38h12V20h65V9h19V0h4v9h18v12h63v16h19v43ZM24 30v9h15v-9Zm26 0v9h14v-9Zm85 0v9h14v-9Zm23 0v9h14v-9ZM80 52v28h32V52Z',
 'M0 80V0h200v80h-26V43c0-51-61-51-61 0v37H88V43c0-51-61-51-61 0v37Z',
 'M0 80V40l38 8L79 9h39l42 39 40-6v38ZM82 13l-24 44 26-20 8 26 8-36 20 18-9-32Z',
 'M0 80V58l28 2 16-18 12 9 5-34 20 15 19-31 19 31 21-15 5 34 12-9 16 18 27-2v22ZM73 44l16 18 5-9Zm54 0-16 18-5-9Z',
 'M0 80V24h22v-9l20-12 20 12v25h28V21l23-15 29 16v18h28V17l15-10 15 10v63Zm10-20q12-9 30 0t38 0 35 0 35 0 39 0v4q-17-5-36 0t-36 0-35 0-39 0-31 0z',
 'M0 80V40h18C28-3 172-3 182 40h18v40ZM30 40h30V19q-23 8-30 21Zm40 0h25V10q-12 1-25 6Zm35 0h25V16q-12-5-25-6Zm35 0h30q-7-13-30-21Z',
 'M0 80V45l23-24 21 12L75 0l43 47 19-19 16 11 24-25 23 18v48ZM46 69h105l-34-24H88Z',
 'M0 80V36h24V10h11v26h20V2h16v35h26v12h18V27h20v-9h16v32h14V12h18v37h17v31ZM78 57h32v9H78Zm47 0h22v9h-22Z',
 'M0 80V55l22 5 26-10 28 6 57-20 35 5 32-13v52ZM56 44l47-13V9h4v20l25-5 11 10-67 21Zm47-27L72 35l31-8Z',
 'M0 80V0l33 9 11 13 21 2v17h28v39Zm200 0V0l-22 6-8 14-36 1-10 18h-13v41Z',
 'M0 80V43h23V21h28v19h21V2h28v32h9V24h33v9h17V14h22v30h19v36ZM75 19h21v4H75Zm52 21h12v4h-12Zm40 0h8v4h-8Z',
 'M0 80V44l19-31 11 19 6 42h22l8-53 12-15 13 52 13-28 11 16 8 34Zm200 0V41l-30-22-8 61h-19l-5-67-9 7-7 60Z',
 'M0 80V76l26-26 36 6 17-28 21-14 18 14 13 21 42-10 27 21v20ZM33 39h26v-6H33Zm101-24h30v-5h-30ZM83 52h34V41H83Z',
 'M0 80V44h21V27h13v10h11V17h14v14h13V16l14-7v24h28V9l14 7v15h13V17h14v20h11V27h13v17h21v36ZM77 80h46V64q0-23-23-23T77 64Z'
];
const scenery=k=>`<svg class="vista" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><circle fill="currentColor" opacity=".4" cx="133" cy="28" r="25"/><path fill="currentColor" fill-rule="evenodd" d="${landscapes[k]}"/></svg>`;
const keymap={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'slide',Space:'jump',KeyF:'strike',KeyG:'parry'};
const powers=['shield','boost','magnet'];
const word={
  gallery:['Rehan 图鉴','Rehan Gallery'],
  levels:['选择关卡','Level Selection'],records:['排行榜','Leaderboard'],controls:['操作指南','Controls'],settings:['设置','Settings'],
  left:['向左','Left'],right:['向右','Right'],jump:['跳跃','Jump'],slide:['滑铲','Slide'],
  strike:['出击','Strike'],parry:['格挡','Parry'],
  shield:['护盾','Shield'],boost:['冲刺','Boost'],magnet:['磁铁','Magnet'],
  paused:['暂停','Paused'],results:['成绩','Results'],error:['无法启动','Could not start']
};
function readSave(){
  let data={};try {data=JSON.parse(localStorage.getItem(SAVE))||{}}catch{}
  const pref=data.settings||{};
  // A version-6 save that already cleared its old finale should gain stage 7
  // immediately. An unfinished stage 6 still unlocks nothing on reload.
  const priorUnlock=bounded(integer(data.unlocked),1,LEVELS.length);
  const unlocked=priorUnlock===6 && integer(data.stages?.[6]?.stars)>0 && LEVELS.length>6 ? 7 : priorUnlock;
  const on=(k,def=true)=>typeof pref[k]==='boolean'?pref[k]:def;
  return {
    settings:{lang:pref.lang==='en'?'en':'zh',quality:['low','medium','high'].includes(pref.quality)?pref.quality:(matchMedia('(pointer:coarse)').matches?'low':'high'),
      music:on('music'),sfx:on('sfx'),rearView:on('rearView',false),motion:on('motion',!matchMedia('(prefers-reduced-motion: reduce)').matches),touchLayouts:readTouchLayouts(pref.touchLayouts)},
    unlocked,
    stages:Array.from({length:LEVELS.length+1},(_,i)=>{
      const r=data.stages?.[i];return r&&i>0?{stars:bounded(integer(r.stars),0,3),score:integer(r.score)}:null;
    }),
    runs:(Array.isArray(data.runs)?data.runs:[]).slice(0,20)
      .filter(r=>r&&Number.isInteger(r.level)&&r.level>=0&&r.level<=LEVELS.length)
      .map(r=>({level:r.level,score:integer(r.score),distance:integer(r.distance),coins:integer(r.coins),stars:bounded(integer(r.stars),0,3)}))
  };
}

export function createUI(callbacks){
  const wallet=createWallet();
  let selected=wallet.equipped,claiming=false;
  const root=document.getElementById('ui'), data=readSave(), opts=data.settings;
  const audio=createAudio(opts), handlers=new AbortController();
  const on=(el,name,fn,passive=false)=>el.addEventListener(name,fn,{passive,signal:handlers.signal});
  const t=(z,e)=>opts.lang==='zh'?z:e, L=k=>t(...word[k]), title=i=>t(...zhen[i]);
  const stage=n=>n?t(`第 ${pad(n)} 关`,`Stage ${pad(n)}`):title(0);
  const BTN=(action,txt,cls='',i='',value='',extra='')=>
    `<button type="button" data-action="${action}"${value!==''?` data-value="${value}"`:''} class="${cls}" ${extra}>${i?ico(i):''}${txt}</button>`;
  const iconBtn=(action,i,label,cls='')=>BTN(action,'','icon-btn '+cls,i,'',`aria-label="${label}" title="${label}"`);
  let screen='',previous='menu',current=1,sim=null,board=0,saveOK=true,active=false,gesture=null;
  let touchDraft=null,touchSelected='strike',touchEditingMode='',touchDrag=null,touchReset=false;
  let elements={},hudKey='',combatKey='',bossPads=[],toastTimer=0,blinkTimer=0,stored=false;
  const save=()=>{ try{localStorage.setItem(SAVE,JSON.stringify(data));saveOK=true}catch{saveOK=false} };
  const lang=()=>{root.dataset.lang=opts.lang;root.classList.toggle('still',!opts.motion);document.documentElement.lang=t('zh-CN','en');document.title='RehanParkour'};
  const swap=(next,html)=>{
    clearTimeout(toastTimer);clearTimeout(blinkTimer);gesture=null;
    screen=next;root.dataset.screen=next;root.innerHTML=html;
    audio.state(next==='running'?'running':next==='paused'||previous==='paused'&&next!=='menu'?'paused':'menu');
    root.classList.remove('wounded','shielded','capturing');elements={};hudKey='';combatKey='';bossPads=[];
    if(next==='running'){root.focus({preventScroll:true})}
    else if(!['menu','loading','error'].includes(next))root.querySelector('h2')?.focus({preventScroll:true});
  };
  const storageNote=()=>saveOK?'':`<p class="failure">${t('本地存储不可用；进度只能保留到退出。','Storage unavailable. Progress only lasts until you leave.')}</p>`;
  const showMenu=()=>{
    active=false;previous='menu';wallet.refresh();callbacks.skin?.(wallet.equipped,false);
    swap('menu',`<section class="menu">
      <div class="utilities">
        ${BTN('shop',`<strong>${t('商店','Shop')}</strong><span>${ico('coin')}${number(wallet.balance)}</span>`,'shop-entry','shop')}
        ${iconBtn('mute',opts.music||opts.sfx?'speak':'mute',t('切换声音','Toggle sound'))}
        ${BTN('lang',t('EN','中文'),'lang-btn')}
      </div>
      <div class="rail">
        <header class="mast" aria-label="${document.title}">
          <h1 class="wordmark" aria-label="RehanParkour">Rehan<span>Parkour</span></h1>
          <div class="slash"></div>
        </header>
        <div class="menu-actions">
          ${BTN('play',`<span><strong>${t('关卡模式','Level Mode')}</strong><small>${pad(data.unlocked)} / ${title(data.unlocked)}</small></span>${ico('arrow')}`,'cta gold level-cta','play')}
          ${BTN('infinite',`<strong>${title(0)}</strong>${ico('arrow')}`,'cta dark','infinite')}
          ${BTN('race',"<strong>"+t('好友生存赛','Multiplayer')+"</strong>",'cta dark race-entry','infinite','','data-race-open')}
          <nav class="mini">${['levels','gallery','records','controls','settings'].map(k=>BTN(k,`<span>${k==='gallery'?t('图鉴','Gallery'):k==='levels'?t('选关','Levels'):k==='records'?t('排行','Records'):k==='controls'?t('操作','Controls'):L(k)}</span>`,'',k,'',`aria-label="${L(k)}"`)).join('')}</nav>
          ${storageNote()}
        </div>
      </div>
    </section>`)
  };
  function panel(name,heading,body,action='back'){
    swap(name,`<div class="scrim"><section class="panel panel-${name}" aria-labelledby="panel-h">
      <header>${action?iconBtn(action,'back',t('返回','Back')):badge}<h2 tabindex="-1" id="panel-h">${heading}</h2><i></i></header>
      <div class="contents">${body}${storageNote()}</div>
    </section></div>`)
  }
  function shop(id=wallet.equipped){
    wallet.refresh();
    const item=skinById(id);
    if(!item)return;
    selected=id;
    const equipped=id===wallet.equipped,owned=wallet.owns(id),short=item.price-wallet.balance;
    const label=equipped?t('已装备','Equipped'):owned?t('装备','Equip'):
      short>0?t(`还差 ${short} 金币`,`Need ${short} more coins`):t(`购买并装备 · ${item.price}`,`Buy & equip · ${item.price}`);
    swap('shop',`<section class="store">
      <header>${iconBtn('back','back',t('返回','Back'))}<h2 tabindex="-1">${t('皮肤商店','Skin shop')}</h2>
        <strong class="balance" aria-live="polite">${ico('coin')}${number(wallet.balance)}</strong>
      </header>
      <div class="wardrobe">
        <div class="collection"><span>REHAN</span><b>${skins.filter(s=>wallet.owns(s.id)).length} / ${skins.length}</b></div>
        <div class="outfits">${skins.map(s=>BTN('preview',`
          <span class="swatch" style="--fabric:${s.swatch}">${s.model
            ? `<img src="./assets/shop/${s.model}.webp" width="176" height="176" alt="" decoding="async">`
            : ico('jacket')}</span>
          <strong>${t(...s.name)}</strong>
          <small>${wallet.equipped===s.id?ico('check')+t('已装备','Equipped'):wallet.owns(s.id)?t('已拥有','Owned'):ico('coin')+number(s.price)}</small>`,
          'outfit','',s.id,`aria-pressed="${id===s.id}"`)).join('')}</div>
        ${BTN('equip',label,'cta gold',owned?'check':'coin',id,equipped||(!owned&&short>0)?'disabled':'')}
        <p role="status">${wallet.persistent?t('跑酷收集金币，皮肤和金币保存在此浏览器。','Collect coins on runs. Skins and coins are saved in this browser.'):t('无法保存，关闭后将丢失进度。','Storage unavailable. Purchases last only this session.')}</p>
      </div>
    </section>`);
    const preview=callbacks.skin?.(id,true);
    if(preview&&item.model){
      const status=document.createElement('span');
      status.className='outfit-preview-status';
      status.setAttribute('role','status');
      status.textContent=t('正在加载皮肤模型…','Loading outfit model…');
      root.querySelector('.store').append(status);
      const finish=ok=>{
        if(!status.isConnected)return;
        if(ok)status.remove();
        else status.textContent=t('3D 预览暂不可用，仍可查看皮肤图。','3D preview unavailable. The outfit card still shows the skin.');
      };
      Promise.resolve(preview).then(finish,()=>finish(false));
    }
    root.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function levels(){
    panel('levels',L('levels'),`<div class="stage-grid">${LEVELS.map(({level:i})=>{
      const lock=i>data.unlocked;
      return BTN('stage',`${scenery(i)}<span>${pad(i)}</span><strong>${title(i)}</strong>
        ${lock?ico('lock'):stars(data.stages[i]?.stars||0)}`,'stage-card','',i,lock?`disabled aria-label="${title(i)} · ${t('未解锁','Locked')}"`:'');
    }).join('')}</div><p class="body-note">${t('通关可开启下一关。达成一项得一星：完成、无伤且不续关、收集 60% 金币。','Reach the finish to unlock the next stage. Earn one star each for finishing, no hits or retries, and collecting 60% of coins.')}</p>`);
  }
  const photoPath=i=>'./assets/loading/portraits/photo-'+pad(i)+'.webp';
  function gallery(){
    wallet.refresh();
    const photos=new Set(wallet.pictures);
    const claimed=wallet.collectionRewardClaimed;
    const completion=t(`已收集 ${photos.size} / ${LEVELS.length}`,`${photos.size} / ${LEVELS.length} collected`);
    const reward=claimed?t('已领取 200 金币','200 coins claimed'):t('领取 200 金币','Claim 200 coins');
    panel('gallery',t('Rehan 图鉴','Rehan Gallery'),`
      <div class="gallery-reward">
        <div><strong role="status">${completion}</strong><p>${t('进入新关卡即可收集加载画面中的照片。集齐后奖励 200 金币。','Open a new stage to collect its loading photo. Collect every picture for 200 coins.')}</p></div>
        ${BTN('gallery-reward',reward,'gallery-claim',claimed?'check':'coin','',wallet.canClaimCollectionReward&&!claiming?'':'disabled')}
      </div>
      <div class="gallery-grid">${LEVELS.map(({level:i})=>{
        const owned=photos.has(i);
        return BTN('gallery-photo',`<span class="gallery-frame">${owned?`<img src="${photoPath(i)}" alt="" loading="lazy" decoding="async">`:ico('lock')}</span>
          <strong><small>${pad(i)}</small> ${title(i)}</strong>`,'gallery-tile','',i,owned?'':`disabled aria-label="${title(i)} · ${t('尚未收集','Not collected')}"`);
      }).join('')}</div>`);
  }
  function galleryPhoto(i){
    if(!Number.isInteger(i)||i<1||i>LEVELS.length||!wallet.pictures.includes(i))return;
    panel('gallery-photo',title(i),`<figure class="gallery-large"><img src="${photoPath(i)}" alt="${t('Rehan 的关卡照片','Rehan’s stage photo')}" decoding="async"></figure>`,'gallery');
  }
  async function claimGallery(){
    if(claiming||screen!=='gallery'||!wallet.canClaimCollectionReward)return;
    claiming=true;root.querySelector('[data-action="gallery-reward"]').disabled=true;
    try{if(await wallet.claimCollectionReward())audio.play('reward');}
    finally{claiming=false;if(screen==='gallery')gallery();}
  }
  const toggle=(key,label)=>BTN(key,`<span>${label}</span><span class="switch"><i></i></span>`,'setting','','',`role="switch" aria-checked="${opts[key]}"`);
  function settings(){
    panel('settings',L('settings'),`<div class="settings-list">
      ${BTN('lang',`<span>${t('语言','Language')}</span><b>${t('简体中文 / EN','English / 中文')}</b>`,'setting')}
      <div class="setting"><span>${t('画质','Graphics')}</span><div class="chooser">${['low','medium','high'].map((q,i)=>BTN('quality',t(['低','中','高'][i],['Low','Mid','High'][i]),'','',q,`aria-pressed="${opts.quality===q}"`)).join('')}</div></div>
      <p class="small">${t('分辨率立即生效；重新加载后应用角色纹理和抗锯齿设置。','Resolution changes now. Reload to apply the character texture and anti-aliasing settings.')}</p>
      ${toggle('music',t('背景音乐','Music'))}${toggle('sfx',t('音效和环境声','Effects & ambience'))}
      ${toggle('rearView',t('多人后视镜（按住右键）','Multiplayer rear view (hold right-click)'))}
      ${toggle('motion',t('镜头晃动与动效','Camera shake & motion'))}
      ${BTN('touch-edit',`<span>${t('首领战按键','Boss buttons')}</span><b>${t('自定义位置和大小','Edit layout & size')}</b>`,'setting')}
    </div>`);
  }
  const touchIcon={strike:'danger',parry:'shield'};
  function touchButton(k,edit=false){
    return `<button type="button" class="touch-action ${edit?'':'pad-action'}" data-touch="${k}" data-action="${edit?'touch-select':k}" ${edit?`data-value="${k}" aria-pressed="false"`:''} aria-label="${L(k)}" title="${L(k)}" ${!edit&&(k==='strike'||k==='parry')?'hidden':''}>${ico(touchIcon[k]||k)}</button>`;
  }
  function openTouch(){
    touchEditingMode=touchMode();touchSelected='strike';touchDrag=null;touchReset=false;
    touchDraft=structuredClone(opts.touchLayouts[touchEditingMode]||touchDefaults());
    swap('touch-edit',`<section class="touch-edit" aria-label="${t('首领战按键','Boss buttons')}">
      <div class="touch-tools">
        <header><h2 tabindex="-1">${t('首领战按键','Boss buttons')}</h2><span>${touchEditingMode==='landscape'?t('横屏','Landscape'):t('竖屏','Portrait')}</span></header>
        <p>${t('拖动按钮调整位置。点选按钮后调整大小。','Drag to move a button. Select it to change its size.')}</p>
        <label><span data-touch-label></span><input type="range" min="44" max="96" step="1" aria-label="${t('按钮大小','Button size')}"><output></output></label>
        <div class="touch-buttons">${BTN('touch-cancel',t('取消','Cancel'))}${BTN('touch-reset',t('恢复默认','Reset'))}${BTN('touch-save',t('保存','Save'))}</div>
        <p class="touch-status" aria-live="polite" hidden></p>
      </div>
      <div class="touch-area">${bossTouchKeys.map(k=>touchButton(k,true)).join('')}</div>
    </section>`);
    paintTouch();
  }
  function paintTouch(blocked=false){
    for(const b of root.querySelectorAll('.touch-edit [data-touch]')){
      positionTouch(b,touchDraft[b.dataset.touch]);b.setAttribute('aria-pressed',String(b.dataset.touch===touchSelected));
    }
    const size=touchDraft[touchSelected].size;
    root.querySelector('[data-touch-label]').textContent=L(touchSelected);
    root.querySelector('.touch-edit input').value=size;
    root.querySelector('.touch-edit output').textContent=size+' px';
    const status=root.querySelector('.touch-status');
    status.hidden=!blocked;
    status.textContent=blocked?t('按钮不能重叠，请先留出空间。','Buttons can’t overlap. Make room first.'):'';
  }
  function adjustTouch(key,p){
    const area=root.querySelector('.touch-edit .touch-area');
    const changed=moveTouch(touchDraft,key,p,area.clientWidth,area.clientHeight,bossTouchKeys);
    if(changed)touchReset=false;
    paintTouch(!changed);
  }
  function applyMobileLayout(){
    const hud=root.querySelector('#hud');if(!hud)return;
    const layout=opts.touchLayouts[touchMode()];
    hud.classList.toggle('custom-touch',!!layout);
    if(layout)for(const b of hud.querySelectorAll('.touch-live [data-touch]'))positionTouch(b,layout[b.dataset.touch]);
  }
  on(window,'resize',()=>{
    if(screen==='running')applyMobileLayout();
    if(screen==='touch-edit'&&touchEditingMode!==touchMode()){
      // Don't silently discard an unsaved edit when the user turns their device.
      const label=root.querySelector('.touch-status');label.hidden=false;
      label.textContent=t('正在编辑之前的方向。保存或取消后重新打开，可编辑当前方向。','Editing the previous orientation. Save or cancel, then reopen for this orientation.');
    }
  },true);
  on(root,'input',e=>{
    if(screen==='touch-edit'&&e.target.matches('input[type=range]'))adjustTouch(touchSelected,{...touchDraft[touchSelected],size:Number(e.target.value)});
  });
  on(root,'pointerdown',e=>{
    if(screen!=='touch-edit'||e.button!==0)return;
    const b=e.target.closest('[data-touch]');if(!b)return;
    const k=b.dataset.touch;touchSelected=k;b.focus({preventScroll:true});paintTouch();
    const r=b.getBoundingClientRect();
    touchDrag={id:e.pointerId,k,dx:e.clientX-r.x-r.width/2,dy:e.clientY-r.y-r.height/2};
    try{b.setPointerCapture(e.pointerId)}catch{}
  });
  on(root,'pointermove',e=>{
    if(screen!=='touch-edit'||touchDrag?.id!==e.pointerId)return;
    const {k,dx,dy}=touchDrag,p=touchDraft[k],r=root.querySelector('.touch-area').getBoundingClientRect();
    adjustTouch(k,{...p,x:(e.clientX-r.left-dx-p.size/2)/Math.max(1,r.width-p.size),
      y:(e.clientY-r.top-dy-p.size/2)/Math.max(1,r.height-p.size)});
  },true);
  for(const event of ['pointercancel','pointerup','lostpointercapture'])on(root,event,e=>{if(touchDrag?.id===e.pointerId)touchDrag=null},true);
  on(root,'keydown',e=>{
    if(screen!=='touch-edit'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    const k=e.target.closest('[data-touch]')?.dataset.touch;if(!k)return;
    e.preventDefault();touchSelected=k;
    const p=touchDraft[k],area=root.querySelector('.touch-area'),c=touchCenter(p,area.clientWidth,area.clientHeight);
    adjustTouch(k,{...p,x:(c.x-p.size/2+8*((e.key==='ArrowRight')-(e.key==='ArrowLeft')))/Math.max(1,area.clientWidth-p.size),
      y:(c.y-p.size/2+8*((e.key==='ArrowDown')-(e.key==='ArrowUp')))/Math.max(1,area.clientHeight-p.size)});
  });
  function records(){
    const rows=data.runs.filter(r=>board?r.level!==0:r.level===0).slice(0,10);
    panel('records',L('records'),`<div class="chooser board-tabs">${[title(0),t('关卡模式','Level Mode')].map((text,i)=>BTN('board',text,'','',i,`aria-pressed="${board===i}"`)).join('')}</div>
     ${rows.length?`<table><thead><tr><th>#</th><th>${t('赛程','Course')}</th><th>${t('金币','Coins')}</th><th>${t('得分','Score')}</th></tr></thead><tbody>${rows.map((r,i)=>`<tr><td>${pad(i+1)}</td><td>${r.level?pad(r.level)+' · ':''}${number(r.distance)} m</td><td>${number(r.coins)}</td><td>${number(r.score)}</td></tr>`).join('')}</tbody></table>`:
       `<div class="empty">${ico('records')}<p>${t('还没有记录。完成一次追逐后，在这里查看成绩。','No runs yet. Finish a chase to set your first record.')}</p></div>`}
       <p class="body-note">${t('此浏览器记录的最高 10 次得分。','Your 10 highest scores on this browser.')}</p>`);
  }

  function controls(){
    const lines=[
      ['avoid','← → · A D',t('换道；弯道提示出现时，按箭头方向转弯。','Change lane. At a turn, follow the arrow while it is visible.')],
      ['jump','↑ · W',t('起跳，越过金色低障碍和震地波。','Jump over amber obstacles and slam waves.')],
      ['slide','↓ · S',t('滑过青色横梁；空中按下可快速落地。','Slide below cyan bars. Press down in the air to dive.')],
      ['danger','F',t('Jayden 冲锋落空后，可出击拉开距离。','In boss fights, Strike during the opening after Jayden’s charge.')],
      ['shield','G',t('Jayden 冲锋时，可在最后一刻格挡，也可以换道躲开。','In boss fights, Parry just before Jayden’s charge lands, or dodge to another lane.')],
      ['pause','Esc · P',t('暂停；触屏也可点右上角。','Pause, or tap the top-right button.')]
    ];
    panel('controls',L('controls'),`<p class="intro">${t('在游戏画面上滑动：左右换道，上滑跳跃，下滑滑铲。键盘可用方向键或 WASD。','Swipe left or right to move, up to jump, and down to slide. On a keyboard, use the arrows or WASD.')}</p>
       ${lines.map(([i,key,d])=>`<div class="instruction">${ico(i)}<kbd>${key}</kbd><span>${d}</span></div>`).join('')}
      <div class="tips">
        <p>${ico('danger')}${t('红叉必须换道。等跳跃和滑铲提示亮起再行动。','Dodge red X obstacles. Wait for NOW to jump or slide.')}</p>
        <p>${ico('boss')}${t('撞击会缩短间距。躲开障碍拉开距离；肌肉冲锋要换道。咆哮表示攻击将至；肉盾会阻止你拉开距离。最终追击时保持无伤。','Hits bring Jayden closer. Dodge to gain ground. Switch lanes to escape Muscle Charge. Roar warns of attacks; Meat Shield cancels dodge gains. Avoid hits in Final Pursuit.')}</p>
        <p>${ico('shield')}${t('青色护盾挡一次；金色冲刺加速；紫色磁铁吸引金币。','Teal shields block one hit. Gold boosts add speed. Violet magnets draw coins.')}</p>
      </div>`);
  }
  function pause(){
    if(screen!=='running'||sim?.status==='caught')return;
    previous='paused';
    panel('paused',L('paused'),`<p class="intro">${current?stage(current)+' · ':''}${title(current)} &nbsp; / &nbsp; ${number(sim?.distance)} m</p>
      <div class="stack">${BTN('resume',t('继续追逐','Resume'),'cta gold','play')}
      <div class="pair">${BTN('controls',L('controls'),'cta dark','controls')}${BTN('settings',L('settings'),'cta dark','settings')}</div>
      ${BTN('restart',t('重新开始','Restart'),'cta dark','retry')}
      ${BTN('menu',t('返回主菜单','Exit to menu'),'plain','menu')}</div>`,'');
  }
  function finish(s,won=s.status==='won'){
    if(!active||stored)return;
    stored=true;active=false;sim=s;previous='menu';
    const r={score:integer(s.score),level:current,distance:integer(s.distance),coins:integer(s.coins),stars:won?bounded(integer(s.stars),1,3):0};
    const prior=data.runs.filter(x=>x.level===r.level);
    const best=r.score>Math.max(0,...prior.map(x=>x.score),data.stages[current]?.score||0);
    const unlock=won&&current&&current<LEVELS.length&&data.unlocked<=current;
    if(won&&current){
      data.unlocked=Math.max(data.unlocked,Math.min(current+1,LEVELS.length));
      const last=data.stages[current];
      data.stages[current]={stars:Math.max(r.stars,last?.stars||0),score:Math.max(r.score,last?.score||0)};
    }
    const sorted=[r,...data.runs].sort((a,b)=>b.score-a.score||b.distance-a.distance);
    data.runs=[...sorted.filter(x=>!x.level).slice(0,10),...sorted.filter(x=>x.level).slice(0,10)];
    save();
    const stat=(k,v)=>`<div><b>${v}</b><small>${k}</small></div>`;
    const fromCp=!won&&current&&s.checkpoint>0;
    const first=won&&current<LEVELS.length?BTN('next',t('下一关','Next stage'),'cta gold','arrow'):fromCp?
      BTN('retry',s.bout?t('\u91cd\u8bd5\u51b3\u6597','Retry duel'):t(`从 ${number(s.checkpoint)} 米续关`,`Resume at ${number(s.checkpoint)} m`),'cta gold','checkpoint'):
      BTN('restart',t('再跑一次','Run again'),'cta gold','retry');
    const fell=s.endReason==='precision-fall';
    panel('results',s.endReason==='duel-defeat'?t('\u51b3\u6597\u5931\u8d25','Defeated in the duel'):won&&s.bout?t('\u51fb\u8d25 Jayden','Jayden defeated'):fell?t('\u6389\u4e0b\u5e73\u53f0','Fell off the platform'):won?(current===LEVELS.length?t('逃出生天','Escape complete'):t('顺利通关','Stage clear')):t('被 Jayden 逮住了','Caught by Jayden'),
      `<div class="result">
       <p class="course">${title(current)}${best?` &nbsp; / &nbsp; <b>${t('新纪录','Personal best')}</b>`:''}</p>
       ${won?stars(r.stars):''}
       <div class="stats">${stat(t('距离','Distance'),r.distance+' m')}${stat(t('得分','Score'),number(r.score))}${stat(t('金币','Coins'),number(r.coins))}</div>
       ${current?`<p class="body-note">${unlock?t('已解锁：','Unlocked: ')+title(current+1):t('碰撞 ','Hits: ')+s.hits} · ${t('金币目标 ','Coin goal: ')}${r.coins}/${s.coinGoal}</p>`:''}
       <div class="stack">${first}${(won&&current<LEVELS.length)||fromCp?BTN('restart',t('重跑本关','Restart stage'),'cta dark','retry'):''}
       ${BTN('menu',t('返回主菜单','Exit to menu'),'plain','menu')}</div>
       </div>`,'');
  }
  function renderHUD(){
    previous='menu';active=true;
    swap('running',`<div id="hud">
      <div class="topbar">
        <div class="distance"><strong id="dist">0</strong> <span>m</span>
        <small>${t('得分','Score')} <b id="pts">0</b></small></div>
        <div class="course-hud">
          <div id="location">${current?pad(current)+' / ':''}${title(current)}</div>
          <div class="meter" ${current?'':'hidden'}><i id="progress"></i></div>
        </div>
        <div class="purse">${ico('coin')}<b id="currency">0</b></div>
        ${iconBtn('pause','pause',L('paused'))}
      </div>
      <section id="duel" hidden aria-label="${t('Jayden \u5bf9\u51b3','Jayden duel')}">
          <div class="duel-top"><b id="duel-title">JAYDEN</b><span id="duel-phase"></span></div>
          <div class="duel-track" role="progressbar" aria-label="Jayden" aria-valuemin="0" aria-valuemax="9" id="duel-health"><i id="duel-fill"></i><b id="duel-hp">9 / 9</b></div>
          <div class="duel-top"><b>REHAN</b><b id="duel-life"></b></div>
          <div id="duel-cue" role="status"></div>
          <div class="duel-timing"><i id="duel-clock"></i></div>
        </section>
      <div id="powerups">${powers.map(k=>`<span id="${k}" hidden>${ico(k)}${L(k)} <b></b></span>`).join('')}</div>
      <div id="warning" role="status" aria-live="polite" hidden><div id="cue"></div><div class="warning-meter"><i id="timing"></i></div></div>
      <div id="encounter" hidden><span></span><b></b><i></i></div>
      <div id="notice" role="status" hidden></div>
      <div id="pursuit">${ico('boss')}<span>Jayden</span><div class="meter"><i id="lead"></i></div><b id="gap">4.3 m</b></div>
      <div class="combat-pad" id="combat-pad" hidden><button type="button" class="pad-action" data-action="strike" hidden><kbd>F</kbd> ${L('strike')}</button><button type="button" class="pad-action" data-action="parry" hidden><kbd>G</kbd> ${L('parry')}</button></div>
      <div class="touch-area touch-live">${bossTouchKeys.map(k=>touchButton(k)).join('')}</div>
      <div id="hitflash"></div>
      <div id="keytip" hidden><span class="key-tip-desktop">${t('← → 换道　 ↑ 跳跃　 ↓ 滑铲','← → Move   ↑ Jump   ↓ Slide')}</span><span class="key-tip-touch">${t('左右滑动换道 · 上滑跳跃 · 下滑滑铲','Swipe left or right to move, up to jump, down to slide')}</span></div>
    </div>`);
    applyMobileLayout();
    bossPads=[...root.querySelectorAll('#combat-pad button,.touch-live :is([data-action=strike],[data-action=parry])')];
    root.querySelectorAll('[id]').forEach(el=>{elements[el.id]=el});
  }
  function start(i){
    if(!Number.isInteger(i)||i<0||i>data.unlocked)return;
    current=i;sim=null;stored=false;renderHUD();audio.play('start');callbacks.start(i);
  }
  function loadingLevel(i){
    current=i;
    swap('stage-loading',`<section class="stage-loading" aria-labelledby="stage-load-title" aria-busy="true">
      <img class="stage-loading-art" src="./assets/loading/stage-${String(i).padStart(2,'0')}.webp" alt="" decoding="async" fetchpriority="high">
      <div class="stage-loading-shade"></div>
      ${i?`<figure class="stage-loading-memory"><img src="${photoPath(i)}" alt="${t('Rehan 的关卡照片','Rehan’s stage photo')}" decoding="async" fetchpriority="high"><figcaption>${t('图鉴','PHOTO')} ${pad(i)} / ${LEVELS.length}</figcaption></figure>`:''}
      <div class="stage-loading-card">
        <span class="stage-loading-chapter">${i?t('关卡','STAGE')+' '+pad(i):t('无尽模式','INFINITE MODE')}</span>
        <h2 id="stage-load-title" tabindex="-1">${title(i)}</h2>
        <div class="stage-loading-progress" role="status"><i></i>${t('正在载入赛道…','Preparing the course…')}</div>
        ${BTN('menu',t('返回菜单','Back to menu'),'stage-loading-back','')}
      </div>
    </section>`);
    const background=root.querySelector('.stage-loading-art');
    const portrait=root.querySelector('.stage-loading-memory img');
    function reveal(art){
      const frame=art.closest('figure')??art;
      return art.decode().then(()=>{
        if(!art.isConnected)return false;
        frame.dataset.ready='';
        return true;
      },()=>{frame.hidden=true;return false});
    }
    const backgroundReady=reveal(background);
    return portrait?reveal(portrait):backgroundReady;
  }
  function loadingHome(){
    swap('loading',`<div class="boot-logo" role="status">${badge}<b>RehanParkour</b><i></i></div>`);
  }
  function loadingLevelError(i){
    current=i;
    previous='menu';
    panel('stage-load-error',t('赛道无法载入','Couldn’t load the course'),`<p class="intro" role="alert">${t('请重试，或返回菜单选择其他赛道。','Try again, or return to the menu for another course.')}</p>
      <div class="stack">${BTN('restart',t('重试','Try again'),'cta gold','play')}${BTN('menu',t('返回菜单','Back to menu'),'','')}</div>`);
  }
  function resume(){
    if(screen!=='running')renderHUD();
  }
  function say(msg,ms=1150){
    const el=elements.notice;if(!el)return;
    el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{el.hidden=true},ms);
  }
  const encounters={
    gold:[['黄金热潮','Gold rush'],['金币得分翻倍','Double coin points'],'coin'],
    gems:[['空中宝石','Sky gems'],['跳起收集宝石，每颗 +150','Jump for gems · +150 each'],'star'],
    chase:[['Jayden 加速','Jayden sprint'],['无伤逃脱 +300','Avoid hits for +300'],'boss'],
    magnet:[['磁力风暴','Magnet storm'],['自动吸取所有赛道的金币','Pull coins from every lane'],'magnet'],
    guard:[['护盾挑战','Shield challenge'],['保住护盾 +200','Keep your shield for +200'],'shield']
  };
  function event(e){
    if(screen!=='running'||!e)return;
    if(e.type==='clear'&&e.near&&sim)sim.nearMissUntil=sim.time+.22;
    audio.play(e.type==='attackHit'?'reward':e.type==='attackStart'?'tap':e.type,e);
    switch(e.type){
      case 'coin':if(!callbacks.racing?.())wallet.collect();break;
      case 'race-air-gem':say(t('空中宝石 · 获取道具','Air Gem · Item pickup'),950);break;
      case 'encounter':say(t(...encounters[e.kind][1]),1900);break;
      case 'attackHit':{
        const labels={punch:['反击成功','Counter landed'],parry:['完美格挡','Charge deflected']};
        say(t(...labels[e.move])+'  +'+e.points,900);break;
      }
      case 'reward':say('+'+e.points,800);break;
      case 'caught':root.classList.add('capturing');break;
      case 'race-recovered':root.classList.remove('capturing');say(t('继续跑！','Back in the race!'),900);break;
      case 'save':case 'hit':{
        clearTimeout(blinkTimer);root.classList.remove('wounded','shielded');
        root.classList.add(e.type==='save'?'shielded':'wounded');
        blinkTimer=setTimeout(()=>root.classList.remove('wounded','shielded'),420);
        say(e.type==='save'?t('护盾抵挡','Shield saved you'):t('Jayden 逼近！','Jayden closing in!'),820);break;
      }
      case 'duel-warn':case 'duel-echo':audio.play(e.kind==='charge'?'charge':e.kind==='sweep'?'roar':'slam');break;
      case 'duel-phase':audio.play('roar');break;
      case 'duel-hurt':audio.play('hit');root.classList.add('wounded');clearTimeout(blinkTimer);blinkTimer=setTimeout(()=>root.classList.remove('wounded'),420);break;
      case 'duel-victory':audio.play('reward');break;
      case 'checkpoint':say(t('已到达检查点','Checkpoint reached'));break;
      case 'charge':if(e.dodged)say(t('躲开冲锋','Charge evaded'),780);break;
      case 'armor':say(t('肉盾生效 · 躲避不增加间距','Meat Shield · No dodge gains'),1900);break;
      case 'final':say(t('最终追击 · 坚持 10 秒','Final pursuit · Hold on for 10 s'),1800);break;
    }
  }
  function warning(s){
    const w=s.warning, box=elements.warning;
    if(!w||s.status!=='running'){box.hidden=true;hudKey='';return}
    const k=w.type, lanes=w.lanes||[], dur=w.seconds, turn=k==='turn',parry=k==='charge'&&s.bossAction==='parry',timed=k==='slam'||k==='low'||k==='high'||parry;
    const displaced=Math.abs((s.x??2*s.lane)-2*s.lane)>.83;
    const safe=!!w.committed||!displaced&&(
      (k==='block'||k==='low'||k==='high')&&lanes.length&&!lanes.includes(s.lane)||
      k==='charge'&&w.targetLane!=null&&s.lane!==w.targetLane);
    const precision=k==='precision'||k==='precisionLand', launch=k==='precision';
    const now=precision?launch&&dur<=(w.gap>8?.14:.20):timed&&dur<=(parry ? .29 : .60)&&!safe;
    const key=[k,w.hazard,w.dir,now,safe,parry,w.gap,lanes.join(':')].join('/');
    box.hidden=false;
    if(key!==hudKey){
      hudKey=key;
      const jump=L('jump'),slide=L('slide'), avoid=t('换道','Dodge');
      const specials={
        idol:['danger',t('拦路石像 · 换道','Stone Idol · Dodge'),'red'],
        mimic:['jump',t('宝箱怪 · 跳跃','Mimic Chest · Jump'),'gold'],
        lantern:['slide',t('鬼灯 · 滑铲','Ghost Lantern · Slide'),'ice']
      };
      const [symbol,message,tint]=safe?['check',turn?t('转弯确认','Turn set'):t('安全路线','Lane clear'),'good']:
       specials[w.hazard]||({
         turn:[w.dir===-1?'left':'right',w.dir===-1?t('向左转','Turn left'):t('向右转','Turn right'),'gold'],
         precision:['jump',w.gap>8?t('\u8fdc\u8ddd\u8df3\u8dc3','Long gap'):t('\u7cbe\u51c6\u8df3\u8dc3','Precision jump'),'gold'],
         precisionLand:[w.dir<0?'left':w.dir>0?'right':'jump',w.dir<0?t('\u7a7a\u4e2d\u5de6\u6ed1','Swipe left in air'):w.dir>0?t('\u7a7a\u4e2d\u53f3\u6ed1','Swipe right in air'):t('\u5bf9\u51c6\u5e73\u53f0','Hold your line'),'gold'],
         low:['jump',jump,'gold'],high:['slide',slide,'ice'],
         block:['avoid',avoid,'red'],
         slam:['jump',t('震地 · 跳跃','Slam · Jump'),'gold'],
         charge:[parry?'shield':'avoid',parry?t('Jayden 冲锋 · 闪避或格挡','Jayden charges · Dodge or parry'):t('肌肉冲锋 · 换道','Charge · Dodge'),'red'],
         roar:['boss',t('咆哮 · 准备闪避','Roar · Get ready'),'red'],
         armor:['shield',t('肉盾 · 保持距离','Meat Shield · Stay clear'),'ice'],
         final:['boss',t('最终追击 · 不要失误','Final pursuit · Stay sharp'),'red']
       })[k]||['danger',t('注意','Watch out'),'red'];
      box.dataset.tint=tint;box.classList.toggle('now',now);
      elements.cue.innerHTML=ico(symbol)+`<strong>${message}</strong>`+
        (launch?`<b>${now?t('\u73b0\u5728\u8df3\uff01','JUMP NOW!'):w.from<0?t('\u9760\u5de6','Line up left'):w.from>0?t('\u9760\u53f3','Line up right'):t('\u5c45\u4e2d','Line up center')}</b>`:timed&&!safe?`<b>${now?t('现在！','NOW!'):t('准备','Ready')}</b>`:'')+
        (k==='block'&&lanes.length?`<span class="lane-map">${(s.track.lanes||[-1,0,1]).map(l=>`<i class="${lanes.includes(l)?'blocked':''}"></i>`).join('')}</span>`:'');
    }
    elements.timing.style.width=pct(dur/(turn?1.82:k==='slam'?1.8:k==='charge'?1.62:precision?1.95:1.36));
  }
  const updateText=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  function paintDuel(s){
    const el=elements,b=s.bout;
    el.duel.hidden=!b;el.pursuit.hidden=!!b;
    if(!b)return;
    el.duel.dataset.state=b.state;el.duel.dataset.phase=b.phase;
    el.duel.dataset.hot=String(b.state==='open'||b.state==='windup'&&b.left<=(b.kind==='charge'?PARRY_WINDOW:.44));
    updateText(el['duel-phase'],b.phase===3?t('\u6700\u7ec8\u9636\u6bb5','FINAL PHASE'):t('\u9636\u6bb5 ','Phase ')+b.phase+' / 3');
    updateText(el['duel-title'],t('\u51fb\u8d25 JAYDEN','DEFEAT JAYDEN'));
    updateText(el['duel-hp'],b.hp+' / 9');
    if(el['duel-health'].getAttribute('aria-valuenow')!==String(b.hp))el['duel-health'].setAttribute('aria-valuenow',b.hp);
    el['duel-fill'].style.width=pct(b.hp/9);
    updateText(el['duel-life'],'\u2665 '.repeat(b.player)+'\u2661 '.repeat(4-b.player));
    const hot=el.duel.dataset.hot==='true';
    const cues={
      arrival:t('\u8bc0\u6597\u5f00\u59cb \u2022 \u8eb2\u907f\u540e\u53cd\u51fb','Duel begins \u2022 Defend, then strike'),
      rally:b.phase===3?t('\u5de8\u4eba Jayden \u89c9\u9192','Colossal Jayden awakens'):t('\u9636\u6bb5\u5207\u6362 \u2022 \u5c0f\u5fc3\uff01','New phase \u2022 Stay sharp'),
      defeat:t('Rehan \u5012\u4e0b\u4e86','Rehan is down'),
      victory:t('Jayden \u5df2\u88ab\u51fb\u8d25','Jayden defeated'),
      recoil:b.strike?t('\u53cd\u51fb\u6210\u529f','Counter landed'):t('\u5c0f\u5fc3\u4e0b\u4e00\u51fb','Watch for the next attack'),
      rest:t('\u4e0b\u6b21\u8bb0\u5f97\u53cd\u51fb','Strike when he opens up'),
      open:t('\u73b0\u5728\u53cd\u51fb\uff01','STRIKE NOW!'),
    };
    const danger=b.kind==='charge'?(b.parried?t('\u683c\u6321\u6210\u529f','Parry set'):hot?t('\u73b0\u5728\u683c\u6321\u6216\u95ea\u907f','PARRY OR DODGE!'):t('\u51b2\u649e \u2022 \u95ea\u907f\u6216\u683c\u6321','Charge \u2022 Dodge or parry')):
      b.kind==='sweep'?(hot?t('\u73b0\u5728\u4e0b\u6ed1\uff01','SLIDE NOW!'):t('\u6a2a\u626b \u2022 \u51c6\u5907\u4e0b\u6ed1','Sweep \u2022 Get ready to slide')):
      hot?t('\u73b0\u5728\u8df3\uff01','JUMP NOW!'):b.kind==='volley'?
        (b.follow?t('\u7b2c\u4e8c\u9053\u51b2\u51fb\u6ce2','Second shockwave coming'):t('\u53cc\u91cd\u51b2\u51fb\u6ce2 \u2022 \u8df3\u4e24\u6b21','Double shockwave \u2022 Jump twice')):
        t('\u91cd\u51fb \u2022 \u51c6\u5907\u8df3\u8dc3','Slam \u2022 Get ready to jump');
    updateText(el['duel-cue'],b.state==='windup'?danger:cues[b.state]||'');
    el['duel-clock'].style.width=pct(b.left/b.duration);
  }
  function hud(s){
    if(screen!=='running'||!active)return;
    sim=s;const el=elements;
    if(s.nearMissUntil>s.time+.221)s.nearMissUntil=0;
    audio.environment(s.theme,s.gap,s.distance);
    updateText(el.dist,number(s.distance));updateText(el.pts,number(s.score));
    updateText(el.currency,number(s.coins));updateText(el.gap,Math.max(0,s.gap).toFixed(1)+' m');
    el.lead.style.width=pct(s.gap/8);el.pursuit.classList.toggle('close',s.gap<2.8);
    if(current)el.progress.style.width=pct(s.distance/s.length);
    else updateText(el.location,'∞ / '+title(s.theme));
    for(const k of powers){
      const elp=el[k];elp.hidden=!(s[k]>0);
      if(s[k]>0)updateText(elp.lastElementChild,Math.ceil(s[k])+'s');
    }
    const panel=el.encounter,ev=s.encounter;
    panel.hidden=!ev||s.status!=='running';
    if(ev){
      const [label,,icon]=encounters[ev.kind];
      if(panel.dataset.kind!==ev.kind){
        panel.dataset.kind=ev.kind;
        panel.firstElementChild.innerHTML=ico(icon)+t(...label);
      }
      updateText(panel.children[1],Math.ceil(ev.end-s.distance)+' m');
      panel.lastElementChild.style.width=pct((ev.end-s.distance)/62);
    }
    el.keytip.hidden=s.time>5||!!s.warning;
    paintDuel(s);
    const hold=s.bout?.state==='windup'&&s.bout.kind==='charge'&&!s.bout.parried;
    const action=s.bossAction||(hold?'parry':'');
    el['combat-pad'].dataset.window=hold&&!s.bossAction?'wait':'go';
    if(action!==combatKey){
      combatKey=action;el['combat-pad'].hidden=!action;
      for(const b of bossPads)b.hidden=b.dataset.action!==action;
      if(action==='strike'&&!s.bout)say(t('反击机会 · 出击！','Opening · Strike!'),900);
    }
    warning(s);
  }

  function back(){
    if(screen==='touch-edit'){touchDrag=null;settings();}
    else if(screen==='gallery-photo')gallery();
    else if(screen==='paused')callbacks.resume();
    else if(['results','stage-loading','stage-load-error'].includes(screen))callbacks.menu();
    else if(previous==='paused'){screen='running';pause()}
    else showMenu();
  }
  function choose(key,value){
    switch(key){
      case 'lang':opts.lang=t('en','zh');lang();break;
      case 'quality':if(!['low','medium','high'].includes(value))return;opts.quality=value;break;
      case 'rearView':case 'music':case 'sfx':case 'motion':opts[key]=!opts[key];lang();break;
      case 'mute':opts.music=opts.sfx=!(opts.music||opts.sfx);break;
    }
    save();audio.unlock();audio.sync();callbacks.settings?.({...opts});
    const content=root.querySelector('.contents'),scroll=content?.scrollTop;
    if(screen==='settings')settings();else showMenu();
    if(scroll)root.querySelector('.contents').scrollTop=scroll;
    root.querySelector(`[data-action="${key}"]${value?`[data-value="${value}"]`:''}`)?.focus({preventScroll:true});
  }
  const steer=k=>{if(screen==='running'&&!root.classList.contains('capturing'))callbacks.action(k)};
  function tap(key,value){
    audio.unlock();if(key!=='mute')audio.play('tap');
    switch(key){
      case 'shop':if(screen==='menu'){wallet.refresh();shop(wallet.equipped)}break;
      case 'preview':if(screen==='shop')shop(value);break;
      case 'equip':
        if(screen==='shop'&&value===selected){
          if(wallet.equip(value))audio.play('reward');
          shop(value);
        }
        break;
      case 'levels':levels();break;
      case 'gallery':if(screen==='menu'||screen==='gallery-photo')gallery();break;
      case 'gallery-photo':if(screen==='gallery')galleryPhoto(Number(value));break;
      case 'gallery-reward':void claimGallery();break;
      case 'records':records();break;
      case 'board':board=Number(value)===1?1:0;records();break;
      case 'controls':controls();break;
      case 'settings':settings();break;
      case 'touch-edit':openTouch();break;
      case 'touch-cancel':touchDrag=null;settings();break;
      case 'touch-reset':touchDraft=touchDefaults();touchReset=true;paintTouch();break;
      case 'touch-save':if(screen==='touch-edit'){if(touchReset)delete opts.touchLayouts[touchEditingMode];else opts.touchLayouts[touchEditingMode]=touchDraft;save();settings();}break;
      case 'touch-select':if(screen==='touch-edit'&&bossTouchKeys.includes(value)){touchSelected=value;paintTouch();}break;
      case 'rearView':case 'quality':case 'motion':case 'sfx':case 'music':case 'lang':case 'mute':choose(key,value);break;
      case 'back':back();break;
      case 'play':start(data.unlocked);break;
      case 'infinite':start(0);break;
      case 'race':callbacks.race?.();break;
      case 'stage':start(Number(value));break;
      case 'next':start(current+1);break;
      case 'restart':start(current);break;
      case 'retry':stored=false;active=true;resume();audio.play('start');callbacks.retry();break;
      case 'pause':callbacks.pause();break;
      case 'resume':callbacks.resume();break;
      case 'menu':callbacks.menu();break;
      case 'left':case 'right':case 'slide':case 'jump':case 'strike':case 'parry':steer(key);break;
    }
  }
  on(root,'click',e=>{
    const b=e.target.closest('button[data-action]');
    if(!b||b.disabled||!root.contains(b)||e.detail>0&&b.classList.contains('pad-action'))return;
    tap(b.dataset.action,b.dataset.value);
  });
  on(window,'keydown',e=>{
    if(callbacks.modal?.()||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
    const k=e.code;
    if(k==='Escape'||k==='KeyP'&&(screen==='running'||screen==='paused')){
      if(['menu','loading','error'].includes(screen))return;
      e.preventDefault();if(e.repeat)return;
      if(screen==='running')callbacks.pause();else if(screen==='stage-loading'||screen==='stage-load-error')callbacks.menu();else back();
    }else if(screen==='running'&&keymap[k]){
      e.preventDefault();if(!e.repeat)steer(keymap[k]);
    }else if(!e.repeat&&(k==='Enter'||k==='Space')&&!e.target.closest?.('button')){
      if(screen==='menu'||screen==='paused'||screen==='results'){
        e.preventDefault();root.querySelector('.gold')?.click();
      }
    }
  });
  on(root,'pointerdown',e=>{
    if(screen!=='running'||e.button!==0)return;
    const button=e.target.closest('button');
    if(button){
      // On touch, a recently captured swipe may suppress the synthetic click.
      // Pause on contact; swapping out the HUD detaches this button, and the
      // click handler's root.contains guard ignores releases on old controls.
      if(button.dataset.action==='pause'&&e.pointerType==='touch'){
        e.preventDefault();gesture=null;callbacks.pause();return;
      }
      if(button.classList.contains('pad-action')){
        e.preventDefault();steer(button.dataset.action);
      }
      return;
    }
    if(!e.isPrimary)return;
    e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
    try{root.setPointerCapture(e.pointerId)}catch{}
  });
  function swipe(e){
    if(!gesture||e.pointerId!==gesture.id||screen!=='running')return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<bounded(Math.min(innerHeight,innerWidth)*.048,18,38))return;
    gesture=null;
    steer(Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'jump':'slide');
  }
  on(root,'pointermove',swipe,true);
  on(root,'pointerup',e=>{swipe(e);if(gesture?.id===e.pointerId)gesture=null},true);
  on(root,'pointercancel',e=>{if(gesture?.id===e.pointerId)gesture=null},true);
  on(root,'contextmenu',e=>{if(screen==='running')e.preventDefault()});
  on(document,'visibilitychange',()=>{
    audio.hidden(document.hidden);
    if(document.hidden&&screen==='running')callbacks.pause();
  });
  root.tabIndex=-1;lang();
  swap('loading',`<div class="boot-logo">${badge}<b>RehanParkour</b><i></i></div>`);
  return {
    get equipped(){return wallet.equipped},
    get settings(){return {...opts}},
    get screen(){return screen},
    ready:showMenu, lineup(){swap('race-lineup','')}, pause, resume, menu:showMenu, loadingHome, loadingLevel, loadingLevelError, hud, event, finish,
    collectPicture(i){if(i>0&&wallet.collectPicture(i))say(t('新照片已加入图鉴','New photo added to the gallery'),2100);},
    error(msg){panel('error',L('error'),'<p id="boot-error" role="alert"></p>','');root.querySelector('#boot-error').textContent=msg},
    dispose(){handlers.abort();audio.dispose();clearTimeout(toastTimer);clearTimeout(blinkTimer);root.replaceChildren()}
  };
}
