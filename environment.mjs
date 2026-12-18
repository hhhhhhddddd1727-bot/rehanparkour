// Procedural art for Jayden Chase. No texture downloads, external fonts or loaders.
// Object-space colour, grout, inlays and weathering are baked once per palette.
// The renderer instances a small library of 8 m modules in a moving window.
import * as T from 'three';
import { createRelics } from './relics.mjs';
import { makeGorge, quad } from './gorge.mjs';
import { precisionDecks } from './precision-render.mjs?v=26';
import { roadHeight } from './grade.mjs';
import { createFloors } from './routes-pbr.mjs';
import { domain, domainCorner } from './domain.mjs';
import { schoolhouse } from './schoolhouse.mjs';
import { dungeon } from './dungeon.mjs';
import { rainmill,rainmillCorner,emberCut,emberCorner } from './wild.mjs';
import { obstacle } from './obstacles.mjs';
import { expansionA, expansionACorner } from './expansion-a.mjs';
import * as chapterB from './expansion-b.mjs?v=citadel37';
import { makeExpansionFloor, expansionObstacle } from './expansion-road.mjs';

const PI=Math.PI, T2=PI*2, C=T.Color;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=t=>t*t*(3-2*t);
const smoothstep=(a,b,v)=>ease(clamp((v-a)/(b-a)));
const atmos=[
 null,
 // fog, zenith, sun, stone, mid, shadow, inlay, foliage, floor (light,deep)
 [0xa7b3a1,0x2e656c,0xffca78,0x998766,0x6f6349,0x3b3832,0xe3bb67,0x48743f,0x97876f,0x6a6256],
 [0xa9c8ad,0x367e80,0xffebb0,0x885634,0x603b26,0x322624,0xe6b650,0x6c9840,0x926237,0x71452b],
 [0x95a5bd,0x3a567a,0xffdcba,0xd0bb9e,0x587976,0x2e3c48,0xe1c581,0x668f64,0x8e9089,0x777573],
 [0x364b62,0x0f1931,0x82ddff,0x596376,0x404b5b,0x212636,0x51e4fb,0x315664,0x606476,0x424858],
 [0xa34c38,0x411a2c,0xff9147,0x5b4650,0x423241,0x261b29,0xff8829,0x492e2c,0x635058,0x49343b],
 [0x614684,0x1f143b,0xe5bcff,0x594073,0x372347,0x21152f,0x54f5ee,0x743567,0x594b72,0x392d53],
 [0xabb8ad,0x4b8290,0xffda99,0x9c7962,0x78513d,0x4a3b33,0x2a8c8c,0x618247,0xb29378,0x786659],
 [0x8bae8e,0x50979a,0xfff2b8,0xbdbda9,0x557a69,0x36584c,0xc3aa61,0x629449,0xb5b5a0,0x758b7c],
 [0xb7ccdc,0x6599c0,0xffecce,0xbccbd1,0x6f8597,0x3c5264,0xce793f,0x496c5b,0x8d9ba5,0x596676],
 [0x554b42,0x201e28,0xc4743f,0x987562,0x554348,0x312b30,0xf4a046,0x6c633f,0x706a62,0x3d3735],
 [0x8da6ae,0x345f78,0xffd8a4,0xaa977e,0x82725b,0x504539,0xf0c272,0x61746a,0xa18b70,0x655343],
 ...[12,13,14,15,16].map(i=>chapterB.expansionAtmosB[i])
];
function rand(seed) {
  let s=seed|0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296};
}
const colours=new Map();
function rgb(code) {
  if(typeof code==='object')return code;
  if(!colours.has(code))colours.set(code,new C(code));
  return colours.get(code);
}
const tinted=(code,k)=>rgb(code).clone().multiplyScalar(k);
const css=(code,k=1)=>'#'+tinted(code,k).getHexString();
function grain(rng,n,contrast=25) {
  const bytes=new Uint8Array(n*n*4);
  // Periodic multi-frequency rock strata. A shared authored grain texture
  // breaks up broad faces without another material, pass or texture fetch.
  function layer(count){
    const a=Float32Array.from({length:count*count},rng);
    const val=(x,y)=>a[(y%count)*count+x%count];
    return (x,y)=>{
      const u=x*count/n, v=y*count/n, i=u|0, j=v|0;
      const f=ease(u-i),g=ease(v-j);
      return (val(i,j)*(1-f)+val(i+1,j)*f)*(1-g)+(val(i,j+1)*(1-f)+val(i+1,j+1)*f)*g;
    };
  }
  const mottling=layer(5), chips=layer(19), specks=layer(53);
  for(let i=0;i<bytes.length;i+=4){
    const x=(i/4)%n,y=(i/4/n)|0,a=mottling(x,y),b=chips(x,y),c=specks(x,y);
    const vein=Math.max(0,1-Math.abs(a+.215*b-.52)*49)*Math.max(0,b-.19);
    const v=243+contrast*(1.54*(a-.5)+1.03*(b-.5)+.81*(c-.5)+.72*(rng()-.5)-vein*1.7);
    bytes[i]=Math.min(255,v);bytes[i+1]=Math.min(255,v+1);bytes[i+2]=Math.min(255,v+2.5);bytes[i+3]=255;
  }
  const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
  t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;
  return t;
}
// Bake non-overlapping pieces together instead of one draw call per stone,
// bamboo joint or blade of grass. Normals retain stylised faceting.
const units={
  box:new T.BoxGeometry(1,1,1), cone:new T.ConeGeometry(.5,1,7),
  rod:new T.CylinderGeometry(.5,.5,1,8),taper:new T.CylinderGeometry(.36,.5,1,8),
  flare:new T.CylinderGeometry(.5,.26,1,8),
  jewel:new T.OctahedronGeometry(.5),rock:new T.DodecahedronGeometry(.5),
  disc:new T.CylinderGeometry(.5,.5,1,20),rim:new T.TorusGeometry(.45,.05,5,24),
  arch:new T.TorusGeometry(.45,.05,6,16,PI)
};
const V=new T.Vector3(),N=new T.Vector3(),U=new T.Vector3(0,1,0),Q=new T.Quaternion(),E=new T.Euler();
class Batch{
  constructor(){ this.p=[];this.n=[];this.c=[];this.i=[];this.u=[]; }
  piece(kind,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,quaternion){
    const {index,attributes:a}=units[kind],p=a.position,n=a.normal,uv=a.uv;
    const q=quaternion || Q.setFromEuler(E.set(rx,ry,rz,'YXZ'));
    const col=rgb(color), start=this.p.length/3;
    for(let i=0;i<p.count;i++){
      V.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(q);
      this.p.push(V.x+x,V.y+y,V.z+z);
      N.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).applyQuaternion(q).normalize();
      this.n.push(N.x,N.y,N.z);
      const shade=.964+(h>.43?.368:.17)*p.getY(i);
      this.c.push(col.r*shade,col.g*shade,col.b*shade);
      if(kind==='box'){
        const span=Math.abs(n.getX(i))>.5?d:w;
        const rise=Math.abs(n.getY(i))>.5?d:h;
        this.u.push(uv.getX(i)*span*.58+x*.23+z*.17,uv.getY(i)*rise*.58+y*.23);
      }else this.u.push(uv.getX(i)*Math.max(1,w),uv.getY(i)*Math.max(1,h,d));
    }
    if(index)for(let j=0;j<index.count;j++)this.i.push(start+index.getX(j));
    else for(let j=0;j<p.count;j++)this.i.push(start+j);
  }
  box(...args){this.piece('box',...args)}
  rod(...args){this.piece('rod',...args)}
  beam(x,y,z,X,Y,Z,w,c,d=w,kind='box'){
    const h=Math.hypot(X-x,Y-y,Z-z);if(h<.000001)return;
    Q.setFromUnitVectors(U,V.set(X-x,Y-y,Z-z).normalize());
    this.piece(kind,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,w,h,d,c,0,0,0,Q);
  }
  ring(x,y,z,w,h,depth,color){this.piece('rim',x,y,z,w,h,depth,color)}
  disk(x,y,z,w,h,thick,color){this.piece('disc',x,y,z,w,thick,h,color,PI/2)}
  output(){
    const g=new T.BufferGeometry();
    for(const [k,source,size] of [['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(source,size));
    g.setIndex(this.i);g.computeBoundingSphere();return g;
  }
}

const district=[null,null,rainmill,schoolhouse,dungeon,emberCut,domain,...expansionA];
function court(theme,dir,full){
  const b=new Batch(),e=new Batch(),g=new Batch(),p=atmos[theme],rng=rand(theme*781+603);
  // Place coping along only the outer outline of the swept L, never through
  // a lane. Both arms extend to the 20 m seam with their straight tiles.
  for(const flip of [false,true])for(const side of [-1,1]){
    for(let j=0;j<(side<0?12:8);j++){
      const n=19-j*2,v=4.16*side;
      const x=dir*(flip?n:v),z=flip?v:n,cap=theme===2?0x754525:p[4];
      b.box(x,-.15,z,flip?1.991:.46,.82,flip?.46:1.991,cap);
      if(j%3===0){
        b.box(x,.46,z,.51,.87,.51,cap);
        b.box(x,.87,z,.57,.137,.57,p[3]);
      }
    }
  }
  if(theme===2)rainmillCorner(b,e,dir,p,rng,full,g);
  if(theme===5)emberCorner(b,e,dir,p,rng,full,g);
  if(theme===6)domainCorner(b,e,dir,p,rng,full,g);
  if(theme>=7&&theme<=11)expansionACorner(theme,b,e,dir,p,rng,full,g);
  if(theme>=12)chapterB.expansionCornerB?.(theme,b,e,g,dir,full,rng);
  if(theme===3||theme===4){
   const city=theme===3;
   for(let flip of [false,true]){
    const wall=(x,y,z,w,h,d,c)=>flip?b.box(dir*z,y,x,d,h,w,c):b.box(dir*x,y,z,w,h,d,c);
    for(let j=0;j<5;j++){
     const z=16-j*7;
     if(city){
      wall(-14,5.19,z,5,12.31,7,0xd1bba2);
      for(let n=0;n<3;n++){
       wall(-11.37,n*3.73+.12,z,.69,.32,7,0x758e87);
       for(let s of [-1,1]){
        wall(-11.38,n*3.73+1.95,z+s*1.41,.21,2.25,2.52,0x38505d);
        wall(-11.20,n*3.73+1.73,z+s*1.41,.29,.082,2.52,0x88948f);
        wall(-11.20,n*3.73+1.95,z+s*1.41,.29,2.25,.11,0x88948f);
       }
      }
      wall(-7.91,-.33,z,7.85,.41,7,0x8a7f71);
      wall(-5.3,.17,z,1.32,.61,6.98,0x497467);
      if(j%2===0){
       wall(-6.9,1.4,z,.4,3.72,.4,0x554637);
       g.piece('rock',dir*(flip?z:-6.9),4,flip?-6.9:z,4.44,3.87,4.48,0x446343);
      }
     }else{
      wall(-10,3.5,z,3.71,11.57,7,0x3e4a58);
      wall(-7.9,3.5,z,1.36,11.35,1.87,0x687077);
      for(let k=0;k<5;k++)wall(-7.83,k*2.18-.7,z,1.83,.37,2.15,0x81827e);
      for(let k=0;k<4;k++)b.piece('rock',dir*(flip?(z+rng()*3):-8.54),rng()*6,flip?-8.54:(z+rng()*3),3.78,6.44,3.9,0x464656);
      const x=dir*(flip?z:-6.7),zz=flip?-6.7:z;b.rod(x,1.48,zz,.15,3,.15,0x5e4333);
      e.piece('cone',x,3.07,zz,.74,1.32,.72,0xff9227);
     }
    }
   }
   if(!city)b.box(0,9.5,0,39,2.74,39,p[5]);
   b.box(11.9*dir,-.5,11.9,16,1,16,p[4]);
   for(let j=0;j<8;j++){
    const x=dir*(7.5+rng()*11),z=7.5+rng()*11;
    b.piece('rock',x,.4,z,4,city?2:5,5,city?0x465d3f:p[5]);
   }
  }
  return [b,e,g];
}
function tile(theme,v,full,withRoad=true) {
  const b=new Batch(),e=new Batch(),g=new Batch(),p=atmos[theme],rng=rand(4309+theme*977+v*564);
  if(withRoad)b.box(0,-.48,0,7.995,.925,8,p[5]);
  if(v!==-1){
    if(theme>=12)chapterB.expansionB(theme,b,e,g,v,full,rng);
    else district[theme](b,e,v,p,rng,full,g);
  }
  return [b,e,g];
}

function object(type,theme,rare=false){
  const p=atmos[theme],dark=0x282434;
  const b=new Batch(),e=new Batch();
  const stone=0x66645b,brass=0xcc9952,jade=0x287976,ivory=0xe5d8af,red=0x903f2d,cyan=0x72dfda;
  if(type==='idol'){
    b.rod(0,.18,0,1.39,.34,1.24,stone);
    b.piece('rock',0,.78,0,1.29,1.17,.82,jade);
    b.piece('rock',0,1.57,0,1.47,1.18,.89,stone);
    b.beam(-.70,1.69,.40,.70,1.69,.40,.15,brass);
    for(const k of [-1,1]){
      b.piece('cone',k*.51,2.16,.02,.34,.65,.34,jade,0,0,-k*.42);
      e.box(k*.34,1.56,.50,.17,.10,.05,0xffbb59,0,0,k*.17);
    }
    b.box(0,1.28,.45,.61,.14,.09,red);return [b,e];
  }
  if(type==='mimic'){
    b.box(0,.22,0,1.72,.43,.98,0x6f4231);
    b.box(0,.59,-.114,1.73,.20,.86,red,.24);
    for(let i=-3;i<=3;i++)b.piece('cone',.21*i,.46,.42,.15,.23,.15,ivory,0,0,PI);
    for(const k of [-1,1]){
      b.beam(k*.44,.19,.03,k*.81,.09,.50,.10,brass);
      e.box(k*.26,.60,.42,.14,.09,.05,0xffbd52);
    }
    return [b,e];
  }
  if(type==='lantern'){
    b.piece('rock',0,1.60,0,1.47,.86,.8,jade);
    b.rod(0,2.04,0,1.39,.14,.83,brass);
    b.piece('cone',0,2.25,0,.52,.48,.52,brass);
    for(const k of [-1,1]){
      b.beam(k*.42,2.01,0,k*.72,1.30,0,.07,brass);
      e.ring(k*.33,1.64,.42,.32,.32,.62,cyan);
    }
    b.beam(-.57,1.32,.39,.57,1.32,.39,.07,brass);
    e.box(0,1.51,.45,.24,.17,.08,cyan,0,0,.78);
    return [b,e];
  }
  if((theme>=7&&expansionObstacle(type,theme,rare,b,e,p))||obstacle(type,theme,rare,b,e,p))return [b,e];
  if(type==='gem'){
    e.box(0,0,0,.42,.42,.42,0x53faff,.62,.55,PI/4);
    e.ring(0,0,0,.85,.85,.64,0xeeffff);
    e.box(-.12,.14,.25,.09,.09,.09,0xffffff,0,0,PI/4);
  }else if(type==='coin'){
    b.disk(0,0,0,.59,.59,.144,0xde7e15);
    for(const s of [-1,1]){
      e.ring(0,0,s*.063,.58,.58,.59,0xffdf60);
      e.box(0,0,s*.081,.217,.225,.026,0xffdf52,0,0,PI/4);
      e.box(0,0,s*.099,.087,.089,.019,0xdf8621,0,0,PI/4);
      e.box(-.147,.157,s*.09,.095,.066,.02,0xfff4a5,0,0,PI/4);
    }
  }else if(['shield','boost','magnet'].includes(type)){
    const col={shield:0x35ffe1,boost:0xffbe3d,magnet:0xe697ff}[type];
    b.disk(0,0,0,1.08,1.08,.164,dark);
    e.ring(0,0,.056,1.1,1.1,1.05,col);
    if(type==='shield'){
      for(const s of [-1,1]){
        e.beam(s*.247,.17,.115,0,.265,.115,.078,col);
        e.box(s*.247,.032,.115,.072,.32,.072,col);
        e.beam(s*.247,-.106,.115,0,-.333,.115,.078,col);
      }
      e.box(0,-.028,.112,.21,.17,.059,0xe7fffc,0,0,PI*.25);
    }else if(type==='boost'){
      for(const s of [-1,1]){
        e.beam(-.24,s*.126-.076,.115,0,s*.126+.11,.115,.094,col);
        e.beam(.24,s*.126-.076,.115,0,s*.126+.11,.115,.094,col);
      }
    }else{
      e.piece('arch',0,-.057,.117,.53,.55,.96,col,0,0,PI);
      for(const s of [-1,1]){
        e.box(s*.234,.019,.117,.104,.21,.114,col);
        e.box(s*.234,.203,.117,.104,.132,.114,0xe6fbff);
      }
    }
  }
  return [b,e];
}

const pickupKinds=new Set(['coin','shield','boost','magnet']);
const hazardKinds=new Set(['low','high','block','slam']);
const shownKinds=new Set([...pickupKinds,...hazardKinds,'turn','finish','checkpoint']);
// Both authored charts and the endless track maintain rows sorted by d.
// Search using the existing comparisons at the edges to preserve exact float cutoffs.
function firstRow(rows,skip){
  let lo=0,hi=rows.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(skip(rows[mid].d))lo=mid+1;else hi=mid;
  }
  return lo;
}
function skyDome(){
  return new T.Mesh(new T.SphereGeometry(151,28,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,fog:false,uniforms:{uLow:{value:new C()},uHigh:{value:new C()},uWarm:{value:new C()}},
    vertexShader:`varying vec3 vRay;
    void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vRay;uniform vec3 uLow,uHigh,uWarm;
    void main(){
      vec3 d=normalize(vRay);
      float horizon=clamp((d.y-.015)*1.33,0.,1.);
      float view=dot(d,normalize(vec3(-.42,.54,-.85)));
      vec3 tint=mix(uLow,uHigh,sqrt(horizon));
      tint+=uWarm*(.41*pow(max(view,0.),6.)+.38*pow(max(view,0.),52.)+smoothstep(.9955,.9965,view));
      float a=atan(d.x,d.z);
      float ridge=.049+.018*cos(10.*a)+.025*sin(8.*a)+.012*sin(22.*a)+.007*cos(67.*a);
      tint=mix(.78*uLow,tint,smoothstep(ridge-.001,ridge+.001,d.y));
      gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }));
}
// A fixed eclipse behind the final arena, separate from the sky shader used
// by the other tracks. The halo is one transparent quad, with no bloom pass.
function citadelSky(){return new T.Mesh(new T.PlaneGeometry(34,34),new T.ShaderMaterial({
 side:T.DoubleSide,depthWrite:false,transparent:true,
 vertexShader:`varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 vP;void main(){
  float r=length(vP), a=atan(vP.y,vP.x);
  float jag=.011*(sin(a*21.)+.4*sin(a*47.));
  float dark=1.-smoothstep(.49,.507,r);
  float corona=1.-smoothstep(.011,.078,abs(r-.513+jag*.3));
  float haze=exp(-abs(r-.526)*9.)*(1.-smoothstep(.83,1.,r));
  float rim=corona*(.83+.13*cos(a*13.)+.065*sin(a*29.));
  vec3 tint=mix(vec3(.63,.034,.017),vec3(1.55,.33,.12),rim);
  tint=mix(tint,vec3(.018,.003,.017),dark);
  gl_FragColor=vec4(tint,max(dark,.79*haze+.29*rim));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
}));}
function citadelMagma(){
  const n=128, data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=T2*i/n,z=T2*j/n;
    const a=Math.sin(x*4+3*Math.sin(z*2))+Math.cos(z*3+Math.sin(x*5));
    const b=Math.sin(z*8+x*3+1.2*a)+.36*Math.sin(z*11-x*7);
    const f=clamp(.5+.26*a+.24*b),vein=1-smoothstep(.06,.25,Math.abs(a+.18*b));
    const hot=clamp(f*.33+vein*.83), k=(i+n*j)*4;
    data[k]=64+191*hot;data[k+1]=9+147*hot*hot;
    data[k+2]=13+42*hot*hot*hot;data[k+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(9,9);
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.needsUpdate=true;
  return new T.Mesh(new T.PlaneGeometry(230,230).rotateX(-PI*.5),new T.MeshBasicMaterial({map,color:0xffd5af}));
}
export function createEnvironment(scene,track,quality='high',{distance=0}={}){
  const group=new T.Group();scene.add(group);group.name='Jayden | district';
  const low=quality==='low',high=quality==='high',ahead=low?80:high?120:96;
  const assets=new Map(),stat=[],dyn=[],floors=new Map();
  const infinite=track.level===0,temple=infinite||track.level===1,race=track.race===true,width=track.roadWidth||8;
  let epoch=0,disposed=false;
  const paletteWindow=d=>new Set([track.themeAt(d-72),track.themeAt(d+ahead+104)]);
  let rowTrack=null,rowCache=new WeakMap(),finishRow=null;
  const shiftedAnchor={x:0,y:0,z:0,yaw:0};
  const weather=grain(rand(768),128,22);
  const stone=new T.MeshLambertMaterial({vertexColors:true,map:weather});
  const lit=new T.MeshBasicMaterial({vertexColors:true});
  const relics=createRelics(T,{temple}),routes=createFloors(T);
  const greens=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const prime=paletteWindow(distance);
  const ready=Promise.all([relics.ready,...Array.from(prime,t=>routes.get(t)?.ready??true)]).then(xx=>xx.every(Boolean));
  const carved=relics.stone.clone();carved.vertexColors=true;
  const gorge=!race&&(temple||track.level===2||track.level===5)
    ?makeGorge({Batch,rand,stat,place,make,relics,low,high,group,drop}):null;
  const m=new T.Matrix4(),pos=new T.Vector3(),rot=new T.Quaternion(),sz=new T.Vector3();
  function make(geo,mat,layer,size=48){
    const mesh=new T.InstancedMesh(geo,mat,size);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count=0;mesh.visible=false;
    // Refit bounds for static batches when the eight-meter window changes.
    // Moving pickups are much smaller and stay uncullable to avoid per-frame refits.
    mesh.frustumCulled=layer===stat;
    group.add(mesh);layer.push(mesh);return mesh;
  }
  function drop(mesh,layer){
    const i=layer.indexOf(mesh);if(i!==-1)layer.splice(i,1);
    mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();
  }
  function batch(key,layer,build){
    if(!assets.has(key)){
      const [b,e,g]=build(),a=[];
      if(b.i.length){
        const hazard=/^(tile|court|row(block|low|high|slam|turnL|turnR|checkpoint|finish))/.test(key);
        const mesh=make(b.output(),hazard?carved:stone,layer);
        mesh.castShadow=mesh.receiveShadow=high&&hazard;
        a.push(mesh);
      }
      if(e.i.length)a.push(make(e.output(),lit,layer));
      if(g?.i.length)a.push(make(g.output(),greens,layer));
      assets.set(key,{layer,a,last:epoch});
    }
    const entry=assets.get(key);entry.last=epoch;
    return entry;
  }
  function place(arr,p,dy=0,yaw=0,rz=0,size=1,rx=0,stretch=1){
    pos.set(p.x,(p.y||0)+dy,p.z);rot.setFromEuler(E.set(rx,p.yaw+yaw,rz,'YXZ'));sz.set(size*stretch,size,size/Math.cos(rx));
    m.compose(pos,rot,sz);
    for(const a of arr)a.setMatrixAt(a.count++,m);
  }
  function floor(theme){
    if(!floors.has(theme)){
      const mat=theme===1?relics.paving:theme<=6?routes.get(theme).material:makeExpansionFloor(T,theme,atmos[theme]);
      const g=new T.PlaneGeometry(width,8).rotateX(-PI*.5);
      const a=make(g,mat,stat);a.receiveShadow=high;
      floors.set(theme,[a]);
    }
    return floors.get(theme);
  }
  function close(layer){
    for(const a of layer){
      a.visible=!!a.count;
      if(a.count){
        a.instanceMatrix.needsUpdate=true;
        if(a.frustumCulled)a.computeBoundingSphere();
      }
    }
  }
  const dome=skyDome();
  dome.renderOrder=-200; dome.frustumCulled=false;group.add(dome);
  const fog=new T.Fog(0x91b487,low?12:18,ahead-9);scene.fog=fog;scene.background=fog.color;
  const hemi=new T.HemisphereLight(0xfff7eb,0x86a8bc,1.88),sun=new T.DirectionalLight(0xffe3ae,2.42);
  const rimlight=new T.DirectionalLight(0xd2fbff,.86);
  rimlight.position.set(-4,5,-7);
  group.add(hemi,sun,sun.target,rimlight);
  if(high){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-8,right:8,top:11,bottom:-11,near:.1,far:38});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias=.037;sun.shadow.bias=-.00031;
  }
  const water=new T.Mesh(new T.PlaneGeometry(300,300).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x375b46}));
  group.add(water);
  const lava=track.level===16?citadelMagma():null, eclipse=lava?citadelSky():null;
  if(lava){
    const anchor=track.frame(track.length+50,14);
    eclipse.position.set(anchor.x,20,anchor.z);eclipse.rotation.y=anchor.yaw;
    eclipse.renderOrder=-190;group.add(lava,eclipse);
  }
  const ashCount=low?44:high?236:115,points=new Float32Array(ashCount*3),rng=rand(678);
  for(let j=0;j<points.length;j+=3){points[j]=(rng()-.5)*44;points[j+1]=rng()*12;points[j+2]=(rng()-.5)*44;}
  const flecks=new T.BufferGeometry();flecks.setAttribute('position',new T.BufferAttribute(points,3));
  const moths=new T.Points(flecks,new T.PointsMaterial({size:.054,color:0xffce77,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending}));
  group.add(moths);
  let last=-10000,lastTrack=null,clock=0;
  let swept=-1;
  function sweep(d){
    const retained=paletteWindow(d);
    for(const [key,e] of assets)if(e.last+8<epoch){
      for(const mesh of e.a)drop(mesh,e.layer);
      // A row can still hold this entry across retries; a future draw rebuilds it.
      e.retired=true;assets.delete(key);
    }
    gorge?.sweep?.(epoch);
    if(infinite){
      for(const theme of routes.palettes())if(!retained.has(theme)){
        const arr=floors.get(theme);
        if(arr?.some(m=>m.count>0))continue;
        if(arr){for(const mesh of arr)drop(mesh,stat);floors.delete(theme);}
        routes.drop(theme);
      }
    }
  }
  function raceEdges(theme,variant,near){
    const [b,e,g]=theme===1?tile(1,-1,!low):tile(theme,variant,!low);
    if(!near){
      for(const side of [-1,1]){
        const border=side*3.96;
        b.box(border,.11,0,.12,.31,8,atmos[theme][4]);
        if(theme===1){
          b.box(side*4.28,.18,0,.44,.78,8,0x625c48);
          b.box(side*4.33,.61,variant%2?2.4:-2.4,.83,1.3,1.10,0x7b7051);
          b.box(side*4.32,1.31,variant%2?2.4:-2.4,.91,.19,1.20,0x9a8961);
          if(variant%3===0){
            b.piece('rock',side*5.7,-.48,1.35,2.2,3,4.8,0x4d5552);
            g.piece('rock',side*6.25,.74,-.3,2.55,2.7,3.1,0x506747);
          }
        }
      }
      for(const x of [-4,-2,0,2,4])e.box(x*8/width,.012,.17,.052,.013,1.82,theme===4?0x627c7d:0x9b855c);
    }
    return [b,e,g];
  }
  function raceCorner(theme,dir){
    const b=new Batch(),e=new Batch(),g=new Batch();
    b.box(0,-.38,0,width+1.9,.6,width+1.9,atmos[theme][5]);
    // Keep the landing cap 4 cm below the horizontal road. The old 4.5 mm
    // gap was smaller than a 24-bit depth-buffer step on distant turns.
    b.box(dir*.22,-.0525,.22,width+1.2,.025,width+1.2,atmos[theme][4]);
    return [b,e,g];
  }
  function precisionTile(p,d,theme){
    const b=new Batch(),e=new Batch(),g=new Batch(),pale=0xb9b5a6,dark=0x58534e,gold=0xe0b46f;
    for(const deck of precisionDecks(p,d)){
      const {x,width:w,lo,hi,role}=deck,len=hi-lo,mid=(hi+lo)/2;
      // The body ends well below the cap, not at its top. Overlapping
      // coplanar faces made the landing flash on some GPUs.
      b.box(x,-.42,mid,w-.06,.66,len-.03,dark);
      b.box(x,-.082,mid,w,.164,len,pale);
      if(role!=='runoff')b.box(x,-.92,mid,w*.68,.38,len*.76,0x71695d);
      const z=role==='launch'?lo+.27:hi-.22;
      if(role!=='runoff'){
        const railWidth=role==='launch'?1.50:w*.87, railX=role==='launch'?2*p.from:x;
        b.box(railX,.018,z,railWidth,.036,.19,gold);
      }
      if(role==='landing')for(const dx of [-.38,.38])
        b.box(x+dx*w,.009,mid,.055,.018,len-.48,0xd4c8a4);
    }
    // Canal tiles already have water outside the roadway. Continue that
    // surface across the broken bridge, safely below the playable deck.
    if(theme===7)quad(g,[-4.03,-1.39,-3.99],[4.03,-1.39,-3.99],[4.03,-1.39,3.99],[-4.03,-1.39,3.99],0x377d77);
    else if(theme>=8){
      // A recessed bed gives the jump a readable, contrasting drop rather
      // than exposing flat background fog at eye level.
      b.box(0,-5.45,0,8.65,.85,8,atmos[theme][5]);
      if(d===p.center+8){
        const endZ=p.gap===8?.60:-4;
        b.box(0,-2.98,endZ+.16,8.4,4.13,.32,atmos[theme][5]);
      }
      for(const side of [-1,1])
        b.box(side*4.27,-3.10,0,.18,4.4,8,atmos[theme][4]);
    }
    return [b,e,g];
  }
  function staticScene(s){
    epoch++;
    if(infinite)for(const theme of paletteWindow(s.distance))routes.get(theme);

    for(const mesh of stat)mesh.count=0;
    const ds=8*Math.floor(s.distance/8);
    const rows=s.track.rows,turns=[];
    for(let i=firstRow(rows,d=>d<=ds-46);i<rows.length&&rows[i].d<ds+ahead+30;i++){
      if(rows[i].type==='turn')turns.push(rows[i]);
    }
    for(let d=ds-24;d<=ds+ahead;d+=8){
      if(s.track.level===16 && d>=s.track.length-24)continue;
      const p=s.track.frame(d),theme=s.track.themeAt(d),near=turns.some(t=>Math.abs(t.d-d)<=16);
      const v=near?-1:(d/8)&(theme===6?31:15);
      const theta=Math.atan((roadHeight(track,d+4)-roadHeight(track,d-4))/8);
      p.y=roadHeight(track,d);
      const precision=track.precision?.find(q=>Math.abs(q.center-d)<=8);
      if(precision){
        if(theme>=7&&!near)
          place(batch('tile-precision-sides-'+theme+'-'+v,stat,()=>tile(theme,v,!low,false)).a,p);
        const key=[theme,precision.from,precision.to,precision.gap,d-precision.center].join(":");
        place(batch("tile-precision-"+key,stat,()=>precisionTile(precision,d,theme)).a,p);
        continue;
      }
      // Right-angle race landings overlap two perpendicular sets of tiles.
      // Separate their drawing planes at the crossing to avoid Z fighting.
      const seamOffset=race&&Math.abs(Math.sin(p.yaw))>.5?.018:0;
      place(floor(theme),p,seamOffset,0,0,1,theta);
      if(race){place(batch('tile-race-'+theme+'-'+v,stat,()=>raceEdges(theme,v,near)).a,p,0,0,0,1,theta,width/8);continue;}
      if(theme===1){gorge.active(d,p,theta,near,0,epoch);continue;}
      place(batch('tile'+theme+'-'+v,stat,()=>tile(theme,v,!low)).a,p);
    }
    if(s.track.level===16&&ds+ahead>=s.track.length-30){
      const p=s.track.frame(s.track.length-19);
      place(batch('arena-citadel',stat,()=>{
        const b=new Batch(),e=new Batch(),g=new Batch();
        chapterB.citadelArena(b,e,g,!low);return [b,e,g];
      }).a,p);
    }
    for(const corner of turns){
      const p=s.track.frame(corner.d), theme=s.track.themeAt(corner.d);
      if(race){place(batch('court-race-'+theme+'-'+corner.dir,stat,()=>raceCorner(theme,corner.dir)).a,p);continue;}
      if(theme===1){gorge.active(corner.d,p,0,true,corner.dir,epoch);continue;}
      place(batch('court'+theme+'-'+corner.dir,stat,()=>court(theme,corner.dir,!low)).a,p);
    }

    close(stat);last=ds;lastTrack=s.track;
  }
  // Render the pull in road coordinates. Only the simulation awards a coin.
  const pulled=new WeakSet();
  const sparks=make(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffeb89}),dyn,96);
  function sparkle(x,y,z,r){
    if(sparks.count>=sparks.instanceMatrix.count)return;
    m.makeScale(r,r*1.7,r).setPosition(x,y,z);
    sparks.setMatrixAt(sparks.count++,m);
  }
  function update(s,dt=1/60,motion=true){
    clock+=dt;track=s.track||track;
    if(rowTrack!==track){
      rowTrack=track;rowCache=new WeakMap();
      finishRow=Number.isFinite(track.length)&&track.level!==16?{type:'finish',d:track.length}:null;
    }
    const d=s.distance||0, theme=track.themeAt(d), p=atmos[theme], center=track.sample(d);
    if(lastTrack!==track || Math.floor(d/8)*8!==last)staticScene(s);
    const delta=track.level===0?clamp((d-384*Math.round(d/384)+24)/48):0;
    let a=theme,b=theme,t=0;
    if(track.level===0&&d>350&&delta>0&&delta<1){a=track.themeAt(d-24);b=track.themeAt(d+24);t=ease(delta);}
    const mix=(c,index)=>c.copy(rgb(atmos[a][index])).lerp(rgb(atmos[b][index]),t);
    mix(fog.color,0);mix(dome.material.uniforms.uLow.value,0);mix(dome.material.uniforms.uHigh.value,1);mix(dome.material.uniforms.uWarm.value,2);
    dome.position.set(center.x,0,center.z);water.position.set(center.x,-1.76,center.z);
    water.visible=theme<=6&&![1,2,5].includes(theme);
    if(lava){
      lava.position.set(center.x,-4.7,center.z);
      lava.material.map.offset.set(center.x*9/230 + (motion ? clock*.008:0),-center.z*9/230);
    }
    gorge?.step(clock,center,theme);
    if(water.visible) water.material.color.copy(rgb([0,0x2b5349,0x427873,0x677379,0x0c1d29,0xeb5112,0x280e49][a])).lerp(rgb([0,0x2b5349,0x427873,0x677379,0x0c1d29,0xeb5112,0x280e49][b]),t);
    sun.position.set(center.x+5.5,12,center.z+8.5);sun.target.position.set(center.x,0,center.z);
    sun.color.set(0xfff4e7).lerp(rgb(p[2]),.385);
    moths.material.color.set(p[2]);moths.position.set(Math.floor(center.x/35)*35+17,Math.sin(clock*.9)*.34,Math.floor(center.z/35)*35+17);
    moths.rotation.y=clock*.019;
    for(const a of dyn)a.count=0;
    const runner=track.sample(d,s.x||0);
    runner.y=roadHeight(track,d)+(s.jumpHeight||0)+(s.slide ? .46 : 1.02);
    const speed=Math.max(5,s.speed||9);
    const reach=clamp(speed*.78,7,11);
    function draw(r){
      const dist=r.d-d;
      let type=r.type;
      if(r.hit&&motion&&dist<=0&&dist>-speed*.18&&pulled.has(r)){
        const t=-dist/(speed*.18);
        for(let i=0;i<8;i++){
          const a=i*PI/4+.3,dx=(.29+.52*t)*Math.cos(a);
          sparkle(runner.x+dx*Math.cos(runner.yaw),runner.y+(.34+.56*t)*Math.sin(a),
            runner.z-dx*Math.sin(runner.yaw),.06*(1-t));
        }
      }
      if(r.hit||dist<-12||dist>ahead||!shownKinds.has(type))return;
      let data=rowCache.get(r);
      if(!data){
        if(type==='turn')type=r.dir===1?'turnR':'turnL';
        const pickup=pickupKinds.has(type),theme=pickup?1:track.themeAt(r.d);
        const model=r.hazard||type;
        const mesh=batch('row'+model+theme+(r.rare?'*':''),dyn,()=>object(model,theme,r.rare));
        // A full-width collision row must look like one continuous obstacle.
        // Duplicating the solo gate put its decorative posts in the inner lanes
        // and made one jump hazard read as two independent swinging logs.
        const wide=race&&hazardKinds.has(type)&&type!=='block'&&!r.hazard&&r.lanes?.length===track.lanes.length;
        const lanes=pickup||type==='block'||r.hazard?r.lanes:[0],baseY=roadHeight(track,r.d);
        const stretch=wide?width/6.35:1;
        const placements=lanes.map(lane=>{
          const anchor=track.frame(r.d,lane*2);anchor.y=baseY;
          return {lane,anchor};
        });
        data={type,pickup,theme,model,mesh,placements,stretch,wide};rowCache.set(r,data);
      }
      type=data.type;
      const {pickup,theme,model,placements,stretch,wide}=data;
      if(data.mesh.retired)data.mesh=batch('row'+model+theme+(r.rare?'*':''),dyn,()=>object(model,theme,r.rare));
      data.mesh.last=epoch;const mesh=data.mesh.a;
      for(const {lane,anchor:at} of placements){
        let anchor=at,y=0,rotation=0,roll=0,size=1;
        if(r.hazard==='lantern'&&motion)roll=.075*Math.sin(clock*5+r.id);
        if(r.hazard==='idol'&&motion)rotation=.12*Math.sin(clock*2.6+r.id);
        if(r.hazard==='mimic'&&motion)size=1+.035*Math.sin(clock*7+r.id);
        if(pickup){
          y=(r.y||.9)+.064*Math.sin(3*clock+r.d*.34);
          rotation=type==='coin'?1.46*clock+r.d*.093:.23*Math.sin(3*clock);
          if(type==='coin'&&s.encounter?.kind==='gold'&&r.d<=s.encounter.end){
            size=1.32;
            if(motion)roll=.23*Math.sin(5*clock+r.d);
          }
          if(type==='coin'&&s.magnet>0&&dist>=0&&dist<reach){
            // Fade out the attraction for rows beyond the timer's remaining range.
            const strength=ease(clamp((s.magnet-dist/speed)/.09))*ease(clamp((8-s.magnet)/.14));
            const t=1-dist/reach;
            const pull=strength*ease(t);
            if(pull>0){
              pulled.add(r);
              const startY=anchor.y+y;
              const lift=motion?1.06:.22;
              const side=motion ? .58*strength*Math.tanh((2*lane-s.x)*2):0;
              const dx=side*Math.cos(runner.yaw),dz=-side*Math.sin(runner.yaw);
              if(motion&&!low){
                for(let k=1;k<=7;k++){
                  const u=t-.035*k;
                  if(u<=0)break;
                  const f=strength*ease(u),bend=Math.sin(PI*u);
                  sparkle(anchor.x+(runner.x-anchor.x)*f+dx*bend,
                    startY+(runner.y-startY)*f+lift*strength*Math.sin(PI*u),
                    anchor.z+(runner.z-anchor.z)*f+dz*bend,.049*(1-k/8)*Math.min(1,4*t)*strength);
                }
              }
              anchor=Object.assign(shiftedAnchor,at);
              anchor.x+=(runner.x-anchor.x)*pull+dx*Math.sin(PI*t);
              anchor.z+=(runner.z-anchor.z)*pull+dz*Math.sin(PI*t);
              anchor.y=startY+(runner.y-startY)*pull+lift*strength*Math.sin(PI*t);
              y=0;
              if(motion){
                rotation+=T2*pull;
                roll=.5*Math.sin(PI*t)*strength;
              }
              size=1-.89*strength*ease(clamp((t-.42)/.58));
            }
          }
        }else if(hazardKinds.has(type)){
          if(type==='slam'){
            y=.059*Math.sin(22*clock);size=1+Math.sin(clock*7)*.032;
          }else if(type==='low'&&theme===1){
            // The six-lane crossbar lowers evenly to show every lane is
            // blocked; only the narrow solo column topples sideways.
            if(wide)y=.90*ease(clamp((dist-12)/13));
            else{roll=ease(clamp((dist-12)/13))*1.12;y=3.06*Math.sin(roll)-.29*(1-Math.cos(roll));}
          }else if(type==='high'&&(theme===4||theme===6)){
            y=ease(clamp((dist-8)/12))*(.94+.4*Math.sin(3.1*clock+r.id));
          }else if(theme===4&&(type==='block'||type==='low')){
            y=ease(clamp((dist-9)/12))*3.85;
          }
          // Keep the runner visible after crossing rather than passing the
          // follow camera through opaque barriers.
          if(type==='high'&&dist<0){if(dist<=-1)continue;y-=ease(clamp(-dist/.95))*6.4;}else if(dist<-.17)y-=ease(clamp((-dist-.17)/1.5))*5.8;
          if(dist<-2.7)continue;
        }
        place(mesh,anchor,y,rotation,roll,size,0,stretch);
      }
    }
    const raceGems=[];
    if(race)for(let i=firstRow(track.rows,x=>x<d-4);i<track.rows.length&&track.rows[i].d<d+ahead;i++)if(track.rows[i].type==='raceGem')raceGems.push(track.rows[i]);
    for(const gem of race?raceGems:(s.encounter?.gems??[])){
      if(gem.done)continue;
      const mesh=batch('skyGem',dyn,()=>object('gem',1));
      for(const lane of gem.lanes){
        const p=track.sample(gem.d,2*lane);p.y=roadHeight(track,gem.d);
        place(mesh.a,p,(race?1.65:2.14)+(motion ? .08*Math.sin(clock*4):0),motion ? .45*Math.sin(clock*3):0,motion?clock*.9:0);
      }
    }
    const rows=track.rows,trail=Math.max(12,speed*.18);
    for(let i=firstRow(rows,x=>x-d < -trail);i<rows.length&&rows[i].d-d<=ahead;i++)draw(rows[i]);
    if(finishRow)draw(finishRow);
    close(dyn);
    // Evict only once after both static and dynamic batches have marked use.
    if(swept!==epoch){sweep(d);swept=epoch;}
  }
  function dispose(){
    if(disposed)return;disposed=true;
    scene.remove(group);if(scene.fog===fog)scene.fog=null;if(scene.background===fog.color)scene.background=null;
    for(const mesh of [...stat,...dyn]){mesh.geometry.dispose();mesh.dispose();}
    sparks.material.dispose();
    routes.destroy();greens.dispose();
    for(const [theme,[mesh]] of floors)if(theme>=7){mesh.material.map.dispose();mesh.material.dispose();}
    gorge?.dispose();carved.dispose();relics.destroy();
    for(const mesh of [dome,moths,water]){mesh.geometry.dispose();mesh.material.dispose();}
    if(lava) {
      lava.material.map.dispose();lava.material.dispose();lava.geometry.dispose();
      eclipse.material.dispose();eclipse.geometry.dispose();
    }
    sun.shadow.dispose();weather.dispose();stone.dispose();lit.dispose();
    assets.clear();floors.clear();stat.length=dyn.length=0;rowCache=new WeakMap();finishRow=null;rowTrack=lastTrack=null;
  }
  const stats=()=>({level:track.level, disposed, palettes:routes.palettes(),
    staticBatches:stat.length,dynamicBatches:dyn.length,
    visibleInstances:[...stat,...dyn].reduce((n,m)=>n+m.count,0),
    geometryBytes:[...stat,...dyn].reduce((n,m)=>n+(m.geometry.index?.array.byteLength??0)
      +Object.values(m.geometry.attributes).reduce((b,a)=>b+(a.array?.byteLength??0),0)
      +m.instanceMatrix.array.byteLength,0)});
  return {update,dispose,ready,stats,lighting:{sun,hemi,sky:dome,fog,rimlight,water}};
}
