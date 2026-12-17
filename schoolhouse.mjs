// Rain-closed hill school. Three alternating spaces, a seven-metre clear runner
// envelope, and evidence of school life: bell, desks, notes and a courtyard.
const plaster=0xb5b8ad,paint=0x49626a,slate=0x555759,brick=0x805447,frame=0x374e51;
const timber=0x78604b,green=0x4e6b4e,paper=0xd2c9a9,iron=0x505350;
const variants=[0xaab3aa,0xb6b3a4,0xb6b6b1,0xa2afa6,0xbabbb1,0xb4b5a9];
function shelf(m,x,y,z,sign){
  m.box(x,y,z,.56,1.48,2.7,timber);
  for(const h of [-.47,0,.47]){
    m.box(x+sign*.295,y+h,z,.038,.39,2.48,frame);
    for(let i=0;i<7;i++){
      const c=[0xb4a388,0x8a5344,0x81846d,0x526a6d,0xb7a77b][i%5];
      m.box(x+sign*.32,y+h+.03,z-1.06+i*.34,.07,.23+(i%3)*.037,.22,c,0,0,(i%5===0?.07:0));
    }
  }
}
function desk(m,x,z,rot=0){
  const cos=Math.cos(rot),sin=Math.sin(rot), q=(u,y,w,a,h,d,c)=>m.box(x+u*cos+w*sin,y,z-u*sin+w*cos,a,h,d,c,0,rot);
  q(0,.68,0,.84,.085,.50,timber);
  q(0,.49,.09,.73,.25,.039,0x71918b);
  for(const u of [-1,1])for(const w of [-1,1])q(.33*u,.33,.17*w,.047,.66,.047,iron);
  q(.13,.746,.03,.18,.014,.23,paper);
  q(0,.40,.59,.40,.052,.36,timber);
  for(const u of [-1,1])for(const w of [.44,.74])q(.15*u,.195,w,.042,.39,.042,iron);
  q(0,.60,.78,.38,.34,.045,0x597570);
}
function mullions(m,x,v,dir){
  m.box(x,2.92,0,.15,.095,7.43,frame);
  m.box(x,1.94,0,.14,.08,7.43,frame);
  for(const z of [-3.49,-1.79,0,1.79,3.49])m.box(x,2.45,z,.14,1.0,.075,frame);
  for(const z of [-2.65,.88]){
    m.box(x-dir*.015,2.57,z,.016,.54,1.40,0x6b898f);
    m.beam(x-dir*.028,2.44,z-.47,x-dir*.028,2.79,z+.08,.022,0x9bb3af,.33);
  }
}
function tree(m,x,y,z,r,rng){
  m.beam(x,y,z,x+.2,y+r*.71,z+.2,r*.108,0x655449,r*.095,'taper');
  for(let k=0;k<5;k++){
    const a=k*1.256+rng()*.4,X=x+Math.cos(a)*r*.39,Z=z+Math.sin(a)*r*.39;
    m.beam(x+.1,y+r*.37,z,X,y+r*.83,Z,r*.053,0x57493c,r*.047,'taper');
    m.piece('rock',X,y+r*.9+rng()*.22,Z,r*.95,r*.46,r*.8,[0x6b8056,0x466b5c,0x77865a,0x527c61,0x6a845e][k],rng()*.2,a);
  }
}
export function schoolhouse(b,e,v,p,rng,full,g=b){
  const s=v%16, room=s<5, court=s>=5&&s<10, hall=s>=10;
  const wear=variants[s%variants.length];
  const major=s===0||s===5||s===10;
  // Terrain and foundation continue below the daylight basements.
  b.box(0,-3.75,0,39,6.75,7.98,0x626765);
  for(const dir of [-1,1]){
    const x=dir*4.02;
    b.box(dir*8.1,-.18,0,8.68,.35,7.98,slate);
    if(room||hall){
      // A cutaway at the path edge lets players see believable classrooms
      // on one side, and an exterior vitrine or locker hall opposite.
      const inside=room?(dir<0?s<4:s===2):(dir>0?s>=11:s===13);
      const yTop=hall?5.94:5.69;
      b.box(dir*11.55,2.77,0,.43,5.65,7.98,wear);
      b.box(dir*7.85,yTop,0,8.08,.31,7.98,wear);
      b.box(x,.45,0,.49,.90,7.98,plaster);
      b.box(x,3.52,0,.49,.43,7.98,plaster);
      b.box(x,4.75,0,.33,2.04,7.98,wear);
      b.box(x,1.10,0,.22,.155,7.98,paint);
      b.box(x,3.25,0,.30,.105,7.98,paint);
      for(const z of [-3.8,3.8])b.box(x,2.01,z,.68,4.07,.40,plaster);
      if(inside){
        if((s+dir)%3!==0)mullions(g,x+dir*.12,s,dir);
        g.box(dir*8.16,-.013,0,6.96,.028,7.97,0x8c8b7d);
        for(let z=-2.6;z<3.1;z+=1.75){
          // Intentionally disordered chairs, still strictly outside collision lanes.
          desk(g,dir*(6.40+rng()*.40),z,(rng()-.5)*.25);
          if(full)desk(g,dir*8.17,z+(rng()-.5)*.3,Math.PI+(rng()-.5)*.18);
        }
        shelf(g,dir*11.31,1.05,1.88,-dir);
        g.box(dir*11.294,2.27,-1.39,.058,.99,3.24,0x2a4843);
        g.box(dir*11.258,1.77,-1.39,.09,.048,3.31,0x655445);
        // Tissue-thin chalk strokes.
        for(let k=0;k<5;k++)g.box(dir*11.255,2.5-k*.108,-2.30+rng()*.39,.002,.014,.55+rng()*1.36,0xa0aba0);
      }else{
        for(let k=0;k<6;k++){
          const z=-3.0+k*1.19;
          if(hall){
            g.box(x+dir*.37,1.11,z,.55,2.2,1.05,k%3===0?0x566c68:0x687f80);
            g.box(x+dir*.087,1.14,z,.037,2.03,.945,0x698489);
            g.box(x+dir*.061,1.52,z+.30,.04,.14,.040,iron);
            for(let j=0;j<3;j++)g.box(x+dir*.055,1.95+j*.082,z,.02,.021,.43,frame);
          }else{
            b.box(x+dir*.17,2.16,z,.42,2.32,1.08,slate);
            g.box(x-dir*.057,2.44,z,.046,1.59,.93,k%2?0x7c9494:0x617c84);
            g.box(x-dir*.091,2.44,z,.05,1.59,.059,frame);
          }
        }
      }
      if(major){
        for(let i=0;i<8;i++)b.box(dir*(6.83+i*.31),.085+i*.17,2.64,.31,.17+i*.34,1.76,brick);
        for(const z of [1.66,3.61])g.beam(dir*6.54,.84,z,dir*9.18,2.23,z,.065,iron,.065,'rod');
      }
      if((room&&s!==2&&dir===(s<3?1:-1))||(hall&&s===11&&dir===-1)){
        // Shallow open-sided sheltered section. Beams stay above the tracking camera.
        b.box(dir*2.62,5.52,.2,s%2===0?3.12:2.76,.30,s%3===1?6.44:7.6,wear);
        b.box(dir*3.48,5.31,2.69,1.98,.26,.70,slate); g.beam(dir*4.01,4.54,-2.71,dir*2.32,5.36,-2.71,.10,iron,.08); g.beam(dir*4.01,4.54,2.69,dir*2.14,5.36,2.69,.10,iron,.08);
        g.box(dir*2.27,5.33,-.2,.19,.054,1.46,0xaca683);
      }
    }else if(court){
      // Wide planted negative space and visible ramps, not another fly-through hall.
      b.box(dir*10.4,-.54,0,12.65,.42,7.98,0x7b8476);
      b.box(dir*11.4,-.29,0,7.6,.08,7.93,0x607b58);
      b.box(dir*7.79,.016,0,.32,.53,7.90,brick);
      b.box(dir*15.43,.066,0,.37,.65,7.96,brick);
      if(s===6||s===8){
        const X=dir*(10.62+rng()*2.4);
        tree(g,X,-.31,(dir+1)*1.1,3.5+rng()*1.3,rng);
      }
      if(s===5||s===9){
        // Exterior stair to a detached block with a low glass awning.
        for(let i=0;i<9;i++)b.box(dir*(4.82+i*.42),-.40+i*.09,0,.43,.22+i*.18,3.07,slate);
        b.box(dir*13.11,1.16,0,6.02,.39,7.98,wear);
        g.beam(dir*4.62,.45,-1.58,dir*8.54,2.04,-1.58,.068,iron,.062,'rod');
      }else{
        g.box(dir*5.96,.41,0,.59,.10,2.13,timber);
        for(const z of [-.81,.81])g.box(dir*6.01,.18,z,.52,.36,.10,slate);
      }
      // Distant classroom wing. Non-identical silhouettes break repeated module rhythm.
      if(dir===1||s>7){
        const t=dir*(18.62+(s%3)*.33),h=dir>0?7.88:6.39;
        b.box(t,h/2-1,0,3.45,h,7.97,wear);
        b.box(t,h-.88,0,3.63,.29,7.95,brick);
        for(let k=0;k<4;k++)for(const y of [1.25,4.06]){
          const z=-2.86+k*1.90;
          g.box(t-dir*1.739,y,z,.046,1.18,1.32,0x516774);
          g.box(t-dir*1.771,y+.49,z,.07,.084,1.39,slate);
        }
      }
    }
  }
  if(court&&(s===6||s===8)){
    for(const dir of [-1,1]){
      // Broken exterior lamps and bare masonry leave a distinctive exposed yard.
      g.beam(dir*5.65,0,1.73,dir*5.84,2.68,1.69,.087,iron,.087,'rod');
      g.beam(dir*5.84,2.68,1.69,dir*6.35,2.77,1.69,.054,iron,.054,'rod');
      g.box(dir*6.44,2.738,1.69,.25,.088,.21,0xc5b47f);
      if(s===8) {
        g.box(dir*6.04,.15,-1.11,.51,.14,1.24,slate,.13,dir*.31);
        for(let j=0;j<4;j++)g.beam(dir*(6.04+j*.08),.24,-1.68,dir*(5.9+j*.08),.33,-.36,.039,iron);
      }
    }
  }
  if(major){
    for(const dir of [-1,1])b.box(dir*4.25,2.57,-2.87,.54,5.18,.49,plaster);
    b.box(0,5.23,-2.87,8.87,.39,.62,wear);
    g.box(0,4.94,-2.88,2.01,.25,.14,paint);
    for(let i=-3;i<=3;i++)g.box(i*.21,4.95,-2.77,.12,.022,.02,0xcbc7a8);
  }
  for(let k=0;k<(full?8:4);k++){
    const dir=k%2?1:-1, x=dir*(3.58+rng()*.43),z=7.6*rng()-3.8;
    g.piece('rock',x,.047,z,.11+rng()*.13,.045,.10+rng()*.2,0x747269,0,rng()*6);
  }
}
