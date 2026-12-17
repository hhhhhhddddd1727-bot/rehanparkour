// Allocate floor maps only for the active district. Their UV layout remains 8x8m.
export function createFloors(T){
  const loader=new T.TextureLoader(), entries=new Map();
  const kinds=[null,null,'bamboo','school','dungeon','volcanic','domain'];
  function get(theme){
    if(!kinds[theme])return null;
    if(entries.has(theme))return entries.get(theme);
    const kind=kinds[theme],waiting=[],textures=[];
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
    const material=new T.MeshStandardMaterial({map:tex('albedo',true),aoMap:orm,aoMapIntensity:.82,roughnessMap:orm,roughness:1,normalMap,normalScale:new T.Vector2(.83,.83),metalness:0});
    material.name=kind+' floor';
    const entry={material,textures,ready:Promise.all(waiting).then(status=>status.every(Boolean))};
    entries.set(theme,entry);return entry;
  }
  function drop(theme){
    const e=entries.get(theme);if(!e)return;
    e.material.dispose();for(const t of e.textures)t.dispose();entries.delete(theme);
  }
  return {get,drop,palettes:()=>Array.from(entries.keys()).sort((a,b)=>a-b),
    destroy(){for(const k of entries.keys())drop(k);}};
}
