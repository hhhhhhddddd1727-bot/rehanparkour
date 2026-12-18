/* Campaign expansion, acts 12–16. Baked scenery, all reusable in the
 * environment renderer's per-variant instance pool. Negative Z is forward;
 * the playable road is |x| <= 4, scenery foundations stay outside of it. */
import { quad } from './gorge.mjs';
const PI=Math.PI;
const palette=[
 [0xc49370,0x587d91,0xffdfa9,0xb56b42,0x8b482a,0x4b2a24,0xf5d296,0x657442,0x9c5839,0x603923],
 [0x51496a,0x151c44,0xff9bda,0x56637d,0x293954,0x1f273e,0x92ffff,0x377383,0x53596d,0x262941],
 [0x322a5d,0x18102d,0x99b5ff,0x61618a,0x443656,0x1e153b,0x86faff,0x5d81a3,0x7f6daa,0x443068],
 [0xc9d9e5,0x648cb0,0xffedb2,0xdfc9ab,0x9a8777,0x5f6377,0xa92c33,0x58795d,0xcec7b5,0x807f7c],
 [0xa59aa8,0x363042,0xffbb79,0x867e86,0x544b5c,0x312d3a,0xe2aa72,0x705062,0x86818d,0x443b51],
];
export const expansionAtmosB=Object.fromEntries(palette.map((a,i)=>[i+12,a]));
const sides=[-1,1];
const stripe=(b,s,x,y,z,w,h,d,c)=>b.box(x*s,y,z,w,h,d,c);
function pillar(b,x,y,z,w,h,base,cap){
  b.piece('taper',x,y+h*.49,z,w,h,w,base);
  b.box(x,y+.16,z,w*1.44,.32,w*1.44,cap);
  b.box(x,y+h-.17,z,w*1.39,.34,w*1.39,cap);
}
function canyon(b,e,g,v,r,full){
 const warm=[0xa35d3f,0xb47049,0x944529,0xc38457,0xa85237,0xd19a69];
 for(const s of sides){
   // Two cuts: nearer terraces reveal a serrated skyline, not a straight wall.
   b.box(s*5.48,-.48,0,2.98,.85,8,v%3?0x944c35:0xbc7a4f);
   for(let j=0;j<(full?7:5);j++){
     const w=9.9-j*.65,x=s*(10.8+j*.45+r()*.38);
     b.box(x,j*.86-.8,(r()-.5)*.32,w,.73,8.3,warm[(j+(s>0?2:0))%6],0,0,-s*.035);
     if(j%2===0)b.box(x-s*w*.09,j*.86-.41,0,w*1.02,.15,8.2,0xe4ab75);
   }
   const h=6.8+r()*4.85, z=(r()-.5)*2;
   b.piece('taper',s*(15+r()*1.5),h*.5-1,z,5.2,h,6.9,0x9d5239,0,.26,-s*.11);
   b.piece('flare',s*(14.4+r()*1.5),h-1.5,z,4.64,1.26,5.55,0xca8d5e,.01,0,s*.075);
   for(let j=0;j<5;j++){
      const x=s*(4.48+r()*1.27),z=(r()-.5)*7;
      b.piece('rock',x,-.03+r()*.17,z,.32+r()*.54,.24+r()*.45,.45+r()*.86,warm[j],.2,r()*PI,.3);
      if(j%3===0){
        const y=.84+r()*.35;
        g.rod(x,y*.5,z,.3,y,.27,0x557248);
        g.beam(x,y*.63,z,x+s*.32,y*.79,z,.19,0x63804c,.19,'rod');
        g.rod(x+s*.34,y*.87,z,.18,y*.52,.19,0x5a7845);
      }
   }
 }
 if(v%5===3){
   // A distant natural stone bridge: the opening does not intersect the route.
   for(let j=0;j<9;j++){
     const a=PI*(j+.5)/9,x=Math.cos(a)*7.1,z=-2.3;
     b.box(x,Math.sin(a)*4.15+4.1,z,2.2,1.08,2.1,warm[j%6],0,0,a-PI*.5);
   }
   for(const s of sides)b.piece('taper',s*7.38,1.85,-2.3,2.8,6.2,3.15,warm[2],0,.2,s*.075);
 }
}
function roofs(b,e,g,v,r,full){
 for(const s of sides){
   const h=7+r()*9,x=s*(9+r()*1.7),z=.4-r();
   b.box(s*4.4,-.28,0,.82,.36,8,0x42546e);
   b.box(s*4.64,.3,0,.18,.86,8,0x273655);
   e.box(s*4.54,.73,0,.055,.08,7.95,s>0?0x6cf6e7:0xe486ed);
   b.box(x,h*.40-4,z,7.5,h,7.9,0x394358,0,0,s*.012);
   b.box(x,h*.9-3.9,z,7.73,.32,8.02,0x6e748b);
   b.box(x+s*1.8,h*.9-2.9,z,2.15,1.6,3.28,0x4b546b);
   b.rod(x+s*1.7,h*.9-.62,z,.18,3.42,.18,0x293650);
   e.piece('jewel',x+s*1.7,h*.9+1.15,z,.18,.21,.18,0xf67b9c);
   const rows=full?5:4, cols=6;
   for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
      const y=h*.8-3.85-j*1.42, zz=(k-2.5)*1.1+z;
      const xw=x-s*3.78, key=r();
      b.box(xw,y,zz,.11,.76,.75,0x182a3b);
      if(key>.22)e.box(xw-s*.065,y,zz,.06,.47,.52,key>.74?0x8ae3db:key>.54?0xf1b87f:0x8776c0);
   }
   // AC hardware, braces, broadcast masts and wider skyline behind the façade.
   for(let j=0;j<3;j++){
      const zz=-2.45+2.48*j;
      b.box(s*5.55,.27,zz,1.1,.66,1.13,0x637178);
      for(let n=0;n<5;n++)b.box(s*5.55,.616,zz+(n-2)*.14,.8,.035,.035,0x38465b);
   }
   b.box(s*22.15,4+r()*6,-.3,10.57,15.2+r()*12,8.45,0x333657);
   for(let j=0;j<4;j++)e.box(s*22.15,j*2.7+3.1,-4.58,8.73,.091,.041,j%2?0x9b5c9d:0x58899f);
 }
 if(v%4===1){
   // Suspended street sign with an asymmetrical pagoda transit symbol.
   for(const s of sides){
     b.rod(s*4.7,2.67,-2.1,.18,5.43,.18,0x2b3a57);
     b.beam(s*4.7,5.35,-2.1,s*2,5.35,-2.1,.12,0x60728c);
   }
   b.box(0,5.31,-2.1,4.55,1.08,.31,0x2a3151);
   for(const z of [-2.29,-1.91]){
    e.box(0,5.74,z,4.1,.066,.045,0x73e9ee);
    e.box(0,4.91,z,4.1,.055,.045,0xd389d5);
    for(let j=0;j<5;j++){
      e.box((j-2)*.72,5.19+(j%2)*.08,z,.36,.12,.05,0xf4bce4,0,0,j%2?.25:-.25);
      e.box((j-2)*.72,5.4,z,.08,.4,.05,0x86e5ee);
    }
   }
 }
}
function crystal(b,e,x,y,z,w,h,tilt,c,lum,yaw){
 b.piece('rod',x,y+h*.375,z,w,h*.75,w,c,tilt*.2,yaw,tilt);
 b.piece('cone',x-h*.39*Math.sin(tilt),y+h*.83,z,w,h*.37,w,c,0,yaw,tilt);
 e.piece('rod',x-h*.23*Math.sin(tilt),y+h*.55,z+w*.34,w*.17,h*.38,w*.17,lum,0,yaw,tilt);
}
function cavern(b,e,g,v,r,full){
 b.box(0,8.1,0,27,1,8.4,0x282744);
 for(const s of sides){
   b.box(s*10.3,.5,0,11.8,2,8.05,0x3a3657);
   for(let j=0;j<(full?8:6);j++){
     const x=s*(8.02+r()*3.36),z=(r()-.5)*7.5,h=3+r()*4.6;
     b.piece('rock',x,2.57+r()*.86,z,3.1+r()*2,h,3.3+r()*2.8, j%2?0x4f4771:0x39345a,.31*r(),2*r(),s*.17);
   }
   for(let j=0;j<7;j++){
     const x=s*(4.72+r()*4.5),z=(j-3)*1.14, h=.85+r()*3.5,clr=j%3===0?0xce83ed:j%3===1?0x6bb9db:0x82b3ec;
     crystal(b,e,x,-.18,z,.35+r()*.67,h,s*(r()-.21)*.44,clr,j%3===0?0xffb9ef:0xa6f1ff,r()*PI);
   }
   for(let j=0;j<3;j++){
     const x=s*(4.95+r()*4.5),z=(j-1)*2.55,h=1.1+r()*2.4;
     b.piece('cone',x,7.8-h*.5,z,.65+r()*.8,h,.93,0x54486f,0,r()*PI,PI);
   }
   b.box(s*4.20,-.26,0,.25,.33,8,0x7c6995);
 }
 if(v%5===2){
   // Giant crystalline fan outside the lanes.
   const s=v%2?1:-1;
   for(let j=0;j<6;j++)crystal(b,e,s*(6.4+.57*j),-.05,-1+j*.58,1.1,4.8+.57*j,s*(.11+j*.022),0xb275d1,0xfba8ff,.18*j);
 }
}
function templeRoof(b,x,y,z,w,d,rise,red=0x98363d){
 for(const s of sides){
   const over=d*.55;
   b.box(x,y+rise*.45,z+s*over*.5,w,.22,Math.hypot(over,rise),red,s*Math.atan2(rise,over));
   b.box(x,y+.05,z+s*over,w+.45,.22,.23,0x673044);
 }
 b.rod(x,y+rise*.97,z,.20,w+.38,.20,0x6c3642,0,0,PI/2);
 for(const s of sides)b.piece('cone',x+s*w*.49,y+rise+.05,z,.32,.65,.32,0x35465d,0,0,-s*.58);
}
function monastery(b,e,g,v,r,full){
 for(const s of sides){
   const x=s*6.6,z=(r()-.5)*1.5;
   b.piece('taper',s*6.5,-5.25,0,5.08,9.75,8.9,0x8b9297,0,0,s*.065);
   b.box(s*5.04,-.31,0,1.97,.63,7.97,0xd2c0aa);
   for(let j=0;j<4;j++)b.box(s*4.27,.37,-3+j*2,.26,1.18,.26,0xe2d3b6);
   b.box(s*4.27,.76,0,.21,.1,8.02,0xaa8867);
   if((v+s+16)%3!==0){
     b.box(x,.14,z,4.92,.45,5.14,0xb6a592);
     for(const xx of [-1.93,1.93])for(const zz of [-2.05,2.05])pillar(b,x+xx,.33,z+zz,.29,2.8,0x944a46,0x664451);
     b.box(x,1.46,z,3.21,2.35,3.65,0xe1d4b9);
     b.box(x-s*1.65,1.6,z,.1,1.57,.72,0x483a45);
     b.box(x,2.88,z,4.69,.26,4.55,0x513d45);
     templeRoof(b,x,3.04,z,5.11,4.63,1.33);
     if(v%4!==0)templeRoof(b,x,3.95,z,3.36,3.07,1.1,0x853542);
     b.disk(x-s*1.78,2.55,z,.58,.58,.18,0xc5a164);
   }else{
     g.piece('taper',x,.6,z,.36,2.21,.4,0x61584b,0,0,s*.29);
     for(let i=0;i<6;i++)g.piece('rock',x+s*(r()-.45)*2,1.55+r()*1.15,z+(r()-.5)*2,.85+r()*1.4,.55+r(),.8+r(),i%2?0x355d56:0x508170);
   }
   // Falling stone islands beyond the walkway, with tiny shrines above them.
   b.piece('taper',s*18.2,-4.9+r()*4,-.2,s>0?9:7,12,6.8,0x8c9ca7,0,.41,s*.08);
 }
 if(v%6===1){
   for(const s of sides)pillar(b,s*4.74,-.15,-2.71,.63,4.79,0xa34c46,0x7c3b38);
   b.box(0,4.26,-2.71,10.12,.3,.56,0x803943);
   templeRoof(b,0,4.66,-2.71,10.62,1.06,.59,0x893b48);
   b.box(0,4.67,-2.52,.88,.54,.58,0xb1804e);
 }
}
function citadelBastion(b,e,x,z,height,span){
 const base=0x262631, stone=0x454450, edge=0x8b7b67, bronze=0xb5854c;
 b.piece('taper',x,-8.5,z,span*1.28,17,span*1.28,base);
 b.piece('rod',x,height*.48,z,span,height,span,stone);
 for(const k of [.08,.31,.62,.91]){
   b.piece('rod',x,k*height,z,span*1.035,.32,span*1.035,k===.91?bronze:base);
 }
 b.piece('flare',x,height-.48,z,span*1.20,1.16,span*1.20,edge);
 for(let j=0;j<8;j++){
  const a=j*PI/4;
  b.box(x+Math.cos(a)*span*.49,height+.51,z+Math.sin(a)*span*.49,.96,1.07,1.25,stone,0,-a);
 }
 b.piece('cone',x,height+2.14,z,span*.74,4.33,span*.74,base,0,PI/8);
 b.rod(x,height+4.51,z,.13,2.27,.13,bronze);
 b.piece('jewel',x,height+5.58,z,.49,1.02,.49,bronze);
 for(const y of [height*.37,height*.69]){
   b.box(x,y,z+span*.485,.87,1.86,.15,base);
   e.box(x,y,z+span*.565,.13,1.15,.015,0xe4a05c);
 }
}
function citadelArch(b,e,x,y,z,span,rise,thick,full){
 const steps=full?15:10, dark=0x39323a, edge=0x8b775f;
 for(let j=0;j<=steps;j++){
   const a=j*PI/steps,k=span*.5;
   const xx=x+k*Math.cos(a),yy=y+rise*Math.sin(a);
   const chord=Math.hypot(k*Math.sin(a),rise*Math.cos(a))*PI/steps;
   const angle=Math.atan2(rise*Math.cos(a),-k*Math.sin(a));
   b.box(xx,yy,z,chord+.075,thick,1.25,j===Math.round(steps/2)?edge:dark,0,0,angle);
   b.box(xx,yy,z+.67,chord,thick*.23,.16,edge,0,0,angle);
 }
}
function citadelLantern(b,e,x,y,z){
 b.box(x,y,z,.28,.62,.28,0x382d2c);
 e.box(x,y+.43,z,.21,.24,.21,0xffb666);
 b.piece('cone',x,y+.64,z,.39,.24,.39,0x7c624f,0,PI/4);
}
function citadelBanner(g,x,y,z,w,h,s=1){
 // Thick opaque textile panels, inset crest, sculpted asymmetric hem.
 g.box(x,y,z,w,h,.084,0x672b3e,0,0,.038*s);
 g.box(x,y+h*.04,z+.049,w*.77,h*.76,.029,0x853a50,0,0,.038*s);
 g.box(x,y+h*.38,z+.056,w*.94,.091,.028,0xb28a55);
 g.box(x,y+h*.17,z+.064,w*.37,w*.37,.015,0xd3a374,0,0,PI/4);
 g.box(x,y-h*.39,z+.057,w*.86,.083,.02,0xb28a55);
}
function citadel(b,e,g,v,r,full){
 const base=0x292833, dark=0x43414c, ash=0x615968, trim=0x9a8369;
 for(const s of sides){
   // Deep buttresses give the bridge visible weight, without filling the skyline.
   b.box(s*4.17,-.235,0,.49,.51,8,base);
   b.box(s*4.22,.059,0,.43,.126,7.97,trim);
   b.box(s*5.59,-2.80,0,3.07,5.04,7.99,dark);
   b.box(s*5.81,-.77,0,3.45,.29,7.98,ash);
   if(v%2===0){
     b.piece('taper',s*5.55,-8.92,0,3.06,13.33,4.17,base);
     b.box(s*4.69,.91,1.85,.81,1.87,.81,dark);
     b.box(s*4.69,1.89,1.85,.93,.18,.92,trim);
     citadelLantern(b,e,s*4.69,2.13,1.85);
   }
   // The outer fortress rises in alternating layers. Most sections remain
   // open at track level so the next jump or turn never sits behind a wall.
   if(v%4===0 || (v%4===2 && s===-1)){
     const z=(r()-.5)*1.9, x=s*(11+r()*3);
     citadelBastion(b,e,x,z,12.6+r()*9,4.8+r()*2.1);
   }else if(v%4===1&&s===1){
     b.box(s*9.25,2.95,0,3.32,9.97,7.99,dark);
     b.box(s*9.25,8.05,0,3.62,.31,7.99,ash);
     b.box(s*7.67,4.23,0,.24,6.28,1.57,base);
   }
   if(v%4===1||v%4===3){
     const x=s*(19+r()*4.8), h=16+r()*11;
     b.piece('taper',x,-3.9,0,10.9,23,10.2,base,0,.36);
     b.box(x,1+h*.45,0,6.6,h,5.8,0x4e4857);
     b.box(x,h-.19,0,7.35,.55,6.42,ash);
     b.piece('cone',x,h+2.66,0,5.85,5.65,5.85,0x342a3e,0,PI/4);
   }
   if(v===2||v===14){
     const x=s*6.33;
     b.box(x,3.78,-1.3,2.1,8.03,2.34,dark);
     b.box(x,8.15,-1.3,2.58,.74,2.79,ash);
     citadelBanner(g,x,5.36,-.08,1.71,4,s);
   }
 }
 if(v===2||v===14){
   citadelArch(b,e,0,7.1,-1.3,12.82,4.2,1.04,full);
   b.piece('jewel',0,11.43,-.45,1.05,1.21,.29,0xbd8a54);
 }
}
function citadelChains(b,x,y,z,s,full){
 // Sagging link envelopes alternate between the two planes of a real chain.
 // Each link is an open octagon baked into the existing world mesh.
 const count=full?11:9;
 for(let j=0;j<count;j++){
   const t=j/(count-1),X=x+s*t*8.2,Y=y+3.7*t*t,Z=z+3.9*t;
   const dY=.902*t, dir=[s/Math.hypot(1,dY),dY/Math.hypot(1,dY),0];
   const side=j%2?[0,0,1]:[-dir[1],dir[0]*s,0];
   const a=.56,bend=.28, data=[];
   for(let k=0;k<8;k++){
     const t=k*PI/4,h=a*Math.cos(t),w=bend*Math.sin(t);
     data.push([X+h*dir[0]+w*side[0],Y+h*dir[1]+w*side[1],Z+w*side[2]]);
   }
   for(let k=0;k<8;k++){
     const n=(k+1)%8;
     b.beam(...data[k],...data[n],.155,k%4===0?0x604552:0x312430,.155);
   }
 }
}
export function citadelArena(b,e,g,full){
 const floor=0x38303f, dark=0x26202d, edge=0x736069, metal=0xaf8059;
 // Zero is the combat plane and arrival is from positive Z. The thinner top
 // sits at -0.02 m to avoid seams against the road terminating at the portal.
 // Suspended center platform and two outboard terraces. Real openings
 // between the plates show magma below the safe x <= 4.13 combat deck.
 for(const [x,w] of [[0,8.26],[-8.96,4.88],[8.96,4.88]]){
   b.box(x,-.64,-3.2,w-.09,1.08,28.5,dark);
   b.box(x,-.095,-3.2,w,.15,28.6,floor);
 }
 for(const s of sides){
   for(const z of [-14.66,9.5])b.box(s*5.34,-.144,z,2.47,.24,1.66,edge);
   e.box(s*4.121,-.142,-3.2,.062,.054,28.25,0xf06445);
   e.box(s*6.527,-.16,-3.2,.051,.043,28.28,0xb84241);
 }
 // Staggered hand-cut grey limestone and warmer center runner. Flat faces
 // with weather UVs; no additional materials, instances or draw calls.
 const paving=[0x51485a,0x584c5a,0x524451,0x625060,0x584658],warm=[0x624751,0x684953,0x70505a,0x5c4450,0x664851];
 for(let j=0;j<17;j++) {
   const z=-17.35+j*1.66, z2=z+1.615, shift=.944*(j&1);
   for(let k=-6;k<=6;k++) {
     for(const [lo,hi] of [[-11.32,-6.53],[-4.125,4.125],[6.53,11.32]]){
       const x=Math.max(lo,k*1.89+shift),x2=Math.min(hi,k*1.89+shift+1.838);
       if(x2-x<=.035)continue;
       const bank=Math.abs((x+x2)/2)<3.1?warm:paving;
       const y=-.015;
       quad(b,[x,y,z],[x,y,z2],[x2,y,z2],[x2,y,z],bank[(j+17+k*33+198)%5]);
     }
   }
 }
 for(const s of sides){
   b.beam(s*3.81,-5.2,5.8,s*3.81,-.68,7.5,.79,edge);
   b.beam(s*3.81,-5.2,-10.6,s*3.81,-.68,-12.3,.79,edge);
   b.box(s*3.89,-1.13,-3.2,.19,.92,28.08,dark);
   b.box(s*3.94,-1.68,-3.2,.23,.18,28.08,edge);
 }
 for(const side of sides){
   citadelChains(b,side*3.2,6.98,-17.8,side,full);
   const x=side*11.17;
   b.box(x,.08,-3.2,.31,.22,28.4,edge);
   b.box(side*8.61,-.011,-3.2,.055,.035,27.71,metal);
   for(const z of [-13.6,-5.75,2.05,9.88]){
     b.box(x,.91,z,1.02,1.79,1.31,dark);
     b.box(x,1.865,z,1.21,.18,1.49,edge);
     citadelLantern(b,e,x,2.14,z);
   }
   for(const z of [-17.1,10.6])citadelBastion(b,e,side*13.2,z,z<0?19:15.2,6.59);
   for(let j=0;j<4;j++){
     b.box(side*(12.4+j*.92),j*.55-.44,-10.09,1.39,1.04,11.06,edge);
   }
   const x2=side*6.92;
   b.box(x2,4.28,-15.7,2.17,9.08,2.41,dark);
   b.box(x2,8.91,-15.7,2.77,.65,2.96,edge);
   citadelBanner(g,x2,6.25,-14.46,1.61,4.18,side);
 }
 // Sunken medallion reads clearly beneath the fight's warning overlays.
 const n=full?30:20;
 for(let j=0;j<n;j++){
   const a=2*PI*j/n, x=3.62*Math.sin(a), z=5.7*Math.cos(a);
   b.box(x,-.01,z,1.14,.022,.079,j%5?metal:0xe7c390,0,a,0);
 }
 b.box(0,-.012,0,1.47,.050,1.47,0x977865,0,PI/4);
 citadelArch(b,e,0,8.4,-15.7,14,5.28,1.21,full);
 for(let j=0;j<4;j++)b.box(0,.01+j*.25,-15.16-j*.41,7.24-j*.81,.25,2.11,edge);
 b.box(0,1.11,-17.01,3.26,.63,2.43,edge);
 b.box(0,1.56,-16.99,2.63,.32,1.86,0x564553);
 b.box(0,2.47,-17.85,2.1,2.59,.39,0x4f3446);
 b.box(0,2.55,-17.61,1.64,2.36,.22,0x76374a);
 b.box(0,3.47,-17.59,1.81,.17,.25,metal);
 b.piece('jewel',0,4.03,-17.63,1.4,1.23,.35,metal);
 for(const side of sides){
   const x=side*1.15;
   b.box(x,2.48,-17.45,.22,2.78,.44,edge);
   b.piece('cone',x,3.94,-17.45,.43,.53,.43,metal,0,PI/4);
   b.box(x,1.96,-16.54,.44,.25,1.72,edge);
   b.box(x,1.67,-15.92,.19,.43,.21,metal);
 }
 // Terrace of smaller towers and iron-fret windows beyond the open court.
 // The low roofline fills the portrait focal area without occluding the fight.
 b.box(0,.02,-24.43,19.23,11.15,8.46,dark);
 b.box(0,5.72,-22.36,17.38,.38,4.89,edge);
 for(const side of sides){
   const x=side*5.65;
   b.box(x,4.27,-22.95,3.55,8.77,3.9,0x4e4357);
   b.box(x,7.09,-22.76,3.83,.31,4.2,edge);
   b.piece('cone',x,10.38,-22.72,3.63,3.20,3.63,dark,0,PI/4);
   b.box(x,4.91,-20.78,.80,2.82,.18,0x2b2333);
   e.box(x,4.82,-20.676,.15,1.91,.048,0xe2a95f);
   citadelLantern(b,e,side*3.94,1.42,-18.12);
 }
 b.box(0,6.67,-23.21,5.01,4.65,5.85,0x615368);
 b.box(0,9.06,-23.07,5.58,.33,6.22,edge);
 b.piece('cone',0,11.04,-23.06,5.01,3.74,5.01,dark,0,PI/4);
 b.piece('jewel',0,13.26,-23.05,.71,1.21,.71,metal);
 b.box(0,5.92,-20.22,.91,2.86,.18,dark);
 for(let i=-1;i<=1;i++)e.box(i*.18,5.74,-20.10,.047,1.43,.043,0xe4ac60);
}

export function expansionB(theme,b,e,g,v,full,rng){
 const draw=[canyon,roofs,cavern,monastery,citadel][theme-12];
 if(!draw)return false;
 draw(b,e,g,v,rng,full);
 return true;
}

export function expansionCornerB(theme,b,e,g,dir,full,rng){
  // Anchor in the inside diagonal; both perpendicular branches need |x|
  // or |z| <= 4.5. All these corner features sit beyond both envelopes.
  const x=-dir*9.4,z=-9.4;
  if(theme===12){
    for(let j=0;j<6;j++)
      b.box(x+.4*dir*j,j*.72-.48,z-.22*j,8.2-.64*j,.56,7.5-.61*j,
        [0xa65b3e,0xc68057,0xa96045,0xcf9371,0xa96849,0xd59a6f][j],0,.09,.06);
    for(let i=0;i<4;i++)b.piece('rock',x-dir*(2+rng()*3),2.4+i*.63,z+i*.72,2+rng(),3.1,.9+rng(),0xa65c40,.2,.18,dir*.2);
    return true;
  }
  if(theme===13){
    b.box(x,4.38,z,7.22,10.75,6.91,0x394358);
    b.box(x,9.84,z,7.45,.34,7.14,0x6b738b);
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const off=(i-2)*1.16,y=.82+j*1.62,c=[0xc28bca,0x8be0da,0xebbd9b][(i+j)%3];
      e.box(x+off,y,z+3.481,.60,.38,.043,c);
      e.box(x+dir*3.615,y,z+off,.043,.38,.60,c);
    }
    b.rod(x,11.87,z,.19,3.8,.19,0x48526c);
    e.piece('jewel',x,13.95,z,.31,.42,.31,0xef80bc);
    return true;
  }
  if(theme===14){
    b.box(x,-.58,z,8.7,1,8.7,0x49395f);
    for(let j=0;j<(full?10:6);j++){
      const xx=x+(rng()-.5)*5.6,zz=z+(rng()-.5)*5.6;
      crystal(b,e,xx,-.08,zz,.59+rng(),1.52+rng()*4.4,(rng()-.5)*.43, j%2?0xc185e1:0x75bbd9,j%2?0xfdaef4:0x9ce8f8,.22*j);
    }
    return true;
  }
  if(theme===15){
    b.piece('taper',x,-4.2,z,8.8,9.65,8.5,0x888e9b,0,0,.063);
    b.box(x,.03,z,6.62,.63,6.35,0xd0c4af);
    for(const s of sides)for(const t of sides)pillar(b,x+s*2.26,.33,z+t*2.18,.31,2.86,0xa4534a,0x664451);
    b.box(x,1.55,z,3.9,2.35,3.72,0xe7d7bc);
    templeRoof(b,x,3.13,z,5.9,5.5,1.3);
    templeRoof(b,x,4.28,z,3.85,3.18,1.12);
    return true;
  }
  if(theme===16){
    // Dominant keep at the inner angle. Stepped silhouette visible before turning.
    b.piece('taper',x,-10.5,z,9.9,20,8.22,0x343041,0,.36);
    citadelBastion(b,e,x-dir*1.36,z-1.36,19.8,6.3);
    b.box(x-dir*7.55,2.37,z-5.35,10.4,8.46,4.6,0x4c4559);
    b.box(x-dir*7.51,6.77,z-5.35,10.5,.48,4.78,0x786a6f);
    citadelBastion(b,e,x-dir*9.82,z-6.1,12.05,4.72);
    citadelBanner(g,x-.61,8.3,z+1.76,1.34,3.83,dir);
    return true;
  }
  return false;
}
export const expansionBCorner = expansionCornerB;
