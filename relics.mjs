// Keeper of the Rain. Original procedural sandstone sculpt, in metres at unit scale.
// Its geometry carries pigment, cavity tint and moss; a single weathered stone
// material is shared by the whole relief. No animation state or CDN dependencies.
function guardianMesh(T, material){
  const p=[],uv=[],c=[],ix=[], PI=Math.PI, TAU=2*PI;
  const {min,max,sin,cos,exp,pow,abs,atan2,sqrt,hypot}=Math;
  const sat=t=>min(1,max(0,t)), lerp=(a,b,t)=>a+(b-a)*t;
  const bell=(x,w=1)=>exp(-x*x/(w*w)), round=(x,a)=>Math.sign(x)*pow(abs(x),a);
  const sand=new T.Color(0xdac9a5), patina=new T.Color(0x6e8861), slate=new T.Color(0x677569), gold=new T.Color(0xe4b575), pale=new T.Color(0xe8dcc1), shadow=new T.Color(0x574a3d), bronzed=new T.Color(0x8e6440), stone=new T.Color(0xbcb299);
  const scratch=(x,y,z)=>sin(x*53+y*29+z*37)*.47+sin(y*83-z*47+x*31)*.35+sin(z*87-y*29+x*76)*.18;
  function emit(x,y,z,base,value=1,u=2.7*(x+.51*z),v=2.7*y){
    const n=scratch(x,y,z), e=scratch(z-.17,x,y)*.0017;
    // A fallen piece of the headdress; oxidation collects beneath projecting bands.
    const notch=max(0,.62*x+.94*y+z*.21-.961);
    const weather=sat((.29*sin(24*x+sin(16*z)*2.1)+.19*sin(57*x-1.8*y)+.23*sin(12*z+19*y)+n*.23+.73*y+max(0,abs(x)-.21)*1.4-.64)*2.6);
    const scale=value*(.98+.053*n)*(1-.16*sat(notch*12));
    p.push(x-.24*notch+e,y-.74*notch+e,z+.0018*n-.12*notch);
    uv.push(u,v);
    c.push(lerp(base.r*scale,patina.r*scale,weather),lerp(base.g*scale,patina.g*scale,weather),lerp(base.b*scale,patina.b*scale,weather));
  }
  // Vertex rows are ordered left to right then bottom to top in the front view.
  function surface(n,m,fn,flip=false){
    let start=p.length/3;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      fn(i/n,j/m,i,j);
      if(i<n&&j<m){const a=start+j*(n+1)+i,b=a+1,d=a+n+1,e=d+1;
        if(!flip)ix.push(a,b,d,b,e,d); else ix.push(a,d,b,b,d,e);
      }
    }
  }
  // Profile entries are [height, half-width, depth-radius, centre-Z, brightness].
  function lathe(rows,N=32,base=sand,exponent=.8,cx=0,op=null){
    surface(N,rows.length-1,(u,v,i,j)=>{
      const [y,w,d,oz,k=1]=rows[j],r=(u-.5)*TAU,angle=N>60?r-.55*sin(r):r;
      let x=cx+w*round(sin(angle),exponent),z=oz+d*round(cos(angle),exponent);
      const b=op?op(x,y,z,angle,i,j):null;
      emit(b?.x??x,b?.y??y,b?.z??z,b?.tint??base,k*(b?.light??1),u*5,y*3);
    });
  }
  // The oval volumes and ornament sweeps are generated as indexed surfaces,
  // not scene objects. Each swept line has a recessed seam and lit stone edges.
  function oval(x,y,z,w,h,d,tint,bright=1,steps=16){
    surface(steps,8,(u,v)=>{
      const a=(u-.5)*TAU,b=(v-.5)*PI;
      emit(x+w*sin(a)*cos(b),y+h*sin(b),z+d*cos(a)*cos(b),tint,bright*(.89+.14*sin(b)),u*w*10,v*h*6);
    });
  }
  function cord(curve,r,tint,count=16,side=7,scale=1,brightness=1){
    surface(count,side,(u,v)=>{
      const a=v*TAU,[x,y,z]=curve(u),[ax,ay]=curve(max(0,u-.0001)),[bx,by]=curve(min(1,u+.0001)), L=hypot(bx-ax,by-ay)||1;
      const rad=typeof r==='number'?r:r(u);
      const X=x-(by-ay)/L*rad*cos(a),Y=y+(bx-ax)/L*rad*cos(a),Z=z+scale*rad*sin(a);
      emit(X,Y,Z,tint,brightness*(.83+.2*sin(a)),3.3*X+Z,3.3*Y+.68*Z);
    },true);
  }
  function ring(x,y,z,w,h,r,tint,n=24,start=0,end=TAU){
    cord(t=>[x+w*cos(lerp(start,end,t)),y+h*sin(lerp(start,end,t)),z],r,tint,n);
  }
  const outline=[[.0,.08,.114,.095],[.043,.144,.167,.073],[.135,.193,.219,.056],[.25,.224,.23,.047],[.39,.252,.237,.037],[.54,.249,.239,.036],[.67,.247,.253,.027],[.71,.232,.246,.029],[.76,.182,.195,.024],[.8,.018,.044,.01]];
  function section(h){let j=1;while(j<outline.length-1&&outline[j][0]<h)j++;
    let a=outline[j-1],b=outline[j],t=sat((h-a[0])/(b[0]-a[0]));return [1,2,3].map(i=>lerp(a[i],b[i],t));}
  const profile=Array.from({length:66},(_,j)=>{let y=.80*j/65;return [y,...section(y)]});
  lathe(profile,88,sand,.83,0,(x,y,z,a)=>{
    const f=sat(4*cos(a)),q=abs(x), g=(u,v,w,h)=>bell(q-u,w)*bell(y-v,h);
    const lip=.172+.012*bell(q-.025,.02)-.015*pow(q/.1,2);
    const line=.177-.013*bell(q,.074)+.008*bell(q-.091,.022);
    const eye=.39-.012*bell(q-.094,.047)+.011*bell(q-.173,.045);
    const brow=.481+.022*bell(q-.099,.045)-.044*(q/.202)**4;
    const crack=.126+.32*(y-.62)+.007*sin(103*y)+.004*sin(171*y);
    const scar=bell(x-crack,.004)*sat((y-.401)*18);
    const cavity=g(.111,.406,.077,.052),nose=g(.0,.327,.039,.128),wing=g(.048,.29,.028,.025),nostril=g(.037,.279,.013,.009),bulb=g(.0,.309,.048,.042);
    const lid=bell(y-eye,.009)*bell(q-.112,.073),crease=bell(y-line,.008)*bell(q,.095);
    const cheek=g(.138,.31,.079,.065),corner=g(.102,.172,.019,.02), chin=g(.0,.072,.121,.053);
    const response= .039*cheek + .028*chin -.016*g(.008,.114,.067,.018) -.021*corner
      +.035*bell(y-lip-.017,.022)*bell(q,.092) +.038*bell(y-line+.022,.018)*bell(q,.088) -.021*crease
      +.064*nose +.042*wing +.042*bulb -.017*nostril +.009*g(.018,.238,.012,.037)
      -.038*cavity + .032*bell(y-eye-.012,.028)*bell(q-.105,.06) -.016*lid
      +.03*bell(y-brow,.028)*bell(q-.099,.11) -.008*scar;
    const light=.99+f*(.095*cheek-.27*cavity-.63*lid-.70*crease-.15*corner-.76*nostril-.44*scar-.19*g(.0,.26,.055,.014)-.08*g(.0,.114,.075,.014))-.3*bell(y-.585,.04)-.11*bell(y,.036);
    return {z:z+f*response,light};
  });
  // Long hand-modelled planes of nose, winged eyelids and brow band.
  for(const s of [-1,1]){
    const zOf=(q)=>.277-.098*(q/.222)**2.6;
    const eyelid=q=>.39-.012*bell(q-.094,.047)+.011*bell(q-.173,.045);
    cord(t=>{let q=.042+t*.143;return [s*q,eyelid(q)-.002,zOf(q)+.006]},t=>.002+.005*sin(PI*t),shadow,17,6,1,.75);
    cord(t=>{let q=.042+t*.147;return [s*q,eyelid(q)+.012,zOf(q)+.007]},t=>.002+.012*sin(PI*t),pale,18,7,1,.85);
    cord(t=>{let q=.054+t*.133;return [s*q,eyelid(q)-.017,zOf(q)+.002]},t=>.001+.004*sin(PI*t),stone,17,6);
    cord(t=>{let q=.012+t*.19;return [s*q,.456+.04*sin(PI*t)+.006*t,zOf(q)+.018]},t=>.004+.015*sin(PI*(.1+.9*t)),sand,18,7);
    cord(t=>{let q=.042+t*.145;return [s*q,.443+.034*sin(PI*t)+.004*t,zOf(q)+.014]},t=>.002+.004*sin(PI*t),stone,18,6,1,.74);
    oval(s*.046,.283,.319,.016,.008,.016,shadow,.69,10);
    // Cartilage scroll and hanging sun earrings.
    oval(s*.262,.35,.012,.057,.161,.066,stone);
    cord(t=>[s*(.251+.049*sin(t*PI*1.22)),.214+.264*t,.063+.012*sin(t*PI)],.016,sand,18);
    ring(s*.27,.182,.046,.053,.083,.014,bronzed);
    ring(s*.27,.182,.055,.05,.081,.007,gold);
    oval(s*.27,.25,.072,.029,.029,.023,gold,1,12);
    oval(s*.27,.25,.091,.014,.016,.006,slate,.85,10);
    oval(s*.27,.094,.053,.023,.028,.02,pale,1,10);
    // Helmet side fins taper into the moulded headband.
    const feather= t=>[s*(.219+.13*t+.018*sin(PI*t)),.456+.33*t*(s<0?.78:1),.082-.104*t];
    cord(feather,t=>.001+.037*(1-t)+.019*sin(PI*t)+.004*sin(21*t)*sin(PI*t),stone,10,6,1.8);
    for(let k=0;k<4;k++){
      let X=.218+.018*k, Y=.49+.053*k;
      cord(t=>[s*(X+.11*t),Y+.078*t+.038*t*t,.144-.029*k-.10*t],t=>.001+.024*(1-t)+.008*bell(t-.46,.16),k%2?sand:pale,10,5,1.5);
    }
  }
  // A carved mouth seam that remains legible through the atmospheric pass.
  cord(t=>{const x=.19*(t-.5);return [x,.177-.013*bell(x,.074)+.008*bell(abs(x)-.091,.022),.304-.031*(x/.095)**2]},t=>.002+.003*sin(PI*t),shadow,24,5);
  lathe([[.541,.23,.224,.034,.58],[.553,.265,.261,.028,.77],[.563,.289,.279,.026,1.06],[.577,.29,.281,.025,1.1],[.581,.277,.266,.025,.69],[.597,.277,.268,.025,.76],[.602,.289,.282,.025,.95],[.663,.286,.276,.026,.88],[.68,.294,.28,.026,1.04],[.69,.294,.28,.026,1.1],[.7,.267,.266,.026,.66],[.715,.269,.26,.026,.84],[.72,.294,.28,.026,.94],[.744,.286,.273,.026,.92],[.755,.259,.25,.026,.88],[.765,.229,.221,.026,.67],[.84,.221,.216,.02,.83],[.848,.25,.24,.02,1.0],[.871,.251,.24,.02,1.02],[.882,.213,.212,.02,.9],[.891,.174,.166,.022,.68],[.924,.147,.131,.024,.87],[.951,.141,.125,.024,1.08],[.959,.093,.087,.024,.83],[.986,.083,.075,.024,1],[1,.001,.001,.024,.88]],40,stone,.87);
  for(let i=0;i<17;i++){
    const angle=(i-8)*.19;
    let x=.288*round(sin(angle),.87),z=.026+.28*round(cos(angle),.87);
    oval(x,.634,z,.022,.028,.026, i%2===0?gold:sand,.94,9);
    if(i%2===0)oval(x,.587,z-.01,.011,.011,.013,bronzed,.93,8);
  }
  // Sunburst crest, radially carved petals. Negative spaces are real gaps.
  for(let i=0;i<13;i++){
    const phi=Math.PI*i/12, h=.196-.057*(i%2)+.027*sin(phi),a=cos(phi),b=sin(phi);
    cord(t=>[a*(.061+h*t),.701+b*(.061+h*t),.327-.043*t-.084*a*a*t],
      t=>.002+(.014+.016*t)*sin(PI*t),i%2?bronzed:pale,9,5,1.6);
  }
  oval(0,.695,.306,.103,.102,.060,slate,.78,22);
  ring(0,.695,.352,.091,.091,.013,gold);
  ring(0,.695,.36,.066,.066,.008,sand);
  oval(0,.695,.362,.048,.048,.021,gold,1.07,15);
  // Neck stump at the torn base; prevent the chin balancing on a point.
  lathe([[0,.195,.176,-.046,.52],[.014,.206,.192,-.046,.72],[.03,.204,.191,-.046,.86],[.042,.184,.168,-.044,.66],[.06,.18,.17,-.042,.88],[.18,.193,.177,-.043,.81],[.26,.17,.149,-.012,.66],[.28,.012,.012,-.018,.55]],15,stone,.76,0,(x,y,z,a)=>({y:y*(1-.18*scratch(x,y,z)),z:z+.014*scratch(z,y,x)}));
  const geometry=new T.BufferGeometry();geometry.setIndex(ix);
  for(const [id,ar,m] of [['position',p,3],['uv',uv,2],['color',c,3]])geometry.setAttribute(id,new T.Float32BufferAttribute(ar,m));
  geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.computeBoundingBox();geometry.name='Keeper • rain effigy';
  const obj=new T.Mesh(geometry,material);obj.name='Keeper of the rain';return obj;
}

// Public interface. Loads are local asynchronously decoded images, not requests
// to an external service. The same UV set is used by all packed surface maps.
// Material instances and hero geometry may be shared across all course cells.
export function createRelics(T,{temple=true}={}) {
  const all=[], pending=[],loader=new T.TextureLoader();
  function map(id,srgb=false){
    let resolve;
    pending.push(new Promise(r=>{resolve=r}));
    const t=loader.load(new URL('./assets/relics/'+id+'.jpg',import.meta.url).href,()=>resolve(true),undefined,()=>resolve(false));
    t.wrapS=t.wrapT=T.RepeatWrapping;
    if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.anisotropy=id.includes('paving')?8:4;all.push(t);return t;
  }
  function physical(id,r,n){
    const orm=map(id+'-orm');
    const m=new T.MeshStandardMaterial({map:map(id+'-albedo',true),normalMap:map(id+'-normal'),normalScale:new T.Vector2(n,n),roughness:r,aoMap:orm,roughnessMap:orm,metalness:0,aoMapIntensity:.88});
    m.name=id;return m;
  }
  const stone=physical('stone',1,.92),paving=temple?physical('paving',1,.86):null;
  const carving=stone.clone(),bronze=stone.clone(),face=stone.clone();
  carving.color.set(0xc6b897);carving.name='Cut sandstone';
  bronze.color.set(0xd79b58);bronze.metalness=.24;bronze.roughness=.65;bronze.name='Oxidised brass';
  face.vertexColors=true;face.name='Diluvian granodiorite';
  const guardian=temple?guardianMesh(T,face):null;
  return {stone,paving,carving,bronze,guardian,ready:Promise.all(pending).then(xx=>xx.every(Boolean)),destroy(){
    guardian?.geometry.dispose();
    for(const res of [face,stone,paving,bronze,carving,...all])res?.dispose();
  }};
}

