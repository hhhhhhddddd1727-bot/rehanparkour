import {LEVELS} from './levels.mjs';
export const skins=[
  {id:'classic',name:['经典棕','Classic'],price:0,swatch:'#b48a6b'},
  {id:'lagoon',name:['深海蓝','Lagoon'],price:25,swatch:'#22cbc8',tint:'#12cfda'},
  {id:'ember',name:['余烬红','Ember'],price:60,swatch:'#ff6040',tint:'#ff3920'},
  {id:'rehan1',name:['运动紫','Sport'],price:25,swatch:'#a98eaf',model:'rehan1'},
  {id:'rehan2',name:['午夜黑','Midnight'],price:40,swatch:'#242632',model:'rehan2'},
  {id:'rehan3',name:['橄榄绿','Olive'],price:60,swatch:'#798452',model:'rehan3'}
];
export const skinById=id=>skins.find(s=>s.id===id);


const KEY='rehanparkour.shop.v1';
const GALLERY='rehanparkour.gallery.v1';
const REWARD_KEY=GALLERY+'.reward';
const REWARD=200;
export const pictureCount=LEVELS.length;
const validPicture=i=>Number.isInteger(i)&&i>=1&&i<=pictureCount;
const pictureKey=i=>GALLERY+'.stage.'+i;
const coins=n=>Number.isSafeInteger(n)&&n>=0?n:0;

// The reward is a fixed, independently persisted credit, never a repeated +200
// mutation to the pickup balance. This remains idempotent even if two tabs view
// the claim button at once. Purchases spend from pickups first, then the credit.
export function createWallet(){
  let state={balance:0,owned:['classic'],equipped:'classic',collectionSpent:0},persistent=true;
  let claimed=false;
  const pictures=new Set();
  function refresh(){
    if(!persistent)return;
    try{
      const raw=JSON.parse(localStorage.getItem(KEY));
      const receipt=localStorage.getItem(REWARD_KEY)==='1';
      if(raw&&typeof raw==='object'){
        const owned=skins.filter(s=>!s.price||Array.isArray(raw.owned)&&raw.owned.includes(s.id)).map(s=>s.id);
        state={balance:coins(raw.balance),owned,equipped:owned.includes(raw.equipped)?raw.equipped:'classic',collectionSpent:Math.min(REWARD,coins(raw.collectionSpent))};
      }
      claimed=receipt;
    }catch{persistent=false}
  }
  function commit(next){
    state=next;
    try{localStorage.setItem(KEY,JSON.stringify(next));persistent=true}catch{persistent=false}
  }
  function refreshPictures(){
    if(!persistent)return 0;
    let saved=0;
    try{
      for(let i=1;i<=pictureCount;i++)if(localStorage.getItem(pictureKey(i))==='1'){pictures.add(i);saved++}
      return saved;
    }catch{persistent=false;return 0}
  }
  function total(){
    return Math.min(Number.MAX_SAFE_INTEGER,state.balance+(claimed?REWARD-state.collectionSpent:0));
  }
  function collectPicture(i){
    if(!validPicture(i))return false;
    const seen=pictures.has(i);
    try{
      const key=pictureKey(i);
      if(localStorage.getItem(key)==='1'){pictures.add(i);return false}
      localStorage.setItem(key,'1');
    }catch{persistent=false}
    pictures.add(i);
    return !seen;
  }
  function availableReward(){
    // Refresh the receipt and pictures before the first and all later claims, so
    // a previously open gallery sees unlocks saved by another window.
    refresh();
    return refreshPictures()===pictureCount&&persistent&&!claimed;
  }
  function claim(){
    if(!availableReward())return false;
    try{
      localStorage.setItem(REWARD_KEY,'1');
      claimed=true;return true;
    }catch{persistent=false;return false}
  }
  async function claimCollectionReward(){
    const locks=globalThis.navigator?.locks;
    if(locks?.request){
      let entered=false;
      try{
        return await locks.request(REWARD_KEY,()=>{
          entered=true;return claim();
        });
      }catch {
        // Local file previews and older engines may not support Web Locks.
        // The persistent receipt is idempotent even on that fallback.
        return entered?false:claim();
      }
    }
    return claim();
  }
  refresh();
  return {
    refresh, collectPicture, claimCollectionReward,
    get balance(){return total()},
    get equipped(){return state.equipped},
    get persistent(){return persistent},
    get pictures(){refreshPictures();return Array.from(pictures).sort((a,b)=>a-b)},
    get collectionRewardClaimed(){refresh();return claimed},
    get canClaimCollectionReward(){return availableReward()},
    owns(id){return state.owned.includes(id)},
    collect(){
      refresh();
      commit({...state,balance:Math.min(Number.MAX_SAFE_INTEGER,state.balance+1)});
    },
    equip(id){
      refresh();
      const skin=skinById(id);
      if(!skin)return false;
      const owned=this.owns(id),cost=owned?0:skin.price;
      if(cost>total())return false;
      const debit=Math.min(cost,state.balance);
      commit({...state,balance:state.balance-debit,collectionSpent:state.collectionSpent+cost-debit,owned:owned?state.owned:[...state.owned,id],equipped:id});
      return true;
    }
  };
}
