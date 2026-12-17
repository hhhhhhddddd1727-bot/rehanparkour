// The Last Rep • ruins of a flooded observatory converted into Jayden's arena.
// x: transverse, z: camera side. All dressing outside the running envelope.
// Principal geometry is authored as profiles and beveled annular sections,
// merged into the environment's fixed, instanced per-tile batches.
import * as T from 'three';
import {strata} from './gorge.mjs';
const brass=0xd1a665,lapis=0x29434b,slate=0x526467,stone=0xc7c6b8,oxide=0x4f8579,shade=0x1e2d33,ivory=0xe7ceb2,red=0x994b35;
const sun=0xf0bf70,cloud=0xacbfc4,cream=0xded7be,green=0x46746d,clay=0xb14e36;
const {cos,sin,PI,sqrt,abs,max,min}=Math, TAU=PI*2;
const q3=new T.Vector3(),normal=new T.Vector3(),a=new T.Vector3(),c=new T.Vector3(),tone=new T.Color();
function tri(b,A,B,C,col,k=1){
 const v=b.p.length/3;
 normal.crossVectors(a.fromArray(B).sub(c.fromArray(A)),c.fromArray(C).sub(q3.fromArray(A))).normalize();
 tone.set(col).multiplyScalar(k);
 for(const P of [A,B,C]){
   b.p.push(...P);b.n.push(normal.x,normal.y,normal.z);b.c.push(tone.r,tone.g,tone.b);
   b.u.push((abs(normal.x)>.68?P[2]:P[0])*.38,(abs(normal.y)>.68?P[2]:P[1])*.38);
 }
 b.i.push(v,v+1,v+2);
}
function quad(b,A,B,C,D,col,k=1){
 tri(b,A,B,C,col,k);tri(b,A,C,D,col,k);
}
function plinth(b,x,y,z,size,h){
 b.piece('flare',x,y-h*.54,z,size*.77,h,size*.77,slate);
 b.piece('taper',x,y-h*.82,z,size,h*.38,size,lapis);
 b.rod(x,y-.17,z,size,.51,size,shade);
 b.rod(x,y+.07,z,size*.98,.082,size*.98,brass);
 b.rod(x,y+.13,z,size*.79,.09,size*.79,stone);
}
// Carved stone contours, including tortuous finger axes, not scaled default heads.
function carve(b,x,y,z,s,rows,color,n=10){
 let prev;
 for(const [h,dx,off,rx,rz,base=.9,mat=color] of rows){
  const v=[];
  for(let i=0;i<n;i++){
   const t=i*TAU/n+PI/n;
   v.push([x+s*dx+rx*sin(t),y+h,z+off+rz*cos(t)]);
  }
  if(prev)for(let j=0;j<n;j++){
   const k=(j+1)%n;
   quad(b,prev[j],prev[k],v[k],v[j],mat,base*(.92+.08*cos((j+1)*TAU/n)));
  }
  prev=v;
 }
}
// A clenched hand cast in weathered bronze. Its palm wraps around the
// horizontal axle; the upper ridges of the four fingers stay visible in mist.
function fist(b,x,y,z,s,full){
 const n=full?12:8;
 const knuckle=0x83a091,tip=0x9baa95,pat=0x557869;
 carve(b,x,y,z,s,[
  [-14.8,.93,-.62,2.81,2.31,.38],[-8.5,.71,-.44,2.17,2.08,.75],
  [-6.24,.41,-.25,1.88,1.76,.85],[-5.67,.24,-.23,1.79,1.58,.82],
  [-4.5,.08,-.28,1.61,1.39,.94],[-3.19,-.06,-.28,1.48,1.15,.75],
  [-2.44,.04,-.25,1.57,1.28,.82],[-1.72,.05,-.41,1.91,1.37,.95],
  [-1.16,.09,-.37,2.11,1.57,1.13],[-.25,.12,-.67,2.22,1.26,1.08],
  [.63,.12,-.67,2.18,1.17,1.08],[1.13,.04,-.5,2.03,1.02,1.09],[1.49,.03,-.37,1.52,.82,1.13],[1.6,0,-.18,.04,.08,.86]
 ],pat,n);
 for(let j=0;j<4;j++){
   const fall=[.0,-.07,-.25,-.58][j], dx=-1.49+j*1.013, h=y+fall;
   const w=j===3?.41:.504;
   carve(b,x,h,z,s,[
    [-.7,dx-.06,.61,.04,.06,.5],[-.59,dx-.02,.89,w*.87,.42,.64],
    [-.13,dx,.98,w,.46,.85],[.14,dx,.99,w*.92,.42,.96],
    [.18,dx,.95,w*.9,.41,.56],[.3,dx,.98,w,.49,.82],
    [.92,dx+.05,.89,w*1.07,.56,1.05],[1.1,dx+.06,.83,w*.98,.51,.8],
    [1.18,dx+.065,.79,w*1.01,.59,.72],[1.45,dx+.11,.55,w*1.05,.72,1.07],
    [1.7,dx+.08,.19,w*.95,.77,1.1],[1.79,dx+.04,.13,w*.51,.51,1.08],[1.8,dx,.04,.01,.04,.95]
   ],j===2?0x7d9484:knuckle,full?8:6);
   if(full)carve(b,x,h,z,s,[[-.45,dx,.01+1.28,.09,.1,.51],[-.31,dx,1.32,.284,.12,.8],[-.07,dx,1.34,.3,.15,.94],[.04,dx,1.31,.24,.09,.7],[.08,dx,1.29,.1,.07,.8]],tip,6);
 }
 carve(b,x,y,z,s,[
  [-2.5,-.23,-.09,.43,.61,.6],[-2.24,-.79,.24,.95,.88,.83],[-1.8,-1.37,.46,1.07,1.13,.98],[-1.14,-1.83,.82,.81,.99,1.05],
  [-.67,-1.81,1.15,.76,.78,.86],[-.44,-1.44,1.38,1.06,.64,.98],[-.08,-1.06,1.46,1.21,.59,1.13],
  [.3,-.69,1.39,.86,.56,1.12],[.59,-.51,1.35,.62,.37,1.13],[.7,-.59,1.3,.08,.07,.86]
 ],knuckle,n);
 for(let i=0;i<3;i++){
   const dx=x+s*(.04+.075*i),h=y-3.14-.47*i;
   b.rod(dx,h,z-.23,3.84+i*.07,.426,3.41+i*.055, i===1?lapis:brass);
   if(full)b.rod(dx,h+.12,z-.23,3.91+i*.07,.108,3.46+i*.055, i===1?stone:ivory);
 }
 b.disk(x,y-3.69,z+1.54,1.12,1.12,.27,brass);
 b.disk(x,y-3.69,z+1.71,.75,.75,.17,lapis);
 b.box(x,y-3.69,z+1.86,.323,.323,.09,ivory,0,0,PI/4);
}
// Indexed annular masonry, cut ends and bevelled brass cheeks. 
function arc(b,x,y,z,r,h,w,t0,t1,color,count,k=.0){
 const point=(angle,rho,d)=>[x+rho*cos(angle),y+rho*sin(angle),z+d+k*rho*cos(angle)];
 let prev;
 for(let j=0;j<=count;j++){
   const t=t0+j*(t1-t0)/count,layer=[point(t,r-h/2,-w/2),point(t,r+h/2,-w/2),point(t,r+h/2,w/2),point(t,r-h/2,w/2)];
   if(prev){
     const light=.84+.08*sin(37*t)+.1*sin(t);
     for(let i=0;i<4;i++){
       const n=(i+1)%4;
       quad(b,prev[i],layer[i],layer[n],prev[n],color,(i===2?1:i===0?.57:.73)*light);
     }
   }else quad(b,...layer,color,.85);
   prev=layer;
 }
 quad(b,...prev.reverse(),color,.78);
}
function lamp(b,e,x,y,z,s=1){
 b.piece('taper',x,y,z,.87*s,.95*s,.87*s,lapis);
 b.rod(x,y+.44*s,z,1.04*s,.17*s,1.04*s,brass);
 e.rod(x,y+.72*s,z,.7*s,.54*s,.7*s,sun);
 b.piece('taper',x,y+1.105*s,z,.98*s,.23*s,.98*s,shade);
}
function ribbon(g,x,y,z,length,w,side,color){
 const point=(t,u)=>[x+u*w+.42*side*sin(t*6)*t,y-t*(length-.41*abs(u-.5)-.22*(.8+sin(u*26))),z+.12*sin(t*4.5+u*.5)+.45*t*t*side+.087*cos(u*8.5)];
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const t=i/6,u=j/6;
  quad(g,point(t,u),point(t+1/6,u),point(t+1/6,u+1/6),point(t,u+1/6),j===0||j===5||i===4?brass:color,1-.18*t);
 }
}
// The passage below a worn barbell. Its lowest plate always lies well outside playable space.
function lift(b,e,g,full){
 const h=8.4;
 b.beam(-15,h,0,15,h,0,1.03,shade,1.03,'rod');
 for(const s of [-1,1]){
   const x=s*7.33;
   plinth(b,x+s*.51,-4.72,-.46,6.8,13);
   fist(b,x,h,0,s,full);
   for(const [u,r,w,color] of [[5.27,1.45,.64,brass],[9.67,1.8,.52,brass],[10.41,6.9,.83,lapis],[10.98,7.35,.26,brass],[11.56,7.39,.81,oxide],[12.23,7.41,.43,lapis],[12.88,6.3,.73,brass],[13.43,5.41,.42,shade]]){
     b.beam((u-w*.5)*s,h,0,(u+w*.5)*s,h,0,r,color,r,'rod');
   }
   for(let j=0;j<5;j++)b.beam(s*(3.5+j*.37),h,0,s*(3.67+j*.37),h,0,1.06,j%2?ivory:brass,1.06,'rod');
   if(full)ribbon(g,s*4.56-.45,h-.16,.12,4.36,.88,s,red);
  
 }
 b.disk(0,h,.1,3.34,3.34,1.21,lapis);
 b.ring(0,h,.69,3.36,3.36,2.63,brass);
 b.ring(0,h,.81,2.86,2.86,1.72,oxide);
 b.disk(0,h,.77,1.66,1.66,.25,shade);
 b.box(0,h,.92,.88,.88,.24,sun,0,0,PI/4);
}

// Vary sight lines: two fallen ribs, weight racks, an exposed roofless span,
// flooded dais and the eclipse court, rather than a tunnel of identical gates.
function rib(b,e,g,s,full){
 const a=s>0?1.37:1.64;
 const spans=s>0?[[.02,a],[a+.18,PI-.15]]:[[.14,1.48],[1.68,PI-.015]];
 for(const [lo,hi] of spans){
  arc(b,0,-1,0,11.25,1.92,1.86,lo,hi,oxide,18,.168*s);
  arc(b,0,-1,1.11,11.85,.22,.46,lo,hi,brass,18,.168*s);
  arc(b,0,-1,1.15,10.61,.49,.55,lo,hi,stone,18,.168*s);
  if(full)arc(b,0,-1,1.03,10.12,.17,.22,lo,hi,brass,18,.168*s);
  for(let j=0;j<8;j++){
    const t=lo+.05+j*(hi-lo-.1)/7;
    const x=11.25*cos(t),z=1.12+.168*s*x;
    b.box(x,-1+11.25*sin(t),z,1.72,j%2?.28:.47,.83,j%2?lapis:stone,0,0,t);
    if(full&&!(j%2))b.disk(x,11.25*sin(t)-1,z+.38,.52,.52,.21,brass);
  }
 }
 for(let q of [-1,1]){
  const x=q*11.23;
  plinth(b,x,1.92,q*s*1.86,6.99,18.5);
  b.box(x,1.94,q*s*1.86,4.58,1.06,4.4,stone);
  b.box(x,1.37,q*s*1.86,4.91,.26,4.8,brass);
  if(full){
   b.beam(q*6.12,7.67,.17+s*q*1.33,q*8.57,5.37,1+s*q*1.33,.15,brass);
   ribbon(g,q*6.97-.7,6.8,.48+s*q*1.33,8.4,1.77,q,red);
  }
 }
}
function weight(b,g,s,d,full){
 const x=10.79*s;
 plinth(b,x,-.42,0,7.45,21.5);
 b.piece('taper',x,d*.5-.4,0,3.19,d+.1,3.19,slate);
 b.piece('taper',x,.84,0,4.06,2.58,4.06,stone);
 b.rod(x,d-.96,0,3.31,.39,3.31,brass);
 b.rod(x,d-.59,0,3.71,.43,3.71,shade);
 b.rod(x,d-.23,0,4.01,.28,4.01,brass);
 b.box(x-.29*s,d+.23,0,9.27,.72,1.21,shade);
 b.beam(x,d-3.65,0,s*6.89,d-.02,0,.58,brass);
 b.beam(x,d-3.65,0,s*14.56,d-.02,0,.58,brass);
 for(let q of [6.51,14.5]){
   const h=d-(q===6.51?7.24:10.15);
   b.beam(q*s,d+.10,.0,q*s,h,.0,.116,lapis);
   b.disk(q*s,d+.1,0,1.75,1.75,.93,brass);
   b.disk(q*s,d+.1,.53,1.21,1.21,.19,shade);
   b.rod(q*s,h+.19,0,1.34,.71,1.34,brass);
   b.rod(q*s,h-.65,0,3.31,1.07,3.31,oxide);
   b.rod(q*s,h-1.17,0,3.63,.2,3.63,brass);
   b.rod(q*s,h-1.46,0,3.29,.42,3.29,shade);
 }
 if(full)ribbon(g,x-.88,d-.45,1.51,d-1.4,1.71,s,red);
}
function bastion(b,g,x,z,h,s,full){
 plinth(b,x,-.49,z,7.62,20);
 b.piece('taper',x,h*.48-.2,z,6.14,h,6.14,slate);
 for(let j=0;j<3;j++){
  const y=h*(.12+.29*j);
  b.rod(x,y,z,6.36-.75*j,.44,6.36-.75*j,lapis);
  b.rod(x,y+.36,z,6.43-.75*j,.22,6.43-.75*j,j===2?brass:stone);
 }
 const v=h-.61;
 b.rod(x,v,z,5.1,.64,5.1,shade);
 b.rod(x,v+.29,z,5.39,.31,5.39,brass);
 b.rod(x,v+.87,z,4.71,1.1,4.71,oxide);
 b.piece('taper',x,v+2.1,z,3.37,1.79,3.37,lapis);
 if(full)for(let t of [-1,0,1]){
   b.rod(x+t*1.11,v+2.92,z,.48,2.8,.48,brass);
   b.piece('cone',x+t*1.11,v+4.54,z,.68,.93,.68,ivory);
 }
 if(full){
  b.beam(x-2.2,v-.5,z+2.78,x+2.2,v-.5,z+2.78,.18,brass);
  ribbon(g,x-1.47,v-.36,z+2.81,6.4,2.94,s,red);
 }
}
// Broken open galleries frame the route only on one side.
function grandstand(b,e,g,s,full){
 b.box(9.34*s,-7.8,0,9.4,14.66,7.96,lapis);
 b.box(8.61*s,-1.46,0,7.89,.31,7.99,slate);
 for(let j=0;j<4;j++){
  b.box(s*(6.12+1.66*j),j*.62-2.06,0,2.93,4.13,7.98,j===0?slate:stone);
  b.box(s*(6.06+1.66*j),j*.62+.18,0,3.03,.41,7.97,j===1?lapis:slate);
  b.box(s*(4.55+1.66*j),j*.62+.3,0,.064,.182,7.99,j%2?brass:ivory);
 }
 b.box(s*12.45,1.7,0,3.26,7.16,7.98,lapis);
 b.box(s*12.45,5.37,0,3.68,.46,8,stone);
 b.box(s*12.45,5.86,0,3.85,.46,8,oxide);
 b.rod(s*12.45,10.41,0,2.78,9.12,2.78,stone);
 b.rod(s*12.45,6.52,0,3.46,.61,3.46,brass);
 b.rod(s*12.45,6.99,0,3.11,.31,3.11,slate);
 b.rod(s*12.45,14.61,0,3.26,.39,3.26,brass);
 b.rod(s*12.45,15.12,0,3.91,.61,3.91,shade);
 b.box(s*12.45,15.71,0,4.05,.66,8,lapis);
 if(full)ribbon(g,s*12.45-1.21,14.86,1.86,6.96,2.42,s,red);
 lamp(b,e,5.19*s,.81,2.25,.78);
}
function arcadeFront(b,g,s,full){
 const x=7.2*s;
 plinth(b,x,.3,0,5,17);
 b.piece('flare',x,.88,0,3.86,1.4,3.86,shade);
 b.piece('taper',x,4.47,0,2.39,6.02,2.39,stone);
 b.rod(x,1.57,0,2.77,.45,2.77,brass);
 b.rod(x,7.14,0,2.63,.39,2.63,brass);
 b.rod(x,7.59,0,2.9,.59,2.9,lapis);
 b.rod(x,8.38,0,2.28,1.02,2.28,oxide);
 b.piece('taper',x,9.34,0,2.29,1.18,2.29,stone);
 b.piece('cone',x,10.46,0,1.57,1.41,1.57,brass);
 if(full)ribbon(g,x-.78,7.04,1.39,4.31,1.56,s,shade);
}
function ballast(b,x,y,z,s,rng,full){
 const n=full?5:3;
 for(let j=0;j<n;j++){
   const w=1.64+rng()*3.44,h=5+rng()*9;
   b.piece('taper',x+s*(2.36*j+.45),y-.51*h+rng()*4,z-.45+rng()*2.11,w,h,w,j%2?slate:lapis,-.09*rng(),.12*rng(),s*.09);
   b.piece('rock',x+s*(2.36*j+.45),y-.18*h+rng()*4,z-.45+rng()*2.11,w*1.02,h*.48,w*1.34,j%2?slate:green,-.09*rng(),.12*rng(),s*.09);
 }
}

// The causeway cuts across a drowned city. The outer sea stacks are a
// second depth layer; they overlap below the waterline, not above the route.
function shoreline(b,v,rng,full){
 const isCorner=v===96;
 for(const s of [-1,1]){
   if(isCorner){
    strata(b,s*21,-19,-29,13,35+rng()*10,11,rng,lapis,green);
    strata(b,s*11,-19,-37,14,25+rng()*6,12,rng,slate,stone);
    continue;
   }
   if(v%2===0){
     const phase=v+2*s+(s>0?1:0), q=(.5+.5*sin(phase*.52));
     const x=s*(22+5*rng());
     strata(b,x,-19,0,8.8,18+7*q+3*rng(),11,rng,slate,green);
     if(full){
       const h=7+q*22,ox=x+s*(5+rng()*7);
       strata(b,ox,-19,2,10.3,h+17,12,rng,lapis,slate);
       if(q>.68){
        const width=2.4+6.3*rng();
        b.piece('taper',ox,h-5,.72,width*.89,10+width*.6,width,slate);
        b.rod(ox,h+1.3,.72,width,.76,width,stone);
        b.rod(ox,h+1.8,.72,width*1.04,.39,width*1.04,brass);
        b.piece('taper',ox,h+2.98,.72,.75*width,2.26,width*.75,lapis);
        b.piece('cone',ox,h+5,.72,.52*width,3.6,.52*width,oxide);
        b.rod(ox,h+7.06,.72,.19,4,.19,brass);
       }
     }
   }else if((v%4===1)===(s>0)){
     // A row of disused cleats/columns descends into the reservoir.
     const x=s*(7.3+rng()*7.1);
     for(let n=0;n<3;n++){
       const i=x+s*n*3.56,h=rng()*2.77+1.07;
       b.rod(i,-7.6+h*.5,.6,1.92,15.2+h,1.92,lapis);
       b.rod(i,h-.41,.6,2.14,.54,2.14,slate);
       b.rod(i,h-.15,.6,2.2,.13,2.2,brass);
     }
   }
 }
}

export function domain(b,e,v,p,rng,full,g){
 shoreline(b,v,rng,full);
 // Sparse light and carved edge inlays along the physically playable deck.
 for(const side of [-1,1]){
   b.box(3.89*side,-.42,0,.47,1.02,8,shade);
   b.box(3.89*side,.139,0,.52,.095,8,brass);
   if(v%2===0){
    b.box(3.88*side,.38,2.14,.65,.6,.66,lapis);
    b.box(3.88*side,.7,2.14,.71,.12,.71,stone);
   }
 }
 switch(v%32){
   case 0:case 1:case 29:case 30:
    grandstand(b,e,g,-1,full);
    if(v!==1)arcadeFront(b,g,1,full);
    break;
   case 3:case 18:
    lift(b,e,g,full); break;
   case 5:case 6:
    grandstand(b,e,g,1,full);
    if(v===5)weight(b,g,-1,13.47,full);
    break;
   case 8:case 25:case 31:
    rib(b,e,g,v===8?-1:1,full); break;
   case 9:case 10:case 11:
    ballast(b,-8,-1.7,0,-1,rng,full);if(v===10)bastion(b,g,-11.26,.4,19.6,-1,full);
    if(v!==10)arcadeFront(b,g,1,full);
    break;
   case 13:case 20:case 27:
    weight(b,g,v===20?-1:1,v===13?15.94:11.93,full);
    if(v===20)arcadeFront(b,g,1,full);
    break;
   case 14:case 15:case 16:
    grandstand(b,e,g,v===16?1:-1,full);
    if(v!==16)ballast(b,7.78,-.3,0,1,rng,full);
    break;
   case 22:case 23:
    bastion(b,g,11.65,.27,v===22?14.3:17.1,1,full);break;
   default:
    if(v%2)arcadeFront(b,g,v%4===1?1:-1,full);
    if(full&&v%2===0)ballast(b,v%4===0?9.85:-9.85,-1.85,0,v%4===0?1:-1,rng,false);
 }
}
export function domainCorner(b,e,dir,p,rng,full,g){
 shoreline(b,96,rng,full);
 const h=5.34,z=-19;
 plinth(b,0,-1.58,z,16.51,17);
 b.box(0,-1.56,z,14,1.42,7.36,lapis);
 b.box(0,-.67,z,13,.51,6.55,stone);
 b.disk(0,h,z,12.16,12.16,1.41,shade);
 b.disk(0,h,z+.76,11.48,11.48,.26,lapis);
 b.disk(0,h,z+1.,9.72,9.72,.41,0x17282c);
 b.disk(0,h,z+1.26,3.34,3.34,.32,brass);
 b.disk(0,h,z+1.46,2.71,2.71,.19,shade);
 b.box(0,h,z+1.64,1.43,1.43,.2,sun,0,0,PI/4);
 arc(b,0,h,z+1.2,5.54,.34,.39,0,TAU,brass,48);
 arc(e,0,h,z+1.22,4.89,.14,.23,0,TAU,sun,48);
 arc(b,0,h,z+.58,6.56,.87,1.07,0,TAU,oxide,48);
 arc(b,0,h,z+.03,8.18,.39,.67,.16,PI+1.57,brass,48,dir*.32);
 arc(b,0,h,z+.08,9.91,.64,.84,.81,PI*1.18,stone,32,-dir*.2);
 for(let i=0;i<24;i++){
   const t=i*TAU/24,r=i%3===0?3.31:4.02;
   b.beam(r*cos(t),h+r*sin(t),z+1.3,4.72*cos(t),h+4.72*sin(t),z+1.31,i%3===0?.31:.125,i%3===0?brass:oxide);
   if(i%3===0)b.beam(6.1*cos(t),h+6.1*sin(t),z,8.5*cos(t),h+8.5*sin(t),z+dir*.32*8.5*cos(t),.28,slate);
 }
 for(const s of [-1,1]){
   bastion(b,g,s*11.7,z-1,s===dir?10.8:17.4,s,full);
   arcadeFrontAt(b,g,s,full,z);
   // Hinged supports keep the cut end of the canted ring grounded.
   b.beam(s*11.67,.2,z-1,s*6.24,h,z,.97,brass);
   b.beam(s*10.6,8.84,z-1,s*5,h+3,z,.42,brass);
 }
}
function arcadeFrontAt(b,g,s,full,z){
 const x=s*7.72;
 b.rod(x,.19,z,1.8,9.3,1.8,lapis);
 b.rod(x,3.69,z,2.32,.44,2.32,brass);
 b.rod(x,4.31,z,2.56,.86,2.56,stone);
 if(full)ribbon(g,x-.63,4.52,z+1.46,7.79,1.26,s,red);
}

