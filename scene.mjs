import {bossChoreography} from './citadel-motion.mjs?v=40';
import { hasPrecisionDeck } from './precision-render.mjs?v=26';
// View-only adapter. All collisions, warnings and pursuit distance live in sim.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {createEnvironment} from './environment.mjs?v=citadel37';
import {roadHeight} from './grade.mjs';
import {skinById} from './skins.mjs';
import {createVictoryCG} from './victory-cg.mjs?v=22';

const PI=Math.PI, sin=Math.sin, cos=Math.cos;
const sat=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=sat(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const wrap=a=>Math.atan2(sin(a),cos(a));
const fade=(dt,f)=>1-Math.exp(-f*dt);
const vec=()=>new THREE.Vector3();
const place=(out,p,dx,y,dz)=>out.set(p.x+dx*cos(p.yaw)+dz*sin(p.yaw), p.y+y, p.z-dx*sin(p.yaw)+dz*cos(p.yaw));
const names=['rehan','jayden'];
const loops=new Set(['Idle','Run','Charge']);
const clips=['Idle','Run','Jump','Slide','Turn','Stumble','Fall','Capture','Slam','Roar','Charge','Shield'];

function release(root,closeImages=false){
  const parts=new Set(),images=new Set();
  root.traverse(o=>{
    if(o.geometry)parts.add(o.geometry);
    if(o.skeleton)parts.add(o.skeleton);
    if(o.material)for(const m of [].concat(o.material)){
      parts.add(m);for(const k in m)if(m[k]?.isTexture)parts.add(m[k]);
    }
  });
  for(const x of parts){
    if(closeImages&&x.isTexture&&typeof x.image?.close==='function')images.add(x.image);
    x.dispose();
  }
  for(const img of images)img.close();
  root.removeFromParent();
}

function radial(stops){
  const cv=document.createElement('canvas');cv.width=cv.height=128;
  const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of stops)g.addColorStop(r,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  const tex=new THREE.CanvasTexture(cv);return tex;
}

// A single moving orthographic key is shared by the ruins, foliage and actors.
// Its frustum tracks the *centre line*, not the runner's lane changes.
function daylight(rig,quality){
  if(!rig)return;
  const {sun,hemi,rimlight,sky,fog}=rig;
  const c=sun.shadow.camera;
  if(quality==='high'){
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(c,{left:-17,right:17,top:22,bottom:-22,near:.4,far:84});
    c.updateProjectionMatrix();sun.shadow.normalBias=.026;sun.shadow.bias=-.00014;
    sun.shadow.radius=2.25;
  }
  fog.near=quality==='low'?5.5:8;
  basin(rig);
  rig.horizon=quality==='high'?95:quality==='medium'?78:64;
  rig.proceduralClouds=quality!=='low';
  sky.material.uniforms.uCloud={value:rig.proceduralClouds?1:0};
  // World-locked sky. A blue zenith and soft angular cloud banks instead of
  // a mobile light halo or a texture that turns with the camera.
  sky.material.fragmentShader=`
    varying vec3 vRay;
    uniform vec3 uLow,uHigh,uWarm;uniform float uCloud;
    float hash2(vec2 p){ vec3 q=fract(p.xyx*.1031);
      q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z); }
    float n2(vec2 p){
      vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),
                 mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.)),f.x),f.y);
    }
    void main(){
      vec3 d=normalize(vRay);
      float up=max(0.,d.y),v=max(dot(d,normalize(vec3(-19.,26.,13.))),0.);
      vec3 col=mix(uLow,uHigh,pow(min(1.,up*1.75),.67));
      if(d.y>.013&&uCloud>.01){
        vec2 p=d.xz*vec2(1.5,2.25)/(up+.09);
        float clouds=n2(p)*.53+n2(2.15*p)*.29+n2(4.57*p)*.13+n2(p*9.77)*.05;
        col=mix(col,vec3(1.14,1.16,1.08),.62*uCloud*smoothstep(.45,.71,clouds)*smoothstep(.025,.20,up));
      }
      col+=uCloud*uWarm*(.26*pow(v,5.)+.74*pow(v,70.)+3.*smoothstep(.9992,.9996,v));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
}
// A drowned observatory under a brass sky. Reuse the existing basin's
// draw and fog, but evaluate the ripples in world space so that the surface
// doesn't slide with its camera-centred geometry. No textures or render targets.
function basin(rig){
  if(!rig.water?.material?.isMeshBasicMaterial)return;
  const waves=rig.waves={value:new THREE.Vector3()};
  rig.water.material.onBeforeCompile=shader=>{
    shader.uniforms.uWaves=waves;
    shader.vertexShader='varying vec2 vLake;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vLake=(modelMatrix*vec4(transformed,1.)).xz;`);
    shader.fragmentShader='varying vec2 vLake;uniform vec3 uWaves;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `if(uWaves.x+uWaves.y>.001){
         float t=uWaves.z;
         vec2 p=vLake*vec2(1.81,3.72);
         float a=sin(.52*p.x+.83*p.y+.86*t)+.61*sin(.7*p.x-.23*p.y-.57*t);
         float b=sin(.83*p.x+2.05*p.y+.27*t+1.5*a);
         float v=.5+.24*a+.11*b;
         float glint=smoothstep(.85,.995,v)*(1.-smoothstep(20.,53.,length(cameraPosition.xz-vLake)));
         vec3 jade=mix(vec3(.009,.024,.027),vec3(.038,.090,.101),v)+glint*vec3(.06,.12,.13);
         vec3 silver=mix(vec3(.033,.074,.104),vec3(.165,.28,.33),v)+glint*vec3(.49,.40,.25);
         outgoingLight=mix(outgoingLight,jade,uWaves.y);
         outgoingLight=mix(outgoingLight,silver,uWaves.x);
       }
       #include <opaque_fragment>`);
  };
}
// Sources are scene-linear colours via Three.Color; interpolate the atmosphere
// over the 48 m transition strips so Infinite never hard-cuts at a turn.
const weather=[
  null,
  // haze / sky / aureole / direct / dome / reflected / rim ; key, dome, rim, reach, cloud
  [0xb7cbc6,0x367da1,0xffda9a,0xffe1b3,0xcce7f5,0xccad86,0xe3f6ff,3.42,1.52,.44,1,1],
  [0xabc7ae,0x407e8a,0xffecab,0xffefba,0xd2f0df,0xbaab75,0xebffce,3.52,1.62,.51,.84,.89],
  [0xbbc6c9,0x49677e,0xffe9cd,0xffe3b9,0xdbe8ff,0xb6a596,0xd1e2ff,3.08,1.79,.56,.96,.92],
  [0x314151,0x111c29,0x253b4e,0xbdddf3,0xb9cfe2,0xeca173,0xffbc72,1.90,1.54,.73,.74,0],
  [0xae5541,0x451f26,0xff8750,0xffc69e,0xd8c5c7,0xff7634,0xff9259,2.72,1.45,1.06,.78,.26],
  [0x8098a5,0x2b425d,0xffd09b,0xffe5bd,0xd2ebf2,0xb5a799,0xd7f4ff,3.23,1.73,.68,1,.84],
  [0xabb8ad,0x4b8290,0xffda99,0xffe0ae,0xbddfe7,0xc6a18b,0xd7faff,3.45,1.63,0.53,1,0.85],
  [0x8bae8e,0x50979a,0xfff2b8,0xffe6a3,0xbfecca,0x7b9e6a,0xeeffdc,3.23,1.82,0.56,0.86,0.62],
  [0xb7ccdc,0x6599c0,0xffecce,0xf5e9d8,0xd9ebff,0xa6b5c2,0xe0f6ff,3.11,1.78,0.71,0.79,0.95],
  [0x554b42,0x201e28,0xc4743f,0xffb882,0xc3cbd0,0xd68652,0xfab773,2.05,1.42,0.72,0.78,0.1],
  [0x8da6ae,0x345f78,0xffd8a4,0xffebb9,0xc0dcf1,0x819e9e,0xd8f4ff,2.9,1.79,0.66,0.92,1],
  [0xc79470,0x587e94,0xffdfa9,0xffd1a0,0xffe5c3,0xc57b5b,0xffe7b8,3.22,1.62,0.55,0.94,0.72],
  [0x51496a,0x151c44,0xff9bda,0xbbaefe,0xadcaff,0xbf599d,0x95ffff,2.55,1.48,0.85,1,0.12],
  [0x3c3965,0x211a39,0x8c9dee,0xc4d6ff,0xc3d2ff,0x6572be,0x87f9ff,2.18,1.48,0.96,0.81,0],
  [0xc6d7e1,0x6698bc,0xffedb2,0xffefc5,0xe6f5ff,0xc9bea7,0xffffff,3.4,1.62,0.57,1,1],
  [0x58213b,0x23102e,0xff844e,0xff947e,0xbba5d0,0xbd4639,0xff9c88,2.68,1.46,.82,1.02,.35]
].map(row=>row&&row.map((v,i)=>i<7?new THREE.Color(v):v));
function relight(rig,track,s,y,time){
  if(!rig)return;
  const {sun,sky,fog,hemi,rimlight}=rig,at=track.sample(s.distance+6);
  const grid=1/64;
  const x=grid*Math.round(at.x/grid),z=grid*Math.round(at.z/grid);
  sun.target.position.set(x,y,z);sun.position.set(x-19,y+26,z+13);
  const d=s.distance, a=weather[track.themeAt(d-24)], b=weather[track.themeAt(d+24)];
  const t=a===b?0:smooth((d-384*Math.round(d/384)+24)/48);
  const U=sky.material.uniforms;
  fog.color.copy(a[0]).lerp(b[0],t);U.uLow.value.copy(fog.color);
  U.uHigh.value.copy(a[1]).lerp(b[1],t);
  U.uWarm.value.copy(a[2]).lerp(b[2],t);
  sun.color.copy(a[3]).lerp(b[3],t);
  hemi.color.copy(a[4]).lerp(b[4],t);hemi.groundColor.copy(a[5]).lerp(b[5],t);
  rimlight.color.copy(a[6]).lerp(b[6],t);
  sun.intensity=mix(a[7],b[7],t);
  hemi.intensity=mix(a[8],b[8],t);
  rimlight.intensity=mix(a[9],b[9],t);
  fog.far=rig.horizon*mix(a[10],b[10],t);
  U.uCloud.value=rig.proceduralClouds?mix(a[11],b[11],t):0;
  if(rig.waves)rig.waves.value.set(mix(+(a===weather[6]),+(b===weather[6]),t),
    mix(+(a===weather[4]),+(b===weather[4]),t),time);
}
// The route stores horizontal arclength. All visual contact points use exactly
// the same graded surfaces as the paving, without changing collision timings.
function onGrade(track,d,u=0){
  const p=track.sample(d,u);
  p.y+=roadHeight(track,d);
  return p;
}
function alignShadow(mesh,track,d,yaw){
  const slope=(roadHeight(track,d+.58)-roadHeight(track,d-.58))/1.16;
  mesh.rotation.set(-PI/2+Math.atan(slope),yaw,0,'YXZ');
}

// A soft near-lens cutaway, not a teleport: Jayden keeps his own transform,
// animation clock and cast shadow when crossing the camera behind the runner.
// Coverage dithering keeps the skinned materials opaque and depth-correct.
function sightline(model){
  const weight={value:1};
  const changed=new Set(),meshes=new Set(),cold=new Set();
  model.traverse(o=>{
    if(!o.isMesh)return;
    meshes.add(o);cold.add(o);
    const after=o.onAfterRender;
    o.onAfterRender=function(...args){
      after.apply(this,args);
      cold.delete(o);
    };
    for(const m of [].concat(o.material)){
      if(changed.has(m))continue;changed.add(m);
      m.onBeforeCompile=shader=>{
        shader.uniforms.uPursuit=weight;
        shader.fragmentShader='uniform float uPursuit;\n'+shader.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>
           if(uPursuit<.9999) {
             float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
             if(noise>=uPursuit)discard;
           }`);
      };
    }
  });
  weight.warmed=()=>cold.size===0;
  weight.cold=()=>{for(const mesh of meshes)cold.add(mesh)};
  return weight;
}

// Use bind-pose coordinates so the fabric mask follows the mesh in every clip.
function jacket(model){
  const dye={value:new THREE.Color()},enabled={value:0};
  model.traverse(o=>{
    if(!o.isSkinnedMesh)return;
    // The base atlas is shared by skin, hair and cloth. A brown pixel does not
    // mean it is jacket fabric: protect hand and head skin in every pose.
    if(!o.geometry.hasAttribute('noJacketDye')){
      const joints=o.geometry.getAttribute('skinIndex'),weights=o.geometry.getAttribute('skinWeight');
      const protect=o.skeleton.bones.map(b=>/^(Hand[._ -]?[LR]|Head|Neck)$/i.test(b.name));
      const guard=new Uint8Array(joints.count);
      for(let i=0;i<guard.length;i++){
        const w=(protect[joints.getX(i)]?weights.getX(i):0)+(protect[joints.getY(i)]?weights.getY(i):0)+
                (protect[joints.getZ(i)]?weights.getZ(i):0)+(protect[joints.getW(i)]?weights.getW(i):0);
        guard[i]=Math.min(255,Math.round(w*255));
      }
      o.geometry.setAttribute('noJacketDye',new THREE.BufferAttribute(guard,1,true));
    }
    o.material.onBeforeCompile=shader=>{
      shader.uniforms.jacketColor=dye;shader.uniforms.jacketOn=enabled;
      shader.vertexShader='varying vec3 restPoint; varying float vNoJacketDye; attribute float noJacketDye;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position; vNoJacketDye=noJacketDye;');
      shader.fragmentShader='varying vec3 restPoint; varying float vNoJacketDye; uniform vec3 jacketColor; uniform float jacketOn;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',`#include <map_fragment>
        if(jacketOn>.5){
          vec3 c=diffuseColor.rgb;
          float cloth=smoothstep(.76,.84,restPoint.y)*(1.-smoothstep(1.405,1.49,restPoint.y));
          float brown=smoothstep(.03,.24,(c.r-c.b)/max(.01,c.r));
          float cuff=1.-smoothstep(.28,.36,abs(restPoint.x))*(1.-smoothstep(.84,.94,restPoint.y));
          float neck=(1.-smoothstep(.065,.118,abs(restPoint.x)))*smoothstep(1.29,1.36,restPoint.y);
          float leather=cloth*(1.-neck)*brown*cuff*(1.-smoothstep(.31,.52,c.r))*(1.-smoothstep(.20,.50,vNoJacketDye));
          diffuseColor.rgb=mix(c,jacketColor*dot(c,vec3(.9,1.1,.5)),leather);
        }`);
    };
  });
  return skin=>{
    enabled.value=skin?.tint?1:0;
    if(skin?.tint)dye.value.set(skin.tint);
  };
}

class Cast {
  constructor(name,gltf,world){
    this.name=name;
    this.root=new THREE.Group();this.root.name=name+'-stage';
    this.model=gltf.scene;this.root.add(this.model);
    this.mixer=new THREE.AnimationMixer(this.model);
    this.actions={};this.active=null;this.current='';
    let skins=0;
    this.model.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=true;o.receiveShadow=true;
      if(o.isSkinnedMesh){skins++;o.frustumCulled=false;}
    });
    for(const clip of gltf.animations){
      const key=clips.find(n=>n.toLowerCase()===clip.name.toLowerCase())||
        clips.find(n=>new RegExp('(?:^|[^a-z])'+n+'(?:[^a-z]|$)','i').test(clip.name));
      if(key)this.actions[key]=this.mixer.clipAction(clip);
    }
    if(!skins||!this.actions.Run||!this.actions.Idle){
      throw new Error(name+' GLB requires a skinned mesh and Idle/Run clips. Found '+skins+' skins; '+gltf.animations.map(c=>c.name).join(', '));
    }
    if(name==='jayden'){
      this.coverage=sightline(this.model);
      this.duelChest=this.model.getObjectByName('Chest');
      this.duelTwist=0;
    }
    if(name==='rehan')this.applySkin=jacket(this.model);
    this.skins=skins;world.add(this.root);
  }
  pose(request,dt,seconds=0,rate=1){
    if(this.duelTwist&&this.duelChest){
      this.duelChest.rotateY(-this.duelTwist);this.duelTwist=0;
    }
    const key=this.actions[request]?request:(request==='Capture'?'Idle':'Run');
    const next=this.actions[key];
    if(this.active!==next){
      const prior=this.active, t=key==='Jump'||key==='Slide'?.065:.11;
      next.reset();next.enabled=true;next.setEffectiveWeight(1);
      const repeat=loops.has(key);
      next.setLoop(repeat?THREE.LoopRepeat:THREE.LoopOnce,repeat?Infinity:1);
      next.clampWhenFinished=!repeat;
      if(prior){prior.fadeOut(t);next.fadeIn(t)}
      next.play();
      this.active=next;this.current=key;
    }
    next.timeScale=seconds?next.getClip().duration/seconds:rate;
    this.mixer.update(dt);
  }
  poseDuel(p,dt){
    const key=this.actions[p.clip]?p.clip:'Idle';
    this.pose(key,dt,0,p.sample===null?1.17:0);
    if(p.sample!==null){
      this.active.time=p.sample*this.active.getClip().duration;
      this.mixer.update(0);
    }
    if(this.duelChest&&p.twist){
      this.duelChest.rotateY(p.twist);
      this.duelTwist=p.twist;
    }
  }
  reset(){
    if(this.duelTwist&&this.duelChest)this.duelChest.rotateY(-this.duelTwist);
    this.duelTwist=0;
    this.mixer.stopAllAction();this.current='';this.active=null;this.offscreenTime=0;
  }
  dispose(closeImages=false){
    this.reset();this.mixer.uncacheRoot(this.model);release(this.root,closeImages);
  }
}

function decal(map,color,opacity){
  const mat=new THREE.MeshBasicMaterial({color,map,opacity,depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);mesh.rotation.x=-PI/2;return mesh;
}

class Trail {
  constructor(world){
    this.root=new THREE.Group();world.add(this.root);
    const soft=radial([[0,.95],[.43,.65],[.78,.16],[1,0]]);
    this.shadows=[decal(soft,0x160b16,.57),decal(soft,0x160b16,.65)];
    this.aura=decal(radial([[0,.05],[.7,.27],[.8,1],[.92,.14],[1,0]]),0x58ebff,.95);
    this.bossAura=this.aura.clone();this.bossAura.material=this.aura.material.clone();
    this.root.add(...this.shadows,this.aura,this.bossAura);
    this.bubble=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),
      new THREE.ShaderMaterial({
        uniforms:{tint:{value:new THREE.Color(0x9ee2cc)},t:{value:0},power:{value:.65}},
        vertexShader:'varying vec3 N; varying vec3 V;void main(){vec4 p=modelViewMatrix*vec4(position,1.);N=normalize(normalMatrix*normal);V=-p.xyz;gl_Position=projectionMatrix*p;}',
        fragmentShader:'uniform vec3 tint;uniform float t;uniform float power;varying vec3 N;varying vec3 V;void main(){float a=pow(1.-abs(dot(normalize(N),normalize(V))),4.8);gl_FragColor=vec4(tint,power*(.005+a*(.56+.08*sin(t*7.))));}',
        transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
      }));
    this.root.add(this.bubble);
    this.bossBubble=this.bubble.clone();
    this.bossBubble.material=this.bubble.material.clone();this.bossBubble.material.uniforms.tint.value.set(0xff7538);
    this.root.add(this.bossBubble);
    const g=new THREE.BufferGeometry();this.buf=new Float32Array(72*3);
    g.setAttribute('position',new THREE.BufferAttribute(this.buf,3).setUsage(THREE.DynamicDrawUsage));
    this.dust=new THREE.Points(g,new THREE.PointsMaterial({size:.22,map:soft,transparent:true,opacity:.5,depthWrite:false,color:0xe8c694}));
    this.dust.frustumCulled=false;
    this.root.add(this.dust);
  }
  frame(s,a,b,landA,landB,menu,hero,lift,quality,t){
    const running=!menu&&s.status==='running';
    const [m,n]=this.shadows;
    m.position.set(a.x,landA+.035,a.z);n.position.set(b.x,landB+.035,b.z);
    m.scale.set(1.2+.2*lift,1.36+.2*lift,1);n.scale.set(1.86,1.9,1);
    m.material.opacity=.58-.2*Math.min(1.5,lift);
    this.aura.visible=running&&!!(s.boost||s.shield||s.glint||s.magnet);
    this.aura.position.copy(m.position);this.aura.position.y+=.03;
    this.aura.material.color.set(s.glint?0xffffff:s.shield?0x4df5fc:s.boost?0xf2ca49:0xf080ff);
    this.aura.scale.setScalar(1.5+.08*sin(t*8));this.aura.material.opacity=.55;
    this.bossAura.visible=running&&!!(s.charge||s.armor||s.final||s.warning?.type==='charge');
    this.bossAura.position.copy(n.position);this.bossAura.position.y+=.04;
    this.bossAura.scale.setScalar(2.2+.22*sin(t*9));
    this.bossAura.material.color.set(s.armor?0xffb459:0xff3933);
    this.bubble.visible=running&&!!s.shield;
    this.bubble.position.copy(a);this.bubble.position.y+=s.slide?.45:.92;
    this.bubble.scale.set(.82,s.slide?.59:1.1,1.08);
    this.bubble.material.uniforms.t.value=t;
    this.bubble.material.uniforms.power.value=.135+.72*smooth((s.shield-7.42)/.46);
    if(s.shield&&!s.glint)this.aura.material.opacity=.13+.35*smooth((s.shield-7.42)/.46);
    this.bossBubble.visible=running&&!!s.armor;
    this.bossBubble.position.copy(b);this.bossBubble.position.y+=1.08;
    this.bossBubble.scale.set(1.14,1.43,1.12);this.bossBubble.material.uniforms.t.value=t;
    this.dust.visible=running&&quality!=='low';
    if(!this.dust.visible)return;
    const count=quality==='high'?72:36;
    const dx=sin(hero.yaw),dz=cos(hero.yaw),bs=s.boost?1.65:1,fallen=s.slide>0;
    const catchStep=sin(PI*sat(((s.nearMissUntil||0)-s.time)/.22));
    this.dust.material.size=.135+.08*catchStep;
    this.dust.material.opacity=.34+.26*catchStep;
    this.dust.material.color.set(s.boost?0xffda69:s.theme===5?0xff8f49:0xd7bd98);
    for(let i=0;i<count;i++){
      const v=(t*2.72+i*.61803399)%1;
      const x=(.15+(.13+.46*v+.55*catchStep)*Math.abs(sin(i*86.3)))*(i%2?1:-1);
      const z=v*(s.speed*.29)*bs+sin(i)*.15;
      this.buf[3*i]=a.x+dx*z+dz*x;
      this.buf[3*i+1]=landA+(lift>.35?-2:.05+v*(1-v)*(.21+Math.abs(sin(i*47)))*(fallen?2.8:1));
      this.buf[3*i+2]=a.z+dz*z-dx*x;
    }
    this.dust.geometry.setDrawRange(0,count);
    this.dust.geometry.attributes.position.needsUpdate=true;
  }
  dispose(){release(this.root)}
}

export async function createView(canvas,quality='high'){
  // Antialias and texture tier are fixed for this context. Quality changes still
  // apply resolution/lighting instantly; reopening with the saved preset swaps assets.
  const liteAssets=quality==='low';
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!liteAssets,powerPreference:'high-performance',alpha:false,stencil:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  const world=new THREE.Scene(),cam=new THREE.PerspectiveCamera(54,1,.075,265);
  world.background=new THREE.Color(0x213134);
  const fill=new THREE.PointLight(0xffede2,6.2,10,1.8);world.add(fill);
  const trail=new Trail(world);
  // Boss-only budget: static geometries and one capped spark batch, reused each frame.
  const duelFX=new THREE.Group();duelFX.visible=false;world.add(duelFX);
  const bolt=new THREE.Mesh(new THREE.CylinderGeometry(.025,.13,1,8,1,true),new
    THREE.MeshBasicMaterial({color:0x85fce3,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  const boltDir=vec(),up=new THREE.Vector3(0,1,0),boltA=vec(),boltB=vec();
  duelFX.add(bolt);
  const fxMesh=(geometry,color,opacity)=>{
    const m=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
      color,opacity,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2
    }));
    m.rotation.x=-PI/2;duelFX.add(m);return m;
  };
  const telegraph=fxMesh(new THREE.RingGeometry(.91,1,48),0xffb05a,.8),
    impactWave=fxMesh(new THREE.RingGeometry(.80,1,48),0xff7c45,.72),
    outerWave=fxMesh(new THREE.RingGeometry(.955,1,48),0xffd683,.62),
    chargeLane=fxMesh(new THREE.PlaneGeometry(1.82,10.6),0xff5a36,.44),
    sweepLine=fxMesh(new THREE.PlaneGeometry(6.45,.98),0xffaa64,.54),
    sealBase=fxMesh(new THREE.CircleGeometry(.72,32),0x16b9a8,.50),
    sealRing=fxMesh(new THREE.RingGeometry(.71,.84,40),0x88fff0,.94),
    sealGlyph=fxMesh(new THREE.RingGeometry(.30,.49,4),0xd3fff0,.96),
    phaseHalo=fxMesh(new THREE.RingGeometry(.92,1,52),0xf13a71,.7);
  const sparkGeo=new THREE.BufferGeometry(),sparkData=new Float32Array(42*3);
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkData,3).setUsage(THREE.DynamicDrawUsage));
  const sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({color:0xff9261,size:.105,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  sparks.frustumCulled=false;duelFX.add(sparks);
  function renderDuelFX(s,c){
    const d=s.bout,f=1-sat(d.left/d.duration),wind=d.state==='windup',wave=d.impact>0;
    const seal=d.state==='seal',release=d.seal!==null&&d.flash>0&&(d.state==='burst'||d.state==='victory');
    const flare=d.state==='rally'||d.state==='arrival', warm=d.phase===3?0xff497a:0xff8652;
    duelFX.visible=true;
    telegraph.visible=wind&&(d.kind==='slam');
    if(telegraph.visible){
      const radius=.7+4.6*f*f;
      place(telegraph.position,c,0,.054,-4.5);telegraph.scale.set(radius,radius,1);
      telegraph.material.color.set(warm);telegraph.material.opacity=.60+.32*f;
    }
    chargeLane.visible=wind&&d.kind==='charge';
    if(chargeLane.visible){
      place(chargeLane.position,c,2*d.target,.051,-3.55);
      chargeLane.rotation.set(-PI/2,0,c.yaw,'YXZ');chargeLane.material.opacity=.18+.43*f;
    }
    sweepLine.visible=wind&&d.kind==='sweep';
    if(sweepLine.visible){
      place(sweepLine.position,c,0,.065,mix(-6.2,.17,f*f));
      sweepLine.rotation.set(-PI/2,0,c.yaw,'YXZ');sweepLine.material.opacity=.40+.42*f;
    }
    sealBase.visible=sealRing.visible=sealGlyph.visible=seal;
    if(seal){
      place(sealBase.position,c,2*d.seal,.057,0);
      place(sealRing.position,c,2*d.seal,.064,0);
      place(sealGlyph.position,c,2*d.seal,.070,0);
      sealGlyph.rotation.z=c.yaw+(motion?time*1.15:0);
      sealRing.material.opacity=motion?.82+.16*sin(time*7):.93;
    }
    bolt.visible=release;
    if(release){
      place(boltA,c,2*d.seal,.11,0);boltB.copy(b);boltB.y+=bossScale(d)*1.05;
      boltDir.subVectors(boltB,boltA);const length=boltDir.length();
      bolt.position.copy(boltA).lerp(boltB,.5);bolt.quaternion.setFromUnitVectors(up,boltDir.normalize());
      bolt.scale.set(1+d.flash,length,1+d.flash);bolt.material.opacity=sat(d.flash*2.6);
    }
    const shock=wave&&d.impactKind==='slam';
    impactWave.visible=outerWave.visible=shock||release;
    if(shock||release){
      const t=1-(release?d.flash/.51:d.impact/.60);
      const radius=.65+t*(release?3.7:8.6);
      for(const [m,k] of [[impactWave,1],[outerWave,1.22]]){
        place(m.position,c,release?2*d.seal:0,.067+k*.02,release?0:-4.7);
        m.scale.set(radius*k,radius*k,1);m.material.opacity=(1-t)*.8;
        m.material.color.set(release?0x81fce9:warm);
      }
    }
    phaseHalo.visible=flare;
    if(flare){
      const size=1.9+4.3*f;phaseHalo.position.set(b.x,c.y+.065,b.z);
      phaseHalo.scale.set(size,size,1);phaseHalo.material.color.set(warm);phaseHalo.material.opacity=.70*(1-f);
    }
    sparks.visible=motion&&(wave||release||flare);
    if(sparks.visible){
      const count=quality==='low'?12:quality==='medium'?24:42;
      const t=release?1-d.flash/.51:wave?1-d.impact/.56:f;
      if(release)place(boltA,c,2*d.seal,.06,0);
      else if(wave)place(boltA,c,d.impactKind==='charge'?2*d.impactLane:0,.06,d.impactKind==='slam'?-4.7:.09);
      else boltA.set(b.x,c.y+.06,b.z);
      for(let j=0;j<count;j++){
        const a=j*2.3999632,r=(.45+5.4*t)*(.56+(j%7)*.091);
        sparkData[3*j]=boltA.x+r*cos(a);
        sparkData[3*j+1]=boltA.y+.11+sin(PI*t)*(.6+(j%6)*.19);
        sparkData[3*j+2]=boltA.z+r*sin(a);
      }
      sparkGeo.setDrawRange(0,count);sparkGeo.attributes.position.needsUpdate=true;
      sparks.material.opacity=.85*(1-t);sparks.material.color.set(release?0x9bffed:warm);
    }
  }
  function bossScale(d){
    const curr=[2.75,3.45,4.75][d.phase-1];
    return d.state==='rally'?mix([2.75,2.75,3.45][d.phase-1],curr,smooth(1-d.left/d.duration)):curr;
  }
  let env=null,envSlot=null,track=null,motion=true,mode='',time=0,aspect=1,w=0,h=0;
  let prepareEpoch=0,victoryCG=null;
  let heading=0,focusX=0,life=true,open=false,tension=0,roll=0,ripple=0;
  let frozenState=null,lastDpr=0;
  const cameraPos=vec(),focus=vec(),a=vec(),b=vec(),origin=vec();
  const cutFrom=vec(),aimFrom=vec();
  let fovFrom=54;
  const actors={},load=new GLTFLoader();
  let crouch=null,poseTimer=0,poseAbort=null,poseEpoch=0,busyPose=false,homeVisible=false;
  const missing=()=>names.filter(n=>!actors[n]);
  const poseUrl=new URL('./assets/characters/jayden-menu.glb',import.meta.url);
  const castUrl=(model,version)=>new URL('./assets/characters/'+(liteAssets?'lite/':'')+model+'.glb'+(liteAssets?'?v=lite28':version?'?v='+version:''),import.meta.url);
  function leaveHome(unload=false){
    homeVisible=false;poseEpoch++;
    clearTimeout(poseTimer);poseTimer=0;
    poseAbort?.abort();poseAbort=null;busyPose=false;
    if(unload&&crouch){release(crouch,true);crouch=null}
  }
  function maybeLoadMenuPose(){
    if(quality==='low'||crouch||poseTimer||busyPose||document.hidden)return;
    const token=poseEpoch;
    const current=()=>life&&token===poseEpoch&&homeVisible&&envSlot?.menu;
    poseTimer=setTimeout(async()=>{
      poseTimer=0;if(!current()||document.hidden)return;
      busyPose=true;
      const abort=poseAbort=new AbortController();
      try{
        const res=await fetch(poseUrl,{signal:abort.signal});
        if(!res.ok)throw Error('HTTP '+res.status);
        const bytes=await res.arrayBuffer();
        if(!current())return;
        // parseAsync cannot be aborted. Dispose finished old scope payloads
        // rather than attaching them to a level that is no longer Home.
        const {scene:pose}=await load.parseAsync(bytes,new URL('.',poseUrl).href);
        if(!current()){release(pose,true);return}
        crouch=pose;crouch.scale.setScalar(1.42);crouch.visible=false;
        crouch.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
        world.add(crouch);
      }catch(e){
        if(current()&&e.name!=='AbortError')console.warn('Optional Jayden menu pose unavailable; using gameplay Jayden',e);
      }finally{if(poseAbort===abort)poseAbort=null}
    },850);
  }
  let ready=false;
  function unmountEnvironment(){
    const old=env;env=null;envSlot=null;track=null;ready=false;frozenState=null;
    old?.dispose();
  }
  function ensureEnvironment(state,menu=false,retry=false){
    const key=(menu?'menu:':'level:')+state.track.level+':'+quality;
    if(envSlot?.key===key&&!(retry&&envSlot.failed))return envSlot;
    if(!menu)leaveHome(true);
    unmountEnvironment();
    const slot=envSlot={key,menu,level:state.track.level,quality,failed:false,gpu:'waiting'};
    function finish(ok){
      // A slow fetch from a replaced level must never unlock or mutate this one.
      if(!life||envSlot!==slot)return false;
      slot.failed=!ok;ready=!!ok;return ready;
    }
    try{
      const current=env=createEnvironment(world,state.track,quality,{menu,distance:state.distance||0});
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.07;
      daylight(current.lighting,quality);
      slot.ready=Promise.resolve(current.ready??true).then(finish,error=>{
        if(life&&envSlot===slot)console.warn('Level surfaces unavailable',error);
        return finish(false);
      });
    }catch(error){
      console.warn('Level environment unavailable',error);
      slot.ready=Promise.resolve(finish(false));
    }
    view.environmentReady=slot.ready;
    return slot;
  }
  function settleFrame(current,slot){
    const gl=renderer.getContext();
    // A fence does not block the CPU or introduce a driver-wide gl.finish().
    // Limit the wait for slow/busy tabs; readiness never depends on this hint.
    if(!gl.fenceSync||document.hidden){slot.gpu='deferred';return Promise.resolve(current())}
    let fence;
    try{fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(fence)gl.flush()}catch{}
    if(!fence){slot.gpu='deferred';return Promise.resolve(current())}
    const deadline=performance.now()+700;
    return new Promise(resolve=>{
      function complete(result,status){gl.deleteSync(fence);if(current())slot.gpu=status;resolve(result)}
      function poll(){
        if(!current()){complete(false,'cancelled');return}
        const code=gl.clientWaitSync(fence,0,0);
        if(code===gl.ALREADY_SIGNALED||code===gl.CONDITION_SATISFIED){complete(true,'ready');return}
        if(code===gl.WAIT_FAILED||document.hidden||performance.now()>deadline){
          complete(!gl.isContextLost(),'deferred');return;
        }
        setTimeout(poll,8);
      }
      poll();
    });
  }
  let preview=false,outfit=skinById('classic');
  const runners=new Map(),pending=new Map();
  function selectRunner(){
    const next=runners.get(outfit.model||'rehan')||runners.get('rehan');
    if(!next)return;
    if(actors.rehan!==next){
      actors.rehan?.root.removeFromParent();
      world.add(next.root);
      next.reset();actors.rehan=next;
    }
    next.applySkin?.(outfit);
    frozenState=null;
  }
  async function loadRunner(model){
    try{
      const asset=await load.loadAsync(castUrl(model,model==='rehan2'?'armreview25':model==='rehan3'?'sleeves1':'rig2').href);
      if(!life||envSlot&&!envSlot.menu&&outfit.model!==model){release(asset.scene,true);return false}
      const runner=new Cast(model,asset,world);
      runner.root.removeFromParent();
      runners.set(model,runner);
      if(outfit.model===model&&runners.has('rehan'))selectRunner();
      return true;
    }catch(error){
      console.warn('Skin unavailable',model,error);
      return false;
    }finally{pending.delete(model)}
  }
  // One shared renderer and one shadowless scene show every opponent, even
  // after they have run around a bend or out of the local camera's frustum.
  let rivalWorld,rivalCam,windowNode=null,rivalRect=null,rivalRectAt=0,raceBossVisible=false;
  const raceCameraLocal=vec();
  const roadRivals=[], ownRivalFrame={};
  const rearCam=new THREE.PerspectiveCamera(65,1,.12,24);
  const introCam=new THREE.PerspectiveCamera(43,1,.10,265),introCasts=[],introArm=new WeakMap();
  const cgFocus=vec(),cgBackdrop=new THREE.PerspectiveCamera(36,1,.07,265);
  const lineGeo=new THREE.PlaneGeometry(1,1).rotateX(-PI/2);
  const lineMat=new THREE.MeshBasicMaterial({color:0xf4d89d,transparent:true,opacity:.83,polygonOffset:true,polygonOffsetFactor:-3});
  const startLine=new THREE.Mesh(lineGeo,lineMat);
  function cgCamera(camera,anchor,eye,look){
    camera.aspect=aspect;camera.updateProjectionMatrix();
    place(camera.position,anchor,...eye);
    camera.lookAt(place(cgFocus,anchor,...look));
  }
  function wave(cast,lift,t){
    let bones=introArm.get(cast);
    if(!bones){
      bones=['Arm.L','Forearm.L'].map(name=>({bone:cast.model.getObjectByName(name)||cast.model.getObjectByName(name.replace('.','')),q:new THREE.Quaternion()}));
      introArm.set(cast,bones);
    }
    for(const part of bones)if(part.bone)part.q.copy(part.bone.quaternion);
    bones[0].bone?.rotateZ(-lift*(.69+.08*sin(t*7.5)));
    bones[1].bone?.rotateZ(-lift*(.40+.17*sin(t*7.5+.8)));
    return bones;
  }
  const rearTarget=vec(),rearViewport=new THREE.Vector4(),rearScissor=new THREE.Vector4(),rearRestore=[];
  let rivalLabels=null,selfRivalLabel={};
  function projectRival(frame,position){
    const p=raceCameraLocal.copy(position);p.y+=.91;p.applyMatrix4(cam.matrixWorldInverse);
    const depth=-p.z,m=cam.projectionMatrix.elements;
    frame.depth=depth;
    frame.x=p.x*m[0]/Math.max(.01,depth);
    frame.y=p.y*m[5]/Math.max(.01,depth);
    frame.width=.62*m[0]/Math.max(.01,depth);
    frame.height=1.08*m[5]/Math.max(.01,depth);
    frame.labelY=(p.y+1.09)*m[5]/Math.max(.01,depth);
  }
  function overlappingRivals(a,b){
    // Never group two runners apart in depth, even at an aligned turn.
    return Math.abs(a.depth-b.depth)<1.75&&
      Math.abs(a.x-b.x)<Math.min(a.width,b.width)*1.12&&
      Math.abs(a.y-b.y)<Math.min(a.height,b.height)*.59;
  }
  function updateRivalLabel(entry,frame,count){
    if(!rivalLabels?.isConnected)return;
    if(!entry.label){
      entry.label=document.createElement('span');
      rivalLabels.append(entry.label);
    }
    const label=entry.label;
    const value='+'+count;
    if(label.textContent!==value)label.textContent=value;
    const px=Math.round(Math.max(23,Math.min(w-23,(frame.x+1)*w/2)));
    const py=Math.round(Math.max(34,Math.min(h-28,(1-frame.labelY)*h/2)));
    label.style.transform='translate3d('+px+'px,'+py+'px,0) translate(-50%,-50%)';
    label.hidden=false;
  }
  const rivals=new Map(), viewport= new THREE.Vector4();
  function detachRival(entry){
    if(!entry.cast)return;
    if(entry.owned)entry.cast.dispose(true);
    else{
      entry.cast.reset();entry.cast.mixer.uncacheRoot(entry.cast.model);
      entry.cast.model.traverse(o=>{
        if(o.isMesh)for(const material of [].concat(o.material))material.dispose();
        if(o.skeleton)o.skeleton.dispose();
      });
      entry.cast.root.removeFromParent();
    }
  }
  function fallbackRival(entry){
    const source=runners.get('rehan');if(!source)return;
    const rig=cloneRig(source.model);
    rig.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});
    entry.cast=new Cast('rehan',{scene:rig,animations:Object.values(source.actions).map(a=>a.getClip())},rivalWorld);
    entry.cast.applySkin?.(entry.skin.model?{tint:entry.skin.swatch}:entry.skin);
    entry.cast.model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
  }
  function makeRival(player){
    const skin=skinById(player.skin)||skinById('classic');
    const shadow=trail.shadows[0].clone();
    shadow.material=trail.shadows[0].material.clone();shadow.material.opacity=.31;
    shadow.visible=false;world.add(shadow);
    const entry={skin,shadow,cast:null,owned:false,name:player.name,frame:{}};rivals.set(player.id,entry);
    fallbackRival(entry);
    if(skin.model){
      const model=skin.model, version=model==='rehan2'?'armreview25':model==='rehan3'?'sleeves1':'rig2';
      load.loadAsync(castUrl(model,version).href).then(asset=>{
        if(!life||rivals.get(player.id)!==entry){release(asset.scene,true);return}
        const cast=new Cast(model,asset,rivalWorld);
        cast.model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});
        detachRival(entry);entry.cast=cast;entry.owned=true;
      }).catch(()=>{});
    }
    return entry;
  }
  function removeRival(entry){
    detachRival(entry);entry.shadow.removeFromParent();entry.shadow.material.dispose();entry.label?.remove();
  }
  function ensureRivals(players){
    if(!rivalWorld){
      rivalWorld=new THREE.Scene();rivalWorld.background=new THREE.Color(0x183035);
      rivalLabels=document.createElement('div');rivalLabels.className='race-road-labels';
      rivalLabels.setAttribute('aria-hidden','true');canvas.after(rivalLabels);
      rivalCam=new THREE.OrthographicCamera(-1,1,1,-1,.1,25);
      rivalCam.position.set(0,1.21,6.2);rivalCam.lookAt(0,1.21,0);
      const key=new THREE.DirectionalLight(0xffe1be,2.65);key.position.set(3,5,4);
      rivalWorld.add(new THREE.HemisphereLight(0xe3f9ff,0x314143,2.2),key);
    }
    const ids=new Set(players.map(p=>p.id));
    for(const [id,entry] of rivals)if(!ids.has(id)){removeRival(entry);rivals.delete(id)}
    for(const p of players)if(!rivals.has(p.id))makeRival(p);
  }
  function poseRival(entry,p,state,dt,outcome,now,edge){
    const raw=Math.max(0,Number(p.distance)||0), stamp=p.sampleAt??p.sampledAt;
    const timed=Number.isFinite(stamp);
    const key=(timed?stamp:'')+'/'+raw+'/'+p.x+'/'+p.y+'/'+p.move+'/'+p.status;
    if(key!==entry.sampleKey){
      const prevAt=entry.sampleAt??now,at=timed?Math.min(now,stamp):now;
      const span=(at-prevAt)/1000;
      if(span>.12&&span<2.8&&raw>=entry.raw)entry.pace=mix(entry.pace??state.speed,Math.min(24,(raw-entry.raw)/span),.56);
      entry.sampleAt=at;entry.raw=raw;entry.sampleKey=key;
    }
    const age=Math.max(0,(now-(entry.sampleAt??now))/1000);
    const captured=p.status==='dnf'||p.move==='capture';
    const live=!outcome&&!captured;
    const guess=raw+(live&&raw>0?Math.min(.74,age+(timed?0:.24))*Math.min(24,entry.pace??state.speed):0);
    entry.visual=Number.isFinite(entry.visual)?mix(entry.visual,guess,fade(dt,11)):raw;
    const fromLane=2*(Math.min(5,p.lane??2)-2.5);
    const rawX=Number.isFinite(p.x)&&raw>0?p.x:fromLane;
    const targetX=Math.max(-edge,Math.min(edge,rawX));
    entry.visualX=Number.isFinite(entry.visualX)?mix(entry.visualX,targetX,fade(dt,13)):targetX;
    // Lagging updates must not pin a runner mid-air. On a caught sample the
    // stored simulation's y may also be left positive during the respawn hold.
    const falling=live&&p.move==='jump'?1-smooth((age-.21)/.56):0;
    const targetY=falling*Math.max(0,Math.min(1.65,Number(p.y)||0));
    entry.visualY=Number.isFinite(entry.visualY)?mix(entry.visualY,targetY,fade(dt,16)):targetY;
    entry.move=captured?'capture':outcome||age>1.6||raw===0?'idle':
      p.move==='slide'&&age<.69?'slide':p.move==='jump'&&falling>.035?'jump':'run';
    entry.age=age;
    const anim={capture:'Fall',jump:'Jump',slide:'Slide',run:'Run',idle:'Idle'}[entry.move];
    entry.cast.pose(anim,Math.min(dt,.075),entry.move==='capture'?.7:0);
  }
  const view={
    get rivalCount(){return [...rivals.values()].filter(e=>e.cast).length},
    rivalDebug(){return [...rivals].map(([id,e])=>({id,name:e.name,model:e.cast?.name,distance:e.visual,x:e.visualX,y:e.visualY,move:e.move,age:e.age,worldVisible:!!e.worldVisible}))},
    clearRivals(){
      for(const entry of rivals.values())removeRival(entry);
      rivals.clear();rivalWorld=null;rivalCam=null;windowNode=null;rivalRect=null;
      rivalLabels?.remove();rivalLabels=null;selfRivalLabel={};roadRivals.length=0;
    },
    placeRivals(players,state,dt,outcome,now=Date.now()){
      if(!state.track.race||!players.length)return;
      ensureRivals(players);
      const edge=state.track.roadWidth ? Math.min(5,state.track.roadWidth*.5-.60) : 5;
      for(const p of players){
        const entry=rivals.get(p.id),cast=entry?.cast;if(!cast)continue;
        poseRival(entry,p,state,dt,outcome,now,edge);
        const at=onGrade(state.track,entry.visual,entry.visualX);
        cast.root.position.set(at.x,at.y+entry.visualY,at.z);
        cast.root.rotation.set(0,at.yaw,0);cast.root.scale.setScalar(1);
        const delta=entry.visual-state.distance;
        cast.root.visible=delta>-11&&delta<42;world.add(cast.root);
        entry.shadow.position.set(at.x,at.y+.042,at.z);
        entry.shadow.scale.set(1.06+.22*entry.visualY,1.23+.22*entry.visualY,1);
        entry.shadow.material.opacity=.32-.14*entry.visualY;
        alignShadow(entry.shadow,state.track,entry.visual,at.yaw);
        entry.shadow.visible=cast.root.visible;
      }
    },
    prepareRaceCast(players){if(players.length)ensureRivals(players)},
    renderVictory(winner,dt,t,state){
      const crew=winner.crew??[winner],casts=[];
      if(!rivalWorld&&crew.some(p=>!p.local))ensureRivals(crew.filter(p=>!p.local));
      for(const p of crew){
        const cast=p.local?actors.rehan:(rivals.get(p.id)??makeRival(p)).cast;
        if(cast)casts.push(cast);
      }
      if(!casts.length)return false;
      if(rivalLabels)rivalLabels.hidden=true;
      const course=state?.track;
      const anchor=course&&onGrade(course,6,0);
      const backdrop=anchor&&env&&ready?(camera)=>{
        // Return both clients to the same stretch of the actual race course.
        // The celebration scene borrows its projection, not the race simulation.
        const reference={track:course,distance:6,x:0,mode:'race'};
        env.update(reference,0,false);
        relight(env.lighting,course,reference,anchor.y,time);
        cgBackdrop.copy(camera,false);cgBackdrop.far=265;cgBackdrop.updateProjectionMatrix();
        place(cgBackdrop.position,anchor,camera.position.x,camera.position.y,camera.position.z);
        cgBackdrop.rotateOnWorldAxis(THREE.Object3D.DEFAULT_UP,anchor.yaw);
        const hidden=[...Object.values(actors).map(c=>c.root),...rivals.values()].map(c=>c.root||c.cast?.root).filter(Boolean);
        const prior=hidden.map(o=>o.visible);
        try{hidden.forEach(o=>o.visible=false);renderer.render(world,cgBackdrop)}
        finally{hidden.forEach((o,i)=>o.visible=prior[i])}
      }:null;
      return (victoryCG??=createVictoryCG()).render(renderer,casts,{width:w,height:h,time:t,motion,backdrop});
    },
    renderRaceIntro(players,dt,left,state){
      if(!w||!h||!life||!state?.track||!env||!ready)return;
      const own=actors.rehan;if(!own)return;
      ensureRivals(players);
      if(rivalLabels)rivalLabels.hidden=true;
      introCasts.length=0;introCasts.push(own);
      for(const p of players){const cast=rivals.get(p.id)?.cast;if(cast)introCasts.push(cast);}
      const course=state.track,anchor=onGrade(course,6,0),n=introCasts.length;
      const t=Math.max(0,8-left),split=aspect<1.08&&n>3;
      const columns=split?3:n,spacing=1.42,visibleWidth=columns*spacing+.45;
      const dist=Math.max(4.7,visibleWidth/(2*Math.tan(PI*43/360)*aspect));
      const sweep=motion?.30*sin(t*.85):0;
      cgCamera(introCam,anchor,[sweep,1.74+(split?.48:0),dist],[0,1.0+(split?.21:0),split?-1:0]);
      env.update(state,0,false);
      relight(env.lighting,course,state,anchor.y,time);
      const line=onGrade(course,5.1,0);
      startLine.position.set(line.x,line.y+.030,line.z);
      startLine.rotation.set(0,line.yaw,0);
      startLine.scale.set(Math.min(9.65,(course.roadWidth||8)-.40),1,.15);
      world.add(startLine);
      const boss=actors.jayden?.root, bossVisible=boss?.visible,restore=[], roots=[];
      const lineupSprites=[trail.shadows[0],...[...rivals.values()].flatMap(e=>e.shadow?[e.shadow]:[])];
      const shadowRestore=lineupSprites.map(o=>({o,v:o.visible,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),a:o.material.opacity}));
      try{
        if(boss)boss.visible=false;
        lineupSprites.forEach(o=>o.visible=false);
        for(let i=0;i<n;i++){
          const cast=introCasts[i],root=cast.root,phase=t-i*.19;
          const row=split?Math.floor(i/3):0,index=split?i%3:i,rowSize=Math.min(columns,n-row*columns);
          const jump=sat((phase-2.02)/.60),hop=motion&&jump>0&&jump<1;
          const x=(index-(rowSize-1)*.5)*spacing+(row?.30:0);
          const pad=onGrade(course,6+row*2.1,x);
          roots.push({root,parent:root.parent,p:root.position.clone(),q:root.quaternion.clone(),s:root.scale.clone(),visible:root.visible});
          cast.pose(hop?'Jump':'Idle',dt,hop?.60:0);
          if(motion)restore.push(...wave(cast,smooth((phase-.16)/.30)*(1-smooth((phase-1.38)/.35)),phase));
          world.add(root);root.visible=true;
          root.position.set(pad.x,pad.y+.013+(hop?.44*sin(PI*jump):0),pad.z);
          root.rotation.set(0,pad.yaw+PI+(index-(rowSize-1)*.5)*.045,0);root.scale.setScalar(1);
          const shadow=cast===own?trail.shadows[0]:[...rivals.values()].find(r=>r.cast===cast)?.shadow;
          if(shadow){
            shadow.position.set(pad.x,pad.y+.024,pad.z);
            alignShadow(shadow,course,6+row*2.1,pad.yaw);
            shadow.scale.set(1.0,1.08,1);shadow.material.opacity=hop?.28:.43;shadow.visible=true;
          }
        }
        renderer.render(world,introCam);
      } finally {
        for(const part of restore)if(part.bone)part.bone.quaternion.copy(part.q);
        for(const {root,parent,p,q,s,visible} of roots){
          if(parent)parent.add(root);else root.removeFromParent();
          root.position.copy(p);root.quaternion.copy(q);root.scale.copy(s);root.visible=visible;
        }
        if(boss)boss.visible=bossVisible;
        for(const {o,v,p,q,s,a} of shadowRestore){o.visible=v;o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);o.material.opacity=a}
        startLine.removeFromParent();
      }
    },
    renderRear(state,node){
      if(!state.track.race||!ready||!node?.isConnected||!w||!h)return;
      const {left,right,top,bottom}=node.getBoundingClientRect();
      const x=Math.max(0,Math.floor(left)),y=Math.max(0,Math.floor(h-bottom));
      const rw=Math.min(w,Math.ceil(right))-x,rh=Math.min(h,Math.ceil(h-top))-y;
      if(rw<12||rh<12)return;
      const d=state.distance,at=onGrade(state.track,d,0);
      const prev=onGrade(state.track,Math.max(-2,d-13),0);
      // Keep a little backward heading even during the first frames or when a
      // route bends. Use an honest world view, not the forward visibility mask.
      place(rearCam.position,at,0,2.67,-.30);
      if(d<3)place(rearTarget,at,0,.95,12);
      else rearTarget.set(prev.x,prev.y+1.02,prev.z);
      rearCam.lookAt(rearTarget);rearCam.aspect=rw/rh;rearCam.updateProjectionMatrix();
      rearRestore.length=0;
      function show(object,visible){
        if(object&&object.visible!==visible){rearRestore.push(object,object.visible);object.visible=visible}
      }
      show(actors.rehan?.root,false);show(trail.shadows[0],false);
      for(const entry of rivals.values()){
        const root=entry.cast?.root;
        if(!root||root.parent!==world)continue;
        const gap=d-entry.visual,visible=gap>-.8&&gap<22;
        show(root,visible);show(entry.shadow,visible);
      }
      const shadow=renderer.shadowMap.autoUpdate,scissor=renderer.getScissorTest();
      renderer.getViewport(rearViewport);renderer.getScissor(rearScissor);
      try{
        renderer.shadowMap.autoUpdate=false;
        renderer.setViewport(x,y,rw,rh);renderer.setScissor(x,y,rw,rh);renderer.setScissorTest(true);
        renderer.render(world,rearCam);
      } finally {
        renderer.shadowMap.autoUpdate=shadow;renderer.setViewport(rearViewport);
        renderer.setScissor(rearScissor);renderer.setScissorTest(scissor);
        for(let i=0;i<rearRestore.length;i+=2)rearRestore[i].visible=rearRestore[i+1];
        rearRestore.length=0;
      }
    },
    renderRivals(players,node){
      if(!players.length||!node?.isConnected||!w||!h||!rivalWorld)return;
      const stamp=performance.now();
      if(node!==windowNode||!rivalRect||stamp-rivalRectAt>100){
        windowNode=node;rivalRect=node.getBoundingClientRect();rivalRectAt=stamp;
      }
      const {left,bottom,width,height}=rivalRect;
      if(width<10||height<10)return;
      const span=2.75*width/height,slot=span/players.length;
      rivalCam.left=-span/2;rivalCam.right=span/2;rivalCam.top=1.375;rivalCam.bottom=-1.375;rivalCam.updateProjectionMatrix();
      players.forEach((p,i)=>{
        const entry=rivals.get(p.id),cast=entry?.cast;if(!cast)return;
        rivalWorld.add(cast.root);cast.root.visible=true;
        // Fixed portrait slot, independently of the remote road lane.
        cast.root.position.set(slot*(i+.5)-span/2,.035+Math.min(.21,(entry.visualY||0)*.14),0);
        cast.root.rotation.y=PI-.37;cast.root.scale.setScalar(Math.min(1,slot/1.68));
      });
      renderer.getViewport(viewport);
      renderer.setViewport(left,h-bottom,width,height);
      renderer.setScissor(left,h-bottom,width,height);
      renderer.setScissorTest(true);
      try{renderer.render(rivalWorld,rivalCam)}
      finally{renderer.setScissorTest(false);renderer.setViewport(viewport)}
    },
    setSkin(id,inShop=false){
      preview=inShop;outfit=skinById(id);
      const model=outfit.model;
      if(model&&!runners.has(model)){
        if(!pending.has(model))pending.set(model,loadRunner(model));
        selectRunner();
        return pending.get(model);
      }
      selectRunner();
    },
    renderer,actors,waiting:names.slice(),loaded:false,
    environmentReady:Promise.resolve(true),
    streamStats(){
      return envSlot?{level:envSlot.level,menu:envSlot.menu,quality:envSlot.quality,ready,gpu:envSlot.gpu,
        resources:env?.stats?.()??null,menuPose:!!crouch,optionalMenuPending:!!(poseTimer||poseAbort),
        runners:[...runners.keys()]}:null;
    },
    async prepare(state,{menu=false}={}){
      if(!life||!state?.track)return false;
      const epoch=++prepareEpoch,slot=ensureEnvironment(state,menu,true);
      const current=()=>life&&prepareEpoch===epoch&&envSlot===slot;
      // An outfit has its own fallback and remains optional. No other paid
      // outfit or subsequent level is fetched merely by opening this level.
      const variant=pending.get(outfit.model);
      const [maps,cast]=await Promise.all([slot.ready,view.assetsReady,variant]);
      if(!current()||!maps||!cast)return false;
      if(!menu)for(const [id,runner] of runners){
        if(id==='rehan'||id===outfit.model||runner===actors.rehan)continue;
        runners.delete(id);runner.dispose(true);
      }
      frozenState=null;
      try{
        // Build the initial visible window and queue its first actual GPU
        // submission under the loading UI, with no change to the simulation.
        view.render(state,0,menu,menu);
        return await settleFrame(current,slot);
      }catch(error){
        if(current())console.warn('Could not draw level preview',error);
        return false;
      }
    },
    setMotion(enabled){motion=enabled!==false;frozenState=null},
    setQuality(q){
      const next=['low','medium','high'].includes(q)?q:'high';
      if(next===quality&&env)return;
      if(quality!==next)actors.jayden?.coverage.cold();
      if(next==='low'&&quality!=='low')leaveHome(true);
      quality=next;
      renderer.shadowMap.enabled=quality==='high';
      prepareEpoch++;unmountEnvironment();view.resize();
    },
    resize(){
      rivalRect=null;
      const width=Math.max(1,canvas.clientWidth||innerWidth),height=Math.max(1,canvas.clientHeight||innerHeight);
      const scale=quality==='high'?1.5:quality==='medium'?1:.60;
      const pixels=quality==='high'?2304000:quality==='medium'?1480000:610000;
      const dpr=Math.min(devicePixelRatio||1,scale,Math.sqrt(pixels/(width*height)));
      frozenState=null;
      if(w===width&&h===height&&lastDpr===dpr)return;
      w=width;h=height;aspect=w/h;lastDpr=dpr;
      // Apply the final drawing buffer size once, not one old-size allocation
      // followed by another resize at the just-changed pixel ratio.
      renderer.setDrawingBufferSize(w,h,dpr);
      cam.aspect=aspect;cam.updateProjectionMatrix();
    },
    async reload(){
      if(open||!life)return false;
      open=true;
      await Promise.all(missing().map(async n=>{
        try{
          const asset=await load.loadAsync(castUrl(n,n==='rehan'?'sleeves1':n==='jayden'?'armreview25':'').href);
          if(life){
            actors[n]=new Cast(n,asset,world);
            if(n==='rehan'){
              runners.set(n,actors[n]);
              selectRunner();
            }
          }
          else release(asset.scene,true);
        }catch(e){console.warn('Character '+n+' unavailable',e)}
      }));
      open=false;
      view.waiting=missing();view.loaded=!view.waiting.length;
      return view.loaded;
    },
    render(s,dt=0,menu=false,home=menu,raceOutcome='',raceEnd=0){
      if(!life||!s?.track)return;
      ensureEnvironment(s,menu);
      dt=Math.max(0,Math.min(.12,dt));
      const still=dt===0&&!menu;
      // Paused and results views deliberately pass dt=0 and do not tick
      // the simulation. Their already-drawn frame remains in the canvas.
      if(still&&frozenState===s&&ready&&track===s.track)return;
      time+=dt;
      const fresh=track!==s.track;
      if(fresh){
        track=s.track;
        heading=track.sample(s.distance).yaw;focusX=s.x;
        for(const cast of Object.values(actors))cast.reset();
      }
      if(!ready)return;
      const end=!menu&&s.status==='caught';
      const next=menu?'menu':s.bout?'duel':end?'end':'race';
      duelFX.visible=false;
      const switched=fresh||next!==mode;mode=next;if(switched)raceBossVisible=false;
      env.update(s,dt,motion);
      const p1=actors.rehan,p2=actors.jayden;
      const shopping=menu&&preview,menuBoss=menu&&home&&!shopping;
      if(menuBoss){homeVisible=true;if(dt>0)maybeLoadMenuPose()}
      else if(homeVisible)leaveHome();
      if(p2)p2.root.visible=!menu||menuBoss&&!crouch;
      if(crouch)crouch.visible=menuBoss;
      const portrait=aspect<1.04, reduced=motion?1:0;
      const at=onGrade(track,s.distance,s.x),bt=onGrade(track,s.bossDistance,s.bossX);
      relight(env.lighting,track,s,at.y,time);
      if(p2){p2.coverage.value=1;if(!s.bout||menu)p2.root.scale.setScalar(1);}
      let ya=at.yaw,yb=bt.yaw,tiltA=0,tiltB=0,bossPitch=0,groundA=at.y,groundB=bt.y,lift=s.jumpHeight;
      let fov=portrait?62:53, offsetX=0,offsetY=0;
      if(menu){
        const d=onGrade(track,4,0),breath=.21*sin(time*.48)*reduced;
        place(a,d,.56,0,0);place(b,d,-.58,0,.13);
        if(crouch){
          crouch.position.copy(b);
          crouch.rotation.y=d.yaw+.25;
        }
        lift=0;ya=d.yaw+PI-.30+.08*sin(time*.68)*reduced;yb=d.yaw+PI+.31;
        groundA=groundB=d.y;
        fov=44;
        const depth=portrait?Math.max(6.3,3.8/aspect):Math.max(3.52,4.72/aspect);
        place(cameraPos,d,.12+breath,1.10+.055*sin(.9*time)*reduced,depth+.06*sin(.55*time)*reduced);
        place(focus,d,-.04,1.02,-.1);
        offsetX=portrait?0:-w*(aspect<1.32?.196:.20);
        offsetY=portrait?h*.211:-h*.016;
        if(shopping){
          const tall=aspect<=1;
          place(a,d,0,0,0);
          ya=d.yaw+PI-.23+.25*sin(time*.8)*reduced;
          // Longer portrait lens at the same projected scale. Hands and the face
          // no longer acquire extra perspective stretch at the shop framing.
          fov=39;
          const portraitDolly=Math.tan(22*PI/180)/Math.tan(fov*.5*PI/180);
          place(cameraPos,d,0,1.02,portraitDolly*(tall?Math.max(4.55,2.05/aspect):2.91));
          place(focus,d,0,.91,0);
          offsetX=tall?0:-w*.216;
          offsetY=tall?h*.148:0;
        }
        p1?.pose('Idle',dt);
        if(menuBoss&&!crouch)p2?.pose('Idle',dt);
      } else if(s.bout){
        const duel=s.bout,c=onGrade(track,s.length-19,0),q=1-sat(duel.left/duel.duration);
        const win=duel.state==='victory',down=duel.state==='defeat';
        const size=bossScale(duel),titan=sat((size-2.75)/2),pose=bossChoreography(duel);
        place(a,c,s.x,lift,0);
        place(b,bt,0,pose.lift,0);
        ya=c.yaw+.16*s.lean;yb=c.yaw+PI-.10*s.bossX+pose.yaw;
        tiltA=s.lean*-.12-(down?.38*smooth(q):0);
        const action=down?'Fall':win&&q>.55?'Jump':s.jump>0?'Jump':s.slide>0?'Slide':
          Math.abs(s.lean)>.20?'Turn':'Idle';
        if(win&&q>.55)a.y+=.42*sin(PI*sat((q-.55)/.45));
        p1?.pose(action,dt,action==='Turn'?.35:action==='Jump'?.84:action==='Slide'?.69:0,1);
        if(p2){
          p2.coverage.value=1;p2.root.visible=true;p2.root.scale.setScalar(size);
          p2.poseDuel(pose,dt);
          bossPitch=pose.pitch;tiltB=pose.roll;
        }
        const intro=duel.state==='arrival'?(1-smooth(q))*reduced:0;
        const outro=win?smooth(q)*reduced:0;
        const dx=portrait?.18+.10*s.x:2.2+.75*intro+.69*outro-.65*titan+.11*s.x;
        const jolt=reduced*Math.max(duel.flash*.23,duel.impact*.16);
        place(cameraPos,c,dx+jolt*sin(time*58),portrait?3.5:3.42,
          (portrait?8.3:5.75)+.74*intro+.3*titan-outro*1.3);
        place(focus,c,s.x*.13,(portrait?2.13:2.48)+.40*intro+1.40*titan,-4.2-1.4*titan);
        fov=(portrait?72:54)+6*titan;
        groundA=c.y;groundB=bt.y;
        renderDuelFX(s,c);
      } else if(end&&s.endReason==='precision-fall'){
        const t=s.endTime;
        lift=s.jumpHeight-Math.min(12,10*t*t);
        place(a,at,0,lift,-.9*Math.min(t,1));
        place(b,bt,0,0,0);
        place(cameraPos,at,portrait?1.2:2.3,2.4,portrait?5.6:5);
        place(focus,at,0,Math.max(-1.6,.75+lift*.44),-.8);
        tiltA=motion?.42*smooth(t/.45):0;
        p1?.pose('Fall',dt,1.25);
        if(p2)p2.root.visible=false;
      } else if(end){
        // A sports-comedy victory lift staged to the animations' contact frames.
        const t=s.endTime,lunge=smooth((t-.06)/.51),liftBeat=smooth((t-.85)/.50);
        lift=1.45*liftBeat+.065*sin(10*t)*liftBeat;
        // Pivot the runner at the grasp, not at his feet. Sweep into the
        // inside of the track so both faces stay visible in all lanes.
        const side=s.x>.12?-1:1;
        tiltA=-side*(.38+.055*sin(9*t))*liftBeat;
        place(a,at,1.02*sin(tiltA),lift+1.02*(1-cos(tiltA)),0);
        place(b,at,mix((s.bossX-s.x)*.32,0,lunge),0,1.42-.47*lunge-.65*liftBeat);
        ya=yb=at.yaw;groundB=groundA;
        
        // Pick up the actual tracking lens, then pass the inside shoulder.
        // A centred rear shot at contact would hide Rehan behind Jayden.
        if(switched){cutFrom.copy(cam.position);aimFrom.copy(focus);fovFrom=cam.fov}
        const spin=smooth((t-.08)/1.07),angle=motion?mix(.90,2.40,spin):2.40;
        const radius=portrait?5.9:5.28;
        place(cameraPos,at,side*3.05*sin(angle),mix(2.98,1.40,spin),radius*cos(angle)+.21);
        place(focus,at,0,mix(1.02,1.73,liftBeat),.22);
        fov=portrait?62:54;
        if(motion&&!fresh&&t<.19){
          const dolly=smooth(t/.19);
          cameraPos.lerpVectors(cutFrom,cameraPos,dolly);
          focus.lerpVectors(aimFrom,focus,dolly);fov=mix(fovFrom,fov,dolly);
        }
        p1?.pose(t<.51?'Fall':'Capture',dt,t<.51?1.5:1.90);
        p2?.pose('Capture',dt,2.4);
      } else if(s.opening!==undefined){
        const t=s.opening,arc=smooth((t-.18)/.82),angle=PI*arc;
        a.set(at.x,at.y,at.z);b.set(bt.x,bt.y,bt.z);
        p1?.pose('Run',dt,0,s.speed/9.7);
        p2?.pose(t<.62?'Charge':'Run',dt,0,(s.speed+2.5*sin(2*PI*t))/10);
        const side=sin(angle),behind=smooth((arc-.52)/.48);
        const dx=Math.min(3.38,mix(.1,portrait ? -.28 : 2.42,behind)+3.18*side);
        const dz=mix(portrait?-4.6:-3.12,portrait?7.6:7.2,(1-cos(angle))*.5);
        place(cameraPos,at,dx,mix(.88,2.33,arc)+.45*side,dz);
        place(focus,at,mix(.42,-.39,arc),1.08+.28*arc,mix(.52,-1.05,arc)+(portrait?1.27:1.05)*side);
        fov=mix(portrait?68:48,portrait?66:59,arc)+side*(portrait?32:12);
      } else {
        a.set(at.x,at.y+lift,at.z);b.set(bt.x,bt.y,bt.z);
        ya+=(-s.lean*.16-s.turnDir*.13*sin(PI*s.turn/.4));
        tiltA=-.115*s.lean-s.turnDir*.22*sin(PI*s.turn/.4);
        tiltB=0;
        if(motion&&s.nearMissUntil>s.time){
          const twitch=sin(PI*sat((s.nearMissUntil-s.time)/.22));
          const away=s.x>0?1:-1;
          ya+=away*.11*twitch;tiltA-=away*.065*twitch;
        }
        if(motion&&s.moveLeft){
          const effort=sin(PI*sat(s.moveLeft/.35));
          ya+=(s.move==='parry'?-.52:.54)*effort;
          tiltA+=(s.move==='stomp'?-.26:.25)*effort;
        }
        const move=s.phase, speed=s.speed;
        const action=move==='jump'?'Jump':move==='slide'?'Slide':move==='turn'?'Turn':move==='stumble'?'Stumble':'Run';
        p1?.pose(action,dt,({Jump:.84,Slide:.69,Turn:.42,Stumble:.64})[action],Math.min(1.53,speed/9.7));
        const soon=s.warning;
        const strike=s.slam>0||(soon?.type==='slam'&&soon.seconds<.78);
        const attack=strike?'Slam':s.roar>0?'Roar':s.charge>0||s.encounter?.kind==='chase'?'Charge':s.armor>3.6?'Shield':'Run';

        // Smoothly rotate around the player at a bend. Sample both sides so
        // the camera starts panning before the 90-degree apex, never through it.
        const pre=track.sample(s.distance-3.2,0).yaw,post=track.sample(s.distance+4.5,0).yaw;
        const desired=pre+.5*wrap(post-pre);
        heading=switched?at.yaw:heading+wrap(desired-heading)*fade(dt,14);
        focusX=switched?s.x:mix(focusX,s.x,fade(dt,track.race?15:8.5));
        const laneFollow=track.race?(portrait?.99:.79):(portrait?.57:.31);
        // The first obstacle is at 40 m. Ease from a two-shot to Rehan's
        // shoulders well ahead of the first decision, including on touch.
        const intro=motion?1-smooth((s.distance-2)/15.5):0;
        const hurt=smooth((3.55-s.gap)/1.55);
        const forecast=s.warning?.type;
        const threat=attack!=='Run'||forecast==='slam'||forecast==='charge';
        const lean=smooth(Math.abs(wrap(post-pre))/1.57);
        const chase=motion?Math.max(hurt*.68,threat?.83:0,s.stumble>0?1:0):0;
        tension=switched?chase:mix(tension,chase,fade(dt,chase>tension?5.4:3.35));
        // Regaining distance leaves the boss behind the near plane. At
        // a chase beat pull laterally instead of zooming out perpetually.
        const cp=s.distance-s.checkpoint;
        const glance=motion&&s.checkpoint>0&&cp<18?smooth(cp/5.75)*(1-smooth((cp-9.25)/8.75)):0;
        const reveal=Math.max(intro,tension,glance)*(1-.77*lean);
        const flex=portrait?Math.min(1.65,1/aspect):1;
        const travel=(portrait?4.38+.58*(flex-1):3.96)+.48*lean+.17*lift;
        const dist=(track.race?(portrait?1.25:1.45):0)+mix(travel,Math.max(travel,Math.min(7.8,s.gap+(portrait?3.35:2.95))),reveal);
        const shift=(portrait?(.85-.56*intro):2.31)*reveal*(track.race?.60:1);
        const axis=onGrade(track,s.distance,focusX*laneFollow);
        axis.yaw=heading;
        const bob=reduced*.012*sin(2*PI*2.92*s.time);
        const shake=reduced*s.shake*.115;
        const y=mix(2.54+(portrait?.34:0),3.13-.8*intro,reveal)+.30*lean;
        const slow=mix(0,.16,Math.min(1,s.slide*9))*reduced;
        roll=switched?0:mix(roll,reduced*(-s.lean*.015+wrap(post-pre)*.020),fade(dt,10));
        ripple=switched?0:mix(ripple,slow,fade(dt,12));
        const dy=lift*.18-ripple;
        const grade=(roadHeight(track,s.distance+5)-roadHeight(track,s.distance-5))*.10;
        place(cameraPos,axis,shift+.11+shake*sin(time*112),y+dy+bob+shake*cos(time*97)-grade*dist*.53,dist);
        place(focus,axis,-.39*reveal,1.04+dy+.32*intro+grade*1.25,-2.30+intro*1.25);
        fov=(track.race?(portrait?5:3):0)+(portrait?65:58)+reduced*((speed-9)*.43+lean*2)+1.15*reveal;
        if(p2){
          const dz=dist-s.gap;
          // When a lane swap puts Jayden on the runner's line of sight, the
          // cutaway is based on projected separation, not the scripted gap.
          const lateral=s.bossX-s.x-((shift+.11+focusX*laneFollow-s.x)*s.gap/dist);
          const clear=smooth((Math.abs(lateral)-.32)/.30);
          const visibility=smooth((dz-1.37)/.48)*clear;
          if(track.race){
            // Reject near-camera coverage in a race instead of exposing a
            // stippled, oversized Jayden between closely packed runners.
            raceBossVisible=visibility>(raceBossVisible?.66:.80);
            p2.root.visible=raceBossVisible;p2.coverage.value=Number(raceBossVisible);
          }else p2.coverage.value=visibility;
          // The shader discards every fragment when coverage is zero. On
          // shadow-free presets, skip the mesh submission entirely; the
          // separate contact shadow and all animation/game state are intact.
          // Submit every live mesh once before skipping it. Otherwise the
          // first on-screen chase beat has to upload/compile the entire GLB.
          if(visibility===0&&!renderer.shadowMap.enabled&&p2.coverage.warmed())p2.root.visible=false;
          // Preserve important attack/pose state. Low may defer an ordinary off-camera
          // run animation update; render and collision state never depend on the mixer.
          const pace=Math.min(1.68,Math.max(.82,s.bossPace/10));
          if(quality==='low'&&!p2.root.visible&&attack==='Run'&&p2.current==='Run')p2.offscreenTime=(p2.offscreenTime||0)+dt;
          else{
            const catchUp=attack==='Run'&&p2.current==='Run'?(p2.offscreenTime||0):0;
            p2.pose(attack,dt+catchUp,({Slam:1.2,Roar:1.35,Shield:1.4})[attack],pace);p2.offscreenTime=0;
          }
        }
      }
      if(raceOutcome==='win'&&!end){
        const beat=Math.min(1,raceEnd/.83);
        if(motion){a.y+=.48*sin(PI*beat);ya+=PI*.80*smooth(beat);tiltA+=.17*sin(2*PI*beat);}
        p1?.pose(beat<.8?'Jump':'Idle',dt,.70);
      }
      if(p1){p1.root.position.copy(a);p1.root.rotation.set(0,ya+(!menu&&s.status==='running'?(s.spin||0):0),tiltA,'YXZ')}
      if(p2){p2.root.position.copy(b);p2.root.rotation.set(bossPitch,yb,tiltB,'YXZ')}
      // Light caught by wet paving and warm stone keeps the brown jacket
      // legible under the darkest lintels, without an emissive silhouette.
      const follow=!menu&&!end;
      place(origin,{x:a.x,y:a.y,z:a.z,yaw:ya},follow?.77:1.2,follow?1.73:2.42,follow?2.05:-1.8);
      // Reuse, rather than add, a light for soft frontal fill during outfit preview.
      // The race and every other district keep their existing lighting parameters.
      if(shopping)place(origin,{x:a.x,y:a.y,z:a.z,yaw:ya},.26,1.89,-1.84);
      fill.position.copy(origin);fill.intensity=shopping?9.4:menu?8.2:end?7.25:4.75;
      fill.color.set(!menu&&s.bout?.flash>.28&&s.bout.seal!==null?0x7ffbe8:!menu&&s.bout?.phase===3?0xff7354:0xffede2);
      if(!menu&&s.bout){fill.intensity+=2.5*s.bout.impact+3*s.bout.flash;}
      trail.frame(s,a,b,groundA,groundB,menu,at,lift,quality,time);
      const runnerGround=menu||s.endReason!=='precision-fall'&&hasPrecisionDeck(track,s.distance,s.x||0);
      const chaserGround=menu||s.endReason!=='precision-fall'&&hasPrecisionDeck(track,s.bossDistance,s.bossX||0);
      trail.shadows[0].visible=runnerGround;
      trail.aura.visible&&=runnerGround;
      trail.dust.visible&&=runnerGround;
      trail.shadows[1].visible=chaserGround&&(!menu||menuBoss&&!!(crouch||p2));
      trail.bossAura.visible&&=chaserGround;
      if(s.bout){trail.dust.visible=false;trail.bossAura.visible=false;trail.bossBubble.visible=false;}
      for(const mesh of [trail.shadows[0],trail.aura])alignShadow(mesh,track,menu?4:s.distance,at.yaw);
      for(const mesh of [trail.shadows[1],trail.bossAura])alignShadow(mesh,track,menu?4:s.bossDistance,bt.yaw);
      if(p2&&p2.coverage.value<.35)trail.bossBubble.visible=trail.bossAura.visible=false;
      cam.position.copy(cameraPos);cam.lookAt(focus);
      if(!menu&&!end&&motion)cam.rotateZ(roll);
      cam.fov=fov;
      if(menu)cam.setViewOffset(w,h,offsetX,offsetY,w,h);
      else if(cam.view?.enabled)cam.clearViewOffset();
      else cam.updateProjectionMatrix();
      if(rivalLabels)rivalLabels.hidden=!track.race||menu||end;
      if(track.race&&rivals.size){
        cam.updateMatrixWorld();
        projectRival(ownRivalFrame,a);
        roadRivals.length=0;
        let besideOwn=0;
        if(selfRivalLabel.label)selfRivalLabel.label.hidden=true;
        for(const entry of rivals.values()){
          if(entry.label)entry.label.hidden=true;
          const root=entry.cast?.root;
          entry.grouped=0;
          if(!root||root.parent!==world||!root.visible){entry.worldVisible=false;entry.shadow.visible=false;continue;}
          const f=entry.frame;projectRival(f,root.position);
          const onScreen=Math.abs(f.x)<1+f.width&&Math.abs(f.y)<1+f.height;
          const safe=f.depth>=Math.max(2.05,ownRivalFrame.depth*(entry.worldVisible?.65:.70));
          entry.worldVisible=safe&&onScreen;root.visible=entry.shadow.visible=entry.worldVisible;
          if(entry.worldVisible)roadRivals.push(entry);
        }
        // Draw one body in a near-identical screen/depth cluster. Keep every
        // racer in their own HUD slot; no change to physics or remote positions.
        roadRivals.sort((x,y)=>x.frame.depth-y.frame.depth);
        for(let i=0;i<roadRivals.length;i++){
          const entry=roadRivals[i],f=entry.frame;
          let owner=null;
          if(overlappingRivals(f,ownRivalFrame)){besideOwn++;owner=selfRivalLabel;}
          else for(let j=0;j<i;j++){
            const lead=roadRivals[j];
            if(lead.worldVisible&&overlappingRivals(f,lead.frame)){lead.grouped++;owner=lead;break}
          }
          if(owner)entry.worldVisible=entry.cast.root.visible=entry.shadow.visible=false;
        }
        if(besideOwn)updateRivalLabel(selfRivalLabel,ownRivalFrame,besideOwn);
        for(const entry of roadRivals)if(entry.grouped)updateRivalLabel(entry,entry.frame,entry.grouped);
      }
      renderer.render(world,cam);
      frozenState=still?s:null;
    },
    dispose(){
      if(!life)return;
      life=false;prepareEpoch++;leaveHome(true);unmountEnvironment();view.clearRivals();trail.dispose();release(duelFX);victoryCG?.dispose();lineGeo.dispose();lineMat.dispose();
      for(const cast of new Set([...Object.values(actors),...runners.values()]))cast.dispose(true);
      runners.clear();pending.clear();
      renderer.dispose();
    }
  };
  view.setQuality(quality);
  // Common actors are independent of the next stage's scenery.
  view.assetsReady=view.reload();
  return view;
}


