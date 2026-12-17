// Jayden Pursuit 2 | the flooded shrine. Hand-shaped obstacles, with occupied
// centres identical to the action planes in sim.mjs. All authored in metres.
// Every stone, brass pin and cloth fold bakes into the existing instanced batch;
// no update-time geometry creation, lights, network requests or extra passes.
import { Color } from 'three';
const PI=Math.PI,TAU=2*PI, sides=[-1,1];
const rock=0x716248, ash=0xa58f68, deep=0x3c3a32, dark=0x241e1b, gold=0xd99d42,
      sand=0xdac598, cinnabar=0xa2321b, red=0xd54c25, leaf=0x56662b;
const tint=(c,f)=>new Color(c).multiplyScalar(f);
function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
// Flat shaded, correctly oriented triangles with continuous planar UVs.
// All surfaces use outward local normals, and share the environment material.
function tri(b,a,q,r,c,f=1,back=false){
  const u=q[0]-a[0],v=q[1]-a[1],w=q[2]-a[2],j=r[0]-a[0],k=r[1]-a[1],l=r[2]-a[2];
  let x=v*l-w*k,y=w*j-u*l,z=u*k-v*j;
  const n=Math.hypot(x,y,z);
  if(n<1e-7)return;
  x/=n;y/=n;z/=n;
  const base=b.p.length/3,col=tint(c,f);
  const top=Math.abs(y)>.65,side=!top && Math.abs(x)>.65;
  for(const [X,Y,Z] of [a,q,r]){
    b.p.push(X,Y,Z);b.n.push(x,y,z);b.c.push(col.r,col.g,col.b);
    b.u.push((side?Z:X)*.68,(top?Z:Y)*.68);
  }
  b.i.push(base,base+1,base+2);
  if(back)tri(b,a,r,q,c,f*.8);
}
function quad(b,a,q,r,s,c,f=1,back=false){
  tri(b,a,q,r,c,f,back);tri(b,a,r,s,c,f,back);
}
// Each ashlar has individually chipped corners, a recessed toe and a worn lip.
function slab(b,x,y,z,W,H,D,c,seed=13,lean=0) {
  const R=rng(seed),w=W/2,d=D/2,h=H/2,
    t=Math.min(w,d,h)*.25,cut=Math.min(w,d)*.28, rings=[];
  const cuts=Array.from({length:4},()=>cut*(.7+R()));
  for(const [i,Y,m] of [[0,-h,t],[1,-h+t,0],[2,h-t,0],[3,h,t]]){
    const a=w-m,j=d-m,[aa,bb,cc,dd]=cuts;
    const points=[[-a+aa,j],[a-bb,j],[a,j-bb],[a,-j+cc],[a-cc,-j],[-a+dd,-j],[-a,-j+dd],[-a,j-aa]];
    const vs=points.map(([u,v])=>[x+u+lean*Y,y+Y-(i===3?t*R()*.35:0),z+v]);
    if(i)for(let l=0;l<8;l++){
      const k=(l+1)%8,p=rings[i-1];
      quad(b,p[l],p[k],vs[k],vs[l],c,(i===1?.54:i===2?.89:1.05)*(.86+.27*R()));
    }
    rings.push(vs);
  }
  for(let i=1;i<7;i++){tri(b,rings[3][0],rings[3][i],rings[3][i+1],c,1.11);tri(b,rings[0][0],rings[0][i+1],rings[0][i],c,.55)}
}
// Wind-curled, pleated prayer strips. The lower hem is actually torn, not an alpha card.
function sash(b,x,y,z,w,h,col,seed=2,slant=0) {
  const rnd=rng(seed),columns=10,rows=5;
  let prev;
  const hem=Array.from({length:columns+1},(_,j)=>1-Math.abs(j/columns-.5)*.34-rnd()*.077);
  for(let i=0;i<=rows;i++){
    const v=i/rows,line=[];
    for(let j=0;j<=columns;j++){
      const u=j/columns,rip=i===rows?hem[j]:v;
      line.push([x+(u-.5)*w+slant*v,y-h*rip,z+w*(.067*Math.sin(u*16+.77*v)+.13*v*v+.03*Math.cos(6*v))]);
    }
    if(prev)for(let j=0;j<columns;j++){
      const paint=j===1||j===columns-2?gold:i===rows-1?tint(col,.74):col;
      quad(b,prev[j],line[j],line[j+1],prev[j+1],paint,.85+.14*rnd(),true);
    }
    prev=line;
  }
}
function moss(b,x,y,z,s,seed){
  const rnd=rng(seed);
  for(let i=0;i<7;i++){
    const a=TAU*i/7,r=s*(.3+.54*rnd()),u=Math.cos(a),v=Math.sin(a);
    const A=[x,y,z],B=[x+r*(u*.51-v*.17),y+r*.5,z+r*(v*.51+u*.13)],D=[x+r*(u*.51+v*.17),y+r*.51,z+r*(v*.51-u*.13)],
    C=[x+r*u,y+r*(rnd()*.42-.08),z+r*v],M=[x+r*u*.5,y+r*.61,z+r*v*.5];
    const tint=i%2?0x5a752a:0x809136;
    tri(b,A,B,M,tint,.75,true);tri(b,M,B,C,tint,.86,true);
    tri(b,A,M,D,tint,.91,true);tri(b,D,M,C,tint,.98,true);
  }
}
function solar(b,x,y,z,r) {
  b.disk(x,y,z,r,r,r*.089,dark);b.ring(x,y,z+r*.05,r*.95,r*.95,r*.44,gold);
  for(let j=0;j<12;j++){
    const a=TAU*j/12,s=Math.sin(a),c=Math.cos(a);
    b.beam(x+r*s*.25,y+r*c*.25,z+r*.071,x+r*s*.37,y+r*c*.37,z+r*.071,.045*r,ash,.028*r);
  }
  b.disk(x,y,z+r*.07,r*.48,r*.48,r*.09,gold);
  b.disk(x,y,z+r*.104,r*.24,r*.24,r*.069,cinnabar);
}
function rubble(b,seed){
  const rnd=rng(seed);
  for(let i=0;i<12;i++){
    const w=.09+rnd()*.17;
    b.piece('rock',(rnd()-.5)*1.58,w*.22,.51+rnd()*.17,w*1.28,w*.71,w,tint(i%4===1?leaf:ash,.61+.37*rnd()),rnd(),rnd(),rnd());
  }
}
function sentinel(b,rare){
  // Broken guardian owl: stone talons, eye sockets, feather grooves, gilded beak.
  rubble(b,7);
  slab(b,0,.158,0,1.82,.331,1.16,deep,20);
  slab(b,0,.392,0,1.73,.159,1.108,ash,21);
  slab(b,0,.673,0,1.59,.405,.97,rock,26);
  slab(b,-.015,.917,0,1.75,.135,1.095,ash,7);
  slab(b,0,1.42,-.086,1.35,.94,.95,deep,6,.095);
  for(const s of sides){
    for(let j=0;j<3;j++){
      b.piece('rock',s*(.204+.109*j),1.059,.383,.157,.236,.45,sand,0,0,-s*.12);
      b.beam(s*(.467+.125*j),1.803-.035*j,.22-j*.074,s*(.664+.045*j),1.09+.27*j,.242-j*.055,.18,tint(ash,.8-j*.12),.55,'taper');
      b.beam(s*(.441+.125*j),1.772-.035*j,.471-j*.074,s*(.664+.047*j),1.132+.27*j,.488-j*.055,.038,gold,.036);
    }
    b.box(s*.41,.65,.501,.543,.034,.049,gold);
    b.box(s*.721,.67,.412,.09,.38,.119,cinnabar);
  }
  sash(b,0,1.78,.411,.577,1.11,rare?0x9a2418:cinnabar,99,-.031);
  solar(b,0,1.47,.493,.36);
  slab(b,0,1.842,0,1.583,.205,1.06,ash,2);
  slab(b,0,2.244,-.079,1.45,.724,1.063,rock,12,-.044);
  for(const s of sides){
    const x=s*.313;
    b.disk(x,2.153,.466,.52,.484,.116,deep);
    b.ring(x,2.158,.525,.443,.391,.662,ash);
    b.disk(x,2.133,.549,.258,.254,.061,gold);b.disk(x,2.144,.593,.132,.14,.035,dark);
    b.beam(0,2.218,.55,s*.68,2.475,.46,.178,sand,.195);
    b.beam(s*.363,2.53,.12,s*.733,s<0===rare?2.662:2.946,.08,.244,ash,.41,'taper');
    b.beam(s*.121,1.971,.461,s*.61,2.005,.416,.086,ash,.102);
  }
  b.piece('cone',0,2.062,.609,.326,.457,.42,gold,PI-.37,PI/4);
  b.rod(0,2.527,.005,.676,.298,.736,ash);
  moss(b,-.09,2.634,.19,.44,338);moss(b,.456,.432,.346,.34,233);
  moss(b,-.637,.947,.265,.24,222);
}

// A fractured column falls about its left foot. In draw(), pivot settles
// before the player arrives; traversable crest is 0.57 m at the lane centres.
function column(b){
  const R=rng(77);
  for(const [xa,xb] of [[-3.17,-2.61],[-2.61,-1.135],[-1.135,.17],[.17,1.58],[1.58,2.59],[2.59,3.201]]){
    let prev;
    for(const [x,r] of [[xa+.003,.234],[xa+.039,.276],[xb-.039,.276],[xb-.003,.227]]){
      const pts=[];
      for(let j=0;j<32;j++){
        const a=TAU*j/32,rho=r-(j%2?.034:0);
        pts.push([x,.284+rho*Math.cos(a),rho*Math.sin(a)]);
      }
      if(prev)for(let j=0;j<32;j++){
        const k=(j+1)%32;
        quad(b,prev[j],prev[k],pts[k],pts[j],j%2?ash:sand,.83+.18*R());
      }
      else for(let j=1;j<31;j++)tri(b,pts[0],pts[j+1],pts[j],rock,.77);
      prev=pts;
    }
    for(let j=1;j<31;j++)tri(b,prev[0],prev[j],prev[j+1],rock,.81);
  }
  for(const s of sides){
    for(const [x,w,h,c] of [[3.114,.113,.692,ash],[3.018,.078,.642,gold],[2.869,.216,.595,cinnabar],[2.713,.093,.634,deep],[2.641,.069,.607,gold],[1.09,.094,.583,rock],[.997,.084,.589,gold]]){
      b.rod(s*x,.289,0,h,w,h,c,0,0,PI*.5);
    }
  }
  for(const x of [-2,0,2]){
    b.rod(x,.284,0,.569,.494,.569,cinnabar,0,0,PI*.5);
    for(const s of sides){
      b.rod(x+s*.246,.284,0,.571,.051,.571,gold,0,0,PI*.5);
      b.beam(x+s*.144,.221,.286,x,.377,.284,.062,sand,.025);
    }
  }
}
function ironGate(b) {
  // Portcullis part-way down. Posts live outside playable space; no
  // decorative chains dangling into the 1.17m ducking opening.
  for(const s of sides){
    const x=s*3.334;
    slab(b,x,.294,0,.736,.615,.886,deep);
    slab(b,x,2.336,-.07,.515,3.6,.73,rock,144);
    slab(b,x,4.21,0,.866,.35,.931,ash,68);
    slab(b,x,1.25,0,.713,.223,.785,gold);
    for(let j=0;j<3;j++){
      b.box(x+.15*(j-1),2.318,.319,.042,3.19,.053,deep);
    }
    sash(b,x,3.981,.444,.461,1.819,cinnabar,52+s);
    for(let j=0;j<5;j++){
      b.piece('rim',s*2.64,3.063+j*.245,.145,.237,.394,.578,deep,0,j%2===0?0:.88);
    }
  }
  slab(b,0,4.154,-.1,7.12,.46,.746,rock,66);
  slab(b,0,4.485,-.1,7.257,.227,.707,ash,74);
  for(let j=-7;j<=7;j++){
    const x=j*.406;
    b.rod(x,2.11,-.023,.144,1.45,.175,deep);
    b.rod(x,2.178,-.032,.189,.131,.184,gold);
    b.piece('cone',x,1.389,-.023,.245,.424,.27,0x7c6744,PI);
    b.rod(x,1.541,-.019,.241,.076,.197,dark);
  }
  for(const y of [1.74,2.742]){
    slab(b,0,y,0,6.45,.33,.426,deep,51);
    b.box(0,y+.12,.213,6.227,.045,.036,ash);
    b.box(0,y-.08,.217,6.222,.066,.045,gold);
    for(let j=-7;j<=7;j++)b.disk(j*.406,y+.034,.242,.068,.068,.04,gold);
  }
  for(const x of [-2,0,2]){
    sash(b,x,2.809,.25,.686,1.443,cinnabar,51+x);
    for(const s of sides)b.beam(x+s*.169,2.181,.353,x,1.995,.373,.079,sand,.023);
  }
  solar(b,0,4.224,.316,.839);
  moss(b,1.83,4.53,.199,.95,721);moss(b,-2.44,4.532,.109,.661,205);
}
function passage(b,p,dir,end) {
  const turn=!!dir,z=turn?-3.527:0,paint=end?cinnabar:0x1c6660;
  for(const s of sides){
    const x=s*3.385,h=turn?2.28:4.46;
    slab(b,x,.284,z,.759,.612,.927,p[5]);
    slab(b,x,h*.5+.419,z,.48,h,.63,p[4]);slab(b,x,h+.364,z,.791,.305,.772,ash);
    b.rod(x,h+.648,z,.386,.369,.399,gold);
    if(!turn)sash(b,x,h+.264,.438,.679,2.626,paint,121+s);
  }
  if(turn){
    for(let j=0;j<3;j++)slab(b,0,1.275+j*.355,z,6.532,.36,.374,j%2?0x512e1b:0x603722,52+j);
    for(let j=-2;j<=2;j++){
      const x=j*1.214;
      for(const s of sides)b.beam(x-.256*dir,1.641+.304*s,z+.213,x+.126*dir,1.641,z+.213,.141,0xffdc81,.054);
    }
    b.box(0,.018,0,2.043,.016,.21,sand);
    for(const s of sides)b.beam(1.123*dir,.025,0,.425*dir,.025,.527*s,.147,sand,.136);
  }else{
    slab(b,0,4.655,0,7.022,.412,.754,p[4]);
    if(end){
      slab(b,0,5.026,0,7.26,.341,.749,p[3]);
      for(let i=0;i<3;i++)slab(b,0,5.294+i*.302,0,4.757-i*1.38,.322,.774,i===2?gold:p[4]);
      for(let j=-5;j<=5;j++)sash(b,.518*j,4.546,.257,.483,j%2===0?1.155:.902,j%2===0?0xf2c15f:cinnabar,71+j);
    }
    solar(b,0,4.815,.449,1.168);
    const n=end?16:1,w=6.258/n;
    for(let j=0;j<n;j++)for(let i=0;i<2;i++)b.box((j-(n-1)/2)*w,.02,-i*.36,w,.019,.344,(j+i)%2?sand:paint);
  }
}
function wave(b,e){
  for(let i=-8;i<=8;i++){
    const h=.397+.146*Math.cos(i*3.17);
    b.piece('rock',i*.379,.12,0,.717,h+.042,.536,i%2?deep:rock,.071,-.39*i);
    e.piece('cone',i*.379,.234,.238,.195,h,.125,0xff9839,.11,.51,-i*.038);
    e.beam(i*.379-.206,.057,.286,i*.379+.19,.057,.361,.078,0xffba47);
  }
}
export function obstacle(type,theme,rare,b,e,p) {

  if(theme>1&&(type==='block'||type==='high'||type==='low')){
    if(theme===2)type==='block'?cart(b,rare):treeBar(b,type==='high');
    else if(theme===3)schoolObject(b,e,type);
    else if(theme===4)dungeonObject(b,e,type);
    else if(theme===5)basalt(b,e,type);
    else if(theme===6)regalia(b,e,type);
    else return false;
    return true;
  }
  switch(type){
    case 'block':sentinel(b,rare);break;
    case 'low':column(b);break;
    case 'high':ironGate(b);break;
    case 'slam':wave(b,e);break;
    case 'turnL':case 'turnR':passage(b,p,type==='turnL'?-1:1);break;
    case 'finish':case 'checkpoint':passage(b,p,0,type==='finish');break;
    default:return false;
  }
  return true;
}

// Forest: ox-cart stranded at the narrowing, saw-marked trunk and V-notch
// jam. Two rows of pre-cut trunks are chocked on the bed, never suspended.
const bark=0x533927,wood=0x8b5838,cut=0xe5b473,reed=0x94a342,
      steel=0x465356,patina=0x3f807c,iron=0x302f33,clay=0x873f27;
function bend(b,a,z,c,w=.054,d=.052){
  for(const s of sides)b.beam(a+s*.151,z[0],z[1],a,z[0]+z[2],z[1],w,c,d);
}
function treeBar(b,high){
  const y=high?1.52:.276,w=high?.569:.557,z=high?-.008:.013;
  // Long bark ridges catch sidelight on a naturally tapered log.
  b.rod(0,y,z,w,6.795,w,bark,0,0,PI/2);
  for(let k=0;k<13;k++){
    const a=TAU*k/13,dy=Math.cos(a)*w*.476,dz=Math.sin(a)*w*.476;
    for(let j=-1;j<=1;j++){
      const x=2.179*j;
      b.beam(x-1.064,y+dy,z+dz,x+1.057,y+dy+.008*Math.cos(j),z+dz+.024*Math.sin(k),.036,k%2?wood:deep,.051,'rod');
    }
  }
  for(const s of sides){
    b.rod(3.398*s,y,z,.502,.042,.458,cut,0,0,PI/2);
    b.rod(3.416*s,y,z,.26,.049,.239,wood,0,0,PI/2);
    const a=s*2.85;
    if(high){
      b.beam(a+s*.42,-.038,.428,a+s*.48,2.927,-.532,.436,wood,.549,'taper');
      b.beam(a+s*.614,-.04,-.449,a+s*.468,2.221,.412,.372,bark,.437,'taper');
      b.beam(a+s*.484,1.718,.042,a+s*.963,2.372,.16,.337,bark,.261,'taper');
      for(let i=0;i<6;i++)b.rod(a+s*.382,1.082+i*.057,.013,.674,.061,.654,i%3===0?cut:wood);
      moss(b,a+s*.39,2.354,.25,.89,342+s);
    }else{
      b.beam(a+s*.263,.136,.071,a+s*.312,.597,-.02,.162,deep,.17,'taper');
      moss(b,a+s*.258,.314,.078,.426,4+s);
    }
    moss(b,a-s*.064,y+.202,-.053,high?.614:.326,52+s);
  }
  if(high){
    for(let i=0;i<14;i++){
      const x=(i-6.5)*.441;
      b.beam(x,1.635,0,x+.19*Math.sin(i),1.99+.166*Math.cos(i),-.17,.18,wood,.24,'taper');
      moss(b,x,1.938+.131*Math.cos(i),-.134,.508,51+i);
    }
  }
  for(const x of [-2,0,2]){
    b.rod(x,y,.018,.584,.446,.577,cinnabar,0,0,PI*.5);
    for(const s of sides)for(const w of [.214,.267])
      b.rod(x+s*w,y,.011,.586,.047,.586,w>.24?wood:cut,0,0,PI*.5);
    bend(b,x,[y+(high?.074:-.066),.311,high?-.142:.139],sand);
  }
}
function cart(b,rare){
  for(const s of sides){
    const x=s*.799;
    // Wheels, hubs, spokes and a bronze band.
    b.piece('rim',x,.534,0,1.071,1.071,1.17,bark,0,PI/2);
    b.piece('rim',x+s*.064,.534,0,1.046,1.046,.314,iron,0,PI/2);
    for(let j=0;j<10;j++){
      const a=j*TAU/10;
      b.beam(x,.534,0,x,.534+.498*Math.sin(a),.51*Math.cos(a),.055,wood);
    }
    b.rod(x,.537,0,.211,.357,.217,iron,0,0,PI/2);
    b.box(s*.676,1.356,0,.163,1.768,1.197,bark);
    for(const z of [-.58,.58])b.beam(s*.672,.19,z,s*.792,2.465,z,.112,wood);
    b.box(0,.92+s*.103,.649,1.562,.157,.11,wood);
  }
  b.box(0,.746,0,1.495,.183,1.38,deep);
  const rnd=rng(5);
  for(let j=0;j<5;j++){
    const n=j===4?3:j===3?4:5;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)*.5)*.232,y=1.186+j*.232,z=rnd()*.077;
      b.rod(x,y,z,.229,1.207,.23,i%2?reed:0x69852f,PI/2);
      b.rod(x,y,z+.606,.205,.024,.203,cut,PI/2);
      b.rod(x,y,z+.627,.151,.018,.151,bark,PI/2);
    }
  }
  for(const s of sides){
    b.beam(s*.718,1.089,.683,s*.338,2.229,.692,.072,cut,.073,'rod');
    b.beam(s*.357,2.233,.679,s*.322,2.226,-.586,.066,cut,.073,'rod');
    moss(b,s*.414,1.958,-.336,.619,114+s);
  }
  b.beam(-.698,1.742,.648,-.489,2.971,.293,.076,bark,.082,'rod');
  sash(b,-.47,2.927,.361,.636,.832,rare?0xda5f16:cinnabar,324,.119);
}
// School: vented lockers with a sprung door, abandoned desks on their sides,
// interlocked security grille and a lit emergency exit plaque.
function schoolObject(b,e,type){
  if(type==='block'){
    for(const s of sides){
      const x=s*.408;
      b.box(x,1.346,-.063,.798,2.649,1.038,steel);
      b.box(x,1.381,.466,.737,2.497,.042,iron);
      const tilt=s<0?.27:0;
      const front=(dx,y,depth,w,h,d,c)=>b.box(x+dx*Math.cos(tilt)+depth*Math.sin(tilt),y,.526-dx*Math.sin(tilt)+depth+(s<0?.097:0),w,h,d,c,0,tilt);
      front(0,1.369,0,.684,2.434,.053,s<0?0x507c80:patina);
      for(let j=0;j<5;j++)for(const y of [.256,2.121]){
        front(0,y+j*.071,.028,.484,.026,.025,0x253736);
        front(0,y+j*.071+.019,.049,.487,.019,.047,0x779b97);
      }
      front(.204,1.336,.052,.132,.271,.048,deep);
      front(.21,1.361,.086,.074,.143,.042,sand);
      front(-.123,1.897,.041,.249,.122,.023,cut);
      front(-.123,1.896,.061,.179,.027,.011,steel);
      front(.022,1.609,.044,.393,.063,.027,red);
      for(const d of [-.338,.344])b.box(x,.079,d,.69,.159,.064,iron);
      b.box(x,2.717,-.049,.829,.089,1.094,steel);
      b.box(x,2.939,-.174,.388,.377,.432,0x936d48,0,s*.104);
      b.box(x,2.939,.049,.049,.379,.019,sand,0,s*.104);
    }
    for(let j=-2;j<=2;j++)b.box(j*.27,.009+Math.abs(j)*.004,.709,.243,.012,.213,sand,0,1.55*j);
  }else if(type==='low'){
    for(const x of [-2,0,2]){
      b.box(x,.277,.273,1.941,.524,.082,0xb5875f);
      b.box(x,.539,.306,1.947,.057,.088,wood);
      b.box(x,.227,-.213,1.682,.067,.874,0x345451);
      for(const s of sides){
        for(const h of [.055,.471])b.beam(x+s*.791,h,-.614,x+s*.791,h,.222,.067,steel,.067,'rod');
        b.beam(x+s*.791,.059,-.598,x+s*.791,.471,-.598,.067,steel,.067,'rod');
        b.box(x+s*.79,.295,.329,.114,.414,.028,steel);
        b.box(x+s*.493,.326,.336,.212,.073,.019,cut);
      }
      b.box(x,.292,.325,.499,.314,.022,cinnabar);bend(b,x,[.218,.357,.146],sand);
      b.box(x+.223,.044,.548,.412,.071,.321,patina,0,.53);
      b.box(x+.232,.058,.539,.395,.039,.315,sand,0,.53);
    }
  }else{
    for(const s of sides){
      const x=s*3.291;
      b.box(x,2.162,0,.262,4.324,.485,steel);
      b.box(x,1.35,.235,.318,2.682,.063,patina);
      b.box(x,3.086,.253,.193,.342,.103,iron);
      e.box(x,3.119,.315,.129,.084,.063,0xff9848);
    }
    b.box(0,4.167,0,6.842,.467,.729,steel);
    for(let i=0;i<20;i++){
      const y=1.42+i*.13;
      b.box(0,y,.01,6.504,.128,.121,i%3?0x77928e:0x5b7779);
      b.box(0,y+.046,.082,6.507,.021,.035,steel);
    }
    b.box(0,1.314,.021,6.536,.212,.277,iron);
    for(let j=-10;j<=10;j++)b.box(j*.293,1.317,.165,.142,.171,.034,0xe4a544,0,0,-.351);
    for(const x of [-2,0,2]){
      b.box(x,1.74,.12,.545,.397,.047,cinnabar);bend(b,x,[1.813,.172,-.149],sand);
    }
    b.box(0,3.548,.198,1.112,.381,.132,0x23674e);
    e.box(0,3.568,.274,.554,.05,.018,0xe0fcbe);
    for(const s of sides)e.beam(.289,3.561,.286,.141,3.561+s*.098,.286,.057,0xe0fcbe);
  }
}

// Dungeon: iron bound wheels and a suspended toothed ram. The ram and
// counterweights occupy only the marked crossing. Raising motion is visual.
function links(b,x,y,z,count,size,c,step=.76){
  for(let j=0;j<count;j++)b.piece('rim',x,y+j*step*size,z,size*.597,size,size*1.623,c,0,j%2?.97:-.218);
}
function dungeonObject(b,e,type){
  if(type==='block'){
    slab(b,0,.245,0,1.704,.49,.909,deep,74);slab(b,0,.503,0,1.811,.142,1.04,steel,51);
    b.box(0,1.57,-.254,.477,2.037,.479,steel);
    for(const x of [-.651,.651]){b.box(x,1.09,-.14,.237,1.187,.564,iron);b.rod(x,1.744,-.13,.317,.166,.377,clay)}
    b.disk(0,1.513,.074,1.59,1.59,.47,iron);
    b.ring(0,1.513,.302,1.614,1.614,1.247,steel);
    for(let i=0;i<16;i++){
      const a=TAU*i/16,x=Math.cos(a),y=Math.sin(a);
      b.beam(.729*x,1.513+.729*y,.062,.916*x,1.513+.916*y,.068,.194,0x8e6a47,.19,'box');
      b.beam(.273*x,1.513+.273*y,.369,.652*x,1.513+.652*y,.36,.079,clay,.065);
      b.disk(.586*x,1.513+.586*y,.42,.082,.082,.062,cut);
    }
    b.disk(0,1.513,.361,.733,.733,.163,steel);solar(b,0,1.513,.459,.587);
    slab(b,0,2.599,0,1.071,.196,.636,iron);
    for(const s of sides)b.piece('cone',s*.322,2.81,-.036,.218,.44,.259,steel);
    rubble(b,25);
  }else if(type==='low'){
    const r=rng(25);
    b.box(0,.139,0,6.447,.268,.556,deep);
    for(let j=-11;j<=11;j++){
      const h=.31+r()*.29;
      b.piece('rock',j*.271,h*.366,.038,.573,h,.511,0x696059,r()*.17,.41*r(),.09*r());
      b.piece('rock',j*.267,.083,.291,.237,.228,.319,steel,0,.41);
    }
    for(const x of [-2,0,2]){
      b.piece('rim',x,.297,.349,.526,.469,1.081,clay);
      bend(b,x,[.224,.395,.129],gold,.074);
    }
  }else{
    for(const s of sides)links(b,s*2.745,2.831,0,13,.532,iron,.722);
    slab(b,0,2.498,0,6.643,.437,.714,deep,37);
    slab(b,0,2.178,0,6.501,.336,.619,steel,34);
    for(let i=-9;i<=9;i++){
      const x=i*.335;
      b.piece('cone',x,1.678,0,.271,.99,.289,steel,PI);
      b.rod(x,1.969,0,.294,.149,.328,clay);
      b.disk(x,2.437,.371,.116,.116,.089,gold);
    }
    for(const x of [-2,0,2]){b.disk(x,2.219,.385,.564,.564,.083,iron);bend(b,x,[2.292,.448,-.16],cut,.074)}
  }
}
// Volcanic ruins: a broken obsidian vent and a glowing break in the basalt
// treads. Emission is confined to exposed fault lines rather than outlines.
function basalt(b,e,type){
  const igneous=0x493736,magma=0xff872f;
  if(type==='block'){
    const R=rng(11);
    for(let i=-2;i<=2;i++){
      const x=i*.294,h=[1.481,2.219,2.94,2.413,1.14][i+2],a=.053*i;
      b.piece('taper',x,h*.44,-.132,.633,h*1.192,.81,tint(igneous,.69+R()*.77),.074,.08*i,-a);
      b.piece('rock',x,.502,.177,.648,1.04,.675,deep,0,i,.03);
      b.piece('taper',x,h*.36,.24,.373,h*.813,.411,igneous,.06,.13*i,a);
      e.beam(x+.087,.44,.482,x-.043,h*.416,.468,.038,magma,.046);
      e.beam(x-.039,h*.416,.468,x+.082,h*.561,.462,.036,0xff5923,.037);
    }
    for(const s of sides)b.piece('rock',s*.722,.21,.417,.476,.563,.505,iron,.021,.76*s,.272);
    b.piece('rock',0,.37,.455,.861,.655,.596,0x5b4034);
  }else if(type==='low'){
    b.box(0,.12,0,6.806,.249,1.186,iron);
    e.box(0,.248,0,6.674,.063,1.09,0xe94c16);
    for(let i=-10;i<=10;i++){
      const x=.308*i,half=Math.sin(i*41);
      b.piece('rock',x,.163,.426,.474,.516+.131*half,.612,igneous,0,.61*half,.177);
      b.piece('rock',x,.208,-.427,.593,.65-.146*half,.527,steel,.19,.411*half);
      e.beam(x-.146,.311,.064,x+.184,.291,.124*half,.084,i%2?magma:0xffcf45);
      if(i%4)b.piece('rock',x+.05,.263,.083,.262,.2,.313,deep,0,.31);
    }
  }else{
    for(const s of sides){
      const x=s*3.398;
      b.beam(x+.07,-.12,.06,x-s*.132,3.092,-.112,.335,iron,.598);
      b.beam(x,.241,-.386,x+s*.941,1.941,.153,.425,igneous,.391);
      b.piece('rock',x,.364,0,.731,.91,.869,deep);
      b.beam(x,2.849,0,x*.671,1.748,0,.258,iron,.331);
      b.rod(x,2.897,-.058,.667,.132,.534,clay);
    }
    slab(b,0,1.574,0,6.847,.385,.553,igneous);
    for(let j=-9;j<=9;j++){
      const a=.174*Math.sin(17*j);
      b.box(j*.365,1.809,.054,.336,.228,.94,wood,a,0,.064);
      if(j%4===0||j%5===1)b.piece('rock',j*.362,2.014,.051,.593,.633,.72,igneous,0,.541+j);
      e.beam(j*.365-.138,1.827,.551,j*.365+.142,1.836,.551,.028,magma,.029);
    }
    for(const x of [-2,0,2]){b.box(x,1.523,.299,.444,.28,.065,iron);bend(b,x,[1.601,.349,-.15],sand)}
  }
}
// The boss's royal foundry turns heroic scale into a joke: an enormous
// armoured fist bars a full lane; the raised chain and crown press rhyme.
function regalia(b,e,type){
  const jade=0x164d52,brass=0xd59b42,claret=0x92251d;
  if(type==='block'){
    slab(b,0,.214,0,1.771,.468,1.134,deep,815);
    slab(b,0,.524,0,1.654,.237,.998,brass,816);
    b.piece('flare',0,1.018,0,1.495,1.018,1.178,jade);
    for(let i=0;i<5;i++)b.rod(0,.691+i*.137,0,1.151+i*.037,.052,1.137+i*.022,i===3?claret:brass);
    slab(b,-.036,1.709,-.08,1.424,.806,1.128,jade,23);
    for(let j=0;j<4;j++){
      const x=-.54+j*.356,h=[2.419,2.547,2.46,2.323][j];
      slab(b,x,h,-.07,.349,.752,.98,j%2?brass:0xc7853b,j+9);
      slab(b,x,h-.146,.4,.338,.47,.409,brass,j+4,.047);
      b.box(x,h-.273,.613,.275,.048,.024,clay);
    }
    b.beam(.654,1.524,.391,.066,2.036,.629,.437,brass,.337,'rod');
    b.piece('rock',.591,1.724,.293,.621,.692,.717,brass);
    solar(b,-.373,1.674,.503,.471);
    for(const s of sides)b.disk(.578*s,.279,.576,.181,.181,.059,gold);
  }else if(type==='low'){
    for(let j=-6;j<=6;j++){
      const x=j*.47;
      b.piece('rim',x,.277,0,.735,.55,1.532,j%2?jade:brass,j%2?PI/2:0,0,0);
      if(j%3===0)b.rod(x,.272,0,.466,.195,.465,claret,0,0,PI/2);
    }
    for(const s of sides)b.rod(3.16*s,.27,0,.535,.579,.581,brass);
  }else{
    for(const s of sides){
      links(b,s*2.455,2.674,-.162,15,.583,brass);
      slab(b,s*2.481,2.469,0,.693,.591,.728,brass);
      for(let n=0;n<4;n++)b.beam(s*(1.893+n*.334),2.372,.11,s*(2.233+n*.349),2.91+n*.19,.032,.257,jade,.399,'taper');
    }
    slab(b,0,1.948,-.128,6.787,.929,.528,jade,73);
    slab(b,0,1.501,-.101,6.812,.183,.662,brass);
    for(let i=-8;i<=8;i++){
      const x=.368*i;
      b.box(x,1.517,.202,.376,.386,.068,brass,0,0,PI*.25);
      b.box(x,1.573,.259,.213,.217,.064,claret,0,0,PI*.25);
    }
    for(let i=-2;i<=2;i++)solar(b,i*.881,2.164,.211,.482);
    solar(b,0,2.401,.322,1.068);
    for(const s of sides)b.piece('taper',s*.428,2.767,-.114,.32,.708,.373,brass,0,0,-s*.366);
  }
}

