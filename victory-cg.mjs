// Multiplayer-only celebration. Borrow visible race rigs for a draw, then restore all
// transforms; never touch scoring, network state, progression, or mixer clocks.
import * as T from 'three';

const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const q=()=>new T.Quaternion();
const gold=0xffc354, ink=0x112b32;

function trophyKit(){
  const metal=new T.MeshStandardMaterial({color:gold,metalness:.58,roughness:.24,emissive:0xb55c0b,emissiveIntensity:.28});
  const trim=new T.MeshStandardMaterial({color:0xffe6a5,metalness:.39,roughness:.19,emissive:0x9a4c08,emissiveIntensity:.32});
  const base=new T.MeshStandardMaterial({color:0x153344,metalness:.12,roughness:.4});
  const cupShape=[[.0,-.055],[.09,-.055],[.106,-.036],[.103,.005],[.043,.018],
    [.025,.07],[.030,.116],[.063,.143],[.100,.180],[.129,.235],[.152,.295],
    [.156,.316],[.147,.321],[.137,.312],[.132,.282],[.113,.238],[.088,.199],
    [.055,.169],[.014,.155],[.0,.156]];
  const cup=new T.LatheGeometry(cupShape.map(([x,y])=>new T.Vector2(x,y)),40);
  const handle=new T.TorusGeometry(.078,.0115,8,24);
  const boss=new T.CylinderGeometry(.024,.024,.007,18).rotateX(Math.PI/2);
  const ring=new T.TorusGeometry(.147,.0065,8,40).rotateX(Math.PI/2);
  const foot=new T.CylinderGeometry(.105,.114,.028,36);
  const oxide=new T.CylinderGeometry(.035,.04,.018,20);
  const parts=[cup,handle,boss,ring,foot,oxide],mats=[metal,trim,base];
  const make=()=>{
    const root=new T.Group();root.name="victory-trophy";const add=(geo,mat,x,y,z)=>{
      const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);return mesh;
    };
    add(cup,metal,0,0,0);add(ring,trim,0,.315,0);add(foot,base,0,-.047,0);add(oxide,trim,0,.067,0);
    add(boss,trim,0,.203,.116);
    for(const x of [-1,1]){
      const h=add(handle,trim,x*.148,.233,.008);h.scale.set(.75,1.13,1);h.rotation.z=-x*.24;
    }
    root.scale.setScalar(1.39);
    return root;
  };
  return {make,parts,mats};
}

function boneByOriginal(model,name){
  return model.getObjectByName(name)||model.getObjectByName(name.replace('.',''))||
    model.children.length&&(()=>{let found;model.traverse(o=>{if(o.isBone&&o.userData?.name===name)found=o});return found;})();
}

export function createVictoryCG(){
  let stage=null;
  let cache=new WeakMap();
  const shoulder=v(),elbow=v(),wrist=v(),target=v(),dir=v(),pole=v(),grip=v(),point=v(),from=v(),to=v();
  const turn=q(),worldQ=q(),invParent=q();
  const viewport=new T.Vector4(),scissor=new T.Vector4();
  function polar(n,r,y){return [Math.cos(n)*r,y,Math.sin(n)*r]}
  function initialize(){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.07,42);
    scene.background=new T.Color(ink);scene.fog=new T.FogExp2(ink,.115);
    const addLight=(color,power,pos)=>{
      const light=new T.DirectionalLight(color,power);light.position.set(...pos);scene.add(light);
    };
    scene.add(new T.HemisphereLight(0xfff4db,0x405478,2.1));
    addLight(0xffecd8,3.10,[3,4.8,5]);
    addLight(0x8af2e5,2.3,[-4,3,-3]);
    const kit=trophyKit(),props=[];
    const podiumGeo=new T.CylinderGeometry(.8,.91,.16,48);
    const podiumMat=new T.MeshStandardMaterial({color:0x2c5358,roughness:.46,metalness:.2});
    const edgeGeo=new T.TorusGeometry(.78,.013,8,60).rotateX(Math.PI/2);
    const edgeMat=new T.MeshBasicMaterial({color:0xf2aa46});
    const floorGeo=new T.PlaneGeometry(120,120).rotateX(-Math.PI/2);
    const floorMat=new T.MeshStandardMaterial({color:0x173940,metalness:.18,roughness:.76});
    const floor=new T.Mesh(floorGeo,floorMat);floor.position.y=-.18;scene.add(floor);
    const glintGeo=new T.OctahedronGeometry(.033,0);
    const glintMat=new T.MeshBasicMaterial({color:0xffe2a5});
    const glints=new T.InstancedMesh(glintGeo,glintMat,28);glints.frustumCulled=false;scene.add(glints);
    return {scene,camera,floor,kit,props,podiumGeo,podiumMat,edgeGeo,edgeMat,floorGeo,floorMat,glintGeo,glintMat,glints,matrix:new T.Matrix4()};
  }
  function propsAt(i){
    if(!stage.props[i]){
      const trophy=stage.kit.make(),podium=new T.Group();
      const plinth=new T.Mesh(stage.podiumGeo,stage.podiumMat);plinth.position.y=-.081;
      const edge=new T.Mesh(stage.edgeGeo,stage.edgeMat);edge.position.y=-.006;
      podium.add(plinth,edge);stage.scene.add(trophy,podium);stage.props[i]={trophy,podium};
    }
    return stage.props[i];
  }
  function castState(cast){
    let slot=cache.get(cast);
    if(slot)return slot;
    const nodes=[];
    cast.model.traverse(node=>{if(node.isBone)nodes.push({node,pos:v(),rot:q(),scale:v()})});
    const clip=cast.actions?.Idle?.getClip?.();
    const mixer=clip?new T.AnimationMixer(cast.model):null;
    if(mixer)mixer.clipAction(clip).play();
    slot={nodes,clip,mixer,arm:boneByOriginal(cast.model,'Arm.R'),
      lower:boneByOriginal(cast.model,'Forearm.R'),hand:boneByOriginal(cast.model,'Hand.R'),
      pos:v(),rot:q(),scale:v(),parent:null,visible:true};
    cache.set(cast,slot);
    return slot;
  }
  function aim(bone,child,goal){
    bone.getWorldPosition(point);
    child.getWorldPosition(from).sub(point).normalize();
    to.copy(goal).sub(point).normalize();
    turn.setFromUnitVectors(from,to);
    bone.getWorldQuaternion(worldQ);
    bone.parent.getWorldQuaternion(invParent).invert();
    bone.quaternion.copy(invParent.multiply(turn).multiply(worldQ));
    bone.updateWorldMatrix(true,true);
  }
  function liftTrophy(slot,prop,x,y,z,lift,time,motion){
    if(!slot.arm||!slot.lower||!slot.hand){prop.visible=false;return}
    slot.arm.getWorldPosition(shoulder);
    slot.lower.getWorldPosition(elbow);
    slot.hand.getWorldPosition(wrist);
    const upper=shoulder.distanceTo(elbow),fore=elbow.distanceTo(wrist);
    if(upper<.04||fore<.04){prop.visible=false;return}
    target.set(x-.32-lift*.075,y+1.09+lift*.43,z+.32-lift*.04);
    dir.copy(target).sub(shoulder);
    const reach=clamp(dir.length(),Math.abs(upper-fore)+.001,upper+fore-.004);
    dir.normalize();
    pole.set(-1,-.42,.21);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    const axial=(upper*upper+reach*reach-fore*fore)/(2*reach);
    elbow.copy(shoulder).addScaledVector(dir,axial).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-axial*axial)));
    target.copy(shoulder).addScaledVector(dir,reach);
    aim(slot.arm,slot.lower,elbow);
    aim(slot.lower,slot.hand,target);
    slot.hand.getWorldPosition(grip);
    prop.visible=true;
    prop.position.copy(grip).add(point.set(.037,.030,.032));
    prop.rotation.set(.04,motion?.11*Math.sin(2.8*time)*lift:0,-.14+lift*.10);
  }
  function render(renderer,castOrCasts,{width,height,time=0,motion=true,backdrop=null}={}){
    if(!(width>0&&height>0)||!renderer)return false;
    const casts=Array.isArray(castOrCasts)?castOrCasts.filter(Boolean):castOrCasts?[castOrCasts]:[];
    if(!casts.length)return false;
    stage??=initialize();
    const n=Math.min(casts.length,6), aspect=width/height;
    const split=aspect<1&&n>2, columns=split?Math.ceil(n/2):n;
    const spacing=1.64, t=clamp(time,0,20);
    const fit=(columns*spacing+.22)/(2*Math.tan(Math.PI*.10)*aspect);
    const pull=motion?ease(0,1.2,t):1;
    stage.camera.aspect=aspect;stage.camera.updateProjectionMatrix();
    stage.camera.position.set((motion?.25*(1-pull):0),split?2.30:1.56,Math.max(split?5.30:5.05,fit)+.30*(1-pull));
    stage.camera.lookAt(-.08,split?1.58:1.47,0);
    const oldScissor=renderer.getScissorTest(), oldShadows=renderer.shadowMap.autoUpdate, oldClear=renderer.autoClear;
    renderer.getViewport(viewport);renderer.getScissor(scissor);
    let count=0;
    try {
      for(let i=0;i<n;i++){
        const cast=casts[i],slot=castState(cast),p=propsAt(i),root=cast.root;
        slot.parent=root.parent;slot.pos.copy(root.position);slot.rot.copy(root.quaternion);slot.scale.copy(root.scale);slot.visible=root.visible;
        for(const part of slot.nodes){const b=part.node;part.pos.copy(b.position);part.rot.copy(b.quaternion);part.scale.copy(b.scale)}
        count++;
        stage.scene.add(root);
        const row=Math.floor(i/columns), inRow=Math.min(columns,n-row*columns);
        const x=(i%columns-(inRow-1)/2)*spacing+row*.38,y=row*.42,z=row*-1.65;
        root.position.set(x,y,z);root.rotation.set(0,Math.PI,0);root.scale.setScalar(1);root.visible=true;
        if(slot.mixer)slot.mixer.setTime((motion?t*.61:0)%slot.clip.duration);
        root.updateMatrixWorld(true);
        const lift=motion?ease(.19+i*.055,1.08+i*.055,t):1;
        p.podium.visible=true;p.podium.position.set(x,y,z);
        liftTrophy(slot,p.trophy,x,y,z,lift,t,motion);
      }
      for(let i=n;i<stage.props.length;i++){stage.props[i].trophy.visible=false;stage.props[i].podium.visible=false;}
      stage.glints.count=motion?28:0;
      if(motion)for(let i=0;i<28;i++){
        const u=(t*.28+i*.17391)%1, angle=i*2.39996+t*.073, radius=.38+(i%7)*.16;
        const [x,y,z]=polar(angle,radius,.20+u*2.56);
        const s=(.33+.62*Math.sin(Math.PI*u))*(.70+(i%4)*.14);
        stage.matrix.makeScale(s,s,s).setPosition(x+(i%3-1)*Math.max(.42,.38*columns),y,z-.17);
        stage.glints.setMatrixAt(i,stage.matrix);
      }
      stage.glints.instanceMatrix.needsUpdate=motion;
      renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
      renderer.autoClear=true;renderer.shadowMap.autoUpdate=false;
      if(backdrop){
        backdrop(stage.camera);
        renderer.autoClear=false;
        renderer.clearDepth();
        stage.scene.background=null;stage.floor.visible=false;
      }
      renderer.render(stage.scene,stage.camera);
    } finally {
      for(let i=0;i<count;i++){
        const cast=casts[i],slot=castState(cast),root=cast.root;
        if(slot.parent)slot.parent.add(root);else root.removeFromParent();
        root.position.copy(slot.pos);root.quaternion.copy(slot.rot);root.scale.copy(slot.scale);root.visible=slot.visible;
        for(const {node,pos,rot,scale} of slot.nodes){node.position.copy(pos);node.quaternion.copy(rot);node.scale.copy(scale)}
        root.updateMatrixWorld(true);
      }
      stage.scene.background??=new T.Color(ink);stage.floor.visible=true;
      renderer.shadowMap.autoUpdate=oldShadows;renderer.autoClear=oldClear;
      renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(oldScissor);
    }
    return true;
  }
  function dispose(){
    if(stage){
      for(const resource of [...stage.kit.parts,...stage.kit.mats,stage.podiumGeo,stage.podiumMat,
        stage.edgeGeo,stage.edgeMat,stage.floorGeo,stage.floorMat,stage.glintGeo,stage.glintMat,stage.glints])resource.dispose();
      stage.scene.clear();stage=null;
    }
    cache=new WeakMap();
  }
  return {render,dispose};
}

