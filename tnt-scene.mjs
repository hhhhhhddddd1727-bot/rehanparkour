
/* TNT Run renderer. Snapshots are read-only; only the server removes support. */
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {TNT_RULES, tilePosition} from './tnt-rules.mjs';

const {size:SIZE,layers:LAYERS,tileSize:CELL,layerHeight:DROP}=TNT_RULES;
const AREA=SIZE*SIZE, TOTAL=AREA*LAYERS, HALF=SIZE*CELL*.5;
const TOPS=[0x84bc9a,0x94b2e9,0xd7ae73,0xcb7992,0x67c7c1];
const SIDES=[0x354b41,0x283857,0x5a4232,0x5f314b,0x225357];
const GLOWS=[0xc7ffcc,0xaad1ff,0xffdaa0,0xfc9baa,0x99faf4];
const SKINS={classic:'rehan',lagoon:'rehan',ember:'rehan',rehan1:'rehan1',rehan2:'rehan2',rehan3:'rehan3'};
const TINT={lagoon:0x11bdd0,ember:0xfc5738};
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(rate,dt)=>1-Math.exp(-rate*dt);
const rand=i=>{const s=Math.sin(i*127.1+78.233)*43758.5453;return s-Math.floor(s)};

function bitmap(draw,{atlas=false}={}){
  const c=document.createElement('canvas');c.width=atlas?256:128;c.height=128;
  const ctx=c.getContext('2d');draw(ctx,128);
  if(atlas){ctx.fillStyle='#fff';ctx.fillRect(128,0,128,128);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  return t;
}
function deckTexture(layer,atlas=false){
  return bitmap((g,n)=>{
    g.fillStyle='#b7b9b3';g.fillRect(0,0,n,n);
    for(let i=0;i<3600;i++){
      const x=rand(i*3)*n,y=rand(i*3+1)*n,v=rand(i*3+2);
      g.fillStyle=v>.5?'rgba(255,255,250,.13)':'rgba(17,23,27,.14)';
      g.fillRect(x,y,1+v*3,1+v);
    }
    g.lineWidth=3;g.strokeStyle='#e8eee3';g.strokeRect(2,2,n-4,n-4);
    g.lineWidth=1;g.strokeStyle='#616b69';g.strokeRect(7,7,n-14,n-14);
    for(const [x,y] of [[13,13],[115,13],[13,115],[115,115]]){
      g.beginPath();g.arc(x,y,3,0,Math.PI*2);g.fillStyle='#4a5654';g.fill();
    }
    // Five floor crests read at glancing angles and do not resemble hazard marks.
    g.save();g.translate(n/2,n/2);g.lineWidth=1.25;g.strokeStyle='#818a83';g.beginPath();
    switch(layer){
      case 0:g.moveTo(-10,6);g.quadraticCurveTo(-6,-10,11,-11);g.quadraticCurveTo(8,7,-10,6);g.lineTo(6,-7);break;
      case 1:for(let i=0;i<6;i++){g.moveTo(0,0);g.lineTo(0,-10);g.lineTo(3,-7);g.moveTo(0,-10);g.lineTo(-3,-7);g.rotate(Math.PI/3);}break;
      case 2:for(let i=0;i<4;i++){g.moveTo(-2,4);g.lineTo(-2,11);g.lineTo(2,11);g.lineTo(2,4);g.rotate(Math.PI/2);}g.rect(-3,-3,6,6);break;
      case 3:g.moveTo(-11,7);g.lineTo(0,-11);g.lineTo(11,7);g.closePath();g.moveTo(-6,4);g.lineTo(0,-6);g.lineTo(6,4);g.closePath();break;
      default:for(let i=-4;i<=4;i+=4){g.moveTo(-11,i);g.bezierCurveTo(-6,i-7,4,i+7,11,i);}break;
    }
    g.stroke();g.restore();
  },{atlas});
}
function crackTexture(){
  return bitmap((g,n)=>{
    g.clearRect(0,0,n,n);const paths=[[[1,28],[24,43],[36,42],[55,65],[66,67],[86,89],[100,90],[125,111]],[[55,65],[51,90],[57,107],[48,127]],[[66,67],[76,46],[72,28],[86,1]],[[24,43],[25,24],[38,12]],[[86,89],[108,78],[124,77]]];
    for(const [width,color] of [[8,'#ff773b'],[3,'#fff5b2'],[1,'#482b1b']]){
      g.lineWidth=width;g.strokeStyle=color;g.lineCap='round';
      for(const path of paths){g.beginPath();path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
    }
  });
}
function contactTexture(){
  return bitmap((g,n)=>{
    const r=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
    r.addColorStop(0,'rgba(10,15,20,.64)');r.addColorStop(.45,'rgba(10,15,20,.38)');r.addColorStop(1,'rgba(10,15,20,0)');g.fillStyle=r;g.fillRect(0,0,n,n);
  });
}

function tintCloth(model,hex){
  if(!hex)return [];
  const materials=[];
  model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    if(!o.geometry.hasAttribute('tntSkinGuard')){
      const joints=o.geometry.getAttribute('skinIndex'),weights=o.geometry.getAttribute('skinWeight');
      const protects=o.skeleton.bones.map(b=>/hand|head|neck/i.test(b.name));
      const guard=new Uint8Array(joints.count);
      for(let i=0;i<guard.length;i++){
        const w=(protects[joints.getX(i)]?weights.getX(i):0)+(protects[joints.getY(i)]?weights.getY(i):0)+
          (protects[joints.getZ(i)]?weights.getZ(i):0)+(protects[joints.getW(i)]?weights.getW(i):0);
        guard[i]=Math.min(255,Math.round(w*255));
      }
      o.geometry.setAttribute('tntSkinGuard',new T.BufferAttribute(guard,1,true));
    }
    const color={value:new T.Color(hex)};
    const clone=m=>{
      const material=m.clone();materials.push(material);
      material.customProgramCacheKey=()=>'tnt-jacket-dye';
      material.onBeforeCompile=s=>{
        s.uniforms.tntDye=color;
        s.vertexShader='attribute float tntSkinGuard; varying float guard; varying vec3 restPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nguard=tntSkinGuard; restPoint=position;');
        s.fragmentShader='uniform vec3 tntDye; varying float guard; varying vec3 restPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec3 c=diffuseColor.rgb;
          float leather=smoothstep(.76,.84,restPoint.y)*(1.-smoothstep(1.405,1.49,restPoint.y));
          leather*=smoothstep(.03,.24,(c.r-c.b)/max(.01,c.r))*(1.-smoothstep(.20,.50,guard));
          leather*=1.-(1.-smoothstep(.065,.118,abs(restPoint.x)))*smoothstep(1.29,1.36,restPoint.y);
          diffuseColor.rgb=mix(c,tntDye*dot(c,vec3(.9,1.1,.5)),leather*(1.-smoothstep(.31,.52,c.r)));
        `);
      };
      return material;
    };
    o.material=Array.isArray(o.material)?o.material.map(clone):clone(o.material);
  });
  return materials;
}

export function createTntScene({container,localId,onError=console.warn,getVolume=()=>.65}){
  const compact=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&matchMedia('(hover: none)').matches;
  const world=new T.Scene(), fog=0x101b31;
  world.background=new T.Color(fog);world.fog=new T.FogExp2(fog,.016);
  const camera=new T.PerspectiveCamera(60,1,.09,135);
  const renderer=new T.WebGLRenderer({antialias:!compact&&devicePixelRatio<2.25,powerPreference:'high-performance',alpha:false});
  renderer.setClearColor(fog);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.16;renderer.shadowMap.enabled=!compact;
  renderer.shadowMap.type=T.PCFShadowMap;
  Object.assign(renderer.domElement.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'block',touchAction:'none'});
  renderer.domElement.setAttribute('aria-hidden','true');container.append(renderer.domElement);
  const labelHost=document.createElement('div');Object.assign(labelHost.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none'});
  container.append(labelHost);
  const lostContext=e=>{e.preventDefault();onError(new Error('TNT Run graphics context was interrupted.'));};
  const restoredContext=()=>{viewport=[0,0,0];};
  renderer.domElement.addEventListener('webglcontextlost',lostContext);renderer.domElement.addEventListener('webglcontextrestored',restoredContext);

  world.add(new T.HemisphereLight(0xbfd8ff,0x622e42,2.65));
  const sun=new T.DirectionalLight(0xffe8ba,3.6);sun.position.set(28,21,-16);sun.target.position.set(0,-7,0);
  if(renderer.shadowMap.enabled){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:44});
    sun.shadow.normalBias=.043;sun.shadow.bias=-.0002;sun.shadow.radius=2;
  }
  const rim=new T.DirectionalLight(0x79a3ff,1.3);rim.position.set(-18,9,24);
  world.add(sun,sun.target,rim);

  const disposables=new Set();
  const own=o=>{disposables.add(o);return o;};
  let viewport=[0,0,0],disposed=false,lastRender=0,resizePending=true;
  let viewportWidth=0,viewportHeight=0;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{resizePending=true;}):null;
  observer?.observe(container);
  const tiers=[.70,.81,.93,1.04,1.16];
  let tier=navigator.deviceMemory&&navigator.deviceMemory<=2?1:2;
  let windowStart=0,samples=0,slowFrames=0,stableWindows=0;
  function adapt(now){
    const gap=now-lastRender;lastRender=now;
    if(!compact)return;
    // Ignore background/suspend and browser stalls, not sustained low FPS.
    if(!windowStart||gap>240||document.hidden){
      windowStart=now;samples=slowFrames=stableWindows=0;return;
    }
    if(gap>=5){samples++;if(gap>25)slowFrames++;}
    if(now-windowStart<1450)return;
    if(samples>=7){
      const fraction=slowFrames/samples;
      if(fraction>.32){tier=Math.max(0,tier-1);stableWindows=0;}
      else if(fraction<.07&&++stableWindows>=3){tier=Math.min(tiers.length-1,tier+1);stableWindows=0;}
      else if(fraction>=.07)stableWindows=0;
    }
    windowStart=now;samples=slowFrames=0;
  }
  const updateViewport=()=>{
    if(resizePending||!observer){
      viewportWidth=container.clientWidth;viewportHeight=container.clientHeight;resizePending=false;
    }
    const width=viewportWidth,height=viewportHeight;
    if(!width||!height)return false;
    const density=Math.min(devicePixelRatio||1,compact?tiers[tier]:width*height>1500000?1.35:1.7);
    if(viewport[0]!==width||viewport[1]!==height||viewport[2]!==density){
      viewport=[width,height,density];renderer.setPixelRatio(density);renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.fov=camera.aspect<.85?69:57;camera.updateProjectionMatrix();
    }
    return true;
  };

  const plank=own(new T.BoxGeometry(CELL*.95,.32,CELL*.95,1,1,1));
  const compactPlank=compact?own(plank.clone()):null;
  if(compactPlank){
    const {uv,position}=compactPlank.attributes,index=compactPlank.index;
    const rgb=new Float32Array(position.count*3);
    for(let n=0;n<compactPlank.groups.length;n++){
      const g=compactPlank.groups[n],top=n===2,shade=top?1:n===3?.57:.43;
      const seen=new Set();
      for(let j=g.start;j<g.start+g.count;j++){
        const vertex=index.getX(j);if(seen.has(vertex))continue;seen.add(vertex);
        rgb.fill(shade,vertex*3,vertex*3+3);
        uv.setX(vertex,top?.489*uv.getX(vertex)+.005:.75);
      }
    }
    compactPlank.setAttribute('color',new T.BufferAttribute(rgb,3));compactPlank.clearGroups();
  }
  const anisotropy=Math.min(compact?2:8,renderer.capabilities.getMaxAnisotropy());
  const crack=own(crackTexture());crack.anisotropy=anisotropy;
  const shadowTex=own(contactTexture());
  const boards=[], boardSlots=[], cracks=[], extra=new T.Group();
  const crackPlane=own(new T.PlaneGeometry(CELL*.889,CELL*.889).rotateX(-Math.PI/2));
  const crackMat=own(new T.MeshBasicMaterial({map:crack,transparent:true,alphaTest:.15,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  const matrix=new T.Matrix4(), tone=new T.Color();
  const activeBreaks=new Map(), pendingBreaks=new Set(), cells=Array.from({length:TOTAL},(_,i)=>tilePosition(i));
  const colors=[];
  function writeSlot(mesh,k,i){
    const {x,y,z,row,col}=cells[i];
    const subtle=.82+rand(i)*.22+(row===col?.055:0);
    mesh.setMatrixAt(k,matrix.makeTranslation(x,y-.16,z));
    mesh.setColorAt(k,tone.setRGB(subtle,subtle,subtle));
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
  }
  const setTile=(i,exists)=>{
    const {layer}=cells[i],mesh=boards[layer],{slotOf,tileAt}=boardSlots[layer],j=i%AREA,k=slotOf[j];
    if(exists&&k<0){
      const next=mesh.count++;slotOf[j]=next;tileAt[next]=i;writeSlot(mesh,next,i);
    }else if(!exists&&k>=0){
      const last=--mesh.count;
      if(k<last){const swap=tileAt[last];tileAt[k]=swap;slotOf[swap%AREA]=k;writeSlot(mesh,k,swap);}
      slotOf[j]=-1;
    }
  };

  for(let l=0;l<LAYERS;l++){
    const map=own(deckTexture(l,compact));map.anisotropy=anisotropy;
    const top=own(compact?new T.MeshLambertMaterial({color:TOPS[l],map,vertexColors:true}):new T.MeshStandardMaterial({color:TOPS[l],map,roughness:[.87,.52,.72,.78,.58][l],metalness:[.08,.24,.3,.12,.39][l]}));
    const side=own(new T.MeshStandardMaterial({color:SIDES[l],roughness:.64,metalness:.32}));
    const glow=own(new T.MeshBasicMaterial({color:GLOWS[l],toneMapped:false}));
    const underside=own(new T.MeshStandardMaterial({color:SIDES[l],emissive:SIDES[l],emissiveIntensity:.39,roughness:.7}));
    const mesh=own(new T.InstancedMesh(compactPlank||plank,compact?top:[side,side,top,underside,side,side],AREA));
    mesh.name='TNT deck '+(l+1);mesh.receiveShadow=true;mesh.frustumCulled=false;
    mesh.count=0;
    const c=own(new T.InstancedMesh(crackPlane,crackMat,AREA));c.count=0;c.frustumCulled=false;
    c.renderOrder=3;
    boards.push(mesh);boardSlots.push({tileAt:new Int16Array(AREA),slotOf:new Int16Array(AREA).fill(-1)});
    cracks.push(c);world.add(mesh,c);
    for(let j=0;j<AREA;j++)setTile(l*AREA+j,true);
    const band=new T.Group();band.position.y=-l*DROP;
    const rail=own(new T.BoxGeometry(SIZE*CELL+3.6,.12,.33));
    const beam=own(new T.BoxGeometry(SIZE*CELL+3.6,.58,.52));
    for(const [shape,material,y] of [[rail,glow,-.24],[beam,side,-.59]]){
      const struts=own(new T.InstancedMesh(shape,material,4));
      for(let k=0;k<4;k++){
        const turn=k*Math.PI/2;
        matrix.makeRotationY(turn).setPosition(Math.sin(turn)*(HALF+1.75),y,Math.cos(turn)*(HALF+1.75));
        struts.setMatrixAt(k,matrix);
      }
      band.add(struts);
    }
    extra.add(band);colors.push({top,side,glow});
  }
  world.add(extra);
  const frameGeo=own(new T.BoxGeometry(.7,35,.7));
  const frameMat=own(new T.MeshStandardMaterial({color:0x31445f,metalness:.62,roughness:.46}));
  const markerGeo=own(new T.BoxGeometry(1.16,.2,1.16));
  for(const xx of [-1,1])for(const zz of [-1,1]){
    const x=xx*(HALF+1.75),z=zz*(HALF+1.75);
    const pillar=new T.Mesh(frameGeo,frameMat);pillar.position.set(x,-16,z);world.add(pillar);
    for(let l=0;l<LAYERS;l++){const mark=new T.Mesh(markerGeo,colors[l].glow);mark.position.set(x,-l*DROP,z);world.add(mark);}
  }
  // The suspended arena is a ring in a hazy twilight ravine, not a bare test grid.
  // Sky uses one static shell per scene; it never allocates particle objects per frame.
  const skyGeo=own(new T.SphereGeometry(100,32,20));
  const skyMat=own(new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:compact?`varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec3 color=mix(vec3(.21,.27,.43),vec3(.023,.037,.087),smoothstep(-.65,.9,d.y));
        float glow=max(0.,-d.z)*(1.-smoothstep(0.,.48,abs(d.y+.055)));
        gl_FragColor=vec4(color+glow*glow*vec3(.25,.105,.018),1.);
      }`:`varying vec3 ray;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec3 d=normalize(ray);
        float height=smoothstep(-.65,.9,d.y);
        vec3 pale=vec3(.21,.27,.43),deep=vec3(.023,.037,.087);
        float dusk=pow(max(0.,dot(d,normalize(vec3(.15,-.06,-1.)))),5.);
        vec3 color=mix(pale,deep,height)+dusk*exp(-pow((d.y+.04)*4.5,2.))*vec3(.25,.105,.018);
        vec2 uv=vec2(atan(d.z,d.x)*90.,asin(d.y)*90.);
        float stars=smoothstep(.987,1.,hash(floor(uv)))*(1.-smoothstep(.0,.20,length(fract(uv)-.5)));
        color+=stars*smoothstep(.0,.3,d.y)*vec3(.55,.58,.6);
        gl_FragColor=vec4(color,1.);
      }`
  }));
  const sky=new T.Mesh(skyGeo,skyMat);sky.frustumCulled=false;sky.renderOrder=-10;world.add(sky);
  const spireGeo=own(new T.CylinderGeometry(.35,.85,1,6));
  const spires=own(new T.InstancedMesh(spireGeo,frameMat,27));
  for(let i=0;i<27;i++){
    const radius=31+rand(i+55)*17, theta=i/27*Math.PI*2,h=8+rand(i+110)*18;
    const obj=new T.Object3D();obj.position.set(Math.sin(theta)*radius,-40+h/2,Math.cos(theta)*radius);
    obj.scale.set(3+rand(i+91)*5,h,3+rand(i+125)*5);obj.updateMatrix();spires.setMatrixAt(i,obj.matrix);
  }
  world.add(spires);

  const fragmentsGeo=own(new T.BoxGeometry(1,1,1)),fragmentsMat=own(compact?new T.MeshLambertMaterial():new T.MeshStandardMaterial({roughness:.78,metalness:.12}));
  const particleBudget=compact?104:224,fragments=own(new T.InstancedMesh(fragmentsGeo,fragmentsMat,particleBudget));
  fragments.frustumCulled=false;fragments.count=0;world.add(fragments);
  const shard=new T.Object3D(), debris=[];
  let audio, audioOut, noise;
  function unlock() {
    if(disposed)return;
    try {
      if(!audio){
        const Backend=window.AudioContext||window.webkitAudioContext;if(!Backend)return;
        audio=new Backend();audioOut=audio.createGain();audioOut.gain.value=.25;
        const limiter=audio.createDynamicsCompressor();audioOut.connect(limiter).connect(audio.destination);
        noise=audio.createBuffer(1,Math.round(audio.sampleRate*.18),audio.sampleRate);
        const channel=noise.getChannelData(0);
        for(let i=0;i<channel.length;i++)channel[i]=(Math.random()*2-1)*(1-i/channel.length);
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function sound(kind,p){
    if(!audio||audio.state!=='running')return;
    const distance=aimReady?Math.hypot(aim.x-p.x,aim.y-p.y,aim.z-p.z):8;
    if(distance>20)return;
    const gain=clamp(Number(getVolume())||0,0,1)*Math.max(.05,1-distance/20);
    if(!gain)return;
    const start=audio.currentTime, end=start+(kind==='crack'?.075:.23);
    const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), vol=audio.createGain();
    source.buffer=noise;source.playbackRate.value=kind==='crack'?1.72:.76;
    filter.type=kind==='crack'?'highpass':'lowpass';filter.frequency.setValueAtTime(kind==='crack'?1650:800,start);
    vol.gain.setValueAtTime(gain*(kind==='crack'?.21:.37),start);vol.gain.exponentialRampToValueAtTime(.001,end);
    source.connect(filter).connect(vol).connect(audioOut);source.start();source.stop(end);
  }
  function fracture(i,now){
    const p=cells[i];
    // Do not produce unbounded transient work under packet bursts or reconnects.
    if(debris.length>26)return;
    debris.push({p,now,i});sound('collapse',p);
  }

  const loader=new GLTFLoader(), cache=new Map(), avatars=new Map(), loaderAbort=new AbortController();
  const liteMats=new Map(),viewFrustum=new T.Frustum(),viewProjection=new T.Matrix4(),bodyBounds=new T.Sphere(new T.Vector3(),2.08);
  function lightMaterial(source){
    if(!liteMats.has(source)){
      if(source.map)source.map.anisotropy=Math.min(2,anisotropy);
      const material=own(new T.MeshLambertMaterial({map:source.map,color:source.color,
        transparent:source.transparent,alphaTest:source.alphaTest,opacity:source.opacity,
        side:source.side,vertexColors:source.vertexColors}));
      liteMats.set(source,material);
    }
    return liteMats.get(source);
  }
  const confirmedAssets=new Set();
  function freeAsset(asset){
    asset.scene.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.dispose();
      for(const m of [].concat(o.material)){
        for(const value of Object.values(m))if(value?.isTexture){value.source?.data?.close?.();value.dispose();}
        m.dispose();
      }
      o.skeleton?.dispose();
    });
  }
  function fetchModel(id){
    if(!cache.has(id)){
      const version={rehan2:'armreview25',rehan3:'sleeves1',rehan1:'rig2'}[id]||'tnt1';
      const full=new URL('./assets/characters/'+id+'.glb?v='+version,import.meta.url);
      const lite=new URL('./assets/characters/lite/'+id+'.glb?v=tnt-lite28',import.meta.url);
      const load=path=>fetch(path,{signal:loaderAbort.signal}).then(r=>{
        if(!r.ok)throw Error('Unable to load TNT Run character: '+id);return r.arrayBuffer();
      }).then(b=>loader.parseAsync(b,new URL('.',path).href));
      cache.set(id,(compact?load(lite).catch(error=>{if(loaderAbort.signal.aborted)throw error;return load(full);}):load(full)).then(a=>{
        if(disposed){freeAsset(a);throw Error('TNT scene closed');}
        confirmedAssets.add(a);return a;
      }));
    }
    return cache.get(id);
  }
  function removeAvatar(a){
    a.mixer?.stopAllAction();if(a.model)a.mixer?.uncacheRoot(a.model);
    a.model?.traverse(o=>{o.skeleton?.dispose()});
    for(const m of a.dyed||[])m.dispose();
    a.body.removeFromParent();a.shadow.removeFromParent();a.label.remove();
  }
  const shadeGeo=own(new T.PlaneGeometry(1.35,1.35).rotateX(-Math.PI/2));
  const shadeMat=own(new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  function addAvatar(p){
    const body=new T.Group(), label=document.createElement('span');
    const shadow=new T.Mesh(shadeGeo,shadeMat);shadow.visible=false;
    label.textContent=p.name||'Runner';label.hidden=true;
    Object.assign(label.style,{position:'absolute',top:'0',left:'0',whiteSpace:'nowrap',font:'700 12px system-ui,sans-serif',
      color:p.id===localId?'#fff0c2':'#fff',padding:'3px 7px',borderRadius:'12px',background:'rgba(9,19,42,.76)',
      border:'1px solid rgba(204,226,255,.36)',boxShadow:'0 1px 4px #0006',userSelect:'none'});
    const point=new T.Vector3(p.x,p.y,p.z);body.position.copy(point);
    world.add(body,shadow);labelHost.append(label);
    const a={body,label,shadow,point,latest:p,seen:performance.now(),samples:[],clip:'',dyed:[]};
    avatars.set(p.id,a);
    const id=SKINS[p.skin]||'rehan';
    fetchModel(id).catch(error=>{if(id==='rehan')throw error;return fetchModel('rehan')}).then(asset=>{
      if(disposed||avatars.get(p.id)!==a)return;
      const model=cloneRig(asset.scene);
      model.traverse(o=>{
        if(o.isMesh){
          o.castShadow=!compact;o.receiveShadow=!compact;if(o.isSkinnedMesh)o.frustumCulled=false;
          if(compact)o.material=Array.isArray(o.material)?o.material.map(lightMaterial):lightMaterial(o.material);
        }
      });
      body.add(model);a.model=model;a.dyed=tintCloth(model,TINT[p.skin]);a.mixer=new T.AnimationMixer(model);
      a.actions=Object.fromEntries(asset.animations.map(clip=>[clip.name,a.mixer.clipAction(clip)]));
    }).catch(error=>{if(!disposed&&avatars.get(p.id)===a)onError(error)});
    return a;
  }
  function pose(a,key,dt,speed){
    if(!a.mixer)return;
    const next=a.actions[key]||a.actions.Run;
    if(next&&a.active!==next){
      const previous=a.active;next.reset();
      const loop=key==='Run'||key==='Idle';
      next.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);next.clampWhenFinished=!loop;
      next.enabled=true;next.setEffectiveWeight(1);
      if(previous){next.fadeIn(.105);previous.fadeOut(.105);}
      next.play();a.active=next;
    }
    if(next)next.timeScale=key==='Run'?clamp(speed/5.8,.57,1.5):1;
    a.mixer.update(dt);
  }

  let latest=null, serverClock=0, arrived=0, spectator=null, roundKey=null, previousTarget=null;
  const aim=new T.Vector3(), focus=new T.Vector3(), boom=new T.Vector3(), labelPoint=new T.Vector3(), delta=new T.Vector3(), projected=new T.Vector3();
  let aimReady=false;
  function update(s){
    if(disposed||!s||!Number.isFinite(s.nowMs)||!Array.isArray(s.players))return;
    const identity=s.startAt;
    if(roundKey!==identity){
      for(const i of activeBreaks.keys())setTile(i,true);
      activeBreaks.clear();pendingBreaks.clear();debris.length=0;spectator=null;aimReady=false;previousTarget=null;
      for(const a of avatars.values())a.samples.length=0;
      latest=null;roundKey=identity;
    }
    if(latest&&s.nowMs<latest.nowMs)return;
    const first=!latest;latest=s;serverClock=s.nowMs;arrived=performance.now();
    const IDs=new Set(s.players.map(p=>p.id));
    for(const [id,a] of avatars)if(!IDs.has(id)){removeAvatar(a);avatars.delete(id);}
    for(const p of s.players){
      if(![p.x,p.y,p.z].every(Number.isFinite))continue;
      let a=avatars.get(p.id);
      if(a&&a.latest.skin!==p.skin){removeAvatar(a);avatars.delete(p.id);a=null;}
      a??=addAvatar(p);
      a.latest=p;a.seen=arrived;
      a.samples.push({...p,t:s.nowMs});
      while(a.samples.length>6)a.samples.shift();
    }
    for(const row of s.tiles||[]){
      const i=row.index, at=row.breakAt;
      if(!Number.isInteger(i)||i<0||i>=TOTAL||!Number.isFinite(at))continue;
      let known=activeBreaks.get(i);
      if(!known){
        known={at,dead:false};activeBreaks.set(i,known);pendingBreaks.add(i);
        if(!first&&at>=serverClock-500)sound('crack',cells[i]);
      }
      if(!known.dead&&at<=serverClock){known.dead=true;pendingBreaks.delete(i);setTile(i,false);if(!first&&at>=serverClock-500)fracture(i,serverClock);}
    }
  }
  function setSpectator(id){spectator=id;}
  function actorFor(s){
    const local=avatars.get(localId);
    if(local?.latest.alive)return local;
    const requested=avatars.get(spectator);
    return (requested?.latest.alive&&requested)||avatars.get(s.winnerId)||[...avatars.values()].find(a=>a.latest.alive)||local||avatars.values().next().value;
  }
  function interpolate(a,time,dt,control){
    const p=a.latest, samples=a.samples, last=samples[samples.length-1], lead=p.id===localId?55:0;
    const t=time-(p.id===localId?24:115);
    const first=samples[0];
    if(!last)return;
    let left=first,right=last;
    for(let i=1;i<samples.length;i++)if(t<=samples[i].t){left=samples[i-1];right=samples[i];break;}
    let k=clamp((t-left.t)/Math.max(1,right.t-left.t),0,1);
    let x=left.x+(right.x-left.x)*k,y=left.y+(right.y-left.y)*k,z=left.z+(right.z-left.z)*k;
    let yaw=(Number.isFinite(left.yaw)?left.yaw:0)+angle(left.yaw||0,right.yaw||0)*k;
    if(t>=last.t){
      const d=clamp(t-last.t+lead,0,p.alive?(p.id===localId?90:125):0)*.001;
      x=last.x+(last.vx||0)*d;z=last.z+(last.vz||0)*d;
      y=last.y+(last.grounded?0:(last.vy||0)*d);
    }
    // A short local presentation hint reduces the feel of network latency.
    // Extrapolation is horizontal only, capped at 42cm and reconciled to each
    // server pose. It has no bearing on jumps, cracks, collisions or elimination.
    if(control&&p.id===localId&&p.alive&&p.grounded&&performance.now()-a.seen<200){
      const cx=clamp(Number(control.x)||0,-1,1),cz=clamp(Number(control.z)||0,-1,1);
      const len=Math.max(1,Math.hypot(cx,cz)), h=.047;
      const speed=control.sprint?TNT_RULES.sprintSpeed:TNT_RULES.walkSpeed;
      const wantedX=(Math.cos(control.yaw)*cx-Math.sin(control.yaw)*cz)/len*speed;
      const wantedZ=(-Math.sin(control.yaw)*cx-Math.cos(control.yaw)*cz)/len*speed;
      const dx=(wantedX-(p.vx||0))*h,dz=(wantedZ-(p.vz||0))*h;
      const limit=.42/Math.max(.42,Math.hypot(dx,dz));
      x+=dx*limit;z+=dz*limit;
    }
    if(Math.hypot(x-a.point.x,y-a.point.y,z-a.point.z)>4)a.point.set(x,y,z);
    else a.point.lerp(labelPoint.set(x,y,z),smooth(p.id===localId?28:24,dt));
    a.body.position.copy(a.point);
    const speed=Math.hypot(p.vx||0,p.vz||0);
    // The shipped rigs face local -Z; simulation yaw is measured from +Z.
    const facing=Math.PI+(speed>.14?Math.atan2(p.vx,p.vz):yaw);
    a.body.rotation.y+=angle(a.body.rotation.y,facing)*smooth(13,dt);
    const age=performance.now()-a.seen;
    const falling=!p.grounded&&(p.vy||0)<-.7;
    a.poseKey=age>575?(p.grounded?'Idle':'Fall'):!p.grounded?(falling?'Fall':'Jump'):speed>.15?'Run':'Idle';
    a.poseSpeed=speed;
    a.body.visible=!!p.alive;
    // Decal stays wholly above a solid square, never floating at a missing
    // tile edge. Directional shadows retain physically meaningful coverage.
    const col=Math.floor((a.point.x+HALF)/CELL),row=Math.floor((a.point.z+HALF)/CELL);
    const i=p.layer*AREA+row*SIZE+col, tile=cells[i];
    const margin=tile?CELL*.475-Math.max(Math.abs(a.point.x-tile.x),Math.abs(a.point.z-tile.z)):0;
    a.shadow.visible=!!(p.alive&&p.grounded&&margin>.13&&row>=0&&row<SIZE&&col>=0&&col<SIZE&&!activeBreaks.get(i)?.dead);
    a.shadow.scale.setScalar(Math.min(1,Math.max(0,margin*1.43)));
    a.shadow.position.set(a.point.x,p.y+.022,a.point.z);
  }

  function clearFraction(origin,arm,server){
    const steps=Math.max(2,Math.ceil(arm.length()/.14));
    for(let j=1;j<=steps;j++){
      const t=j/steps,y=origin.y+arm.y*t,l=Math.round(-y/DROP);
      // The rendered slab spans deck Y-.32 through deck Y, with extra
      // clearance for the camera's near plane at either face.
      if(l<0||l>=LAYERS||y+l*DROP<-.48||y+l*DROP>.16)continue;
      const x=origin.x+arm.x*t,z=origin.z+arm.z*t;
      if(Math.abs(x)>=HALF||Math.abs(z)>=HALF)continue;
      const i=l*AREA+Math.floor((z+HALF)/CELL)*SIZE+Math.floor((x+HALF)/CELL);
      if((activeBreaks.get(i)?.at??Infinity)>server)return Math.max(0,(j-1)/steps-.025);
    }
    return 1;
  }
  function render(yaw=0,pitch=.27,dt=.016,input){
    if(disposed||!latest)return;
    const now=performance.now();adapt(now);
    if(!updateViewport())return;
    dt=clamp(dt,0,.05);
    const server=serverClock+clamp(now-arrived,0,500);
    const control=input&&{...input,yaw};
    for(const a of avatars.values())interpolate(a,server,dt,control);
    const target=actorFor(latest);
    if(target){
      labelPoint.copy(target.point);labelPoint.y+=1.05;
      if(!aimReady||previousTarget!==target||aim.distanceToSquared(labelPoint)>100){aim.copy(labelPoint);aimReady=true;}
      else {
        aim.lerp(labelPoint,smooth(17,dt));
        // Keep the look point on the visible side of a slab during a fast
        // drop. Horizontal damping still suppresses network jitter.
        aim.y=clamp(aim.y,labelPoint.y-.24,labelPoint.y+.24);
      }
      previousTarget=target;
    }
    const orbit=clamp(pitch,-.74,1.32), depth=camera.aspect<.85?5.05:5.55;
    boom.set(Math.sin(yaw)*Math.cos(orbit),Math.sin(orbit),Math.cos(yaw)*Math.cos(orbit)).multiplyScalar(depth);
    // Do not let a low-angle camera get trapped against the target deck,
    // which would create an extreme closeup of the runner's torso.
    if(target?.latest.grounded){
      const floorY=target.latest.y, ceilingY=floorY+DROP;
      boom.y=Math.max(boom.y,floorY+.23-aim.y);
      if(target.latest.layer>0)boom.y=Math.min(boom.y,ceilingY-.53-aim.y);
    }
    focus.copy(aim);
    const clear=clearFraction(focus,boom,server);
    if(clear<1&&clear*boom.length()<3.35){
      // A vertical orbit can hit the underside immediately after a player
      // slips through a broken tile. Keep a proper third-person distance
      // and the requested yaw by temporarily orbiting in their open deck
      // band, instead of pushing the lens into their shoulders.
      const l=Math.round(-focus.y/DROP), deckY=-l*DROP;
      if(l>=0&&l<LAYERS&&focus.y>=deckY-.67&&focus.y<=deckY+.36){
        const realY=target?target.point.y+1.05:focus.y;
        focus.y=realY<deckY-.14?deckY-.72:deckY+.4;
      }
      const lower=Math.ceil(-focus.y/DROP), upper=lower-1;
      const minY=lower<LAYERS&&lower>=0?-lower*DROP+.23:-Infinity;
      const maxY=upper>=0&&upper<LAYERS?-upper*DROP-.55:Infinity;
      const y=clamp(focus.y+boom.y*.38,minY,maxY);
      boom.set(Math.sin(yaw)*depth*.84,y-focus.y,Math.cos(yaw)*depth*.84);
      // If a close seam blocked the tilted fallback, horizontal is clear
      // within a deck band. No tile (solid or cracked) is hidden.
      if(clearFraction(focus,boom,server)<1)boom.y=0;
    }else if(clear<1){
      boom.multiplyScalar(clear);
    }
    camera.position.copy(focus).add(boom);camera.lookAt(focus);sky.position.copy(camera.position);
    if(sun.castShadow){sun.target.position.copy(aim);sun.position.copy(aim).add(labelPoint.set(8,22,-14));}
    if(compact){
      camera.updateMatrixWorld();
      viewFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    }
    for(const a of avatars.values()){
      if(!a.body.visible)continue;
      if(compact){
        bodyBounds.center.copy(a.point);bodyBounds.center.y+=.98;
        if(a!==target&&!viewFrustum.intersectsSphere(bodyBounds)){
          a.body.visible=a.shadow.visible=false;
          continue;
        }
      }
      pose(a,a.poseKey,dt,a.poseSpeed);
    }
    const counts=Array(LAYERS).fill(0);
    for(const i of pendingBreaks){
      const b=activeBreaks.get(i),p=cells[i];
      if(!b.dead&&b.at<=server){b.dead=true;pendingBreaks.delete(i);setTile(i,false);if(b.at>=server-320)fracture(i,server);}
      if(!b.dead){
        const c=cracks[p.layer];
        c.setMatrixAt(counts[p.layer]++,matrix.makeRotationY((i*7%4)*Math.PI/2).setPosition(p.x,p.y+.012,p.z));
      }
    }
    for(let l=0;l<LAYERS;l++){
      const c=cracks[l];if(c.count||counts[l])c.instanceMatrix.needsUpdate=true;c.count=counts[l];
    }
    let n=0;
    for(let j=debris.length-1;j>=0;j--){
      const effect=debris[j], t=(server-effect.now)*.001;
      if(t>.7){debris.splice(j,1);continue;}
      if(t<0)continue;
      const p=effect.p;
      for(let k=0;k<(compact?5:8)&&n<particleBudget;k++){
        const root=effect.i*11+k, d=rand(root*2)*Math.PI*2, radius=.18+rand(root*3)*.6;
        const s=.075+rand(root*4)*.25;
        shard.position.set(p.x+Math.sin(d)*(radius+t*.9),p.y+.03+t*(.7+rand(root)*.6)-8*t*t,p.z+Math.cos(d)*(radius+t*.95));
        shard.rotation.set(t*(3+k),k,t*(6-k));shard.scale.set(s*(1-t*.67),s*.55,s);
        shard.updateMatrix();fragments.setMatrixAt(n,shard.matrix);
        fragments.setColorAt(n++,tone.set(TOPS[p.layer]).multiplyScalar(.65+rand(k)*.6));
      }
    }
    if(n||fragments.count){fragments.instanceMatrix.needsUpdate=true;if(fragments.instanceColor)fragments.instanceColor.needsUpdate=true;}
    fragments.count=n;
    renderer.render(world,camera);
    camera.getWorldDirection(labelPoint);
    for(const a of avatars.values()){
      if(!a.body.visible||!a.model||(target&&a!==target&&Math.abs(a.point.y-target.point.y)>3.6)){a.label.hidden=true;continue;}
      const v=projected.copy(a.point);v.y+=2.05;
      const front=delta.copy(v).sub(camera.position).dot(labelPoint)>0;
      v.project(camera);
      const visible=front&&v.z<1&&Math.abs(v.x)<.97&&Math.abs(v.y)<.97;
      a.label.hidden=!visible;
      if(visible){
        const px=Math.round((v.x+1)*viewport[0]*.5),py=Math.round((1-v.y)*viewport[1]*.5);
        if(a.labelX!==px||a.labelY!==py){
          a.labelX=px;a.labelY=py;
          a.label.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-100%)';
        }
      }
    }
  }

  function dispose(){
    if(disposed)return;disposed=true;loaderAbort.abort();observer?.disconnect();
    if(audio&&audio.state!=='closed')audio.close().catch(()=>{});
    for(const a of avatars.values())removeAvatar(a);
    for(const a of confirmedAssets)freeAsset(a);
    confirmedAssets.clear();avatars.clear();liteMats.clear();world.clear();
    sun.shadow.dispose();
    for(const o of disposables)o.dispose();
    renderer.domElement.removeEventListener('webglcontextlost',lostContext);
    renderer.domElement.removeEventListener('webglcontextrestored',restoredContext);
    renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();labelHost.remove();
  }
  return {update,render,setSpectator,unlock,dispose,canvas:renderer.domElement};
}

