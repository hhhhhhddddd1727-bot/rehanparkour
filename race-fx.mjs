// Score Sprint feedback. This view observes state only; it cannot apply an item.
const LABELS = Object.freeze({
  banana: ['踩到香蕉皮','Banana slip'],
  boots: ['加速靴','Speed boots'],
  invincible: ['无敌','Invincible'],
  recovery: ['复活保护','Return shield'],
  blocked: ['已抵挡香蕉皮','Peel blocked']
});

const GLYPHS = Object.freeze({
  banana: '<path d="M12 5v7m0-7 2-2M12 12c-2 5-6 5-9 4 2-1 3-3 4-5l5 1 5-1c1 2 2 4 4 5-3 1-7 1-9-4Zm0 0c0 5-2 8-4 9l2-6m2-3c0 5 2 8 4 9l-2-6"/>',
  boots: '<path d="M11 4h6v7l4 3v4H9v-3l3-3-1-8ZM3 9h4m-5 4h6m-4 4h3m6-8h4"/>',
  invincible: '<path d="m12 3 7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Zm0 5v7m-3.5-3.5h7"/>',
  recovery: '<path d="M5 14a7 7 0 1 0 2-8L4 9m0-6v6h6m2 0v4l3 2"/>',
  blocked: '<path d="m12 3 7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Zm-3 9 2 2 4-4"/>'
});

export function raceItemLabel(kind, language='en'){
  if(kind==='banana') return language.startsWith('zh')?'香蕉皮':'Banana peel';
  const label=LABELS[kind];
  return label ? label[language.startsWith('zh')?0:1] : '';
}

export function createRaceFX({language=()=>document.documentElement.lang, mount=document.body}={}){
  let root=null,chip=null,marks=null,current='',announced='',until=0,lastLabel='',left=null;
  function ensure(){
    if(root)return;
    const href=new URL('./race-fx.css',import.meta.url).href;
    if(![...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>link.href===href)){
      const css=document.createElement('link');css.rel='stylesheet';css.href=href;document.head.append(css);
    }
    root=document.createElement('div');root.className='rp-race-fx';root.hidden=true;
    marks=document.createElement('div');marks.className='rp-race-fx-marks';marks.setAttribute('aria-hidden','true');
    chip=document.createElement('div');chip.className='rp-race-fx-chip';
    chip.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"></svg><b role="status"></b><time aria-hidden="true"></time>';
    root.append(marks,chip);mount.append(root);
  }
  function clear(){
    if(root&&!root.hidden)root.hidden=true;
    current=announced=lastLabel='';until=0;left=null;
  }
  function announce(kind){
    if(kind!=='blocked')return;
    announced=kind;until=performance.now()+1050;
  }
  function update(state,{active=state?.raceMode==='score'&&state?.race,motion=true,outcome=''}={}){
    if(!active||outcome||state?.status!=='running'){clear();return}
    const kind=state.banana>0?'banana':announced&&performance.now()<until?'blocked':state.invincible>0?'invincible':state.boost>0?'boots':state.recovery>0?'recovery':'';
    if(!kind){if(root&&!root.hidden)root.hidden=true;current=lastLabel='';left=null;return}
    ensure();root.hidden=false;
    if(root.dataset.motion!==(motion===false?'off':'on'))root.dataset.motion=motion===false?'off':'on';
    const remaining=kind==='banana'?state.banana:kind==='invincible'?state.invincible:kind==='boots'?state.boost:kind==='recovery'?state.recovery:0;
    const label=LABELS[kind][String(language()||'en').startsWith('zh')?0:1];
    if(current!==kind){
      current=kind;root.dataset.raceFx=kind;
      chip.firstElementChild.innerHTML=GLYPHS[kind];
    }
    if(lastLabel!==label){lastLabel=label;chip.children[1].textContent=label}
    const seconds=remaining>0 ? Math.ceil(remaining)+'s' : '';
    if(left!==seconds){left=seconds;chip.lastElementChild.textContent=seconds;chip.lastElementChild.hidden=!seconds}
  }
  return {update,announce,clear,dispose(){root?.remove();root=chip=marks=null;clear()}};
}
