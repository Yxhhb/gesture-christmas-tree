"use strict";

const ATELIER = {
  themes: {
    classic: { name: "经典红绿", primary: "#368361", accent: "#bf3544", gold: "#e8b95f", ivory: "#ffe9c5", roughness: .25, sky: 1 },
    champagne: { name: "香槟黑金", primary: "#ab8d62", accent: "#e3d2b0", gold: "#e5c785", ivory: "#fff2d9", roughness: .36, sky: .55 },
    frost: { name: "冬夜冰蓝", primary: "#416aa4", accent: "#82bccf", gold: "#b5cbea", ivory: "#edf5ff",
      roughness: .31, sky: .72, baubles: ["#42669b","#92b4c3","#bdcde1"], ground: "#869cba", snowflakes: true }
  },
  // Labels, safe range, step, and initial value. Multipliers are relative to the original scene.
  sliders: {
    hue: ["整体色相", -45, 45, 1, 0, "°"],
    size: ["粒子大小", .65, 1.45, .01, 1, "×"],
    brightness: ["粒子亮度", .5, 1.4, .01, .92, "×"],
    twinkle: ["闪烁强度", 0, 1, .01, .40, ""],
    speed: ["闪烁速度", .25, 2, .05, 1, "×"],
    bloom: ["泛光强度", 0, .8, .01, .32, ""],
    snow: ["飘雪密度", 0, 1, .01, .65, ""],
    spin: ["自动旋转", 0, 2, .05, 1, "×"]
  },
  ornaments: { counts: [136, 68, 48], radius: [.059,.073,.062], variation: [.15,.11,.12] },
  music: {
    // Each bar contains a chord and [MIDI note, beats] pairs. Timing is in eighths for 6/8.
    tracks: [
      { name: "平安夜 · Silent Night", beats: 6, beatSeconds: .34, bars: [
        ["C",[[67,1.5],[69,.5],[67,1],[64,3]]], ["C",[[67,1.5],[69,.5],[67,1],[64,3]]],
        ["G",[[74,2],[74,1],[71,3]]], ["C",[[72,2],[72,1],[67,3]]],
        ["F",[[69,2],[69,1],[72,1.5],[71,.5],[69,1]]], ["C",[[67,1.5],[69,.5],[67,1],[64,3]]],
        ["F",[[69,2],[69,1],[72,1.5],[71,.5],[69,1]]], ["C",[[67,1.5],[69,.5],[67,1],[64,3]]],
        ["G",[[74,2],[74,1],[77,1.5],[74,.5],[71,1]]], ["C",[[72,3],[76,3]]],
        ["C",[[72,1],[67,1],[64,1],[67,1.5],[65,.5],[62,1]]], ["C",[[60,6]]]
      ] },
      { name: "铃儿响叮当 · Jingle Bells", beats: 4, beatSeconds: .53, bars: [
        ["C",[[64,1],[64,1],[64,2]]], ["C",[[64,1],[64,1],[64,2]]],
        ["C",[[64,1],[67,1],[60,1.5],[62,.5]]], ["C",[[64,4]]],
        ["F",[[65,1],[65,1],[65,1.5],[65,.5]]], ["C",[[65,1],[64,1],[64,1],[64,1]]],
        ["G",[[64,1],[62,1],[62,1],[64,1]]], ["G",[[62,2],[67,2]]],
        ["C",[[64,1],[64,1],[64,2]]], ["C",[[64,1],[64,1],[64,2]]],
        ["C",[[64,1],[67,1],[60,1.5],[62,.5]]], ["C",[[64,4]]],
        ["F",[[65,1],[65,1],[65,1.5],[65,.5]]], ["C",[[65,1],[64,1],[64,1],[64,1]]],
        ["G",[[67,1],[67,1],[65,1],[62,1]]], ["C",[[60,4]]]
      ] }
    ],
    defaults: { track: 0, volume: .35, enabled: true, muted: false, loop: true },
    fade: .42
  }
};

function readPreference(name) {
  try { return JSON.parse(localStorage.getItem("noel." + name)) || {}; }
  catch { return {}; }
}
function savePreference(name, value) {
  try { localStorage.setItem("noel." + name, JSON.stringify(value)); } catch {}
}
function visualDefaults(theme) {
  const { primary, accent } = ATELIER.themes[theme];
  const visual = { theme, primary, accent };
  for (const [key, spec] of Object.entries(ATELIER.sliders)) visual[key] = spec[4];
  if (theme === "frost") Object.assign(visual, { brightness: .88, bloom: .24, snow: .78 });
  return visual;
}
function loadVisual() {
  const saved = readPreference("visual");
  if(saved.theme==="dream"){
    saved.theme="frost";
    // Migrate preset defaults while keeping explicit color and slider adjustments.
    const oldDefaults={primary:"#bca56a",accent:"#ffdb88",brightness:1,bloom:.47,snow:1};
    for(const [key,value] of Object.entries(oldDefaults))if(saved[key]===value)delete saved[key];
  }
  const settings = visualDefaults(Object.hasOwn(ATELIER.themes, saved.theme) ? saved.theme : "classic");
  for (const key of ["primary","accent"]) {
    if (/^#[0-9a-f]{6}$/i.test(saved[key])) settings[key] = saved[key];
  }
  for (const [key, [,min,max]] of Object.entries(ATELIER.sliders)) {
    if (Number.isFinite(saved[key])) settings[key] = Math.max(min, Math.min(max, saved[key]));
  }
  return settings;
}

function setupControls(settings, changed) {
  const $ = id => document.getElementById(id);
  const panelButtons = [$("visualButton"), $("musicButton")];
  function openPanel(active) {
    for (const button of panelButtons) {
      const open = button === active;
      button.setAttribute("aria-expanded", String(open));
      const panel = $(button.getAttribute("aria-controls"));
      panel.inert = !open;
      panel.classList.toggle("open",open);
    }
  }
  for (const button of panelButtons) {
    button.onclick = () => openPanel(button.getAttribute("aria-expanded") === "true" ? null : button);
  }
  document.addEventListener("pointerdown", e => {
    if (!e.target.closest(".panel, #musicButton, #visualButton")) openPanel(null);
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const button = panelButtons.find(b => b.getAttribute("aria-expanded") === "true");
    if (button) { openPanel(null); button.focus(); }
  });
  for (const [key,theme] of Object.entries(ATELIER.themes)) $("theme").add(new Option(theme.name,key));
  for (const [key,[label,min,max,step]] of Object.entries(ATELIER.sliders)) {
    const row = document.createElement("label");
    row.className = "range-row";
    row.innerHTML = `<span>${label}</span><output for="${key}"></output><input type="range" id="${key}" min="${min}" max="${max}" step="${step}">`;
    $("ranges").append(row);
  }
  function sync() {
    for (const [key,value] of Object.entries(settings)) {
      $(key).value = value;
      if (ATELIER.sliders[key]) {
        const unit = ATELIER.sliders[key][5];
        $(key).previousElementSibling.value = unit === "°" ? value+"°" : unit ? value.toFixed(2)+"×" : Math.round(value*100)+"%";
      }
    }
    const theme = ATELIER.themes[settings.theme];
    $("swatches").style.background = `linear-gradient(90deg,${theme.gold} 25%,${settings.accent} 25% 50%,${settings.primary} 50% 75%,${theme.ivory} 75%)`;
  }
  function apply() { sync(); changed(); savePreference("visual", settings); }
  $("theme").onchange = e => { Object.assign(settings, visualDefaults(e.target.value)); apply(); };
  for (const key of ["primary","accent",...Object.keys(ATELIER.sliders)]) {
    $(key).oninput = e => { settings[key] = e.target.type === "range" ? e.target.valueAsNumber : e.target.value; apply(); };
  }
  $("resetVisual").onclick = () => { Object.assign(settings, visualDefaults("classic")); apply(); };
  sync();
}

function setupMusic(notify) {
  const $ = id => document.getElementById(id);
  const config = ATELIER.music, prefs = {...config.defaults}, stored = readPreference("music");
  for (const key of ["enabled","muted","loop"]) {
    if (typeof stored[key] === "boolean") prefs[key] = stored[key];
  }
  if (Number.isFinite(stored.volume)) prefs.volume = Math.min(1,Math.max(0,stored.volume));
  if (Number.isInteger(stored.track) && config.tracks[stored.track]) prefs.track = stored.track;
  let context, master, impulse, bell, session=null, offset=0, revision=0, activated=false;
  const chords={C:[48,55,64], F:[53,60,65], G:[50,55,59]};
  for(const [i,track] of config.tracks.entries()) $("track").add(new Option(track.name,i));

  function display(){
    const playing=activated && prefs.enabled;
    $("playMusic").textContent=playing ? "暂停" : "播放";
    $("muteMusic").textContent=prefs.muted ? "取消静音" : "静音";
    $("muteMusic").setAttribute("aria-pressed",String(prefs.muted));
    $("musicButton").classList.toggle("playing",playing && !prefs.muted);
    $("volume").value=prefs.volume;
    $("volumeValue").value=Math.round(prefs.volume*100)+"%";
    $("loopMusic").checked=prefs.loop; $("track").value=prefs.track;
  }
  function persist(){savePreference("music",prefs);display();}
  function ramp(node,value,seconds){
    const p=node.gain,t=context.currentTime;
    if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(t);
    else {const held=p.value;p.cancelScheduledValues(t);p.setValueAtTime(held,t);}
    p.linearRampToValueAtTime(value,t+seconds);
  }
  function prepare(){
    if(context)return;
    context=new (window.AudioContext||window.webkitAudioContext)();
    master=context.createGain(); master.gain.value=prefs.muted?0:prefs.volume;
    master.connect(context.destination);
    // Synthesize one plucked C5 tine. Every note transposes it in the audio graph at play time.
    const rate=context.sampleRate, tau=2*Math.PI;
    bell=context.createBuffer(1,Math.ceil(rate*3),rate);
    const samples=bell.getChannelData(0);
    for(let i=0;i<samples.length;i++){
      const t=i/rate,phase=tau*523.251*t,attack=1-Math.exp(-t*145);
      samples[i]=attack*(.70*Math.sin(phase)*Math.exp(-2.4*t)
        +.17*Math.sin(2*phase)*Math.exp(-4*t)+.09*Math.sin(3.99*phase)*Math.exp(-6*t)
        +.035*Math.sin(7.03*phase)*Math.exp(-12*t))*Math.min(1,(3-t)*20);
    }
    impulse=context.createBuffer(2,Math.ceil(rate*.85),rate);
    for(let ch=0;ch<2;ch++){
      const channel=impulse.getChannelData(ch);
      for(let i=0;i<channel.length;i++)channel[i]=(Math.random()*2-1)*(1-i/channel.length)**4;
    }
  }
  function retire(){
    const old=session;
    if(!old)return;
    session=null;
    const end=context.currentTime+config.fade;
    offset=Math.min(old.duration,Math.max(0,context.currentTime-old.origin));
    ramp(old.gate,0,config.fade);
    for(const voice of old.voices)voice.stop(end);
    old.marker.stop(end);
  }
  function schedule(){
    const track=config.tracks[prefs.track], beat=track.beatSeconds;
    const duration=track.bars.length*track.beats*beat+1.4;
    if(offset>=duration)offset=0;
    const start=context.currentTime+.025, origin=start-offset;
    const bus=context.createGain(),gate=context.createGain(),room=context.createConvolver(),wet=context.createGain();
    room.buffer=impulse;wet.gain.value=.18;
    bus.connect(gate);bus.connect(room);room.connect(wet);wet.connect(gate);gate.connect(master);
    gate.gain.value=0;ramp(gate,1,config.fade);
    const marker=context.createConstantSource();
    marker.offset.value=0; marker.connect(bus);
    const part={origin,duration,gate,marker,voices:new Set()};session=part;

    function strike(pitch,onset,beats,strength){
      const ratio=2**((pitch-72)/12), time=onset*beat;
      const life=Math.min(bell.duration/ratio,beats*beat+1.05);
      const age=Math.max(0,offset-time);
      if(age>=life)return;
      const when=origin+Math.max(time,offset), end=origin+time+life;
      const voice=context.createBufferSource(), volume=context.createGain();
      voice.buffer=bell;voice.playbackRate.value=ratio;
      const release=Math.min(.23,life),remaining=life-age;
      volume.gain.setValueAtTime(strength*Math.min(1,remaining/release),when);
      volume.gain.setValueAtTime(strength*Math.min(1,remaining/release),Math.max(when,end-release));
      volume.gain.linearRampToValueAtTime(0,end);
      voice.connect(volume);volume.connect(bus);part.voices.add(voice);
      voice.onended=()=>{part.voices.delete(voice);voice.disconnect();volume.disconnect();};
      voice.start(when,age*ratio);voice.stop(end);
    }
    track.bars.forEach(([name,melody],bar)=>{
      const downbeat=bar*track.beats, chord=chords[name];
      let cursor=downbeat;
      for(const [note,length] of melody){strike(note+12,cursor,length,.35);cursor+=length;}
      strike(chord[0],downbeat,2,.15);
      strike(chord[1],downbeat+1,1,.11);
      strike(chord[2],downbeat+track.beats/2,1.5,.12);
    });
    marker.onended=()=>{
      marker.disconnect();bus.disconnect();room.disconnect();wet.disconnect();gate.disconnect();
      if(session!==part)return;
      session=null;offset=0;
      if(prefs.enabled && prefs.loop)schedule();
      else {prefs.enabled=false;persist();}
    };
    marker.start(start);marker.stop(origin+duration);
  }
  async function play(){
    const token=++revision;
    try{
      prepare();
      await context.resume();
      if(token===revision && prefs.enabled && !session)schedule();
    }catch{
      if(token!==revision)return;
      retire();activated=false;display();notify("音乐暂未播放，可在音乐面板中重试。");
    }
  }
  function unlock(e){
    if(!e.isTrusted || navigator.userActivation?.isActive===false || activated)return;
    if(e.type==="keydown" && (e.repeat||e.ctrlKey||e.metaKey||e.altKey))return;
    if(e.target.closest?.("#playMusic"))return;
    activated=true;display();if(prefs.enabled)play();
  }
  document.addEventListener("click",unlock,true);document.addEventListener("keydown",unlock,true);
  $("playMusic").onclick=()=>{
    prefs.enabled=!(prefs.enabled && activated);activated=true;
    if(prefs.enabled)play();else {revision++;retire();}
    persist();
  };
  $("track").onchange=e=>{
    revision++;retire();offset=0;prefs.track=+e.target.value;
    if(activated && prefs.enabled)play();
    persist();
  };
  $("muteMusic").onclick=()=>{prefs.muted=!prefs.muted;if(master)ramp(master,prefs.muted?0:prefs.volume,.08);persist();};
  $("volume").oninput=e=>{prefs.volume=e.target.valueAsNumber;if(master)ramp(master,prefs.muted?0:prefs.volume,.08);persist();};
  $("loopMusic").onchange=e=>{prefs.loop=e.target.checked;persist();};
  display();
}


function snowflakeGeometry(T) {
  const vertices=[];
  // Six tapered arms with paired barbs, all cut from one flat silver silhouette.
  function stroke(x,y,angle,length,base,tip){
    const dx=Math.cos(angle),dy=Math.sin(angle),endX=x+length*dx,endY=y+length*dy;
    const a=[x-base*dy,y+base*dx,0], b=[x+base*dy,y-base*dx,0];
    const c=[endX+tip*dy,endY-tip*dx,0], d=[endX-tip*dy,endY+tip*dx,0];
    vertices.push(...a,...b,...c,...a,...c,...d);
  }
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+Math.PI/2;
    stroke(0,0,angle,1,.075,.025);
    for(const offset of [.38,.65]){
      for(const side of [-1,1]){
        stroke(offset*Math.cos(angle),offset*Math.sin(angle),angle+side*.90,
          offset<.5 ? .34 : .24,.061,.023);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  return geometry;
}

function makeDecorations(T, world, envelope, bottom, height, cloudPoint, random) {
  // Local studio reflections give metal a broad softbox and a thin edge highlight.
  const studio = document.createElement("canvas");
  studio.width=256; studio.height=128;
  const ctx=studio.getContext("2d"), sky=ctx.createLinearGradient(0,0,0,128);
  sky.addColorStop(0,"#8d826b"); sky.addColorStop(.52,"#333a33"); sky.addColorStop(1,"#191d1c");
  ctx.fillStyle=sky; ctx.fillRect(0,0,256,128);
  ctx.fillStyle="#fff1da"; ctx.fillRect(26,23,44,36);
  ctx.fillStyle="#b9c8c2"; ctx.fillRect(162,30,12,48);
  const map=new T.CanvasTexture(studio);
  map.colorSpace=T.SRGBColorSpace; map.mapping=T.EquirectangularReflectionMapping;
  const geos=[new T.SphereGeometry(1,16,12),new T.BoxGeometry(1.55,1.55,1.55),new T.OctahedronGeometry(1)];
  const colors=["accent","gold","primary","ivory"];
  const object=new T.Object3D(), batches=[];
  const config=ATELIER.ornaments;
  for(const [shape,geo] of geos.entries()){
    const groups=colors.map(()=>[]);
    for(let i=0;i<config.counts[shape];i++){
      const u=.016+.96*(1-Math.sqrt(1-(i+random())/config.counts[shape]));
      const angle=i*2.39996+shape*1.71+random()*.42;
      const r=envelope(u)*(.77+.24*random());
      const pigment=random(), slot=pigment<.39?0:pigment<.72?1:pigment<.94?2:3;
      groups[slot].push({
        origin:new T.Vector3(Math.cos(angle)*r,bottom+height*u-.32,Math.sin(angle)*r),
        away:new T.Vector3(...cloudPoint()),
        tilt:new T.Euler(.2+random()*.6,random()*4,(random()-.5)*1.2),
        size:(config.radius[shape]+config.variation[shape]*random())*(1-.38*u)
      });
    }
    for(const [slot,items] of groups.entries()){
      if(!items.length)continue;
      const material=new T.MeshStandardMaterial({envMap:map,envMapIntensity:.76,metalness:[.67,.35,.55][shape],roughness:.29});
      const mesh=new T.InstancedMesh(geo,material,items.length);
      mesh.frustumCulled=false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      world.add(mesh); batches.push({mesh,items,color:colors[slot],shape});
    }
  }
  const flakes=[];
  for(let i=0;i<16;i++){
    const level=.095+.75*(i+.5)/16, angle=1.44+i*2.39996;
    const r=envelope(level)+.17;
    const origin=new T.Vector3(r*Math.cos(angle),bottom+height*level-.32,r*Math.sin(angle));
    flakes.push({origin,away:new T.Vector3(6.5*Math.cos(angle+.35),origin.y*1.15,5.8*Math.sin(angle+.35)),
      tilt:new T.Euler(.11*Math.sin(i),Math.PI/2-angle,.23*Math.cos(i*1.7),"YXZ"),
      size:(.26+.045*Math.sin(i*2.2))*(1-.27*level)});
  }
  const silver=new T.MeshStandardMaterial({envMap:map,envMapIntensity:.5,metalness:.24,roughness:.43,
    side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,forceSinglePass:true});
  const crystals=new T.InstancedMesh(snowflakeGeometry(T),silver,flakes.length);
  crystals.name="Frost snowflakes"; crystals.visible=false; crystals.frustumCulled=false;
  crystals.instanceMatrix.setUsage(T.DynamicDrawUsage); world.add(crystals);
  batches.push({mesh:crystals,items:flakes,color:"ivory",shape:2});
  let lastMorph=-1,lastScale=-1;
  return {
    update(morph,scale,uniforms,roughness,ease,snowflakes){
      const targetOpacity=snowflakes ? .87 : 0;
      silver.opacity+=(targetOpacity-silver.opacity)*ease;
      const wasVisible=crystals.visible;
      crystals.visible=silver.opacity>.008;
      for(const {mesh,items,color,shape} of batches){
        if(!mesh.visible)continue;
        mesh.material.color.copy(uniforms[color].value);
        const target=roughness+shape*.065;
        mesh.material.roughness+=(target-mesh.material.roughness)*ease;
        if(Math.abs(lastScale-scale)<.0001 && morph===lastMorph && (mesh!==crystals || wasVisible)) continue;
        for(const [i,item] of items.entries()){
          object.position.lerpVectors(item.origin,item.away,morph);
          object.rotation.copy(item.tilt);
          object.scale.setScalar(item.size*scale);
          object.updateMatrix(); mesh.setMatrixAt(i,object.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
      lastMorph=morph; lastScale=scale;
    }
  };
}
