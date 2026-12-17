// A drowned aqueduct with two broken bridges, a collapsed sanctuary and a
// stair-step spillway. All props are generated here from the authored route
// score. No unbounded caching of distance-indexed geometry.
import * as T from 'three';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos;
const col=new T.Color();
const LIME=0x869855, MOSS=0x596f33, STEM=0x463f24, STONE=0xb5a88b, DARK=0x534f3f;
const tint=(c,f)=>new T.Color(c).multiplyScalar(f);
const cross=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3();
function tri(b,a,c,d,color,ao=.84) {
  const N=cross.crossVectors(v1.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]),v2.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize();
  const start=b.p.length/3;
  col.set(color);
  let j=0;
  for(const p of [a,c,d]){
    b.p.push(...p); b.n.push(N.x,N.y,N.z);
    const w=j++===0?ao:1;
    b.c.push(w*col.r,w*col.g,w*col.b);
    b.u.push((Math.abs(N.x)<.68?p[0]:p[2])*.33,(Math.abs(N.y)<.68?p[1]:p[2])*.33);
  }
  b.i.push(start,start+1,start+2);
}
function quad(b,a,c,d,e,color){tri(b,a,c,d,color);tri(b,a,d,e,color);}
function tileRuin(b,x,y,z,w,h,d,c,r,cut=.115){
  // Chamfered, individually eroded corners. Exposed edges catch the sun.
  const k=Math.min(w,d)*cut;
  const poly=[[-w/2+k,-d/2],[-w/2,-d/2+k],[-w/2,d/2-k],[-w/2+k,d/2],[w/2-k,d/2],[w/2,d/2-k],[w/2,-d/2+k],[w/2-k,-d/2]];
  const bottom=poly.map(([u,v])=>[x+u,y-h/2,z+v]),top=poly.map(([u,v])=>[x+u*.99+r()*.022,y+h/2-(r()*.027),z+v*.99+r()*.022]);
  for(let j=0;j<8;j++){
    const n=(j+1)%8;
    quad(b,bottom[j],bottom[n],top[n],top[j],tint(c,.91+r()*.2));
    tri(b,top[j],top[n],[x,y+h/2,z],c);
    tri(b,bottom[j],[x,y-h/2,z],bottom[n],DARK);
  }
}
function strata(b,x,y,z,w,h,d,r,base=0x54584b,moss=MOSS,n=9){
  // Stratified rock buttresses, laid from bedrock to crown, not decorative
  // floating boulders. Variable radial profile provides clean silhouettes.
  let lower;const skew=r()*.27,start=r()*TAU;
  for(let i=0;i<5;i++){
    let ring=[];
    for(let j=0;j<n;j++){
      const a=start-TAU*j/n,rad=[.99,1,.81,.84,.49][i]*(.8+r()*.24);
      ring.push([x+w*(cos(a)*rad+skew*(1-i*.25)),y+h*([0,.41,.69,.88,1][i]-r()*(i===4?.042:.11)),z+d*sin(a)*rad]);
    }
    if(lower)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      const t=i===4&&r()>.23?moss:base;
      tri(b,lower[j],lower[k],ring[k],tint(t,.44+.62*i/4+r()*.42),.62);
      tri(b,lower[j],ring[k],ring[j],tint(t,.44+.62*i/4+r()*.42),.68);
    }
    lower=ring;
  }
  for(let j=0;j<n;j++)tri(b,lower[j],lower[(j+1)%n],[x,y+h*1.01,z],moss);
}
function leaflet(b,o,a,size,c,drop=0){
  const dx=cos(a)*size,dz=sin(a)*size,pt=(k,l,h)=>[o[0]+dx*k-dz*l,o[1]+size*(h-k*drop),o[2]+dz*k+dx*l];
  const A=pt(.31,-.115,.28),B=pt(.34,.088,.25),C=pt(.53,0,.38),D=pt(.81,-.08,.26),E=pt(.76,.083,.24),F=pt(1,0,.12);
  tri(b,o,C,A,c,.4);tri(b,o,B,C,tint(c,.73),.52);
  tri(b,C,D,A,c);tri(b,B,E,C,tint(c,1.2));tri(b,D,C,F,c);tri(b,C,E,F,tint(c,.66));
}
function rosette(g,x,y,z,r,s=1,n=9){
  for(let j=0;j<n;j++)leaflet(g,[x,y,z],j*2.398+r()*.25,s*(.51+.7*r()),tint([0x75884a,0x426942,0x355e44,0x78904d][j%4],.62+r()*.82),r()*.69-.56);
}
function creeper(b,g,x,y,z,len,r,full){
  const n=full?Math.ceil(len*2.85):Math.ceil(len*1.4),phase=r()*TAU;
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n;
    const x0=x+.09*sin(6*u+phase),x1=x+.09*sin(6*v+phase),dy=len*u;
    b.beam(x0,y-dy,z,x1,y-len*v,z,.03,STEM);
    leaflet(g,[x0,y-dy,z],i*2.34,.16+.39*r(),r()>.46?LIME:MOSS,.88);
  }
}
function banyan(b,g,x,y,z,s,r,full){
  const side=Math.sign(x),branch=(X,Y,Z,X1,Y1,Z1,W)=>b.beam(x+s*X,y+s*Y,z+s*Z,x+s*X1,y+s*Y1,z+s*Z1,s*W,0x4d3d28,s*W,'taper');
  strata(b,x,y-5*s,z,2.15*s,5.30*s,1.98*s,r,0x635b49,0x5e6b35,7);
  branch(0,-.86,0,.18*side,3,.4,.89);branch(.18*side,2.8,.4,-.5*side,5.2,-.2,.73);
  for(let j=0;j<5;j++){
    const a=TAU*j/5+.44;
    branch(1.33*cos(a),-.14,1.33*sin(a),0,1.12,.12,.56);
    const endx=-.5*side+2.92*cos(a),endz=2.65*sin(a),ey=6.1+r()*2;
    branch(-.5*side,4.69,-.2,endx,ey,endz,.41);
    const xx=x+s*endx,yy=y+ey*s,zz=z+endz*s;
    for(let k=0;k<(full?3:2);k++){
      const cx=xx+(r()-.5)*s*2,cz=zz+(r()-.5)*s*2;
      strata(g,cx,yy-.76*s,cz,2.43*s,1.7*s,2.33*s,r,0x205336,k?0x577e36:0x789337,7);
      if(full)rosette(g,cx-side*s,yy,cz+s,r,1.3*s,7);
    }
    if(j<2&&full)creeper(b,g,xx,yy,zz,1+r()*2.9,r,true);
  }
}
function tower(b,g,x,y,z,w,h,r,full){
  const H=Math.max(0,h-2.4), k=Math.max(2,Math.ceil(H/2));
  tileRuin(b,x,y+.45,z,w*1.46,1.02,w*1.42,DARK,r);
  tileRuin(b,x,y+1.12,z,w*1.29,.37,w*1.29,STONE,r);
  for(let i=0;i<k;++i){
    const ww=w*(1-i*.23/k),yy=y+1.31+H*(i+.5)/k;
    tileRuin(b,x,yy,z,ww,H/k-.014,ww,tint(STONE,.64+r()*.52),r,.16);
    if(full&&H>4){
      for(const d of [-1,1])b.box(x+ww*.284*d,yy,z+ww*.485,.087,H/k-.04,.085,DARK);
      b.box(x,yy,z+ww*.47,.12,H/k-.08,.14,0xcab87c);
    }
  }
  tileRuin(b,x,y+h-.92,z,w+.19,.38,w+.19,DARK,r);
  tileRuin(b,x,y+h-.56,z,w*1.25,.38,w*1.23,STONE,r);
  tileRuin(b,x,y+h-.22,z,w*1.31,.29,w*1.31,MOSS,r);
  if(full)rosette(g,x,y+h-.1,z,r,w*.67);
}
function gate(b,g,x,y,z,r,full){
  for(const s of [-1,1]){
    tower(b,g,x+s*5.12,y-.62,z,2.46,8.2,r,full);
    for(let j=0;j<3;j++)tileRuin(b,x+(4.39-j*.54)*s,y+6.31+j*.4,z,2,.45,2.13,STONE,r);
  }
  for(let j=-2;j<=2;j++)tileRuin(b,x+2.56*j,y+8.01,z,2.55,1.08,3.19,STONE,r);
  for(let i=0;i<3;i++){
    const half=3-i;
    for(let j=-half;j<=half;j++)tileRuin(b,x+j*2.02,y+8.89+i*.55,z,2.00,.57,3-.42*i,i===2?MOSS:i?STONE:DARK,r);
  }
  b.disk(x,y+8.4,z+1.66,2.8,2.8,.21,DARK);b.ring(x,y+8.4,z+1.8,2.58,2.58,1.4,0xae853e);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    b.box(x+.79*sin(a),y+8.4+.79*cos(a),z+1.873,.21,.48,.25,0xc7a751,0,0,-a);
  }
  b.disk(x,y+8.4,z+1.91,1.08,1.08,.28,0xd8bd6b);
  for(let i=0;i<14;i++){
    const dx=(r()-.5)*11;
    if(Math.abs(dx)<1.39)continue;
    creeper(b,g,x+dx,y+8.73,z+1.65,.74+r()*2.9,r,full);
    if(full)rosette(g,x+dx,y+8.69,z+1.3,r,1.15);
  }
}
function deck(b,g,r,full,kind,ix){
  // Narrow coping stones, broken edges and runoff vegetation delineate the
  // width of the road without rails on every metre of its length.
  b.box(0,-.61,0,7.98,1.17,8,0x615945);
  for(const side of [-1,1]){
    if(kind===98)continue;
    const open=kind>=3||((ix+side+10)%9<3);
    for(let i=0;i<4;i++){
      const z=-3+i*2, x=side*(3.81+.04*r()),h=.32+.13*r();
      tileRuin(b,x,.065-h*.5+r()*.06,z,.53,h,1.98,tint(STONE,.69+r()*.63),r);
      if(!open&&i!==((ix+side+5)%4)){
        tileRuin(b,x,.22,z,.49,.45,1.95,DARK,r);
        tileRuin(b,x,.5,z,.68,.17,1.99,tint(STONE,.8+r()*.35),r);
      }
      if(full&&r()<.52)rosette(g,side*3.5,.018,z+(r()-.5),r,.46+r()*.44,7);
      if(full)for(let q=0;q<4;q++){
        const a=side*(3.12+r()*.55),R=.05+r()*.20;
        b.piece('rock',a,.012,z+(r()-.5)*1.85,R,R*.77,R*.86,tint(0x897e60,r()+.47),r(),r(),r());
      }
    }
    if(open&&kind===3){
      for(const z of [-4,0]){
        const x=side*3.78;
        b.rod(x,.26,z,.19,1.52,.19,0x493922);
        for(const y of [.64,.81,.91])b.rod(x,y,z,.23,.067,.23,0xac7b47);
        for(const y of [.84,.5]){
          for(const j of [-1,1])b.beam(x,y,z+(j+1)*2,x,y-.29,z+2,.066,0xad9455,.066,'rod');
        }
      }
    }
  }
}

function sanctuary(B,g,ix,r,full){
 const slopeSide=ix<7?-1:1;
 for(const side of [-1,1]){
   const s=side,close=s===slopeSide;
   if(close){
     strata(B,11*s,-18,0,6.9,17.7+r()*1.23,7,r,0x585448,0x728258);
     for(let i=0;i<4;i++){
       let x=(5.17+r()*1.76)*s,z=-3.83+r()*7;
       strata(B,x,-1.53,z,.69+r()*1.52,1.99+r()*.88,1.28,r,0x746f56);
       rosette(g,x,.74,z,r,1.4+r(),full?12:6);
     }
     if(ix===0||ix===5||ix===11||ix===15)banyan(B,g,6.91*s,-.4,-.62,1.13,r,full);
     else if(ix===2||ix===6||ix===10||ix===13){
       tower(B,g,5.07*side,-.9,1.17,1.29,3.85+r()*3,r,full);
       tower(B,g,7.31*side,-.3,-1.21,1.36,3.91,r,full);
       if(full)B.piece('rod',6.91*side,1.31,1.62,.96,5.3,.96,0x9e9076,.42,.6,s*.93);
     }
   }
   if(ix%3===1||ix%5===0){
     const x=(22+r()*12)*s;
     strata(B,x,-17,0,10+r()*4,26+r()*23,11,r,0x545f54,0x627a3c);
     strata(B,x+s*15,-20,-4,15+r()*8,36+r()*32,16,r,0x304d49,0x426347);
     if(full){
       for(let i=0;i<4;i++){
         const px=(Math.abs(x)-6.6+r()*4)*s;
         strata(g,px,-18,(r()-.5)*10,4,22+r()*3.8,3.6,r,0x375640,0x698040,7);
       }
     }
   }
 }
}
function cascade(b,w,g,s,r,full){
 // The black rock shelf underneath the lip continues into the plunge pool.
 const spine=s*14.19;
 strata(b,spine+s*1.21,-19,0,8.4,29.8,8.67,r,0x48554d,0x829139,13);
 strata(b,s*19,-17,-3,7,36,6.1,r,0x495445,0x788943);
 for(const t of [-1,1]){
   strata(b,s*9.59,-19,t*4.6,4.07,28.3+r()*2.8,2.35,r,0x445344,0x7e9546);
   if(full)banyan(b,g,s*10.2,8.96,t*4.9,.88,r,true);
   for(let j=0;j<5;j++)creeper(b,g,s*(8.49+1.6*r()),9.18,3.62*t+r(),2+4.8*r(),r,full);
 }
 tileRuin(b,s*10.63,10.24,0,5.3,1.11,8,0x61734a,r);
 for(const z of [-3.08,3.08])tower(b,g,s*9.7,10.61,z,1.24,4.25,r,full);
 for(let j=0;j<7;j++){
    const z=(j%2?1:-1)*(2.24+r()*.9),x=s*(6.47+r()*.6);
    strata(b,x,-18,z,1.47,19+r()*7,.76+r()*.45,r,0x3e554c,0x5f884c,9);
  }
 for(let j=0;j<17;j++){
   const z=(j-8)*.35,off=.12*r(),width=.37+r()*.21;
   const point=(q,z0)=>[s*(9.24+off-2.34*(1-(1-q)**5)-.85*q-.14*sin(5*q+z)+.32*sin(11*z)*q),11.08-27.3*q*q,z0+sin(q*5+z0)*.064];
   for(let i=0;i<10;i++){
     const u=i/10,v=(i+1)/10;
     quad(w,point(u,z-width*.5),point(u,z+width*.5),point(v,z+width*.5),point(v,z-width*.5),tint(0x89ced1,.78+r()*.27));
   }
 }
}
function corner(b,g,r,dir,full){
 // The air behind the route stays clear for a quarter-turn camera arc.
 for(let i=0;i<2;i++){
   for(let s of [-1,1]){
     for(let k=0;k<(s<0?12:8);k++){
       const z=19-k*2,x=s*4.13;
       const px=dir*(i?z:x),pz=i?x:z;
       tileRuin(b,px,-.12,pz,i?1.988:.74,.81,i?.74:1.988,STONE,r);
       if(k%3===1){
         tileRuin(b,px,.53,pz,.78,.62,.78,DARK,r);
         tileRuin(b,px,.9,pz,.94,.21,.94,STONE,r);
         rosette(g,px,.98,pz,r,1.12,7);
       }
     }
   }
   for(let j=0;j<4;j++){
     const u=-18-j*2,v=-7+j*8;
     strata(b,dir*(i?v:u),-16,i?u:v,6.5,21+r()*16,6.43,r);
   }
 }
 strata(b,11.7*dir,-18,11.7,7,20,7,r);
 banyan(b,g,10.21*dir,.27,10.44,1.36,r,full);
}
function riverMaterial(){
 // Moving rippled caustics projected in world coordinates. The water plane
 // recentres each frame; the caustics remain attached to the gorge.
 return new T.ShaderMaterial({fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time:{value:0},molten:{value:0}},side:T.DoubleSide,
  vertexShader:`#include <fog_pars_vertex>
  varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;
  vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
  fragmentShader:`#include <fog_pars_fragment>
  uniform float time;uniform float molten;varying vec2 vW;void main(){vec2 p=vW;
  float a=sin(p.x*.84+p.y*.73+time*.73)*.52+sin(p.y*1.73+p.x*.21+time*1.2)*.3+sin(p.x*1.79-p.y*.2+time*.62)*.18;
  float b=sin(p.y*6.3+p.x*.41+a*15.+time*2.6);
  vec3 tint=mix(vec3(.015,.154,.156),vec3(.034,.356,.28),.54+.37*a+.08*b);
  tint+=vec3(.64,.87,.72)*smoothstep(.89,.98,b)*smoothstep(.15,.8,a);
  if(molten>.5){
    vec2 q=vec2(p.x+.64*a,p.y-.63*time+.46*a+.14*b);
    float d=sin(q.x*.77+q.y*.59+sin(q.x*1.71+.22*time))
        +sin(q.x*.45-q.y*1.51+sin(q.y*.34))
        +.49*sin(q.x*3.17+q.y*2.1+.47*b);
    float heat=.31+.08*b+.11*a+.63*(1.-smoothstep(.014,.72,abs(d)))+.17*smoothstep(1.21,1.99,d);
    tint=mix(vec3(.095,.01,.006),vec3(1.58,.096,.006),smoothstep(.16,.54,heat));
    tint=mix(tint,vec3(3.3,.91,.064),smoothstep(.50,1.1,heat));
   }
   gl_FragColor=vec4(tint,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  }`});
}
function waterVeil(){
 return new T.ShaderMaterial({side:T.DoubleSide,fog:true,transparent:true,forceSinglePass:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),time:{value:0}},
   vertexShader:`#include <fog_pars_vertex>
   varying vec3 vP;void main(){vP=position;
   vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <fog_vertex>
   }`,
   fragmentShader:`#include <fog_pars_fragment>
   uniform float time;varying vec3 vP;void main(){float z=vP.z+.059*sin(1.83*vP.y+sin(time+vP.z*2.1));
   float f=vP.y+time*7.5;
   float wave=sin(f*.92+sin(z*6.8+f*.35)*1.18+3.7*z)+cos(f*1.22+z*1.63);
   float w=z*1.56+.11*wave-.05*cos(f*.42+9.*z);
   float k=sin(w*4.55+sin(w*8.24-f*.18)+.7*wave)*.17
     + .21*sin(10.1*w+sin(f*.51+w)*1.93)
     + .12*cos(f*1.81+w*46.8+sin(w*18.)*2.)+.18*wave;
   vec3 a=vec3(.054,.204,.189),b=vec3(.78,.87,.75);
   float plume=smoothstep(7.,11.,vP.y)*.2+.31*smoothstep(2.,10.,-vP.y);
   vec3 water=mix(a,b,smoothstep(-.58,.93,.017+k+plume));
   float edge=smoothstep(1.88,3.,abs(z)+k*.53);
   gl_FragColor=vec4(water,max(.14,.84+.15*k-.42*edge-.6*smoothstep(.45,.8,k)*edge));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
   }`});
}
export function makeGorge({Batch,rand,stat,place,make,relics,low,high,group,drop}){
 const river=new T.Mesh(new T.PlaneGeometry(315,315).rotateX(-Math.PI/2),riverMaterial());group.add(river);
 function water(t,center,theme){
   river.position.set(center.x,theme===1?-9:theme===2?-1.61:-2.35,center.z);
   river.material.uniforms.time.value=t;river.material.uniforms.molten.value=theme===5?1:0;
   river.visible=theme===1||theme===2||theme===5;
 }
 function disposeRiver(){river.geometry.dispose();river.material.dispose();}
 if(!relics.guardian)return {step:water,dispose:disposeRiver};
 const base=relics.stone.clone();base.vertexColors=true;base.side=T.DoubleSide;base.color.setScalar(1.14);
 const leaf=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 const time={value:0};
 leaf.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.xz += vec2(.012,.015)*sin(windTime*1.81+position.x*2.5+position.z*1.6+position.y)*clamp(.5+position.y*.29,.18,2.);
    `);
 };
 const falls=waterVeil();
 const cache=new Map(),hero=make(relics.guardian.geometry,relics.guardian.material,stat);
 hero.receiveShadow=high;
 const add=(b,mat,cast=true)=>{
  if(!b.i.length)return;
  const a=make(b.output(),mat,stat);
  a.receiveShadow=high&&cast;a.castShadow=high&&cast;return a;
 };
 const active=(d,p,roll,near,dir=0,epoch=0)=>{
  const k=(Math.floor(d/8)%48+48)%48;
  const ix=near?98:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,11,5,1,2,3,4,0,2,5,1,2,11,16,8,14,13,15,6,7,9,10,17,11,12,5,0,14,10,15,7][k];
  const index=dir?100+dir:ix;
  if(!cache.has(index)){
   const geos=[],b=new Batch(),g=new Batch(),w=new Batch(),r=rand(index*67343+7641);
   const full=!low;
   if(dir)corner(b,g,r,dir,full);
   else if(!near){
     const side=ix===3?1:-1;
     sanctuary(b,g,ix,r,full);
     if(ix===3||ix===16){
       strata(b,side*10,-19,0,6.2,18,5.8,r,0x585347,0x636136);
       tileRuin(b,9.98*side,-1.17,0,9.5,3.09,9,STONE,r);
       tileRuin(b,9.98*side,.29,0,9.8,.61,9.52,DARK,r);
       for(let j=0;j<5;j++)rosette(g,side*(6.68+r()*5),.53,3.79+r()*.72,r,1+r());
     }
     if(ix===4||ix===12)cascade(b,w,g,ix===4?-1:1,r,full);
     if(ix===7)gate(b,g,0,0,0,r,full);
     if(ix===10||ix===13){
       for(let i=0;i<2;i++){
         tower(b,g,(-5.27-i*3.36),-14,.86,1.74,18.45+i*2.29,r,full);
       }
     }
   }else{
     // Keep stepped landing inserts free of obstructions.
   }
   if(!dir)deck(b,g,r,full,ix===98?98:[8,9,10,12,13,14,15].includes(ix)?3:0,ix);
   geos.push(add(b,base),add(g,leaf),add(w,falls,false));
   cache.set(index,{mesh:geos.filter(Boolean),last:epoch});
  }
  // A discrete slope joins each 8-m pavement. The clip edge is hidden
  // under the apron; parallax landmarks remain upright even on high crests.
  const entry=cache.get(index);entry.last=epoch;
  place(entry.mesh,p,0,0,0,1,dir?0:roll);
  if(dir||ix===3||ix===16){
    const side=dir?0:ix===3?1:-1,x=side*9.98,z=dir?-13:0;
    const at={x:p.x+x*cos(p.yaw)+z*sin(p.yaw),z:p.z+z*cos(p.yaw)-x*sin(p.yaw),yaw:p.yaw,y:p.y};
    const broken=ix===16;
    place([hero],at,dir?-7:broken?-.39:.46,dir?-dir*.09:broken?.27:-side*.63,dir?0:broken?-.54:side*.085,dir?21:broken?9.55:12.25,0);
  }
 };
 return {active,step(t,center,theme){
   time.value=t;falls.uniforms.time.value=t;water(t,center,theme);
 },sweep(epoch){
   for(const [k,e] of cache)if(e.last+8<epoch){for(const mesh of e.mesh)drop(mesh,stat);cache.delete(k);}
 },dispose(){leaf.dispose();base.dispose();falls.dispose();disposeRiver();cache.clear();}};
}

export {tri,quad,tileRuin,strata,rosette,banyan,tower,creeper,leaflet,tint};

