// Amber Relay — original procedural score, ambience and one-shot sound design.
// No samples, downloads, autoplay on load, or audio-buffer growth over time.
export function createAudio(settings){
  let ctx, master, musicBus, fxBus, ambientBus, air, bed, filters, beat=0, next=0;
  let foot=0, distance=0, roomSend, fallsLevel;
  let scene='menu', level=1, citadel=0, pursuit=8, timer=null, stopped=false;
  const note=n=>440*Math.pow(2,(n-69)/12);
  const step=[0,2,4,7,9,12,14,16];
  const motif=[2,-1,3,4,-1,-1,5,4, 2,-1,1,0,1,-1,-1,-1,
               3,-1,4,2,-1,3,2,-1, 0,-1,-1,1,4,3,1,-1];
  const roots=[0,50,55,45,48,43,38,48,62,52,40,55,45,57,51,64,36];
  const makeGain=(n,bus)=>{const g=ctx.createGain();g.gain.value=n;g.connect(bus);return g};
  function envelope(g,t,amp,d,attack=.004){
    g.gain.setValueAtTime(.0001,t);
    g.gain.linearRampToValueAtTime(amp,t+attack);
    g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(attack+.01,d));
  }
  function tone(t,f,amp,d,type='sine',to=f,bus=fxBus,atk=.004){
    if(!ctx || !bus || !(amp>0))return;
    const osc=ctx.createOscillator(), g=makeGain(0,bus); osc.type=type;
    osc.frequency.setValueAtTime(f,t);
    if(f!==to)osc.frequency.exponentialRampToValueAtTime(Math.max(1,to),t+d*.8);
    envelope(g,t,amp,d,atk);osc.connect(g);osc.start(t);osc.stop(t+d+.03);
  }
  function noise(t,pitch,amp,d,bus=fxBus,q=.75){
    const s=ctx.createBufferSource(), g=makeGain(0,bus), f=ctx.createBiquadFilter();
    f.type='bandpass';f.frequency.value=pitch;f.Q.value=q;
    s.buffer=air;s.connect(f);f.connect(g);envelope(g,t,amp,d);
    s.start(t,Math.random()*(air.duration-d-.1));s.stop(t+d+.03);
  }
  function drum(t,b=.45,bus=fxBus){
    tone(t,148,b,.4,'sine',42,bus);tone(t,84,b*.55,.45,'sine',42,bus);
    noise(t,320,b*.56,.155,bus);noise(t,1900,b*.13,.06,bus);
  }
  function chime(t,n,d=.36,amp=.19,bus=fxBus){
    const hz=note(n);
    tone(t,hz,amp,d,'sine',hz,bus);
    tone(t,hz*2.012,amp*.23,d*.57,'sine',hz*2,bus);
    tone(t+.018,hz*.997,amp*.12,d*.87,'sine',hz*.997,bus);
  }
  // Citadel suite: D minor procession, then a 6/8 siege ostinato.
  const citadelMotif=[
    [[0,50],[3,53],[6,57],[10,56],[12,53],[16,48],[19,53],[22,55],[27,49]],
    [[0,50],[2,57],[4,53],[7,56],[9,55],[12,50],[14,57],[16,58],[19,56],[21,52]],
    [[0,62],[2,69],[4,65],[6,68],[7,65],[9,61],[12,62],[14,70],[16,69],[18,68],[21,64],[23,61]]
  ];
  function citadelScore(t,beat,d,act){
    const span=act===1?32:24,i=beat%span, heavy=act>1;
    const root=(act===1?[38,34,41,37][Math.floor(i/8)]:[38,37,34,36][Math.floor(i/6)]);
    const f=note(root),cadence=heavy?6:8;
    if(i%cadence===0){
      tone(t,f*.5,.22,d*5,'triangle',f*.5,musicBus,.06);
      tone(t,f,.095,d*5,'triangle',f*.998,musicBus,.09);
      tone(t,f*1.5,.07,d*5,'sine',f*1.503,musicBus,.15);
      tone(t+.04,note(root+15),.034,d*5,'triangle',note(root+15),musicBus,.14);
    }
    if((heavy?[0,3,6,9,12,15,18,21]:[0,6,16,21]).includes(i)){
      const accent=i%cadence===0;
      drum(t,accent?.36:.19,musicBus);
      if(heavy&&!accent)noise(t,720,.066,.19,musicBus,.71);
    }
    if(heavy&&i%3===2)noise(t,act===3?2500:1650,.048,.085,musicBus,2.0);
    const entry=citadelMotif[act-1].find(([index])=>index===i);
    if(entry){
      const hz=note(entry[1]);
      tone(t,hz,heavy?.094:.077,d*(heavy?2.05:4.3),'triangle',hz,musicBus,.027);
      tone(t+.013,hz*1.498,.024,d*2.7,'sine',hz*1.498,musicBus,.048);
      if(!heavy||i%6===0)chime(t,entry[1]+12,d*3.2,.027,musicBus);
    }
  }
  function tick(){
    if(!ctx || ctx.state!=='running' || stopped || scene==='paused')return;
    const t=ctx.currentTime;
    if(next<t)next=t+.02;
    while(next<t+.135){
      const i=beat%32, run=scene==='running', base=roots[level]||50;
      const act=run?citadel:0;
      const mood=act?[0,94,133,146][act]:run?122+level*2+(pursuit<3?10:0):85, d=30/mood;
      if(settings.music&&act)citadelScore(next,beat,d,act);
      else if(settings.music){
        if(!(i%4)){
          const a=base+[0,-5,-3,-7][Math.floor(i/8)];
          tone(next,note(a-12),.16,d*5,'triangle',note(a-12),musicBus,.035);
          tone(next,note(a+7),.048,d*4,'sine',note(a+7),musicBus,.08);
        }
        if(!(i%4) || (run&&[3,10,17,22,29,31].includes(i)))drum(next,(i%4?.18:.31),musicBus);
        if(run && i%2===1)noise(next,4200,.045,.088,musicBus,1.4);
        if(i%8===4){noise(next,1300,.09,.15,musicBus);tone(next,270,.047,.14,'triangle',180,musicBus)}
        const part=motif[i];
        if(part>=0 && (run || i%2===0)){
          const n=base+12+step[part];
          chime(next,n,d*2.7,.115,musicBus);
          chime(next+d*1.45,n,d*1.4,.024,musicBus);
          tone(next,note(n)*.5,.037,d*2.5,'triangle',note(n)*.5,musicBus);
        }
      }
      if(settings.sfx && run){
        if(level===2 && i%16===9) {
          tone(next,1280,.024,.17,'sine',2200,ambientBus,.04);
          tone(next+.19,1450,.018,.12,'sine',2300,ambientBus);
        }
        if(level===1){
          // Inharmonic hanging bells set against waterfall wash. Different
          // answers on the second 32-beat phrase, no samples to stream.
          if(i===6||i===27){
            const f=beat<32?526:663;
            tone(next,f,.041,1.15,'sine',f,ambientBus,.006);
            tone(next,f*2.63,.019,.654,'sine',f*2.64,ambientBus,.003);
            tone(next+.32,f*1.482,.023,.772,'sine',f*1.479,ambientBus);
          }
          if(i===18){
            tone(next,1544,.023,.241,'sine',2387,ambientBus,.084);
            tone(next+.21,1863,.018,.196,'sine',1473,ambientBus,.041);
          }
          if(i%4===1)noise(next,890+Math.sin(distance*.066)*315,.079,.74,ambientBus,.49);
        }

        if(level===2&&i%8===6){
          noise(next,1140,.071,.672,ambientBus,.49);
          tone(next+.03,372,.045,.196,'triangle',331,ambientBus);
          tone(next+.134,550,.043,.21,'sine',516,ambientBus);
        }
        if(level===3&&i===23){
          // The unfinished end of a three-note dismissal chime.
          chime(next,71,.816,.046,ambientBus);chime(next+.46,68,.753,.051,ambientBus);
        }
        if(level===3&&i%16===4)noise(next,2670,.077,.334,ambientBus,3.1);
        if(level===4){
          if(i===12)chime(next,81,.87,.028,ambientBus);
          if(i%8===1){
            tone(next,548,.064,.18,'sine',814,ambientBus);
            tone(next+.21,711,.032,.32,'sine',811,ambientBus);
          }
          if(i===24)noise(next,594,.103,.714,ambientBus,2.9);
        }
        if(level===5&&i%4===2){
          noise(next,3150,.063,.15,ambientBus);
          noise(next+.131,1630,.061,.278,ambientBus);
        }
        if(level===6&&i%8===6){
          tone(next,76,.124,.963,'triangle',58,ambientBus,.09);
          tone(next,114,.089,.735,'sine',88,ambientBus,.127);
        }
        if(level>=5 && i%5===0)noise(next,240,.15,.51,ambientBus);
      }
      next+=d;beat=(beat+1)%(act>1?48:64);
    }
  }
  function sync(){
    if(!ctx)return;
    const muted=stopped || scene==='paused', t=ctx.currentTime;
    master.gain.setTargetAtTime(muted?0:.88,t,.04);
    musicBus.gain.setTargetAtTime(settings.music?(scene==='menu'?.54:.66):0,t,.09);
    fxBus.gain.setTargetAtTime(settings.sfx?.8:0,t,.02);
    ambientBus.gain.setTargetAtTime(settings.sfx && scene==='running'?.38:0,t,.15);
    roomSend.gain.setTargetAtTime(settings.sfx&&scene==='running'?([0,.123,.048,.165,.238,.062,.191][level]||0):0,t,.113);
    fallsLevel.gain.setTargetAtTime(scene==='running'?([0,.15,.093,.053,.11,.19,.148][level]||.08):.07,t,.394);
    filters.frequency.setTargetAtTime([0,650,2100,310,220,100,135][level]||640,t,.45);
  }
  function unlock(){
    if(!settings.music && !settings.sfx)return;
    try {
      if(!ctx){
        const AudioCtor=window.AudioContext||window.webkitAudioContext;
        if(!AudioCtor)return;
        ctx=new AudioCtor({latencyHint:'interactive'});
        const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-12;
        limiter.knee.value=12;limiter.ratio.value=5;limiter.connect(ctx.destination);
        master=makeGain(0,limiter);musicBus=makeGain(0,master);
        fxBus=makeGain(0,master);ambientBus=makeGain(0,master);
        air=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
        const data=air.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
        filters=ctx.createBiquadFilter();filters.type='bandpass';filters.Q.value=.83;
        bed=ctx.createBufferSource();bed.buffer=air;bed.loop=true;
        fallsLevel=makeGain(.07,ambientBus);
        bed.connect(filters);filters.connect(fallsLevel);bed.start();
        const bounce=ctx.createDelay(.4), stone=ctx.createBiquadFilter();
        stone.type='lowpass';stone.frequency.value=1630;bounce.delayTime.value=.147;
        roomSend=makeGain(0,master);fxBus.connect(bounce);bounce.connect(stone);stone.connect(roomSend);
        next=ctx.currentTime+.03;timer=window.setInterval(tick,80);
        sync();
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{ /* Audio can be disabled by device policy. Do not block input. */ }
  }
  function play(kind,event={}){
    if(!ctx||stopped||!settings.sfx||scene==='paused')return;
    const t=ctx.currentTime+.006;
    switch(kind){
      case 'tap':chime(t,75,.115,.10);break;
      case 'encounter':case 'reward':case 'start':case 'checkpoint':case 'shield':case 'magnet':case 'boost':
        [62,69,74,78].forEach((n,i)=>chime(t+i*.057,n,.45,.14));break;
      case 'coin':chime(t,86,.16,.104);chime(t+.047,93,.20,.10);break;
      case 'step':{
        if(level!==1){
          const k=foot++%2?1:.937;
          noise(t,([0,960,660,1700,910,740,1220,850,1200,550,1450,565,920,1490,880,750,820][level]||900)*k,.119,.077);
          tone(t,([0,135,213,152,111,84,124,170,160,98,125,186,110,150,180,134,92][level]||130)*k,.089,.094,'sine',60);
          if(level===2)tone(t+.012,359*k,.067,.117,'triangle',244);
          if(level===3)noise(t+.016,3170,.051,.084,fxBus,2.1);
          if(level===5)noise(t+.022,2117,.092,.195);
          break;
        }
        const k=foot++%2?1:.936;
        noise(t,1290*k,.153,.061);tone(t,164*k,.067,.081,'sine',71);
        noise(t+.029,4120*k,.066,.109,fxBus,1.9);break;
      }
      case 'clear':
        if(event.near){
          noise(t,810,.205,.194,fxBus,.61);noise(t+.035,3120,.112,.159);
          tone(t,287,.052,.223,'sine',88);
        }
        break;
      case 'stomp':drum(t,.035+.155*Math.max(0,1-pursuit/8));break;
      case 'lane':case 'slide':case 'turn':noise(t,kind==='slide'?450:1200,.14,kind==='slide'?.43:.15);break;
      case 'jump':tone(t,195,.078,.23,'triangle',510);noise(t,780,.15,.27);break;
      case 'hit':
        noise(t,370,.5,.36);drum(t,.45);tone(t,220,.14,.28,'triangle',52);
        if(level===1){
          for(const [i,f] of [1163,774,542].entries()){
            const a=t+.038+i*.071;
            noise(a,f,.19/(1+i*.5),.22);tone(a,f*.329,.079,.113,'triangle',f*.271);
          }
        }else if(level===2){
          tone(t,282,.144,.217,'triangle',110);noise(t+.041,882,.124,.29);
        }else if(level===3||level===4){
          tone(t,368,.082,.438,'sine',310);tone(t+.031,1187,.054,.517,'sine',1127);
          noise(t+.086,1068,.161,.327,fxBus,2.63);
        }else{
          tone(t,117,.2,.565,'triangle',46);noise(t+.098,708,.179,.512);
        }
        break;
      case 'save':chime(t,95,.4,.17);noise(t,4500,.21,.52);break;
      case 'warn':
        if(level===1 && event.kind==='low'){
          // A heavy column touches down just ahead of the jump window.
          noise(t,340,.33,.427);drum(t,.213);noise(t+.075,1280,.21,.335);
          chime(t+.106,73,.292,.101);
        }else if(level===1&&event.kind==='high'){
          chime(t,76,.33,.092);chime(t+.104,69,.317,.091);
          noise(t,2300,.14,.244,fxBus,1.8);
        }else{tone(t,715,.084,.13,'triangle',680);tone(t+.12,900,.069,.13,'triangle',890)}
        break;
      case 'slam':case 'charge':case 'armor':drum(t,.47);noise(t,190,.43,.65);break;
      case 'roar':case 'final':case 'caught':
        [93,118,174].forEach((f,i)=>tone(t+.022*i,f,.084,.75,'triangle',44+i*9,fxBus,.09));
        noise(t,300,.42,.9);drum(t,.38);
        if(kind==='caught')[65,64,60,55].forEach((n,i)=>tone(t+.3+i*.18,note(n),.16,.4,'triangle',note(n-1)));
        break;
      case 'won':[62,66,69,74,76,81,86].forEach((n,i)=>chime(t+i*.106,n,1,.18));drum(t,.25);break;
    }
  }
  return {
    unlock, play, sync,
    state(screen){if(scene!==screen){scene=screen;sync()}},
    environment(theme,gap,metres=0,citadelAct=0){
      pursuit=gap;distance=metres;
      if(citadelAct!==citadel){
        citadel=citadelAct;
        if(citadel){beat=0;if(ctx)next=Math.max(next,ctx.currentTime+.025);}
      }
      if(theme!==level){
        level=theme;sync();
        if(ctx&&scene==='running'&&settings.music&&!citadel){
          const t=ctx.currentTime, f=note(roots[level]||50);
          tone(t,f*.5,.071,2.2,'triangle',f*.5,musicBus,.31);
          tone(t,f*1.5,.046,1.75,'sine',f*1.5,musicBus,.24);
        }
      }
    },
    hidden(v){stopped=!!v;sync();if(ctx){if(v)ctx.suspend().catch(()=>{});else if(settings.music||settings.sfx)ctx.resume().catch(()=>{})}},
    dispose(){if(timer)clearInterval(timer);if(ctx)ctx.close().catch(()=>{})}
  };
}
