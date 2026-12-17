// These textures are tied to 8x8m stretches so individual batches need no UV remapping.
export function createFloors(T){
  const loader=new T.TextureLoader(),waiting=[],textures=[];
  const floors=[null,null];
  for(const kind of ['bamboo','school','dungeon','volcanic','domain']){
    function tex(suffix,srgb){
      let done;waiting.push(new Promise(r=>{done=r}));
      const dest=new URL('./assets/relics/'+kind+'-'+suffix+'.jpg',import.meta.url).href;
      const t=loader.load(dest,()=>done(true),undefined,()=>done(false));
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
      textures.push(t);
      return t;
    }
    const orm=tex('orm'),normalMap=tex('normal');
    const m=new T.MeshStandardMaterial({map:tex('albedo',true),aoMap:orm,aoMapIntensity:.82,roughnessMap:orm,roughness:1,normalMap,normalScale:new T.Vector2(.83,.83),metalness:0});
    m.name=kind+' floor';
    floors.push(m);
  }
  return{floors,ready:Promise.all(waiting).then(status=>status.every(Boolean)),destroy(){
    for(const map of textures)map.dispose();
    for(const mat of floors)mat?.dispose();
  }};
}

