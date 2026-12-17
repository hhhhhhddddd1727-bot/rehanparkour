/* Campaign expansion, acts 12–16. Baked scenery, all reusable in the
 * environment renderer's per-variant instance pool. Negative Z is forward;
 * the playable road is |x| <= 4, scenery foundations stay outside of it. */
const PI=Math.PI;
const palette=[
 [0xc49370,0x587d91,0xffdfa9,0xb56b42,0x8b482a,0x4b2a24,0xf5d296,0x657442,0x9c5839,0x603923],
 [0x51496a,0x151c44,0xff9bda,0x56637d,0x293954,0x1f273e,0x92ffff,0x377383,0x53596d,0x262941],
 [0x322a5d,0x18102d,0x99b5ff,0x61618a,0x443656,0x1e153b,0x86faff,0x5d81a3,0x7f6daa,0x443068],
 [0xc9d9e5,0x648cb0,0xffedb2,0xdfc9ab,0x9a8777,0x5f6377,0xa92c33,0x58795d,0xcec7b5,0x807f7c],
 [0x73615e,0x3a2e48,0xffb796,0x857a83,0x534955,0x312d3a,0xf2bc68,0x705062,0x83828f,0x3f3748],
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
function citadel(b,e,g,v,r,full){
 const ebony=0x3e3a4f,nickel=0x807b87,gold=0xe9b86b;
 for(const s of sides){
   const x=s*7.7,z=-.18+r()*.24;
   b.box(s*4.61,-.05,0,1.12,.4,8,0x615668);
   e.box(s*4.12,.17,0,.035,.045,7.95,0xcebd98);
   b.box(x,2.25,z,5.54,5.7,8.06,ebony);
   b.box(x,4.9,z,5.82,.35,8.1,nickel);
   b.box(x,1.55,z,5.72,.22,8.1,0x5c5665);
   for(let j=0;j<4;j++){
     const zz=z-3.05+j*2.02;
     b.box(s*4.89,2.47,zz,.27,1.7,.83,0x242235);
     e.box(s*4.72,2.48,zz,.065,.95,.16,0xeab175);
     b.box(x-s*.98,5.34,zz,1.05,.83,.89,nickel);
     b.box(x+s*1.0,5.34,zz,1.05,.83,.89,nickel);
     if(j%2===0)b.box(s*4.87,1.23,zz,.44,3.21,.31,nickel);
   }
   if((v+s+16)%4===0){
      const cx=s*9.4, h=10.4+r()*2.4;
      b.piece('rod',cx,h*.44,z,5.52,h,5.52,0x555164);
      b.piece('rod',cx,h*.94,z,6.12,1.02,6.12,nickel);
      for(let j=0;j<8;j++){
        const a=PI*j/4; b.box(cx+2.64*Math.sin(a),h*.94+.81,z+2.64*Math.cos(a),.97,1.04,.97,nickel,0,a);
      }
      b.piece('cone',cx,h*.98+1.72,z,4.58,3.49,4.58,0x775063,0,PI/4);
      b.rod(cx,h+4.25,z,.095,2.2,.095,gold);
      b.box(cx+.54,h+4.89,z,1.12,.79,.087,0x934b58,0,0,-.2);
   }
 }
 if(v%4===0){
   // Coat of arms over a high arch, with sandstone crowns and bronze chains.
   for(const s of sides){
      pillar(b,s*4.40,-.33,-2.8,.73,5.48,0x686477,0x928a96);
      b.beam(s*4.46,4.63,-2.8,s*2.28,5.91,-2.8,.49,nickel);
   }
   b.box(0,5.93,-2.80,4.91,.45,.77,nickel);
   b.piece('jewel',0,5.56,-2.36,1.42,1.78,.34,0x975267,0,0,0);
   e.box(0,5.65,-2.13,.31,.59,.04,gold,0,0,.68);
   for(let j=0;j<5;j++)b.piece('cone',(j-2)*.29,6.15,-2.13,.21,.36+(j===2?.14:0),.16,gold);
 }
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
    b.piece('rod',x,4.5,z,5.63,9.25,5.63,0x555164);
    b.piece('rod',x,8.95,z,6.73,.85,6.73,0x8a808b);
    for(let j=0;j<9;j++){const a=2*PI*j/9;b.box(x+2.83*Math.sin(a),9.67,z+2.83*Math.cos(a),1.05,1.25,.92,0x8a808b,0,a);}
    b.piece('cone',x,10.51,z,5.1,3.65,5.1,0x775063,0,PI/4);
    e.box(x+.19,5.56,z+2.76,.28,1.69,.077,0xffbc6c);
    e.box(x+dir*2.77,5.56,z+.31,.077,1.69,.28,0xffbc6c);
    return true;
  }
  return false;
}
export const expansionBCorner = expansionCornerB;
