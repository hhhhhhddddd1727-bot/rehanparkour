// Rainmill and Ember Cut: authored geometry scores over a common road grid.
// Full width 8m; negative Z is forward. Trigger geometry stays in obstacles.mjs.
import * as T from 'three';
import { strata,rosette,tileRuin,quad,leaflet,tint,banyan } from './gorge.mjs';
const PI=Math.PI, TAU=PI*2, sin=Math.sin, cos=Math.cos;
const oak=0x996137,cedar=0x744522,iron=0x3d342b,rope=0xd7b56d,bark=0x644027;
function rail(b,s,z,h=1){
  const x=s*3.92;
  b.rod(x,h*.37,z,.181,1.32*h,.181,cedar);
  for(const y of [.69,.84,.92])b.rod(x,y*h,z,.209,.049,.209,rope);
  for(const a of [-1,1])b.beam(x,.81*h,z,x,.57*h,z+a*2,.079,0xb99564,.079,'rod');
}
function culm(b,g,x,y,z,w,h,r,full=true){
  const dx=r()*2.4-1.2,dz=r()*2.75-1.37;
  const hue=tint([0x638444,0x596d2b,0x9fa549,0x5a8133,0x456438,0x619143][r()*6|0],.63+r()*.48);
  b.beam(x,y,z,x+dx,y+h,z+dz,w,hue,w,'taper');
  const joints=full?Math.floor(h/1.33):3;
  for(let j=1;j<joints;j++){
    const a=j/joints,d=w*(1.07-.24*a);
    b.rod(x+a*dx,y+a*h,z+a*dz,d,.045,d,tint(hue,1.53),dz/h,0,-dx/h);
  }
  const branches=full?4:2;
  for(let j=0;j<branches;j++){
    const t=.35+r()*.52,u=x+dx*t,v=y+t*h,k=z+dz*t,a=r()*TAU;
    const L=1.06+r()*1.24,dy=.33+r()*.84;
    b.beam(u,v,k,u+cos(a)*L,v+dy,k+sin(a)*L,.037,hue);
    for(let i=1;i<=(full?8:4);i++){
      const p=i/(full?8:4);
      leaflet(g,[u+cos(a)*L*p,v+dy*p,k+sin(a)*L*p],a+(i%2?1.19:-1.19),.49+r()*.47,tint(hue,1.43),p*.59);
    }
  }
}
function mill(b,g,x,y,z,r,full){
 // A gravity-driven bucket wheel, sill and dilapidated feed chute.
 for(let s of [-1,1]){
   b.beam(x-2,-8,z+s*1.27,x,y+.22,z+s*1.27,.46,cedar);
   b.beam(x+2.15,-8,z+s*1.27,x,y+.22,z+s*1.27,.4,oak);
   b.box(x,y-.2,z+s*1.26,3.22,.31,.47,cedar);
   for(let i=0;i<24;i++){
    const a=i*TAU/24,c=(i+1)*TAU/24;
    const at=(t,d)=>[x+cos(t)*d,y+sin(t)*d,z+s*.82];
    b.beam(...at(a,4.61),...at(c,4.61),.23,oak,.21);
    b.beam(...at(a,4.05),...at(c,4.05),.14,cedar,.17);
    if(i%2===0)b.beam(...at(a,.24),...at(a,4.46),.173,tint(oak,.76),.13);
    if(s===1){
      b.box(x+4.34*cos(a),y+4.34*sin(a),z,.84,.13,1.8,0xd19c5e,0,0,a+.36);
      if(full)b.disk(x+4.44*cos(a),y+4.44*sin(a),z+1.03,.175,.175,.085,iron);
    }
   }
 }
 b.disk(x,y,z,1.33,1.33,2.12,cedar);b.disk(x,y,z,.71,.71,3.25,iron);b.disk(x,y,z+1.74,.38,.38,.31,0xaf8143);
 for(let i=0;i<2;i++)b.beam(x-3.89,y+4.88,z-.84+i*1.67,x-10,y+6.32,z-.77+i*1.57,.28,cedar);
 for(let i=0;i<7;i++)b.box(x-4-i,y+4.61+i*.225,z,1.06,.15,1.69,oak,0,0,-.23);
 for(let j=0;j<5;j++)rosette(g,x-4.32-j,y+4.95+.218*j,z+.71,r,.58,7);
}
function teaHouse(b,g,x,y,z,r,full){
  const red=0xa74025;
  for(const i of [-1,1])for(const j of [-1,1]){
    b.rod(x+i*2,y-.55,z+j*2,.35,11.52,.35,red);
    b.rod(x+i*2,y+4.83,z+j*2,.52,.32,.52,oak);
  }
  b.box(x,y,z,5.42,.49,5.38,cedar);
  for(let j=0;j<6;j++)b.box(x,y+.24,z+j*.86-2.15,5.6,.12,.846,oak);
  b.box(x,y+2.44,z-2.13,4.11,4.34,.17,0xefd591);
  for(let k=-4;k<=4;k++)b.box(x+k*.44,y+2.68,z-2.02,.093,3.77,.12,cedar);
  for(let i=0;i<3;i++)b.box(x,y+1.09+i*1.48,z-1.99,4.35,.14,.14,cedar);
  for(let s of [-1,1]){
    b.box(x,y+5,z+s*2.15,6.36,.32,.44,red);
    b.box(x+2.15*s,y+5,z,.38,.32,6.38,red);
    b.box(x+2.39*s,y+1.1,z,.13,.14,5.5,red);
    for(let i=0;i<10;i++)b.box(x+2.39*s,y+.66,z+2.45-i*.55,.082,.86,.08,cedar);
    b.rod(x+1.49*s,y+4.22,z+2.16,.53,.72,.53,0xe96830);
    b.rod(x+1.49*s,y+4.16,z+2.16,.29,1.09,.29,cedar);
  }
  for(let j=0;j<6;j++){
    let a=3.59-j*.51;
    for(let s of [-1,1]){
      b.box(x+a*s,y+5.19+j*.24,z,.69,.18,a*2.14,0x40545a,0,0,-s*.4);
      b.box(x,y+5.19+j*.24,z+a*s,2*a,.18,.69,0x35484c,s*.4);
      for(const t of [-1,1])b.box(x+a*s,y+5.27+(j===0?.17:j*.24),z+a*t,.76,.21,.76,0x899395,0,.73);
    }
  }
  b.box(x,y+6.64,z,1.73,.24,1.63,0x5d6968);
  b.piece('taper',x,y+7.02,z,.72,.86,.72,0xcd854b);
}
export function rainmill(b,e,v,p,r,full,g){
 const clear=[2,3,4,5,10,11,12].includes(v);
 for(let s of [-1,1]){
   const near=(!clear&&s===-1)||(v>=6&&v<10&&s===1)||((v===0||v===15)&&s===1);
   const island=near?7:14;
   strata(b,(island+4)*s,-13,0,near?7.39:6,near?13.5:15.7,8.49,r,0x48563a,0x6e8949);
   if(v%3===1)strata(b,(27+r()*5)*s,-13,0,12,25+r()*19,13.6,r,0x405f52,0x739449,9);
   if(v%4===1)strata(b,(48+r()*5)*s,-17,-4,16,33+r()*25,23,r,0x2d5046,0x3e5945,10);
   if(clear&&!(s===1&&v===10)){
      for(let z of [-2,2])rail(b,s,z);
      for(let z of [-3.97,3.97])b.rod(3.92*s,-.48,z,.18,2.27,.18,cedar);
   }
   else{
    for(let j=0;j<4;j++){
      const u=3.87*s,a=2*j-3;
      b.box(u,.057,a,.26,.19,1.988,tint(oak,r()*.34+.86));
      if(r()>.44)rosette(g,s*3.82,.096,a,r,.8,6);
    }
   }
   if(near){
    for(let i=0;i<(full?7:3);i++){
      const u=(5.3+r()*3.07)*s,z=-4+8*r();
      culm(b,g,u,-1.27,z,.113+r()*.171,8.84+r()*6.7,r,i<3&&full);
    }
    for(let j=0;j<(full?5:3);j++){
      const u=(5.41+r()*2.3)*s,z=-4+r()*8;
      strata(b,u,-2,z,.94+r()*.58,2.6+r(),1.1,r,0x6f7461,0x7f904c,7);
      rosette(g,u,.7,z,r,1.03+r(),7);
    }
   }
   for(let i=0;i<(full?6:3);i++)culm(b,g,(island+3+r()*6)*s,-2.33,(r()-.5)*8,.17+r()*.26,11+r()*10,r,false);
   if(v%2===1){
      // Place leaf tufts on stems rather than free-floating polygon caps.
      for(let j=0;j<4;j++){
        const tx=s*(island+3.31+r()*3),tz=r()*6-3;
        b.beam(tx,-2,tz,tx,7.08,tz,.25,0x5d6d31,.25,'taper');
        strata(g,tx,6.48,tz,3.37,2.34,3.14,r,0x2c553e,0x658448);
        if(full)rosette(g,tx-s*2.13,6.92,tz,r,2.73,12);
      }
   }
   if(!near){
     for(let j=0;j<(full?5:2);j++){
       const tx=(4.44+r()*1.51)*s,tz=(r()-.5)*7.51;
       b.rod(tx,-1.56,tz,.56+r()*.61,.074,.51+r()*.73,0x648544,0,r()*3,.055);
       if(j===2){b.rod(tx,-1.41,tz,.042,.32,.042,0x466d38);rosette(g,tx,-1.21,tz,r,.42,7);}
     }
   }
   if(v===3&&s===-1)mill(b,g,-10.4,2.21,0,r,full);
   if(v===10&&s===1)teaHouse(b,g,9.82,-.04,-.18,r,full);
   if(v===12&&s===1){strata(b,10.5,-9,0,4.48,9.38,3.61,r);banyan(b,g,10.5,-.42,0,1.16,r,full);}
   if(v===5&&s===1){
    for(let i=0;i<13;i++){
      const x=4.49+i, y=-.059+1.5*sin(i*.25);
      b.box(x,y,0,.985,.24,3.32,oak);
      for(const z of [-1.56,1.56]){
        b.box(x,y+.86,z,1.05,.14,.14,cedar);
        if(i%2===0)b.box(x,y+.4,z,.13,1.11,.13,cedar);
        if(i%4===0)b.box(x,y-3.6,z,.22,7.45,.22,cedar);
      }
    }
   }
   if(v===8||v===15){
    b.rod(4.62*s,1.59,-1,.31,5.76,.31,0x9d4633);
    b.box(4.62*s,4.33,-1,1.71,.19,.32,0x9d4633);
    b.rod(3.96*s,3.94,-1,.057,.75,.057,iron);
    e.piece('taper',3.96*s,3.35,-1,.61,.78,.61,0xeb7839);
    for(const y of [3,3.74])b.rod(3.96*s,y,-1,.51,.12,.51,cedar);
   }
 }
}
export function rainmillCorner(b,e,dir,p,r,full,g){
 teaHouse(b,g,-dir*3,-.67,-11,r,full);
 for(const flip of [false,true])for(let i=0;i<8;i++){
   const a=i*3.64-8,off=-15-r()*4,x=dir*(flip?a:off),z=flip?off:a;
   strata(b,x,-13,z,5.6,14+r()*4.2,5.22,r,0x596960,0x849348,8);
   for(let j=0;j<(full?5:3);j++)culm(b,g,x+r()*3,-1.67,z+r()*2,.17+r()*.24,11+r()*9,r,false);
 }
 for(let i=0;i<3;i++){
   const x=dir*(8.4+i*4),z=9.46+i*3;
   strata(b,x,-13,z,4.6,14+r()*3.2,4.6,r);
   for(let j=0;j<4;j++)culm(b,g,x+r(),.1,z+r()*1.7,.21+r()*.17,12+r()*6,r,full&&j<2);
 }
}

const basalt=0x4b4448,ash=0x716361,ironOre=0x875446,ore=0xc98b57;
function fissure(b,e,x,y,z,h,r){
 const rad=.81+r()*.33;
 const hex=[[0,1],[.866,.5],[.866,-.5],[0,-1],[-.866,-.5],[-.866,.5]];
 const top=hex.map(([u,v])=>[x+u*rad,y+h-r()*.22,z+v*rad]);
 for(let i=0;i<6;i++){
  const a=top[i],c=top[(i+1)%6];
  quad(b,[a[0],y,a[2]],[c[0],y,c[2]],c,a,tint(basalt,.59+r()*.86));
  quad(e,[a[0],y,a[2]],[a[0]+.021,y,a[2]+.017],[a[0]+.022,c[1]-.46,a[2]],[a[0],a[1]-.65,a[2]+.046],0xc44619);
  quad(b,a,c,[x+(c[0]-x)*.92,y+h+.12,z+(c[2]-z)*.92],[x+(a[0]-x)*.92,y+h+.12,z+(a[2]-z)*.92],ash);
 }
 b.piece('rod',x,y+h+.109,z,rad*1.76,.04,rad*1.76,ironOre,0,.05);
}
function viaduct(b,e,x,z,r,broken){
 for(let i=0;i<16;i++){
  const a=i*PI/16+PI/32;
  if(broken&&i>4&&i<10)continue;
  b.box(x+cos(a)*8.86,-.2+sin(a)*8.86,z,2.33,1.74,3.84,tint(ash,.79+r()*.44),0,0,a);
  b.box(x+cos(a)*8.88,-.2+sin(a)*8.88,z+1.95,1.19,1.72,.27,ironOre,0,0,a);
  if(i%3===0)e.box(x+cos(a)*8.88,-.2+sin(a)*8.88,z+2.10,.28,.84,.09,0xfb9727,0,0,a);
 }
 for(let s of [-1,1]){
  const a=x+s*9.11;
  b.box(a,-3.9,z,3.71,9.48,4.72,basalt);
  for(let k=0;k<3;k++)tileRuin(b,a,-.88+k*.61,z,4.24,.54,5.25,k===2?ore:ash,r);
  if(!broken)for(let j=0;j<5;j++)b.box(a,1.92+j*1.6,z,2.66,1.57,3.62,tint(ash,.86+r()*.29));
 }
 if(!broken){
   for(let i=-4;i<=4;i++)tileRuin(b,x+i*2.55,9.79,z,2.53,1.16,4.17,ash,r);
   b.box(x,10.48,z,23.75,.39,4.68,ironOre);
   for(let i=-5;i<=5;i++)b.box(x+i*2.23,11.12,z+1.98,1.19,.98,.69,basalt);
 }
}
function caldera(b,e,x,z,r,scale=1){
 const pts=[];
 for(let j=0;j<18;j++){
  const a=-j*TAU/18;
  const w=scale*(3.98+r()),h=scale*(13.82+r()*.83);
  const lip=[x+w*cos(a),h,z+w*sin(a)],toe=[x+w*3*cos(a),-10,z+w*3*sin(a)];
  pts.push({lip,toe});
 }
 for(let j=0;j<18;j++){
  const a=pts[j],n=pts[(j+1)%18];
  quad(b,a.toe,n.toe,n.lip,a.lip,tint(ironOre,.46+r()*.42));
  const stripe=(q,k)=>a.lip.map((c,i)=>c+(a.toe[i]-c)*q+[k,.24,k][i]);
  if(j%2===0)for(let i=0;i<9;i++){
    const t=i/9,v=(i+1)/9;
    quad(e,stripe(t,-.2),stripe(t,.3),stripe(v,.29),stripe(v,-.16),i%3?0xf95119:0xfc8922);
  }
  quad(e,a.lip,n.lip,n.lip.map((q,i)=>q+(i===1?.41:0)),a.lip.map((q,i)=>q+(i===1?.41:0)),0xffad1f);
 }
}
export function emberCut(b,e,v,p,r,full,g){
 if(v===6||v===14)viaduct(b,e,0,.07,r,v===14);
 if(v===3)caldera(b,e,-33.65,-.74,r,1.89);
 if(v===11)caldera(b,e,28,.14,r,1.34);
 for(const s of [-1,1]){
   const side=s<0?v:v+7;
   const near=side%9<3;
   if(near){
    strata(b,s*12.81,-12,.11,7.81,16+r()*7.65,6.8,r,0x452e2f,ironOre,10);
    for(let j=0;j<(full?8:5);j++)fissure(b,e,(5.9+r()*3.11)*s,-7,-3.39+r()*7,8.21+r()*6.62,r);
   }else{
    if(side%4===0)strata(b,s*(21.38+r()*5),-13,0,12.42,17+r()*6,10.39,r,basalt,ironOre);
    if(side%3===0)strata(b,s*(43+r()*13),-17,-4,16,34+r()*22,21,r,0x392933,basalt,13);
   }
   // Splintering abutments, keel beams and fallen blocks leave much of the
   // hot river visible from the forward road on exactly one side at a time.
   if(side%3!==0){
    for(let j=0;j<4;j++){
      let z=-3+j*2;
      if(r()<.13)continue;
      tileRuin(b,s*3.92,.023,z,.49,.39,1.87,ash,r);
      if(near){
       tileRuin(b,s*4.13,.36,z,.62,.46,1.73,basalt,r);
       if(r()<.61)b.piece('rock',s*4.19,.88,z,.79,.98,1.68,tint(ironOre,.72+r()*.46),.22,-.27,.31);
      }
    }
   }else{
    for(let j of [-2.5,2.5]){
      b.box(4.14*s,-3.1,j,1.4,8.02,1.49,basalt);
      tileRuin(b,4.14*s,.97,j,1.56,.29,1.63,ironOre,r);
      tileRuin(b,4.14*s,1.22,j,1.19,.26,1.29,ash,r);
      e.box(3.44*s,.59,j,.11,.39,.77,0xff8c26);
    }
    b.beam(s*4.11,1,-2.44,s*4.12,.46,0,.13,iron);
    b.beam(s*4.11,.46,0,s*4.12,1,2.44,.13,iron);
   }
   if(v===0||v===8){
      const x=6.82*s;
      b.box(x,-1.25,.9,2.28,10.88,2.49,basalt);strata(b,x,-10,1,3.28,8.68,3.4,r,basalt,ironOre);
      b.box(x,.95,1.22,2.75,.59,2.72,ironOre);
      b.box(x,4.08,1.22,2.75,.45,2.72,ash);
      b.piece('flare',x,4.83,1.12,2.21,1.27,2.21,ironOre);
      e.rod(x,5.48,1.12,2.02,.1,2.02,0xffb43b);
      for(let k=0;k<4;k++)e.piece('cone',x+r()-.5,5.82,.8+r(),.65+r()*.29,.8+r()*1.48,.6,0xff7622,.05,.2,r()*.52);
   }
 }
}
export function emberCorner(b,e,dir,p,r,full,g){
 caldera(b,e,-dir*3,-34,r,1.59);
 for(let j=0;j<14;j++){
  const x=j*1.55-10.28,h=8+Math.abs(x)*.71+r()*2;
  fissure(b,e,dir*x,-7,-13.65-r(),h,r);
  if(j>3)fissure(b,e,-dir*(13.65+r()),-7,x,h,r);
 }
 for(let j=0;j<7;j++)strata(b,dir*(8.7+r()*9),-11,8.31+r()*8,3.4,9+r()*4.4,3.27,r,basalt,ironOre);
}

