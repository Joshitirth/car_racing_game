(() => {
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const startButton = document.querySelector('#start-button');
  const bestValue = document.querySelector('#best-score');
  const hudBest = document.querySelector('#hud-best');
  const distanceValue = document.querySelector('#distance');
  const speedValue = document.querySelector('#speed');
  const laneCenters = [0.125, 0.375, 0.625, 0.875];
  const colors = ['#ffab4a', '#bc83ff', '#44d2bd', '#ff6487'];
  const input = { left: false, right: false };
  let width = 560, height = 690, dpr = 1;
  let state = 'ready', playerX = .43, cars = [], distance = 0, speed = 3.5;
  let roadOffset = 0, spawnClock = 0, lastTime = 0, run = 1;
  let best = Number(localStorage.getItem('neon-run-best') || 0);
  let audioContext = null, musicGain = null, musicTimer = null;
  let musicEnabled = true, musicStep = 0, nextMusicTime = 0;

  const format = n => String(Math.floor(n)).padStart(5, '0');
  function updateBest() {
    bestValue.innerHTML = `${format(best)} <i>M</i>`;
    hudBest.innerHTML = `${format(best)} <i>M</i>`;
  }
  updateBest();
  document.querySelectorAll('.touch-controls button').forEach(b=>b.disabled=true);

  // Original synthwave loop generated with Web Audio; no external music files.
  function startMusic() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioContext) {
      audioContext = new Audio();
      musicGain = audioContext.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(audioContext.destination);
    }
    audioContext.resume();
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(.28, audioContext.currentTime, .2);
    if (musicTimer) return;
    musicStep = 0;
    nextMusicTime = audioContext.currentTime + .08;
    const melody = [440,0,523.25,0,587.33,0,523.25,0,392,0,440,0,523.25,0,659.25,0];
    const bass = [110,0,0,0,130.81,0,0,0,87.31,0,0,0,98,0,0,0];
    function tone(freq, time, length, type, volume) {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, time + length);
      osc.connect(gain); gain.connect(musicGain); osc.start(time); osc.stop(time + length + .025);
    }
    function schedule() {
      while (nextMusicTime < audioContext.currentTime + .12) {
        const s = musicStep % 16, t = nextMusicTime;
        if (s % 4 === 0) {
          const kick = audioContext.createOscillator(), kg = audioContext.createGain();
          kick.type='sine'; kick.frequency.setValueAtTime(105,t); kick.frequency.exponentialRampToValueAtTime(42,t+.13);
          kg.gain.setValueAtTime(.32,t); kg.gain.exponentialRampToValueAtTime(.001,t+.17);
          kick.connect(kg); kg.connect(musicGain); kick.start(t); kick.stop(t+.18);
        }
        if (s % 4 === 2) tone(880,t,.07,'square',.075);
        if (melody[s]) tone(melody[s],t,.24,'triangle',.17);
        if (bass[s]) tone(bass[s],t,.25,'sawtooth',.15);
        nextMusicTime += 60/110/2; musicStep++;
      }
    }
    schedule(); musicTimer=setInterval(schedule,35);
  }
  function stopMusic() {
    if (!audioContext || !musicGain) return;
    musicGain.gain.cancelScheduledValues(audioContext.currentTime);
    musicGain.gain.setTargetAtTime(0,audioContext.currentTime,.18);
    if (musicTimer) clearInterval(musicTimer);
    musicTimer=null;
  }
  const musicToggle=document.querySelector('#music-toggle');
  musicToggle.addEventListener('click',()=>{
    musicEnabled=!musicEnabled;
    musicToggle.setAttribute('aria-pressed',String(musicEnabled));
    document.querySelector('#music-label').textContent=musicEnabled?'MUSIC ON':'MUSIC OFF';
    if(musicEnabled)startMusic();else stopMusic();
  });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width; height = rect.height; dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }
  new ResizeObserver(resize).observe(canvas);

  function roundedRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function car(x, y, scale, color, player = false) {
    const w = 40 * scale, h = 63 * scale;
    ctx.save(); ctx.translate(x, y);
    ctx.shadowColor = player ? '#38a8ff88' : '#0009'; ctx.shadowBlur = 12 * scale;
    roundedRect(-w * .58, -h * .37, w * .25, h * .66, 4 * scale, '#080d12');
    roundedRect(w * .33, -h * .37, w * .25, h * .66, 4 * scale, '#080d12');
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(-w * .38, -h * .5); ctx.lineTo(w * .38, -h * .5);
    ctx.lineTo(w * .52, -h * .31); ctx.lineTo(w * .52, h * .38);
    ctx.lineTo(w * .34, h * .5); ctx.lineTo(-w * .34, h * .5);
    ctx.lineTo(-w * .52, h * .38); ctx.lineTo(-w * .52, -h * .31); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = scale; ctx.stroke();
    ctx.fillStyle = '#a9e4ef'; ctx.beginPath();
    ctx.moveTo(-w * .31, -h * .25); ctx.lineTo(w * .31, -h * .25);
    ctx.lineTo(w * .24, h * .04); ctx.lineTo(-w * .24, h * .04); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#172e3c'; ctx.fillRect(-w * .27, h * .14, w * .54, h * .18);
    ctx.fillStyle = player ? '#fff4a3' : '#ff526d';
    ctx.fillRect(-w * .38, -h * .45, w * .19, h * .055); ctx.fillRect(w * .19, -h * .45, w * .19, h * .055);
    if (player) { ctx.fillStyle = '#ff4259'; ctx.fillRect(-w*.38,h*.4,w*.19,h*.055); ctx.fillRect(w*.19,h*.4,w*.19,h*.055); }
    ctx.restore();
  }

  function paint() {
    const W = width, H = height;
    ctx.clearRect(0, 0, W, H);
    const grass = ctx.createLinearGradient(0, 0, W, H); grass.addColorStop(0, '#102d28'); grass.addColorStop(.5, '#10251f'); grass.addColorStop(1, '#142d27');
    ctx.fillStyle = grass; ctx.fillRect(0, 0, W, H);
    for (let y = -80; y < H + 80; y += 70) {
      const yy = (y + roadOffset) % (H + 80);
      ctx.fillStyle = '#4a907733'; ctx.beginPath(); ctx.ellipse(W*.07, yy, 10, 4, 0, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W*.92, yy+28, 13, 5, 0, 0, Math.PI*2); ctx.fill();
    }
    const left = W*.16, right = W*.84, roadW = right-left;
    ctx.fillStyle = '#252f3a'; ctx.fillRect(left, 0, roadW, H);
    const sheen = ctx.createLinearGradient(left, 0, right, 0); sheen.addColorStop(0, '#ffffff08'); sheen.addColorStop(.5, '#ffffff02'); sheen.addColorStop(1, '#00000018'); ctx.fillStyle=sheen;ctx.fillRect(left,0,roadW,H);
    ctx.fillStyle = '#e4dfd0'; ctx.fillRect(left,0,4,H);ctx.fillRect(right-4,0,4,H);
    for (let y=-36;y<H+40;y+=36){const yy=(y+roadOffset*1.1)%(H+36);const col=Math.floor((y+36)/36)%2?'#f3eee0':'#f04f62';ctx.fillStyle=col;ctx.fillRect(left-5,yy,5,18);ctx.fillRect(right,yy,5,18);}
    for(let i=1;i<4;i++){const x=left+roadW*i/4; for(let y=-70;y<H+70;y+=70){ctx.fillStyle='#d1d5d055';ctx.fillRect(x-1.5,y+roadOffset,3,34);}}
    cars.forEach(o=>car(left+o.lane*roadW,o.y,Math.max(.78,W/560),o.color));
    car(left+playerX*roadW,H*.79,Math.max(.82,W/560),'#38a8ff',true);
    // Scenic neon strokes and a fine screen glow.
    ctx.globalAlpha=.16;ctx.fillStyle='#fc628e';ctx.fillRect(left-7,0,1,H);ctx.fillStyle='#d7ff62';ctx.fillRect(right+6,0,1,H);ctx.globalAlpha=1;
    const vignette=ctx.createRadialGradient(W/2,H*.45,H*.15,W/2,H*.45,H*.8);vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#05081366');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
  }

  function begin() {
    if (musicEnabled) startMusic();
    state='playing'; playerX=.43; cars=[]; distance=0; speed=3.5; roadOffset=0; spawnClock=0;
    document.querySelector('#run-number').textContent=String(run).padStart(2,'0');
    overlay.classList.add('hidden');
    document.querySelectorAll('.touch-controls button').forEach(b=>b.disabled=false);
  }
  function finish() {
    state='over'; input.left=input.right=false;
    if(Math.floor(distance)>best){best=Math.floor(distance);localStorage.setItem('neon-run-best',best);updateBest();}
    document.querySelector('#overlay-icon').textContent='✕';
    document.querySelector('#overlay-kicker').textContent='RACE COMPLETE';
    document.querySelector('#overlay-title').innerHTML=`You made<br><em>${format(distance)} m.</em>`;
    document.querySelector('#overlay-copy').innerHTML='The city is still waiting.<br>Ready to take another run?';
    document.querySelector('#button-label').textContent='RACE AGAIN';
    document.querySelectorAll('.touch-controls button').forEach(b=>b.disabled=true);
    overlay.classList.remove('hidden'); run++;
  }
  startButton.addEventListener('click', begin);
  function bindControl(id, direction) {
    const button=document.querySelector(id);
    const down=e=>{e.preventDefault();input[direction]=true;button.classList.add('pressed');};
    const up=e=>{e.preventDefault();input[direction]=false;button.classList.remove('pressed');};
    button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up);
  }
  bindControl('#left-control','left'); bindControl('#right-control','right');
  addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a'){input.left=true;e.preventDefault();}if(k==='arrowright'||k==='d'){input.right=true;e.preventDefault();}if(k===' '&&state==='over')begin();});
  addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a')input.left=false;if(k==='arrowright'||k==='d')input.right=false;});

  function frame(now) {
    const dt=Math.min((now-lastTime)/16.67||1,2.2);lastTime=now;
    if(state==='playing'){
      distance+=dt; speed=Math.min(8.5,3.5+distance*.004); roadOffset=(roadOffset+speed*dt)%70;
      if(input.left)playerX-=.012*dt;if(input.right)playerX+=.012*dt;playerX=Math.max(.075,Math.min(.925,playerX));
      spawnClock+=dt; if(spawnClock>Math.max(34,58-speed*2.4)){
        spawnClock=0;const lane=laneCenters[Math.floor(Math.random()*laneCenters.length)];
        if(cars.every(o=>Math.abs(o.lane-lane)>.04||o.y>height*.3))cars.push({lane,y:-70,color:colors[Math.floor(Math.random()*colors.length)]});
      }
      const carSpeed=(2.2+speed*.42)*dt;
      for(const o of cars){o.y+=carSpeed;const dx=Math.abs((o.lane-playerX)*width*.68);if(dx<35*Math.max(.82,width/560)&&Math.abs(o.y-height*.79)<48*Math.max(.82,width/560)){finish();break;}}
      cars=cars.filter(o=>o.y<height+70);
      distanceValue.textContent=format(distance);speedValue.textContent=String(Math.floor(speed*20.5)).padStart(3,'0');
    }
    paint();requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
