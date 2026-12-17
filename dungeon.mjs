// Floodgate caverns: split limestone, cell galleries and an exposed sluice.
const dark=0x434946, stone=0x5b615a, silt=0x78766a, deep=0x3c4240;
const oak=0x6b4a35, iron=0x3e4849, oxide=0x785745, green=0x334c47;
function boulder(m,x,y,z,w,h,d,c,a=0){
  m.piece('rock',x,y,z,w,h,d,c,.11*Math.sin(a),a,.16*Math.cos(a));
}
function pillar(m,x,z,h){
  m.box(x,.18,z,1.24,.34,1.23,deep);
  m.box(x,.46,z,1.06,.27,1.06,stone);
  for(let y=.91,j=0;y<h;y+=.79,j++){
    m.box(x+(j%3===2?.05:0),y,z,.77+(j%2)*.08,.76,.77, j%2?dark:stone);
  }
  m.box(x,h+.12,z,1.18,.30,1.16,silt);
}
function chain(m,x,top,z,len,tilt=.2){
  for(let k=0;k<len;k++){
    m.piece('rim',x+Math.sin(k*.3)*tilt,top-k*.24,z,.19,.30,.20,iron,0,k%2?Math.PI*.49:0,.17);
  }
}
function torch(m,e,x,y,z,side){
  m.beam(x,y-.28,z,x-side*.34,y+.27,z,.14,iron,.14,'rod');
  m.piece('flare',x-side*.34,y+.32,z,.32,.22,.28,oxide);
  e.piece('taper',x-side*.34,y+.50,z,.13,.37,.15,0xe2a154,.18,.1,.07);
  e.piece('taper',x-side*.33,y+.42,z,.082,.23,.09,0xffd797,.13,.4,-.05);
  m.box(x+side*.08,y+.38,z,.11,.97,.74,0x946544); m.box(x+side*.016,y+.16,z,.023,.57,.64,0x997050);
}
function sluice(m,x,z,s){
  const y=4.45;
  m.piece('rim',x,y,z,4.9,4.9,1.43,oak);
  m.piece('rim',x,y,z+.12,4.52,4.52,1.43,iron);
  m.piece('rim',x,y,z-.13,5.34,5.34,.80,oxide);
  m.disk(x,y,z,.88,.88,.88,iron);
  for(let i=0;i<10;i++){
    const a=(i+s*.27)*Math.PI/5,q=2.15;
    m.beam(x,y,z,x+Math.cos(a)*q,y+Math.sin(a)*q,z,.27,i%2?oak:oxide,.28);
    m.box(x+Math.cos(a)*2.45,y+Math.sin(a)*2.45,z,.20,.49,.63,oxide,0,0,a);
  }
  pillar(m,x+3.04,z,5.86);pillar(m,x-3.04,z,5.86);
  m.beam(x-3.32,6.79,z,x+3.32,6.79,z,.39,oak,.49);
  chain(m,x-2.0,6.23,z+.64,8);chain(m,x+2.11,5.91,z-.29,11);
}
export function dungeon(b,e,v,p,rng,full,g=b){
  const slot=v%16,drain=slot>=5&&slot<11,cells=slot>=11;
  // Squat rock footing hides all suspended seams; cistern lies well below road.
  b.box(0,-3.94,0,drain?12:25,6.86,7.98,deep);
  for(const s of [-1,1]){
    const x=s*4.16,zBias=(rng()-.5)*2;
    if(!drain){
      b.box(s*7.92,-.45,0,7.81,.85,7.96,dark);
      if(cells){
        b.box(s*10.61,3.05,0,1.37,6.92,7.96,stone);
        b.box(s*7.41,5.67,0,6.94,.79,7.96,dark);
        b.box(x,.26,0,.46,.57,7.96,silt);
        pillar(b,x,3.65,4.77);pillar(b,x,-3.65,4.77);
        b.box(x,4.77,0,.58,.43,7.96,stone);
        for(const z of [-2.9,-2.23,-1.57,-.9,-.22,.46,1.12,1.80,2.49]){
          const r=(slot+Math.floor(z*3))%7===0?.14:0;
          g.beam(x,.48,z,x+s*r,4.62,z-r,.052,iron,.052,'rod');
        }
        for(const y of [1.56,3.39])g.box(x,y,0,.086,.10,7.31,oxide);
        if(slot%2===0){
          for(const z of [-1.9,2.16])chain(g,s*6.4,4.80,z,full?12:7,.07);
          g.box(s*7.73,.32,-2.83,1.63,.69,.88,oak);
          g.box(s*7.73,.66,-2.83,1.68,.16,.92,iron);
        }
      }else{
        // Natural entrained rock at the mine threshold, not regular pillars.
        for(let k=0;k<4;k++) {
          const x0=s*(7.85+rng()*2.2);
          boulder(b,x0,3.4+k*1.61,zBias+(k-2)*1.32,5.25+rng()*2.2,7.53+k*1.0,5.19+rng()*2, k%2?dark:stone, rng()*6.28);
        }
        const reach=slot%3===0?6.37:7.63;
        boulder(b,s*reach,7.25,zBias,4.81,7.42,6.45,deep,2.1+s);
        if(slot===1||slot===4){
          pillar(b,x,2.99,4.84);
          pillar(b,x,-2.99,4.84);
          g.beam(s*4.24,4.91,3.55,s*4.24,4.91,-3.64,.48,oak);
          g.beam(s*4.25,4.71,3.04,s*4.25,3.25,1.53,.24,oak);
        }
      }
    }else{
      // Green, silted troughs far below a very readable exposed deck.
      b.box(s*11.66,-5.74,0,13.66,.98,7.98,green);
      b.box(s*16.03,-.06,0,1.2,11.46,7.98,deep);
      for(let k=0;k<3;k++)boulder(b,s*(16.9+rng()*1.72),3+k*4.9,(k-1)*2.7,4.78+k,7.7,5.48,dark,rng()*6.28);
      b.box(s*4.06,.20,0,.40,.43,7.98,silt);
      for(const z of [-3.46,3.46]){
        b.box(s*4.12,.58,z,.48,.86,.48,stone);
        g.beam(s*4.18,.95,z,s*4.18,.91,z*.06,.08,iron);
      }
      if(slot===7&&s===1)sluice(g,10.05,-1.12,s);
      if(slot===9&&s===-1){
        pillar(b,s*7.96,1.55,7.22);pillar(b,s*11.68,1.55,7.22);
        b.piece('arch',s*9.82,6.88,1.57,4.13,4.0,1.69,stone);
        chain(g,s*9.82,8.41,1.53,13,.11);
        b.box(s*9.82,4.80,1.53,.81,1.31,.82,oxide);
      }
    }
    if((slot+(s>0?1:3))%4===0)torch(g,e,s*4.60,cells?2.71:2.55,zBias,s);
  }
  if(slot===1||slot===4||slot===11){
    const y=5.68, z=-2.45;
    for(const s of [-1,1]){
      pillar(b,s*4.02,z,y-.5);
      g.beam(s*4.11,3.97,z,s*2.31,y+.11,z,.49,oak,.57);
    }
    g.beam(-4.75,y+.14,z,4.75,y+.14,z,.47,oak,.64);
    b.box(0,y+.65,z,8.7,.34,1.39,deep);
  }
  // Continuous rock above the navigation envelope closes the sky.
  // Broad black cap plus low-offset faceted ribs frame the cavity, not the lanes.
  b.box(0,12.55,0,30.6,6.3,7.98,0x343b36);
  for(const s of [-1,1]){
    boulder(b,s*(5.15+slot%3*.32),9.48+(slot%3)*.32,.14,8.23,4.21,7.78,0x484e44,Math.PI*.74*s);
    boulder(b,s*10.66,6.68+(slot%2)*1.20,1.31,6.67,8.31,6.68,stone,2.5*s);
    if(drain) {
      // Old timber walkway and masonry footings above the water, visible beneath the deck.
      b.box(s*5.70,-1.24,0,2.54,.36,7.94,dark);
      b.box(s*7.02,-2.57,(slot%2?1:-1)*2.05,1.09,2.61,1.57,silt);
    }
  }
  if(slot%4!==2){
    boulder(b,(slot%3-1)*1.2,9.01,(slot%2?1:-1)*2.3,10.7,4.49,3.56,0x51534a,.13);
    // Jagged dripstone is deliberately above the camera and player.
    for(let i=0;i<3;i++){
      const x=(rng()-.5)*12,z=(rng()-.5)*4,h=.55+rng()*1.2;
      b.piece('taper',x,7.8+h/2,z,.27+rng()*.68,h,.44+rng()*.38,stone,Math.PI,.23,.15);
    }
  }
  for(let k=0;k<(full?12:7);k++){
    let s=k%2?1:-1,x=s*(3.65+rng()*.5),z=rng()*7.54-3.77;
    boulder(g,x,.059,z,.13+rng()*.24,.11+rng()*.14,.17+rng()*.13,k%3?stone:oxide,rng()*6.28);
  }
}
