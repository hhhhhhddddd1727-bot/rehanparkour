// Theme-specific tile surface, baked on first visit. No external images or extra mesh passes.
export function makeExpansionFloor(T,theme,p){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d'), hex=(v)=>'#'+v.toString(16).padStart(6,'0');
 const N=256;let seed=theme*863;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)|0)>>>0)/4294967296;
 ctx.fillStyle=hex(p[9]);ctx.fillRect(0,0,N,N);
 const wood=theme===11, rail=theme===9, metal=theme===10, hot=theme===12, roof=theme===13;
 const count=wood?16:rail?12:hot?5:metal||roof?4:8, h=N/count;
 for(let j=0;j<count;j++){
   const len=wood?128:rail?256:metal||roof?64:48;
   for(let x=-(j%2)*len/2;x<N;x+=len){
      ctx.fillStyle=hex(p[8]);ctx.globalAlpha=.54+rnd()*.45;
      ctx.fillRect(x+1.3,j*h+1.15,len-2.2,h-1.7);
      ctx.globalAlpha=.04+rnd()*.12;ctx.fillStyle='#f5e9d5';ctx.fillRect(x+1.3,j*h+1.2,len-2.2,1);
      if(metal||roof||wood){
       ctx.globalAlpha=.52;ctx.fillStyle='#323234';ctx.fillRect(x+5,j*h+5,2.5,2.5);ctx.fillRect(x+len-8,j*h+5,2.5,2.5);
      }
   }
 }
 ctx.globalAlpha=1;
 if(rail){
  for(const x of [66,76,180,190]){
   ctx.fillStyle='#3e4448';ctx.fillRect(x-2,0,4,256);ctx.fillStyle='#869097';ctx.fillRect(x-1,0,1,256);
  }
 }else if(metal||roof||theme===16){
  for(const x of [14,240]){
   ctx.fillStyle=roof?'#7d7886':theme===16?'#b78247':'#b78440';ctx.fillRect(x,0,2,256);
   ctx.fillStyle='#43424c';ctx.fillRect(x+2,0,1,256);
  }
 }
 const pixels=ctx.getImageData(0,0,N,N), d=pixels.data;
 for(let k=0;k<d.length;k+=4){
   const x=(k/4)%N,y=(k/4/N)|0;
   const st=wood?7*Math.sin(.23*y+.021*x+1.7*Math.cos(x*.045)):metal?3*Math.sin(.13*x+.10*y):6*Math.sin(.095*y+.062*x)*Math.cos(.044*x-.08*y);
   const g=st+(rnd()-.5)*(theme===15?20:32)+(rnd()<.03?-10:0);
   for(let c=0;c<3;c++)d[k+c]+=g;
 }
 ctx.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 return new T.MeshStandardMaterial({map,roughness:wood?.84:metal?.63:.9,metalness:metal?.18:0});
}
const PI=Math.PI, S=[-1,1];
// Built into the route materials; vertical clearances match the original
// collision contract (low jumps, high ducks, blocks occupy a lane).
export function expansionObstacle(type,theme,rare,b,e,p){
 if(!['low','high','block'].includes(type))return false;
 const body=p[3],mid=p[4],dark=p[5],metal=p[6],edge=p[8];
 if(type==='low'){
   if(theme===7||theme===11){ // dock bollards with a low mooring beam
    b.rod(0,.32,0,7.12,.65,.54,mid);for(const s of S){b.rod(s*2.9,.34,0,.38,.68,.38,dark);b.ring(s*2.9,.55,.09,.47,.47,.38,metal)}
   }else if(theme===9||theme===10||theme===13){ // fallen rail linkage or antenna conduit
    b.piece('rod',0,.34,0,.62,7.25,.68,mid,0,0,PI/2);
    for(let j=-3;j<=3;j++){b.rod(j,.38,0,.81,.16,.81,body,0,0,PI/2);b.box(j,.21,.17,.38,.18,.59,metal)}
   }else if(theme===8||theme===15){ // low collapsed planter or stone prayer bench
    b.box(0,.23,0,7.35,.46,.72,mid);b.box(0,.49,0,7.4,.15,.86,body);
    for(let j=-3;j<=3;j++){b.piece('rock',j,.42,.12,.55,.35,.57,p[7]);b.box(j,.48,.44,.76,.062,.055,edge)}
   }else{
    for(let j=-4;j<=4;j++){const h=.38+.23*Math.cos(j*2.3);b.piece(theme===14?'jewel':'rock',j*.81,h*.33,.03,.96,h+.27,.67,j%2?body:mid,.15,.22*j);if(theme===14)e.box(j*.81,.25,.26,.29,.041,.04,0x90ffe5);}
    b.box(0,.13,0,7.2,.25,.39,dark);
   }
 }else if(type==='high'){
   const wood=[7,8,11].includes(theme), lab=[10,13].includes(theme);
   // The bar spans the three lanes but sits entirely above the slide space.
   b.box(0,1.48,0,7.38,.32,wood?.53:.61,mid);
   b.box(0,1.72,.02,7.5,.155,.63,body);
   for(const s of S){b.box(s*3.81,1.09,0,.19,2.2,.54,dark);b.box(s*3.8,2.24,0,.37,.18,.55,edge);}
   for(let j=-4;j<=4;j++){
    b.box(j*.82,1.44,.31,.47,.12,.04,edge,0,0,lab?.35:0);
    if(lab||theme===14)e.box(j*.82,1.60,.34,.23,.06,.048,theme===13?0x91f6ff:metal);
   }
 }else{
   b.box(0,.16,0,1.61,.32,1.04,dark);
   switch(theme){
    case 7: case 11:
     b.box(0,.68,0,1.51,.93,.9,body);
     for(const s of S){b.beam(s*.52,.23,.48,-s*.50,1.13,.48,.086,mid);b.rod(s*.44,1.19,-.09,.48,.37,.49,edge);}
     break;
    case 8: case 15:
     b.piece('taper',0,.62,0,1.27,.84,.83,body);b.rod(0,1.08,0,1.34,.19,1.0,dark);
     for(const s of S)b.piece('cone',s*.45,1.36,0,.37,.57,.39,p[7],0,.2,s*.3);
     break;
    case 9:
     b.box(0,.73,-.09,1.58,1.04,1.03,mid);
     for(let i=0;i<4;i++)b.box(0,.39+.21*i,.46,1.6,.17,.035,i%2?body:edge);
     b.box(0,1.26,-.09,1.64,.12,1.08,0xe4eff5);break;
    case 10: case 13:
     b.box(0,.82,0,1.42,1.18,.88,body);b.disk(0,.88,.5,1.1,.83,.14,dark);
     for(let i=0;i<7;i++){const a=i*PI*2/7;b.beam(0,.88,.59,.44*Math.cos(a),.88+.31*Math.sin(a),.59,.05,metal);}
     e.box(0,1.29,.48,.47,.088,.069,theme===13?0xfc94dc:0xfc954a);break;
    case 14:
     for(const [x,y,z,a,h] of [[-.46,.57,0,-.35,.89],[.35,.70,-.11,.27,1.33],[.01,.65,.27,-.12,1.05]]){b.piece('jewel',x,y,z,.70,h,.71,body,.08,0,a);e.piece('jewel',x,y+.19,z+.23,.31,h*.43,.39,metal,.08,0,a);}
     break;
    default:
     b.piece('rock',0,.73,0,1.46,1.28,1,mid,.12,.2,.10);b.box(0,1.28,.01,1.29,.29,.87,body);
     for(const s of S)b.box(s*.48,.91,.41,.18,.71,.26,edge,.07,0,s*.15);
   }
   if(rare)e.box(0,.65,.64,.37,.095,.063,0xffd585,0,0,-.09);
 }
 return true;
}
