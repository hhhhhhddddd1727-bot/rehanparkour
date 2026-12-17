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

// Only pickup events add funds. Resuming a checkpoint restores the run counter
// without re-crediting the coins the player had when they reached it.
export function createWallet(){
  let state={balance:0,owned:['classic'],equipped:'classic'},persistent=true;
  function refresh(){
    if(!persistent)return;
    try{
      const raw=JSON.parse(localStorage.getItem(KEY));
      if(!raw)return;
      const owned=skins.filter(s=>!s.price||Array.isArray(raw.owned)&&raw.owned.includes(s.id)).map(s=>s.id);
      state={balance:Number.isSafeInteger(raw.balance)&&raw.balance>=0?raw.balance:0,
        owned,equipped:owned.includes(raw.equipped)?raw.equipped:'classic'};
    }catch{persistent=false}
  }
  function commit(next){
    state=next;
    try{localStorage.setItem(KEY,JSON.stringify(next));persistent=true}catch{persistent=false}
  }
  refresh();
  return {
    refresh,
    get balance(){return state.balance},
    get equipped(){return state.equipped},
    get persistent(){return persistent},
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
      if(cost>state.balance)return false;
      commit({balance:state.balance-cost,owned:owned?state.owned:[...state.owned,id],equipped:id});
      return true;
    }
  };
}
