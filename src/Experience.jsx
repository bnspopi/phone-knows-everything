import { useState, useEffect, useRef, useCallback } from "react";

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  ::-webkit-scrollbar { display: none; }
  @keyframes glitch-text {
    0%   { text-shadow: 2px 0 #0ff, -2px 0 #f0f; transform: translate(0,0); }
    15%  { text-shadow: -3px 0 #0ff, 3px 0 #f0f; transform: translate(-3px,1px); filter: brightness(1.6); }
    30%  { text-shadow: 3px 1px #0ff, -3px -1px #f0f; transform: translate(3px,-1px); }
    50%  { text-shadow: -2px -1px #0ff, 2px 1px #f0f; transform: translate(0,2px); filter: brightness(0.8); }
    80%  { text-shadow: 2px 2px #0ff, -2px -2px #f0f; transform: translate(2px,0); }
    100% { text-shadow: 2px 0 #0ff, -2px 0 #f0f; transform: translate(0,0); }
  }
  @keyframes scanline-move { from { top: -2%; } to { top: 102%; } }
  @keyframes flicker { 0%,87%,89%,91%,100%{opacity:1} 88%,90%{opacity:0.72} }
  @keyframes fadeInUp { from{opacity:0;transform:translateY(22px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  @keyframes pulse { 0%,100%{opacity:0.35;transform:scale(1)} 50%{opacity:1;transform:scale(1.4)} }
  @keyframes ping-dot { 0%{transform:scale(1);opacity:0.9} 100%{transform:scale(5);opacity:0} }
  @keyframes shake { 0%,100%{transform:translate(0,0)} 10%{transform:translate(-4px,2px)} 20%{transform:translate(4px,-2px)} 30%{transform:translate(-3px,-2px)} 40%{transform:translate(3px,2px)} 50%{transform:translate(-3px,3px)} 60%{transform:translate(3px,-3px)} 70%{transform:translate(-4px,1px)} 80%{transform:translate(4px,-1px)} 90%{transform:translate(-2px,2px)} }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
  @keyframes log-scroll { 0%{transform:translateY(0)} 100%{transform:translateY(-50%)} }
  @keyframes bar-reveal { from{transform:scaleX(0);transform-origin:left} to{transform:scaleX(1);transform-origin:left} }
  @keyframes counter-glow { 0%,100%{text-shadow:0 0 40px #00ffff} 50%{text-shadow:0 0 80px #00ffff,0 0 120px rgba(0,255,255,0.4)} }
  @keyframes red-pulse { 0%,100%{text-shadow:0 0 40px #ff0000} 50%{text-shadow:0 0 80px #ff0000,0 0 120px rgba(255,0,0,0.5)} }
  @keyframes photo-scan { 0%{top:-5%;opacity:0.6} 100%{top:105%;opacity:0} }
`;

class Synth {
  constructor() { this.ctx=null; this.master=null; this.live=false; this.muted=false; }
  boot() {
    if(this.live) return;
    try {
      this.ctx = new (window.AudioContext||window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value=0.16;
      this.master.connect(this.ctx.destination);
      [[55,0.08,0.06],[110,0.04,0.09],[82.4,0.05,0.04]].forEach(([freq,vol,lfoF])=>{
        const o=this.ctx.createOscillator(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter();
        o.type="sawtooth"; o.frequency.value=freq; f.type="lowpass"; f.frequency.value=240; g.gain.value=vol;
        o.connect(f); f.connect(g); g.connect(this.master);
        const lfo=this.ctx.createOscillator(),lg=this.ctx.createGain();
        lfo.frequency.value=lfoF; lg.gain.value=5; lfo.connect(lg); lg.connect(o.frequency);
        o.start(); lfo.start();
      });
      this.live=true;
    } catch(e){}
  }
  noise(dur=0.08,vol=0.35) {
    if(!this.ctx||this.muted) return;
    const n=Math.ceil(this.ctx.sampleRate*dur),buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate);
    const d=buf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    const src=this.ctx.createBufferSource(),g=this.ctx.createGain(); src.buffer=buf;
    g.gain.setValueAtTime(vol,this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+dur);
    src.connect(g); g.connect(this.master); src.start();
  }
  tick() {
    if(!this.ctx||this.muted) return;
    const o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.frequency.value=1400; o.type="square";
    g.gain.setValueAtTime(0.09,this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,this.ctx.currentTime+0.03);
    o.connect(g); g.connect(this.master); o.start(); o.stop(this.ctx.currentTime+0.03);
  }
  setMuted(m) { this.muted=m; if(this.master) this.master.gain.setTargetAtTime(m?0:0.16,this.ctx.currentTime,0.08); }
}
const S = new Synth();

function Particles() {
  const ref = useRef();
  useEffect(()=>{
    const c=ref.current; if(!c) return;
    const ctx=c.getContext("2d"); let raf;
    const resize=()=>{c.width=innerWidth;c.height=innerHeight};
    resize(); addEventListener("resize",resize);
    const pts=Array.from({length:65},()=>({
      x:Math.random()*innerWidth,y:Math.random()*innerHeight,
      vx:(Math.random()-0.5)*0.22,vy:(Math.random()-0.5)*0.22,
      r:Math.random()*1.3+0.3,col:Math.random()>0.5?"0,255,255":"139,92,246",
      phi:Math.random()*Math.PI*2,
    }));
    const frame=()=>{
      ctx.clearRect(0,0,c.width,c.height);
      pts.forEach(p=>{
        p.x=(p.x+p.vx+c.width)%c.width; p.y=(p.y+p.vy+c.height)%c.height; p.phi+=0.013;
        const a=0.06+0.28*(0.5+0.5*Math.sin(p.phi));
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.28);
        ctx.fillStyle=`rgba(${p.col},${a})`; ctx.fill();
      });
      for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++){
        const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.hypot(dx,dy);
        if(d<90){ ctx.beginPath(); ctx.moveTo(pts[i].x,pts[i].y); ctx.lineTo(pts[j].x,pts[j].y);
          ctx.strokeStyle=`rgba(0,255,255,${0.035*(1-d/90)})`; ctx.lineWidth=0.5; ctx.stroke(); }
      }
      raf=requestAnimationFrame(frame);
    };
    frame();
    return()=>{cancelAnimationFrame(raf);removeEventListener("resize",resize)};
  },[]);
  return <canvas ref={ref} style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:1}}/>;
}

const CENTER={position:"fixed",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",zIndex:10};
const GLASS={background:"rgba(0,12,30,0.75)",backdropFilter:"blur(16px)",border:"1px solid rgba(0,255,255,0.12)",borderRadius:8,boxShadow:"0 0 30px rgba(0,255,255,0.04),inset 0 0 40px rgba(0,0,0,0.5)"};
const MN="'Share Tech Mono',monospace";
const OR="'Orbitron',monospace";

const LOGS=[
  "GPS_LIVE: 28.6448°N 77.2167°E [TRACKING]","HEARTRATE: 83 bpm (elevated)",
  "APP_USAGE: Instagram 3h 42m today","SEARCH: 'why am I so tired all the time'",
  "CAMERA_QUERIES: 14 silent captures","PHOTO_INDEX: 2,847 images analyzed",
  "CONTACTS: 347 — cross-referenced","KEYLOGGER: Session active since boot",
  "AUDIO_AMBIENT: Captured 4:03 AM","PURCHASE_HIST: 180 transactions mapped",
  "EMOTION_PROFILE: Anxiety 71% | Loneliness 58%","SLEEP_AVG: 5.2h (fragmented)",
  "NETWORK_LOG: 1,204 unique domains recorded","MIC_AMBIENT: Background listening ON",
  "BEHAVIORAL_SCORE: 94.3 / 100","SEARCH: 'how to be happy'",
  "FACE_ID: 2,103 facial scans catalogued","SOCIAL_GRAPH: 347 contacts mapped",
];

// Scene 0: Hook
function Scene0({text,granted,glitch}){
  return(
    <div style={CENTER}>
      <div style={{padding:"0 20px",width:"100%",maxWidth:500}}>
        <div style={{...GLASS,padding:"28px 38px"}}>
          <div style={{fontFamily:MN,fontSize:9,letterSpacing:3,color:"rgba(0,255,100,0.3)",marginBottom:18}}>
            ██ SYSTEM_ACCESS_PROTOCOL v2.1 ██
          </div>
          <div style={{fontFamily:MN,fontSize:17,color:"#00ff66",minHeight:26,animation:glitch?"glitch-text 0.09s steps(1) infinite":"none"}}>
            {text}<span style={{animation:"blink 0.7s infinite",visibility:granted?"hidden":"visible"}}>█</span>
          </div>
          {granted&&(
            <div style={{marginTop:24,animation:"fadeInUp 0.4s ease"}}>
              <div style={{fontFamily:OR,fontSize:26,fontWeight:900,color:"#00ffff",letterSpacing:5,textShadow:"0 0 30px #00ffff,0 0 70px rgba(0,255,255,0.3)"}}>ACCESS GRANTED.</div>
              <div style={{marginTop:10,fontFamily:MN,fontSize:10,color:"rgba(0,255,255,0.4)",letterSpacing:3}}>DATA EXTRACTION IN PROGRESS…</div>
            </div>
          )}
        </div>
        <div style={{display:"flex",gap:16,marginTop:18,flexWrap:"wrap"}}>
          {["LOCATION","CAMERA","CONTACTS","MICROPHONE"].map((s,i)=>(
            <div key={s} style={{display:"flex",alignItems:"center",gap:7,color:"rgba(255,255,255,0.3)",fontSize:9,letterSpacing:2,fontFamily:MN,animation:`fadeIn 0.3s ${i*0.1}s both`}}>
              <div style={{width:5,height:5,borderRadius:"50%",background:granted?"#00ff80":"#ff3333",boxShadow:granted?"0 0 8px #00ff80":"0 0 8px #ff3333",animation:"pulse 1.2s infinite"}}/>
              {s}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Scene 1: Data Access
function Scene1(){
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{width:"100%",maxWidth:700,animation:"fadeInUp 0.7s ease"}}>
        <h1 style={{fontFamily:OR,fontSize:"clamp(20px,4vw,40px)",fontWeight:700,color:"#fff",textAlign:"center",marginBottom:42,letterSpacing:2,textShadow:"0 0 50px rgba(139,92,246,0.45)"}}>
          We know more than<br/><span style={{color:"#00ffff",textShadow:"0 0 24px #00ffff"}}>you think.</span>
        </h1>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          <div style={{...GLASS,padding:"16px 18px",animation:"fadeInUp 0.5s 0.2s both"}}>
            <div style={{fontFamily:MN,fontSize:9,letterSpacing:3,color:"#00ffff",marginBottom:12}}>LOCATION TRACKING — LIVE</div>
            <div style={{position:"relative",height:74,backgroundImage:"linear-gradient(rgba(0,255,255,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,255,0.04) 1px,transparent 1px)",backgroundSize:"18px 18px",borderRadius:4}}>
              {[{t:"22%",l:"33%"},{t:"55%",l:"63%"},{t:"12%",l:"75%"}].map((pos,i)=>(
                <div key={i} style={{position:"absolute",top:pos.t,left:pos.l}}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:"#00ffff",boxShadow:"0 0 12px #00ffff"}}/>
                  <div style={{position:"absolute",inset:-2,borderRadius:"50%",border:"1px solid #00ffff",animation:`ping-dot 2s ${i*0.7}s infinite`}}/>
                </div>
              ))}
            </div>
            <div style={{fontFamily:MN,fontSize:9,color:"rgba(0,255,255,0.45)",marginTop:8}}>● LIVE — 28.64°N 77.21°E</div>
          </div>
          <div style={{...GLASS,padding:"14px 16px",height:140,overflow:"hidden",animation:"fadeInUp 0.5s 0.35s both"}}>
            <div style={{fontFamily:MN,fontSize:9,letterSpacing:3,color:"#8b5cf6",marginBottom:10}}>DATA STREAM</div>
            <div style={{animation:"log-scroll 8s linear infinite"}}>
              {[...LOGS,...LOGS].map((l,i)=>(
                <div key={i} style={{fontFamily:MN,fontSize:8.5,color:"rgba(255,255,255,0.35)",marginBottom:5.5}}>
                  <span style={{color:"#8b5cf6"}}>›</span> {l}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{...GLASS,padding:"14px 22px",marginTop:14,display:"flex",alignItems:"center",gap:18,animation:"fadeInUp 0.5s 0.5s both"}}>
          <div style={{fontFamily:MN,fontSize:9,letterSpacing:3,color:"rgba(255,255,255,0.3)",whiteSpace:"nowrap"}}>DEVICE SIGNALS</div>
          <div style={{display:"flex",gap:10,flex:1}}>
            {["WIFI","BT","GPS","NFC","5G"].map((sig,i)=>(
              <div key={sig} style={{flex:1,textAlign:"center"}}>
                <div style={{fontFamily:MN,fontSize:8,color:"rgba(255,255,255,0.22)",marginBottom:4}}>{sig}</div>
                <div style={{height:24,background:"rgba(0,255,255,0.06)",borderRadius:3,overflow:"hidden",display:"flex",alignItems:"flex-end"}}>
                  <div style={{width:"100%",height:`${52+i*10}%`,background:"linear-gradient(0deg,#00ffff,rgba(0,255,255,0.25))",borderRadius:3,animation:`pulse ${0.7+i*0.18}s ${i*0.1}s infinite`}}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Scene 2: Personal Reveal
function Scene2({userPhoto}){
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center",maxWidth:560}}>
        <div style={{fontFamily:MN,fontSize:10,letterSpacing:6,color:"rgba(139,92,246,0.55)",marginBottom:36,animation:"fadeIn 0.5s both"}}>◆ PERSONAL PROFILE DETECTED ◆</div>

        {/* User photo reveal */}
        {userPhoto&&(
          <div style={{marginBottom:32,animation:"fadeInUp 0.6s 0.2s ease both",position:"relative",display:"inline-block"}}>
            <div style={{
              width:90,height:90,borderRadius:"50%",overflow:"hidden",margin:"0 auto",
              border:"2px solid rgba(0,255,255,0.4)",boxShadow:"0 0 30px rgba(0,255,255,0.2)",
              position:"relative"
            }}>
              <img src={userPhoto} alt="you" style={{width:"100%",height:"100%",objectFit:"cover",filter:"brightness(0.8) saturate(0.7)"}}/>
              {/* Scan line over photo */}
              <div style={{position:"absolute",left:0,width:"100%",height:3,background:"linear-gradient(transparent,rgba(0,255,255,0.5),transparent)",animation:"photo-scan 1.5s linear infinite"}}/>
            </div>
            <div style={{fontFamily:MN,fontSize:9,color:"rgba(0,255,255,0.5)",letterSpacing:3,marginTop:10}}>FACE RECOGNIZED</div>
          </div>
        )}

        {[
          {pre:"You sleep at",hi:"1:47 AM.",d:0.4},
          {pre:"You check your phone",hi:"96 times a day.",d:1.3},
          {pre:"You scroll when",hi:"you're bored.",d:2.3},
          {pre:"Right now — you're",hi:"being watched.",d:3.5},
        ].map((l,i)=>(
          <div key={i} style={{marginBottom:32,animation:`fadeInUp 0.65s ${l.d}s ease both`}}>
            <span style={{fontFamily:MN,fontSize:"clamp(14px,2.5vw,19px)",color:"rgba(255,255,255,0.5)",letterSpacing:1}}>{l.pre} </span>
            <span style={{fontFamily:OR,fontSize:"clamp(15px,2.8vw,23px)",fontWeight:700,color:"#00ffff",textShadow:"0 0 18px #00ffff",letterSpacing:2}}>{l.hi}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Scene 3: Escalation
function Scene3(){
  const bars=[
    {label:"BEHAVIORAL PREDICTION",val:94,col:"#ff4444"},
    {label:"EMOTIONAL PROFILING",val:79,col:"#ff8800"},
    {label:"HABIT MAPPING",val:91,col:"#8b5cf6"},
    {label:"SOCIAL INFLUENCE INDEX",val:73,col:"#00ffff"},
  ];
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center",maxWidth:640}}>
        <div style={{fontFamily:OR,fontSize:"clamp(24px,5.5vw,56px)",fontWeight:900,color:"#fff",letterSpacing:2,marginBottom:22,animation:"glitch-text 0.25s steps(1) 5,fadeInUp 0.4s ease both",textShadow:"0 0 50px rgba(255,30,30,0.45)"}}>
          WE TRACK<br/><span style={{color:"#ff4444",textShadow:"0 0 30px #ff4444"}}>YOUR HABITS.</span>
        </div>
        <div style={{fontFamily:MN,fontSize:"clamp(12px,2vw,17px)",color:"rgba(255,160,0,0.85)",letterSpacing:2,marginBottom:10,animation:"fadeInUp 0.5s 0.6s both"}}>We predict your behavior.</div>
        <div style={{fontFamily:MN,fontSize:"clamp(10px,1.5vw,13px)",color:"rgba(255,255,255,0.28)",letterSpacing:1,marginBottom:46,animation:"fadeInUp 0.5s 1.2s both"}}>Before you know it yourself.</div>
        <div style={{textAlign:"left"}}>
          {bars.map((b,i)=>(
            <div key={b.label} style={{marginBottom:20,animation:`fadeInUp 0.4s ${1.5+i*0.15}s both`}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{fontFamily:MN,fontSize:9,letterSpacing:2,color:"rgba(255,255,255,0.28)"}}>{b.label}</span>
                <span style={{fontFamily:OR,fontSize:11,color:b.col}}>{b.val}%</span>
              </div>
              <div style={{height:3,background:"rgba(255,255,255,0.05)",borderRadius:2,overflow:"hidden"}}>
                <div style={{height:"100%",width:`${b.val}%`,background:b.col,borderRadius:2,boxShadow:`0 0 10px ${b.col}`,animation:`bar-reveal 1.2s ${1.7+i*0.15}s cubic-bezier(.4,0,.2,1) both`}}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Scene 4: WAIT
function Scene4(){
  const [step,setStep]=useState(0);
  useEffect(()=>{const t=setTimeout(()=>setStep(1),1300);return()=>clearTimeout(t)},[]);
  return(
    <div style={CENTER}>
      <div style={{textAlign:"center",padding:"0 20px"}}>
        <div style={{fontFamily:OR,fontSize:"clamp(60px,16vw,120px)",fontWeight:900,color:"#fff",letterSpacing:10,textShadow:"0 0 100px rgba(255,255,255,0.15)",animation:"glitch-text 0.12s steps(1) 8,fadeIn 0.2s ease"}}>WAIT.</div>
        {step>=1&&(
          <>
            <div style={{fontFamily:MN,fontSize:"clamp(14px,2.5vw,22px)",color:"rgba(255,220,0,0.95)",letterSpacing:4,marginTop:30,animation:"fadeInUp 0.5s ease",textShadow:"0 0 22px rgba(255,220,0,0.4)"}}>You agreed to this.</div>
            <div style={{fontFamily:MN,fontSize:10,color:"rgba(255,255,255,0.16)",letterSpacing:2,marginTop:16,animation:"fadeIn 0.8s 0.4s both"}}>Terms of Service · Section 14.2.7 · Data Collection &amp; Behavioral Analysis Clause</div>
          </>
        )}
      </div>
    </div>
  );
}

// Scene 5: Counter
function Scene5({counter}){
  const done=counter>=21;
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center"}}>
        <div style={{fontFamily:MN,fontSize:10,letterSpacing:5,color:"rgba(255,255,255,0.3)",marginBottom:18,animation:"fadeIn 0.5s both"}}>CUMULATIVE DEVICE USAGE ANALYSIS</div>
        <div style={{fontFamily:OR,fontSize:"clamp(80px,20vw,150px)",fontWeight:900,lineHeight:1,color:done?"#ff2222":"#00ffff",textShadow:done?"0 0 60px #ff0000,0 0 120px rgba(255,0,0,0.35)":"0 0 40px #00ffff,0 0 80px rgba(0,255,255,0.2)",transition:"color 0.3s,text-shadow 0.3s",animation:done?"red-pulse 1s infinite":"counter-glow 0.5s infinite"}}>
          {counter}
        </div>
        <div style={{fontFamily:OR,fontSize:"clamp(18px,4vw,34px)",color:"rgba(255,255,255,0.45)",letterSpacing:7,marginTop:-6,marginBottom:30}}>YEARS</div>
        <div style={{fontFamily:MN,fontSize:"clamp(13px,2.5vw,20px)",color:"rgba(255,255,255,0.7)",letterSpacing:2,animation:"fadeInUp 0.5s 0.3s both"}}>
          You spent <span style={{color:"#ff4444",fontWeight:700}}>21 years</span> on this device.
        </div>
        <div style={{fontFamily:MN,fontSize:"clamp(10px,1.8vw,13px)",color:"rgba(255,255,255,0.22)",letterSpacing:2,marginTop:14,animation:"fadeInUp 0.6s 3.8s both"}}>While it was learning everything about you.</div>
      </div>
    </div>
  );
}

// Scene 6
function Scene6(){
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center",maxWidth:580}}>
        {[
          {t:"You gave it your time.",d:0,fam:OR,sz:"clamp(20px,4vw,34px)",col:"rgba(255,255,255,0.88)",ls:2},
          {t:"Your attention. Your secrets.",d:1.1,fam:MN,sz:"clamp(13px,2vw,18px)",col:"rgba(255,255,255,0.38)",ls:2},
          {t:"Your most private thoughts.",d:2.0,fam:MN,sz:"clamp(13px,2vw,18px)",col:"rgba(255,255,255,0.38)",ls:2},
          {t:"All stored. All analyzed. All sold.",d:3.2,fam:MN,sz:"clamp(11px,1.6vw,15px)",col:"rgba(255,70,70,0.5)",ls:3},
        ].map((l,i)=>(
          <div key={i} style={{fontFamily:l.fam,fontSize:l.sz,color:l.col,letterSpacing:l.ls,marginBottom:30,animation:`fadeInUp 0.7s ${l.d}s ease both`}}>{l.t}</div>
        ))}
      </div>
    </div>
  );
}

// Scene 7: Final Twist
function Scene7(){
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center",maxWidth:620}}>
        {[
          {t:"This is not a simulation.",d:0.1,fam:MN,sz:"clamp(15px,2.8vw,22px)",col:"rgba(255,255,255,0.7)",ls:2},
          {t:"This is your reality.",d:1.7,fam:MN,sz:"clamp(15px,2.8vw,22px)",col:"rgba(255,255,255,0.7)",ls:2},
          {t:"Your phone knows everything.",d:3.5,fam:OR,sz:"clamp(17px,3.5vw,30px)",col:"#00ffff",ls:3,fw:700,glow:true},
        ].map((l,i)=>(
          <div key={i} style={{fontFamily:l.fam,fontSize:l.sz,color:l.col,letterSpacing:l.ls,marginBottom:36,fontWeight:l.fw||400,textShadow:l.glow?"0 0 30px #00ffff,0 0 70px rgba(0,255,255,0.3)":"none",animation:`fadeInUp 0.8s ${l.d}s ease both`}}>{l.t}</div>
        ))}
      </div>
    </div>
  );
}

// Scene 8: End
function Scene8({onRestart,userPhoto}){
  return(
    <div style={{...CENTER,padding:"20px"}}>
      <div style={{textAlign:"center"}}>
        {userPhoto&&(
          <div style={{marginBottom:28,animation:"fadeInUp 0.6s ease both"}}>
            <div style={{width:56,height:56,borderRadius:"50%",overflow:"hidden",margin:"0 auto",border:"1px solid rgba(255,0,0,0.4)",boxShadow:"0 0 20px rgba(255,0,0,0.2)"}}>
              <img src={userPhoto} alt="you" style={{width:"100%",height:"100%",objectFit:"cover",filter:"grayscale(1) brightness(0.6)"}}/>
            </div>
            <div style={{fontFamily:MN,fontSize:9,color:"rgba(255,80,80,0.5)",letterSpacing:3,marginTop:8}}>PROFILE STORED</div>
          </div>
        )}
        <div style={{fontFamily:MN,fontSize:"clamp(13px,2.5vw,21px)",color:"rgba(255,255,255,0.45)",letterSpacing:5,marginBottom:52,animation:"fadeInUp 0.8s ease both"}}>Disconnect… or continue?</div>
        <button onClick={onRestart}
          onMouseEnter={e=>{e.currentTarget.style.transform="scale(1.05)";e.currentTarget.style.boxShadow="0 0 70px rgba(0,255,255,0.45)"}}
          onMouseLeave={e=>{e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="0 0 35px rgba(0,255,255,0.22)"}}
          style={{fontFamily:OR,fontSize:13,fontWeight:700,letterSpacing:3,color:"#000",background:"linear-gradient(135deg,#00ffff 0%,#8b5cf6 100%)",border:"none",padding:"16px 46px",cursor:"pointer",borderRadius:4,boxShadow:"0 0 35px rgba(0,255,255,0.22)",transition:"transform 0.2s,box-shadow 0.2s",animation:"fadeInUp 0.8s 0.5s ease both"}}>
          ↺ RESTART EXPERIENCE
        </button>
        <div style={{fontFamily:MN,fontSize:9,color:"rgba(255,255,255,0.1)",letterSpacing:3,marginTop:30,animation:"fadeIn 2s 1.2s both"}}>DATA COLLECTION CONTINUES IN THE BACKGROUND</div>
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN EXPERIENCE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function Experience({user,onLogout}){
  const [scene,setScene]=useState(0);
  const [muted,setMuted]=useState(false);
  const [mouse,setMouse]=useState({x:-999,y:-999});
  const [counter,setCounter]=useState(0);
  const [shake,setShake]=useState(false);
  const [flash,setFlash]=useState(false);
  const [scanText,setScanText]=useState("");
  const [granted,setGranted]=useState(false);
  const [glitch,setGlitch]=useState(false);
  const [locked,setLocked]=useState(false);
  const accum=useRef(0);
  const audioOn=useRef(false);

  useEffect(()=>{const el=document.createElement("style");el.textContent=STYLES;document.head.appendChild(el);return()=>document.head.removeChild(el)},[]);
  useEffect(()=>{const h=(e)=>setMouse({x:e.clientX,y:e.clientY});addEventListener("mousemove",h);return()=>removeEventListener("mousemove",h)},[]);

  const bootAudio=useCallback(()=>{if(!audioOn.current){S.boot();audioOn.current=true}},[]);
  useEffect(()=>{
    window.addEventListener("click",bootAudio,{once:true});
    window.addEventListener("touchstart",bootAudio,{once:true});
    window.addEventListener("wheel",bootAudio,{once:true});
  },[bootAudio]);

  const next=useCallback(()=>{S.noise(0.05,0.2);setScene(s=>Math.min(s+1,8))},[]);

  useEffect(()=>{
    const onWheel=(e)=>{if(locked){e.preventDefault();return}if(scene<=0)return;accum.current+=Math.abs(e.deltaY);if(accum.current>75){accum.current=0;next()}};
    let ty=0;
    const onTS=(e)=>{ty=e.touches[0].clientY};
    const onTE=(e)=>{if(!locked&&scene>0&&ty-e.changedTouches[0].clientY>40)next()};
    addEventListener("wheel",onWheel,{passive:false});
    addEventListener("touchstart",onTS);
    addEventListener("touchend",onTE);
    return()=>{removeEventListener("wheel",onWheel);removeEventListener("touchstart",onTS);removeEventListener("touchend",onTE)};
  },[scene,locked,next]);

  useEffect(()=>{
    if(scene!==0)return;
    setScanText("");setGranted(false);setGlitch(false);
    const TXT="Scanning your device…"; let i=0;
    const iv=setInterval(()=>{i++;setScanText(TXT.slice(0,i));if(audioOn.current&&i%4===0)S.tick();if(i>=TXT.length){clearInterval(iv);setTimeout(()=>{setGlitch(true);S.noise(0.1,0.5);setTimeout(()=>{setGlitch(false);setGranted(true);S.noise(0.06,0.3)},360);setTimeout(()=>next(),2700)},950)}},72);
    return()=>clearInterval(iv);
  },[scene]);

  useEffect(()=>{setShake(scene===3);if(scene===3)S.noise(0.14,0.28)},[scene]);
  useEffect(()=>{if(scene!==4)return;setLocked(true);setFlash(true);S.noise(0.2,0.65);setTimeout(()=>setFlash(false),380);setTimeout(()=>setLocked(false),3200)},[scene]);
  useEffect(()=>{
    if(scene!==5)return;setCounter(0);let c=0;const STEPS=30,TARGET=21,DUR=2800;
    const iv=setInterval(()=>{c+=TARGET/STEPS;if(c>=TARGET){setCounter(21);clearInterval(iv);setFlash(true);S.noise(0.28,0.7);setTimeout(()=>setFlash(false),550)}else{setCounter(Math.floor(c));S.tick()}},DUR/STEPS);
    return()=>clearInterval(iv);
  },[scene]);
  useEffect(()=>S.setMuted(muted),[muted]);

  const restart=useCallback(()=>{setScene(0);setScanText("");setGranted(false);setGlitch(false);setCounter(0);setShake(false);setFlash(false);setLocked(false)},[]);
  const progress=(scene/8)*100;

  return(
    <div onClick={bootAudio} style={{position:"fixed",inset:0,background:"#000",overflow:"hidden",userSelect:"none",cursor:"none",animation:shake?"shake 0.1s infinite":"none"}}>
      <div style={{position:"fixed",inset:0,backgroundImage:"linear-gradient(rgba(0,255,255,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(0,255,255,0.02) 1px,transparent 1px)",backgroundSize:"55px 55px"}}/>
      <Particles/>
      <div style={{position:"fixed",left:0,width:"100%",height:2,background:"linear-gradient(transparent,rgba(0,255,255,0.07),transparent)",animation:"scanline-move 2.6s linear infinite",pointerEvents:"none",zIndex:50}}/>
      <div style={{position:"fixed",inset:0,background:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.08) 2px,rgba(0,0,0,0.08) 4px)",pointerEvents:"none",zIndex:49,animation:"flicker 6s infinite"}}/>
      <div style={{position:"fixed",inset:0,background:"radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,0.7) 100%)",pointerEvents:"none",zIndex:3}}/>
      {flash&&<div style={{position:"fixed",inset:0,background:"rgba(255,0,0,0.18)",pointerEvents:"none",zIndex:200}}/>}
      <div style={{position:"fixed",width:280,height:280,borderRadius:"50%",background:"radial-gradient(circle,rgba(0,100,255,0.07) 0%,transparent 70%)",left:mouse.x,top:mouse.y,transform:"translate(-50%,-50%)",pointerEvents:"none",zIndex:5}}/>
      <div style={{position:"fixed",width:7,height:7,borderRadius:"50%",background:"#00ffff",left:mouse.x,top:mouse.y,transform:"translate(-50%,-50%)",pointerEvents:"none",zIndex:999,boxShadow:"0 0 10px #00ffff"}}/>
      <div style={{position:"fixed",width:22,height:22,borderRadius:"50%",border:"1px solid rgba(0,255,255,0.4)",left:mouse.x,top:mouse.y,transform:"translate(-50%,-50%)",pointerEvents:"none",zIndex:999,transition:"left 0.07s,top 0.07s"}}/>

      {/* Top controls */}
      <div style={{position:"fixed",top:14,right:14,zIndex:1000,display:"flex",gap:10}}>
        <button onClick={(e)=>{e.stopPropagation();bootAudio();setMuted(m=>!m)}} style={{background:"rgba(0,0,0,0.88)",border:"1px solid rgba(0,255,255,0.2)",color:"#00ffff",padding:"7px 14px",cursor:"pointer",fontFamily:MN,fontSize:10,borderRadius:4,backdropFilter:"blur(12px)",letterSpacing:2}}>
          {muted?"◼ MUTED":"◆ AUDIO"}
        </button>
        <button onClick={(e)=>{e.stopPropagation();onLogout()}} style={{background:"rgba(0,0,0,0.88)",border:"1px solid rgba(255,50,50,0.3)",color:"rgba(255,80,80,0.7)",padding:"7px 14px",cursor:"pointer",fontFamily:MN,fontSize:10,borderRadius:4,backdropFilter:"blur(12px)",letterSpacing:2}}>
          ✕ EXIT
        </button>
      </div>

      {scene>0&&scene<8&&<div style={{position:"fixed",bottom:0,left:0,height:1,width:`${progress}%`,background:"linear-gradient(90deg,#00ffff,#8b5cf6)",zIndex:1000,transition:"width 0.6s ease",boxShadow:"0 0 8px #00ffff"}}/>}
      {scene>=1&&scene<=3&&<div style={{position:"fixed",bottom:20,left:"50%",transform:"translateX(-50%)",fontFamily:MN,color:"rgba(0,255,255,0.2)",fontSize:9,letterSpacing:4,zIndex:100,animation:"fadeIn 4s 2s both"}}>↓ SCROLL TO CONTINUE</div>}

      {scene===0&&<Scene0 text={scanText} granted={granted} glitch={glitch}/>}
      {scene===1&&<Scene1/>}
      {scene===2&&<Scene2 userPhoto={user?.photo}/>}
      {scene===3&&<Scene3/>}
      {scene===4&&<Scene4/>}
      {scene===5&&<Scene5 counter={counter}/>}
      {scene===6&&<Scene6/>}
      {scene===7&&<Scene7/>}
      {scene===8&&<Scene8 onRestart={restart} userPhoto={user?.photo}/>}
    </div>
  );
}
