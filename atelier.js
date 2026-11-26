"use strict";

const ATELIER = {
  themes: {
    classic: { name: "经典红绿", primary: "#368361", accent: "#bf3544", gold: "#e8b95f", ivory: "#ffe9c5", roughness: .25, sky: 1 },
    champagne: { name: "香槟黑金", primary: "#ab8d62", accent: "#e3d2b0", gold: "#e5c785", ivory: "#fff2d9", roughness: .36, sky: .55 },
    dream: { name: "金色梦境", primary: "#bca56a", accent: "#ffdb88", gold: "#edc37f", ivory: "#fff0c9", roughness: .27, sky: 1 }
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
  intro: { seconds: 4.75, gather: [.06,.32], dissolve: [.60,.9], reveal: [.78,.98], ring: [.85,1], textWidth: 15.8 },
  ornaments: { counts: [136, 68, 48], radius: [.059,.073,.062], variation: [.15,.11,.12] },
  music: {
    tracks: [
      { name: "壁炉旁的平安夜 · 钢琴", file: "assets/music/hearth.wav" },
      { name: "初雪钟声 · 音乐盒", file: "assets/music/first-snow.wav" }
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
  if (theme === "dream") Object.assign(visual, { brightness: 1, bloom: .47, snow: 1 });
  return visual;
}
function loadVisual() {
  const saved = readPreference("visual");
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
  const audio = new Audio();
  audio.preload = "none";
  let context, gain, active = false, revision = 0;
  for (const [i,track] of config.tracks.entries()) $("track").add(new Option(track.name,i));
  function display() {
    $("playMusic").textContent = prefs.enabled && active ? "暂停" : "播放";
    $("muteMusic").textContent = prefs.muted ? "取消静音" : "静音";
    $("muteMusic").setAttribute("aria-pressed", String(prefs.muted));
    $("musicButton").classList.toggle("playing", active && prefs.enabled && !prefs.muted);
    $("volume").value = prefs.volume;
    $("volumeValue").value = Math.round(prefs.volume*100)+"%";
    $("loopMusic").checked = audio.loop = prefs.loop;
    $("track").value = prefs.track;
  }
  function ramp(level) {
    if (!gain) return;
    const t = context.currentTime, p = gain.gain;
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else { const v=p.value; p.cancelScheduledValues(t); p.setValueAtTime(v,t); }
    p.linearRampToValueAtTime(level,t+config.fade);
  }
  async function update() {
    const id = ++revision;

    display();
    if (!active) return;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        gain = context.createGain(); gain.gain.value = 0;
        context.createMediaElementSource(audio).connect(gain); gain.connect(context.destination);
      }
      const ready = prefs.enabled ? context.resume() : Promise.resolve();
      const url = new URL(config.tracks[prefs.track].file, document.baseURI).href;
      if (!audio.paused && (url !== audio.src || !prefs.enabled)) {
        ramp(0);
        await new Promise(resolve => setTimeout(resolve,config.fade*1000));
        if (id !== revision) return;
        audio.pause();
      }
      if (id !== revision || !prefs.enabled) return;
      if (audio.src !== url) audio.src = url;
      await Promise.all([ready,audio.play()]);
      if (id === revision) ramp(prefs.muted ? 0 : prefs.volume);
    } catch {
      if (id !== revision) return;
      active = false; audio.pause(); display(); notify("音乐暂未播放，可在音乐面板中重试。");
    }
  }
  function persist() { savePreference("music",prefs); update(); }
  function unlock(e) {
    if (!e.isTrusted || navigator.userActivation?.isActive === false || (e.type === "keydown" && (e.repeat || e.ctrlKey || e.metaKey || e.altKey))) return;
    document.removeEventListener("click",unlock,true);
    document.removeEventListener("keydown",unlock,true);
    active = true; update();
  }
  document.addEventListener("click",unlock,true);
  document.addEventListener("keydown",unlock,true);
  $("playMusic").onclick = () => { prefs.enabled = !(prefs.enabled && active); active = true; persist(); };
  $("muteMusic").onclick = () => { prefs.muted = !prefs.muted; persist(); };
  $("loopMusic").onchange = e => { prefs.loop = e.target.checked; persist(); };
  $("volume").oninput = e => { prefs.volume = e.target.valueAsNumber; persist(); };
  $("track").onchange = e => { prefs.track = +e.target.value; persist(); };
  audio.onended = () => { prefs.enabled=false; persist(); };
  display();
}


function sampleGreeting(count) {
  const canvas = document.createElement("canvas");
  canvas.width = 1700; canvas.height = 460;
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  const words = "Merry Christmas";
  ctx.font = '180px "Edwardian Script ITC","Snell Roundhand","Segoe Script","Brush Script MT",cursive';
  const ink = ctx.measureText(words);
  const width = ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight;
  const height = ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent;
  const scale = Math.min(1,(canvas.width-120)/width,(canvas.height-100)/height);
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.scale(scale,scale);
  ctx.fillStyle = "white";
  ctx.fillText(words,ink.actualBoundingBoxLeft-width/2,(ink.actualBoundingBoxAscent-ink.actualBoundingBoxDescent)/2);

  // A tapered pen flourish follows the last word, leaving room for the y descender.
  const baseline = height*.42;
  ctx.beginPath();
  ctx.moveTo(-width*.035,baseline+18);
  ctx.bezierCurveTo(width*.11,baseline-10,width*.31,baseline+29,width*.48,baseline-4);
  ctx.bezierCurveTo(width*.33,baseline+35,width*.12,baseline-4,-width*.035,baseline+18);
  ctx.fill();
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data, samples = [];
  for(let y=0;y<canvas.height;y+=2) {
    for(let x=0;x<canvas.width;x+=2) {
      if(pixels[(y*canvas.width+x)*4+3]>64) samples.push([x,y]);
    }
  }
  const points = new Float32Array(count*2), span=width*scale;
  for(let i=0;i<count;i++){
    // Cover the fine strokes evenly, including on lower particle budgets.
    const [x,y] = samples[Math.floor(((i*.61803398875)%1)*samples.length)];
    points[i*2]=(x+Math.random()-canvas.width/2)/span;
    points[i*2+1]=(canvas.height/2-y-Math.random())/span;
  }
  return points;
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
  let lastMorph=-1,lastScale=-1;
  return {
    update(morph,reveal,particleSize,uniforms,roughness,ease){
      const scale=reveal*particleSize;
      for(const {mesh,items,color,shape} of batches){
        mesh.visible=scale>.002;
        if(!mesh.visible) continue;
        mesh.material.color.copy(uniforms[color].value);
        const target=roughness+shape*.065;
        mesh.material.roughness+=(target-mesh.material.roughness)*ease;
        if(Math.abs(lastScale-scale)<.0001 && morph===lastMorph) continue;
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
