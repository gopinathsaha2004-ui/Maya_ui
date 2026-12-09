let apiKey = localStorage.getItem('maya_api_key') || '';
let skills = JSON.parse(localStorage.getItem('maya_skills') || '[{"name":"Instagram Viral Architect","rule":"Generate scroll-stopping hooks, punchy captions, and 15-sec Reel scripts."},{"name":"J.A.R.V.I.S. Web Designer","rule":"Build sleek, dark-mode responsive single-file HTML/CSS websites."}]');
let chatMemory = [];
let lastGeneratedHTML = '';
let lastContext = 'Initial boot.';
let attachedFile = null;
let recognition = null;
let liveCallActive = false;
let isSpeaking = false;
let audioCtx = null, analyser = null, micStream = null, audioLevel = 0;

window.GEETA_BRIDGE = null;

window.addEventListener('load', () => {
  if (!apiKey) document.getElementById('keyModal').classList.add('open');
  renderSkills();
  updateStatus();
  initPlasmaSphere();
});

function updateStatus() {
  document.getElementById('mayaState').textContent = navigator.onLine ? 'MAYA: LIVE' : 'MAYA: OFFLINE';
}
window.addEventListener('online', updateStatus);
window.addEventListener('offline', updateStatus);

function openSettings() { document.getElementById('apiKeyInput').value = apiKey; document.getElementById('keyModal').classList.add('open'); }
function saveKey() {
  apiKey = document.getElementById('apiKeyInput').value.trim();
  localStorage.setItem('maya_api_key', apiKey);
  document.getElementById('keyModal').classList.remove('open');
  speakMaya("Neural core online. Tap the plasma sphere to start a live call.");
}

function toggleGhostMode() {
  document.body.classList.toggle('ghost-mode');
  speakMaya(document.body.classList.contains('ghost-mode') ? 'Ghost mode active.' : 'HUD restored.');
}

function switchTab(name, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('panel-' + name).classList.add('active');
}

/* =====================================================================
   🌌 60FPS 3D SIRI / INSTAGRAM LIQUID PLASMA & PARTICLE ENGINE
   ===================================================================== */
function initPlasmaSphere() {
  const canvas = document.getElementById('mayaCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = 340 * dpr;
  canvas.height = 340 * dpr;
  ctx.scale(dpr, dpr);

  const cx = 170, cy = 170;
  let phase = 0;

  const ribbons = [
    { color: '#ff0069', speed: 0.025, amp: 14, freq: 3, offset: 0 },
    { color: '#ff7a00', speed: -0.02, amp: 16, freq: 4, offset: 1.5 },
    { color: '#00f0ff', speed: 0.03, amp: 12, freq: 5, offset: 3.1 },
    { color: '#bc1888', speed: -0.018, amp: 18, freq: 2, offset: 4.4 },
    { color: '#7000ff', speed: 0.022, amp: 15, freq: 3, offset: 5.5 }
  ];

  const particles = Array.from({ length: 42 }, () => ({
    angle: Math.random() * Math.PI * 2,
    radius: 52 + Math.random() * 48,
    speed: (Math.random() - 0.5) * 0.025,
    size: 1 + Math.random() * 2,
    color: ['#ff0069', '#00f0ff', '#ff7a00', '#ffffff'][Math.floor(Math.random() * 4)]
  }));

  function render() {
    ctx.clearRect(0, 0, 340, 340);

    // Calculate energy surge from mic or Maya speaking
    let energy = 0.25;
    if (liveCallActive) energy = 0.65 + audioLevel * 1.8;
    if (isSpeaking) energy = 0.8 + Math.sin(phase * 4) * 0.35;

    // 1. Deep Core Ambient Glow
    const coreGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 95 + energy * 25);
    coreGrad.addColorStop(0, 'rgba(255, 0, 105, 0.45)');
    coreGrad.addColorStop(0.5, 'rgba(112, 0, 255, 0.2)');
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 120, 0, Math.PI * 2);
    ctx.fill();

    // 2. Additive Light Blending for Neon Plasma Ribbons
    ctx.globalCompositeOperation = 'lighter';

    ribbons.forEach((r) => {
      ctx.beginPath();
      const baseR = 64 + energy * 10;
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.08) {
        const wave = Math.sin(a * r.freq + phase * (r.speed * 45) + r.offset) * (r.amp * energy);
        const wave2 = Math.cos(a * (r.freq + 1) - phase * 1.5) * (6 * energy);
        const rad = baseR + wave + wave2;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (a === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.6;
      ctx.shadowBlur = 18;
      ctx.shadowColor = r.color;
      ctx.stroke();
    });

    // 3. Orbiting Starlight Particles
    particles.forEach(p => {
      p.angle += p.speed * (1 + energy * 1.5);
      const r = p.radius + Math.sin(phase * 2 + p.angle * 3) * (8 * energy);
      const px = cx + Math.cos(p.angle) * r;
      const py = cy + Math.sin(p.angle) * r;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    phase += 0.03;
    requestAnimationFrame(render);
  }
  render();
}

async function startAudioRipple() {
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    function sampleMic() {
      if (!liveCallActive) { audioLevel = 0; return; }
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      audioLevel = Math.min(avg / 110, 1.2);
      requestAnimationFrame(sampleMic);
    }
    sampleMic();
  } catch (e) {}
}

function stopAudioRipple() {
  audioLevel = 0;
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  if (audioCtx) audioCtx.close();
}

function toggleLiveCall() {
  if (liveCallActive) {
    liveCallActive = false;
    isSpeaking = false;
    if (recognition) recognition.stop();
    window.speechSynthesis.cancel();
    stopAudioRipple();
    document.getElementById('orbText').textContent = 'TAP TO TALK';
    document.getElementById('orbSub').textContent = '2x Tap: Ghost Mode';
    return;
  }
  liveCallActive = true;
  startAudioRipple();
  listenCycle();
}

function listenCycle() {
  if (!liveCallActive) return;
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) return alert("Use Safari on iPhone/iPad for voice.");

  recognition = new SpeechRec();
  recognition.lang = 'en-IN';
  recognition.onstart = () => {
    document.getElementById('orbText').textContent = 'LISTENING...';
    document.getElementById('orbSub').textContent = 'Tap sphere to end';
  };
  recognition.onresult = (e) => {
    document.getElementById('cmdInput').value = e.results[0][0].transcript;
    handleInput(true);
  };
  recognition.onerror = () => { if (liveCallActive) setTimeout(listenCycle, 600); };
  recognition.start();
}

function speakMaya(text, resumeCall = false) {
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text.replace(/[*#`]/g, ''));
  utter.lang = 'en-US';
  utter.pitch = 1.1;
  utter.rate = 1.1;
  isSpeaking = true;
  document.getElementById('orbText').textContent = 'MAYA SPEAKING';
  utter.onend = () => {
    isSpeaking = false;
    if (resumeCall && liveCallActive) listenCycle();
    else if (!liveCallActive) document.getElementById('orbText').textContent = 'TAP TO TALK';
  };
  window.speechSynthesis.speak(utter);
}

function addMessage(text, type) {
  const box = document.getElementById('panel-maya');
  const div = document.createElement('div');
  div.className = 'msg ' + type;
  div.innerHTML = type === 'maya' ? `<span class="sender-tag">✨ MAYA</span>${text.replace(/\n/g, '<br>')}` : text.replace(/\n/g, '<br>');
  box.appendChild(div);
  while (box.children.length > 14) box.removeChild(box.firstChild);
  box.scrollTop = box.scrollHeight;
}

function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    attachedFile = { name: file.name, mimeType: file.type || 'text/plain', base64: reader.result.split(',')[1] };
    document.getElementById('fileNameLabel').textContent = `📎 ${file.name}`;
    document.getElementById('filePreviewBar').style.display = 'flex';
    speakMaya(`Loaded ${file.name}. What should I do with it?`);
  };
  reader.readAsDataURL(file);
}

function clearFile() { attachedFile = null; document.getElementById('fileInput').value = ''; document.getElementById('filePreviewBar').style.display = 'none'; }

async function handleInput(fromVoiceCall = false) {
  const input = document.getElementById('cmdInput');
  const raw = input.value.trim();
  if (!raw && !attachedFile) return;

  const promptText = raw || `Analyze attached file: ${attachedFile.name}`;
  input.value = '';
  addMessage(attachedFile ? `[📎 ${attachedFile.name}] ${promptText}` : promptText, 'user');
  const lower = promptText.toLowerCase();

  if (lower.startsWith('geeta') && window.GEETA_BRIDGE) return window.GEETA_BRIDGE(promptText);
  if (lower.includes('ghost mode')) { toggleGhostMode(); return; }

  if (lower.includes('can it be better') || lower.includes('make it better')) {
    const reply = await askGemini(`You are Maya, a sharp J.A.R.V.I.S.-style AI co-pilot. The user asked "${promptText}" regarding: "${lastContext}". Upgrade it to be 10x sharper, bolder, and higher-converting.`);
    lastContext = reply;
    addMessage(reply, 'maya');
    return speakMaya(reply, fromVoiceCall);
  }

  if (lower.includes('design a website') || lower.includes('build a website')) {
