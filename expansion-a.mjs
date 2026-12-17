// Chapters 7–11: scene modules in eight-metre local road coordinates.
// All details are merged into scenery batches; pickups and obstacles are independent.
import {quad,strata,rosette,tint} from './gorge.mjs';
const PI=Math.PI,TAU=2*PI;
const palette=(v,a)=>a[(v%a.length+a.length)%a.length];
const box=(b,x,y,z,w,h,d,c,ry=0,rz=0)=>b.box(x,y,z,w,h,d,c,0,ry,rz);
function water(g,e,s,base,y,v,r,foam=false){
  // Foam and wake strokes are quads, not new objects; the outboard plane
  // ends beyond fog and never clips the walkable path.
  const x=s*4.03,X=s*(foam?75:31),z0=-3.99,z1=3.99;
  quad(g,[x,y,z0],[X,y,z0],[X,y,z1],[x,y,z1],base);
  for(let i=0;i<(foam?9:7);i++){
    const a=s*(4.15+r()*(foam?16:11.6)),z=z0+r()*7.1,L=.28+r()*(foam?3.7:2.7);
    const c=tint(base,foam?1.3+.55*r():1.1+.45*r());
    quad(g,[a,y+.013,z],[a+s*L,y+.013,z+.23],[a+s*L*.9,y+.013,z+.29+r()*.10],[a,y+.013,z+.07],c);
  }
}
function petals(b,e,g,x,y,z,r,high=true){
  b.piece('taper',x,y+.28,z,.77,.57,.77,0x483c32,0,0,PI);
  b.rod(x,y+.57,z,.86,.112,.86,0xa57557);
  b.rod(x,y+.626,z,.68,.022,.68,0x39312a);
  rosette(g,x,y+.64,z,r,1.2,high?8:5);
  for(let j=-1;j<=1;j++){
    const X=x+j*.16,Z=z+r()*.44-.25,h=.72+r()*.54;
    b.beam(X,y+.61,Z,X-.11,y+h,Z,.038,0x385236,.038,'taper');
    const c=palette(j+1,[0xe39454,0xe8a1a8,0xf2c894]);
    b.piece('jewel',X-.11,y+h,Z,.126,.16,.13,c);
  }
}
function gable(b,g,x,y,z,hw,rise,depth,c,wood){
  const l=[x-hw,y,z-depth/2],q=[x+hw,y,z-depth/2],a=[x,y+rise,z-depth/2];
  const L=[l[0],y,z+depth/2],Q=[q[0],y,z+depth/2],A=[x,y+rise,z+depth/2];
  quad(g,l,L,A,a,c);quad(g,a,A,Q,q,tint(c,1.2));
  b.beam(...l,...a,.113,wood);b.beam(...a,...q,.113,wood);
  b.beam(...L,...A,.102,wood);b.beam(...A,...Q,.102,wood);
  b.beam(...A,...a,.125,wood);
}
function windows(b,x,y,z,fac,w,h,shutter=false){
  const timber=0x614836;
  b.box(x,y,z,w+.13,h+.14,.11,timber);
  b.box(x,y,z+fac*.064,w,h,.068,0x34505a);
  b.box(x,y,z+fac*.103,.05,h,.082,0xa6aaa0);
  b.box(x,y,z+fac*.108,w,.047,.083,0xa6aaa0);
  b.box(x,y-h*.56,z+fac*.08,w+.22,.094,.24,0xf9dcad);
  if(shutter)for(const s of [-1,1]){
    b.box(x+s*(w*.72),y,z+fac*.047,w*.33,h,.074,0x316363);
    for(let j=0;j<5;j++)b.box(x+s*(w*.72),y-h*.4+j*h*.2,z+fac*.099,w*.31,.035,.037,0x578782);
  }
}
function canopy(b,g,x,y,z,s,c,r){
  for(const j of [-1,1]){
    const Z=z+j*1.65;
    b.rod(x+s*1.26,y+1.33,Z,.12,2.69,.13,0x653f2e);
    b.beam(x-s*.73,y+3.04,Z,x+s*1.44,y+2.31,Z,.09,0xb38355);
  }
  for(let j=0;j<7;j++){
    const Z=z-1.7+j*.49,C=j%2?0xf9e2aa:c;
    quad(g,[x-s*.83,y+3.05,Z],[x-s*.83,y+3.05,Z+.491],[x+s*1.48,y+2.32,Z+.491],[x+s*1.48,y+2.32,Z],C);
    b.box(x+s*1.46,y+2.22,Z+.245,.092,.209,.461,C);
  }
  b.box(x-s*.35,y+1.015,z,1.52,.15,2.54,0xb89061);
  for(let j=-1;j<2;j++){
    b.box(x-s*.32,y+.825,z+j*.79,1.22,.27,.66,0xa0734a);
    for(let n=0;n<4;n++)b.piece('rock',x-s*.33+(r()-.5)*.71,y+1.17+r()*.11,z+j*.79+(r()-.5)*.47,.215,.24,.20,palette(j,[0xf0a64a,0xce453f,0x96b052]));
  }
}
function gondola(b,g,x,y,z,r){
  const w=.81,len=2.92;
  const rim=[[x,y,z-len],[x+w*.72,y-.21,z-len*.66],[x+w,y-.32,z],[x+w*.65,y-.21,z+len*.7],[x,y+.045,z+len],[x-w*.65,y-.21,z+len*.7],[x-w,y-.32,z],[x-w*.72,y-.21,z-len*.66]];
  const deep=rim.map(([X,Y,Z])=>[x+(X-x)*.69,Y-.45,z+(Z-z)*.95]);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    b.beam(...rim[i],...rim[j],.096,0xba7b46);
    quad(g,rim[i],deep[i],deep[j],rim[j],i>=4?0x704c37:0x835637);
  }
  b.box(x,y-.35,z,1.13,.104,3.1,0x855b40);
  for(const n of [-1,0,1])b.box(x,y-.16,z+n*.8,1.37,.116,.4,0xe5ab68);
  b.beam(x+.32,y+.46,z-.59,x+1.42,y-.30,z+1.62,.081,0x995838,.081,'rod');
  for(let n=0;n<3;n++)b.box(x,y+.02,r()*.67+z-.76,.32,.25,.37,0x523429,0,r()*.4);
}
function market(b,e,v,p,r,full,g){
  const glass=[0xe5b78e,0xd89177,0x9fbeb6,0xc7b179],c=palette(v,glass);
  for(const s of [-1,1]){
    const close=s===(v%4===3?1:-1);
    water(g,e,s,0x377d77,-1.39,v,r);
    if(close){
      const x=s*7.27;
      b.box(x,-.42,0,6.51,.90,7.96,0x9b8c7d);
      b.box(s*4.15,-.13,0,.36,.236,7.9,0xd6bca3);
      for(let j=-1;j<2;j++)b.box(s*4.11,-.86,j*2.64,.23,1.32,.287,0x8f7664);
      if(v%3!==1)canopy(b,g,s*6.1,0,.38,s,0xb94438,r);
      else for(let j=-1;j<2;j++)petals(b,e,g,s*5.4,0,j*2.18,r,false);
      const h=4.5+(v%3)*.87, X=x+s*4.6, z=-.25;
      b.box(X,h*.5-.11,z,4.64,h,7.8,c);
      b.box(X-s*2.36,h*.56,z,.21,.14,7.84,0xf3d4aa);
      for(const j of [-1,0,1]){
        b.box(X-s*2.46,h*.43,j*2.5-.3,.15,1.5,.92,0x45606b);
        b.box(X-s*2.55,h*.43,j*2.5-.3,.15,.074,1.09,0xa6aaa0);
        b.box(X-s*2.55,h*.35,j*2.5-.3,.15,.13,1.37,0xdec2a1);
        b.box(X-s*2.48,h*.80,j*2.5-.3,.102,1.14,.92,0x4c4b56);
      }
      gable(b,g,X,h-.04,z,2.64,1.22,8.05,0xa0634e,0x62483e);
    }else{
      if(v%2===0)gondola(b,g,s*(6.5+r()*1.75),-.81,(r()-.5)*1.77,r);
      for(let j=-1;j<2;j++){
        b.piece('taper',s*4.28,-.42,j*2.66,.285,1.37,.294,0x64584a);
        b.rod(s*4.28,.24,j*2.66,.42,.099,.42,0xdebe91);
      }
      // The far bank has canal-facing windows and a striped bell tower.
      const x=s*(15.25+(v%3)*.46),h=5.24+(v%4)*.85,z=.13;
      b.box(x,h*.45,z,6.9,h+1.85,7.79,tint(c,.8));
      for(const q of [-1,1])windows(b,x+q*1.92,h*.58,z+3.97,1,1.13,1.47,true);
      gable(b,g,x,h+.8,z,3.57,1.89,8.12,0x81554f,0x554637);
      if(v%5===0){
        const X=x+s*1.55;
        b.box(X,6.8,z,2.19,10.12,2.44,0xb58677);
        for(let j=0;j<5;j++)b.box(X,8.3+j*.63,z,2.29,.14,2.55,0xf1caa2);
        b.box(X,12,z,2.42,.28,2.81,0xd9b08c);
        b.piece('cone',X,13.03,z,2.69,1.82,2.91,0x557975,0,PI*.25);
        e.box(X,10.31,z+1.26,.56,1.28,.06,0xe1a258);
      }
    }
  }
}
function fanPalm(b,g,x,y,z,r,high){
  let lt=[x,y,z];
  for(let k=1;k<6;k++){
    const t=k/5,n=[x+.76*t*t,y+3.65*t,z+.37*t*t];
    b.beam(...lt,...n,.18*(1.33-t*.48),0x795f3c,.15,'taper');lt=n;
  }
  for(let j=0;j<(high?9:6);j++){
    const t=j*2.398+r()*.22;
    const D=1.25+r()*.71, o=lt;
    for(let k=0;k<4;k++){
      const a=t+(k-1.5)*.136,ux=Math.cos(a),uz=Math.sin(a);
      quad(g,o,[o[0]+D*.65*ux-.09*uz,o[1]+.19,o[2]+D*.65*uz+.09*ux],[o[0]+D*ux,o[1]-.32-r()*.23,o[2]+D*uz],[o[0]+D*.60*ux+.10*uz,o[1]+.16,o[2]+D*.60*uz-.10*ux],palette(j,[0x799f3d,0x3b7c47,0x347453,0x60904d]));
    }
  }
}
function conservatory(b,e,v,p,r,full,g){
  const rib=0x588c79, gold=0x9cb78c, pale=0xc9d9bf;
  // Great vaulted ribs define the pace. Thin pale blue panels leave bays open
  // instead of using a transparent full-screen layer that hurts mobile fill.
  for(const s of [-1,1]){
    b.box(s*7.42,-.39,0,6.64,.64,7.99,0x728e70);
    b.box(s*4.23,.21,0,.38,.43,7.99,0xb6ad83);
    b.box(s*4.24,.46,0,.51,.097,7.99,0xe0dbc0);
    const cx=s*6.2;
    b.box(cx,.19,0,2.91,.64,5.27,0x9e9a6a);
    b.box(cx,.536,0,2.63,.093,5.04,0x3e654d);
    for(let j=0;j<(full?6:4);j++)rosette(g,cx+(r()-.5)*2.18,.56,(r()-.5)*4.33,r,.53+r()*.7,6);
    for(let j=-1;j<2;j++){
      if(j===0&&v%3!==0)fanPalm(b,g,s*8.85,.05,.5,r,full);
      else petals(b,e,g,s*5.02,.55,j*1.61,r,full);
    }
    const x=s*10.57,z=-3.71;
    b.box(x,1.78,0,.20,3.73,7.94,rib);
    b.box(x,.10,0,.36,.63,8.02,pale);
    b.box(x,3.72,0,.27,.26,8.03,rib);
    for(let j=-1;j<2;j++){
      b.box(x,1.84,j*2.66+.12,.25,3.12,.11,gold);
      b.box(x-s*.098,2.10,j*2.66-.69,.25,.066,1.64,pale);
    }
    b.box(x,3.17,z,.30,6.26,.27,rib);
    b.box(x,3.23,z,.35,.32,.38,pale);
    b.box(x,6.06,z,.31,.18,.33,gold);
  }
  const n=12;
  for(let j=0;j<n;j++){
    const pt=(i,z)=>[10.57*Math.cos(i*PI/n),4.14+5.72*Math.sin(i*PI/n),z];
    const z=-3.88;
    b.beam(...pt(j,z),...pt(j+1,z),.176,rib,.155);
    b.beam(...pt(j,.34),...pt(j+1,.34),.072,gold,.075);
    b.beam(...pt(j,z),...pt(j,4),.093,tint(rib,1.25));
    const pane=(v+j)%5===0||j===1||j===10;
    if(pane){
      const c=palette(j,[0xa9c9be,0xd9dfb8,0x90bdb9]);
      quad(g,pt(j,-3.73),pt(j+1,-3.73),pt(j+1,.24),pt(j,.24),c);
    }
  }
  if(v%5===0){
    const x=v%2===0?-8.12:8.12;
    b.rod(x,.43,-.27,2.72,.25,2.72,0xbac0a1);
    b.rod(x,.64,-.27,2.51,.21,2.51,0x5a9f99);
    b.rod(x,1.21,-.27,.36,1.25,.36,0xc4c7af);
    b.piece('flare',x,1.73,-.27,1.72,.35,1.72,pale);
    for(let j=0;j<10;j++)e.piece('jewel',x+.48*Math.cos(j*TAU/10),1.62+.21*Math.sin(j),-.27+.48*Math.sin(j*TAU/10),.066,.19,.065,0xbbedef);
  }
}
function spruce(b,x,y,z,h,r,high){
  b.piece('taper',x,y+h*.23,z,h*.077,h*.57,h*.077,0x655347);
  const spin=r()*TAU;
  for(let i=0;i<(high?4:3);i++){
    const w=h*(.53-i*.088),H=h*(.46-i*.048),Y=y+h*(.38+i*.153);
    b.piece('cone',x,Y,z,w,H,w,0x436762,0,spin+i*.48);
    b.piece('cone',x,Y+H*.22,z,w*.79,H*.77,w*.78,0xd0e4e5,0,spin+i*.48);
  }
}
function sleeperBank(b,x,y,v){
  b.box(x,y-.32,0,3.83,.49,8,0x858b8d);
  for(const side of [-1,1]){
    b.box(x+side*.82,y+.12,0,.095,.127,7.98,0x81929a);
    b.box(x+side*.82,y+.194,0,.118,.035,7.98,0xd4dce1);
  }
  for(let j=0;j<8;j++)b.box(x,y+.012,3.49-j,2.19,.105,.227,0x514d54);
}
function wagon(b,e,x,y,z,r,v){
  const coal=0x293944,steel=0x5c737b,red=0xa0443f;
  const engine=(v&7)===2;
  b.box(x,y+.64,z,2.54,.29,7.87,coal);
  for(const s of [-1,1])for(const k of [-2.48,-1.43,1.46,2.51]){
    b.piece('disc',x+s*1.09,y+.31,z+k,.56,.214,.56,coal,0,0,PI/2);
    b.piece('disc',x+s*1.226,y+.31,z+k,.34,.064,.34,steel,0,0,PI/2);
  }
  if(engine){
    b.piece('rod',x,y+1.87,z-.75,1.82,4.58,1.79,coal,PI/2);
    b.piece('disc',x,y+1.86,z-3.11,1.92,.21,1.89,steel,PI/2);
    b.rod(x,y+3.20,z-2.19,.55,1.18,.56,coal);
    b.rod(x,y+3.79,z-2.19,.77,.13,.77,steel);
    b.box(x,y+1.97,z+2.18,2.57,2.76,2.96,red);
    b.box(x,y+3.41,z+2.23,2.87,.238,3.17,0xd8e7e6);
    for(const q of [-1,1])b.box(x+q*1.30,y+2.52,z+2.25,.066,.887,1.42,0x77a0a9);
    e.disk(x,y+2.47,z-3.245,.38,.39,.073,0xffcf87);
    for(const q of [-1,1])b.beam(x+q*1.19,y+.65,z-2.72,x+q*1.19,y+.34,z+2.58,.10,steel,.115);
  }else{
    const c=palette(v,[0x536775,0x657c6e,0x94564e]);
    b.box(x,y+1.81,z,2.55,2.23,7.49,c);
    b.box(x,y+2.99,z,2.7,.29,7.61,0xd7e5e7);
    for(const s of [-1,1]){
      b.box(x+s*1.29,y+1.319,z,.109,.13,7.49,0xc5ae8c);
      for(let j=0;j<5;j++){
        b.box(x+s*1.3,y+2.21,z+j*1.28-2.56,.13,.72,.89,coal);
        b.box(x+s*1.377,y+2.21,z+j*1.28-2.56,.085,.59,.77,j===0?0xb6be9d:0x89aab4);
      }
    }
  }
}
function snowRail(b,e,v,p,r,full,g){
  for(const s of [-1,1]){
    const h=-.41;
    b.box(s*15.2,h-.54,0,22.0,1.13,8.05,0xb5ccd4);
    b.box(s*5.38,-.26,0,2.74,.55,8.03,0xcbdce1);
    const train=s===1;
    if(train){
      const x=s*7.47;
      sleeperBank(b,x,.06,v);
      if(((v>>1)&3)!==0)wagon(b,e,x,.218,0,r,v);
      if(v%4===0){
        b.box(s*4.13,.81,2.63,.15,1.75,.16,0x767869);
        b.disk(s*4.13,1.78,2.64,.35,.35,.081,0x4f5657);
        e.disk(s*4.13,1.78,2.701,.22,.22,.076,0xef6347);
      }
    }
    for(let j=0;j<(full?5:3);j++){
      const X=s*((train?11.1:6.87)+r()*13.27),z=r()*7.6-3.78,H=4.0+r()*6.75;
      spruce(b,X,h,z,H,r,full);
    }
    if(s===-1&&v%2===0){
      const X=s*(10.74+r()*3.19);
      strata(b,X,h-.45,-r()*2,4.35,4.3+r()*4,3.72,r,0x7094a1,0xe2eded,7);
    }
  }
}
function turbine(b,e,x,y,z,s,r){
  const copper=0x885538,iron=0x49534f,gold=0xca9550;
  b.rod(x,y-.22,z,4.17,.45,3.6,0x474239);
  b.piece('disc',x,y+1.68,z,3.8,2.16,3.8,iron,PI/2);
  b.disk(x,y+1.68,z+1.20,3.36,3.36,.37,copper);
  b.ring(x,y+1.68,z+1.44,3.36,3.36,2.8,gold);
  b.disk(x,y+1.68,z+1.48,1.03,1.03,.33,iron);
  for(let k=0;k<10;k++){
    const a=k*TAU/10,u=Math.cos(a),v=Math.sin(a);
    b.beam(x+u*.53,y+1.68+v*.53,z+1.47,x+u*1.49,y+1.68+v*1.49,z+1.47,.11,0xd3a05b,.091);
    b.disk(x+u*1.58,y+1.68+v*1.58,z+1.56,.11,.11,.051,iron);
  }
  e.disk(x,y+1.68,z+1.7,.48,.48,.12,0xffa047);
  b.rod(x,y+3.8,z,1.77,2.9,1.7,copper);
  for(let k=0;k<4;k++)b.rod(x,y+3.11+k*.57,z,1.93,.16,1.85,iron);
  b.beam(x,y+5.1,z,x+s*3.16,y+5.1,z,.82,copper,.85,'rod');
}
function furnace(b,e,x,y,z,s,r){
  const black=0x3a373a,red=0x7f4739,iron=0x55534e;
  b.box(x,y+2.5,z,5.16,5.45,6.46,red);
  b.box(x-s*2.62,y+1.76,z,.16,2.44,4.03,black);
  b.box(x-s*2.74,y+.64,z,.3,.39,4.58,iron);
  b.box(x-s*2.74,y+2.74,z,.30,.43,4.58,iron);
  e.box(x-s*2.79,y+1.56,z,.16,1.51,3.37,0xf17419);
  for(let j=-2;j<=2;j++)b.rod(x-s*2.92,y+1.65,z+j*.69,.12,1.82,.141,iron);
  for(let j=0;j<4;j++){
    b.box(x-s*2.616,y+3.13+j*.53,z,.038,.073,6.45,0xbe8168);
    for(let k=0;k<4;k++)b.box(x-s*2.63,y+3.31+j*.53,z-2.8+k*1.56+(j&1)*.62,.04,.38,.067,0xbc8569);
  }
  b.piece('taper',x,y+6.6,z,2.79,5.1,2.79,0x65524a);
  b.rod(x,y+9.18,z,2.31,.20,2.31,iron);
  for(let j=0;j<3;j++)b.rod(x,y+5.71+j*1.22,z,2.86-j*.20,.18,2.86-j*.20,iron);
}
function foundry(b,e,v,p,r,full,g){
  const iron=0x535756,copper=0xa16641;
  for(const s of [-1,1]){
    b.box(s*10.3,-1.01,0,12.09,1.0,8.05,0x443e3d);
    b.box(s*4.26,.15,0,.38,.21,8.01,iron);
    for(let j=-1;j<2;j++){
      b.box(s*4.19,.64,j*2.63,.116,1.30,.13,iron);
      b.beam(s*4.22,1.17,j*2.65-1.36,s*4.22,1.17,j*2.65+1.28,.079,0x927261);
    }
    if((v+s+4)%4===0)furnace(b,e,s*8.3,-.48,.13,s,r);
    else if(v%3===1)turbine(b,e,s*7.83,-.34,.29,s,r);
    else{
      for(let j=-1;j<2;j++){
        b.rod(s*(8.23+j*1.1),2.76,j*.81,.81,6.01,.81,copper);
        for(let i=0;i<3;i++)b.rod(s*(8.23+j*1.1),.6+i*1.96,j*.81,.98,.18,.99,iron);
      }
      b.box(s*10.7,3.8,0,4.17,8.4,7.98,0x66504a);
      for(let j=-1;j<2;j++){
        e.box(s*8.57,4.17,j*2.31,.061,1.96,1.51,0xb88555);
        b.box(s*8.48,4.17,j*2.31,.19,2.15,.067,iron);
        b.box(s*8.48,4.17,j*2.31,.19,.067,1.53,iron);
      }
    }
    b.beam(s*5.09,5.98,-4,s*5.09,5.98,4,.42,iron,.38);
    for(const z of [-3.62,2.96])b.box(s*5.11,2.55,z,.26,6.85,.337,0x765751);
    b.beam(s*5.33,3.67,3.4,s*5.33,5.78,.34,.236,iron);
    e.box(s*5.14,5.63,2.93,.73,.10,.63,0xffb24d);
  }
  if(v%2===0)b.beam(-5.13,5.95,2.94,5.13,5.95,2.94,.38,iron,.37);
  if(full&&v%4===2)for(let i=0;i<11;i++)e.piece('jewel',6.35+(r()-.5)*1.76,-.34+r()*1.32,1.94+(r()-.5)*2.67,.059,.077,.067,0xffa53b);
}
function shipHull(b,g,x,y,z,s,r){
  const wood=0x6b5440,pale=0xb3a98c;
  const stations=[];
  for(let i=0;i<7;i++){
    const t=i/6,Z=z+(t-.5)*12.2,wide=2.41*Math.sin(PI*(.12+.77*t)),Y=y+1.44+1.14*Math.pow(2*Math.abs(t-.5),1.5);
    const tier=[];
    for(const side of [-1,1])tier.push([0,1,2,3].map(k=>[x+side*wide*[.28,.61,.83,1][k]+s*(Y-y)*.17,Y-(3-k)*.47,Z]));
    stations.push(tier);
  }
  for(let i=0;i<6;i++)for(let j=0;j<2;j++){
    for(let k=0;k<3;k++)quad(g,stations[i][j][k],stations[i+1][j][k],stations[i+1][j][k+1],stations[i][j][k+1],tint(wood,.73+.13*k+.16*r()));
    b.beam(...stations[i][j][3],...stations[i+1][j][3],.126,pale);
    if(i%2===0||j===0)for(let k=0;k<3;k++)b.beam(...stations[i][j][k],...stations[i][j][k+1],.095,pale,.126);
  }
  b.box(x+y*.02,y+1.09,z,2.90,.12,6.11,0x99806a,0,0,s*.14);
  const xx=x+s*.50;
  b.beam(xx,y+1.03,z,xx+s*2.02,y+7.39,z-1.37,.36,wood,.35,'taper');
  b.beam(xx+s*.07,y+5.57,z-2.24,xx+s*1.91,y+5.4,z+1.04,.17,pale,.20,'rod');
  b.beam(xx+s*1.36,y+5.62,z-1.11,xx-s*1.44,y+1.2,z+2.67,.076,0x806d53,.076,'rod');
  quad(g,[xx+s*.62,y+5.53,z-1.53],[xx+s*1.89,y+5.36,z+.81],[xx+s*1.36,y+3.55,z-.44],[xx+s*.28,y+3.98,z-1.54],0xb09e8a);
  quad(g,[xx+s*.63,y+5.54,z-1.51],[xx+s*1.31,y+5.46,z-.22],[xx+s*.61,y+4.49,z-.57],[xx+s*.29,y+3.97,z-1.53],0xc0ad97);
}
function lighthouse(b,e,x,y,z){
  const wall=0xe1d5b3,red=0xa47160;
  for(let j=0;j<7;j++)b.piece('taper',x,y+.58+j*1.13,z,3.41-j*.22,1.36,3.41-j*.22,j%3===2?red:wall);
  b.rod(x,y+8.17,z,2.61,.29,2.61,0x6e6c70);
  b.rod(x,y+8.89,z,2.02,1.19,2.02,0x344551);
  for(let j=0;j<8;j++){
    const a=j*TAU/8,u=Math.cos(a),v=Math.sin(a);
    b.rod(x+u*1.12,y+8.68,z+v*1.12,.09,1.0,.09,0xcfb89a);
    e.box(x+u*.98,y+8.88,z+v*.98,.66,.39,.13,0xffca65,0,PI*.5-a);
  }
  b.piece('cone',x,y+9.88,z,2.74,1.2,2.74,0x604c55);
}
function coast(b,e,v,p,r,full,g){
  const wood=0x897365,rope=0xbdab8a;
  for(const s of [-1,1]){
    water(g,e,s,0x366d75,-1.98,v,r,true);
    for(let j=-1;j<2;j++){
      const z=j*2.66;
      b.rod(s*4.16,-.53,z,.248,3.00,.24,wood);
      b.rod(s*4.16,.89,z,.36,.125,.36,rope);
      for(const h of [.66,.73])b.beam(s*4.17,h,z-1.36,s*4.17,h,z+1.29,.056,rope,.057,'rod');
    }
    if((v%6===1&&s===1)||(v%6===4&&s===-1))shipHull(b,g,s*(9.0+r()*1.6),-2.51,0,s,r);
    if(v%3!==1){
      for(let j=0;j<(full?3:2);j++){
        const x=s*(9.4+r()*9.1),z=3.06-j*2.72;
        strata(b,x,-2.53,z,2.12+r()*3.4,1.05+r()*2.3,2.14,r,0x62717a,0xa2a28f,7);
      }
      if(v%7===0&&s===1){
        strata(b,s*15.1,-2.75,.08,4.16,4.19,3.48,r,0x596a75,0xa2a28f,9);
        lighthouse(b,e,s*15.1,.94,.08);
      }
    }
  }
}
export const expansionA=[market,conservatory,snowRail,foundry,coast];
export function expansionACorner(theme,b,e,dir,p,r,full,g){
  const x=-dir*10.6,z=-10.85;
  // Keep the outer turn lobe free of pits and props. Visible landmarks are
  // authored in the non-travel southwest/northeast island beyond the coping.
  if(theme===7){
    b.box(x,-.394,z,8,.71,8,0xa89172);
    canopy(b,g,x+dir*1.08,0,z+2.46,dir,0x9c4a47,r);
    b.box(x-dir*1.2,3.3,z-1.55,5.21,6.53,4.6,0xd9a890);
    for(const dx of [-1.63,0,1.63])windows(b,x-dir*1.2+dx,4.37,z+.79,1,.89,1.33,true);
    gable(b,g,x-dir*1.2,6.64,z-1.55,2.73,1.58,4.81,0xa56551,0x6b4e43);
  }else if(theme===8){
    b.box(x,-.35,z,7.8,.60,8.1,0x769074);
    b.rod(x,.18,z,6.14,.54,6.14,0xc0c2a0);
    b.rod(x,.46,z,5.8,.17,5.8,0x56867a);
    for(let j=0;j<7;j++){
      const a=j*TAU/7;petals(b,e,g,x+Math.cos(a)*1.89,.56,z+Math.sin(a)*1.89,r,false);
    }
    fanPalm(b,g,x,.56,z,r,full);
  }else if(theme===9){
    b.box(x,-.52,z,10,1.05,8.7,0xd0e6e9);
    for(let j=0;j<7;j++)spruce(b,x+(r()-.5)*7,0,z+(r()-.5)*6,3.8+r()*5.4,r,full);
  }else if(theme===10){
    b.box(x,-.46,z,7.9,.89,7.95,0x554948);
    furnace(b,e,x,-.15,z,-dir,r);
  }else if(theme===11){
    strata(b,x,-2.40,z,4.73,3.69,4.63,r,0x6c8088,0x9ea18f,8);
    lighthouse(b,e,x,.86,z);
  }
}
