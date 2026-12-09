let apiKey = localStorage.getItem('maya_api_key') || '';
let skills = JSON.parse(localStorage.getItem('maya_skills') || '[{"name":"Instagram Viral Architect","rule":"Generate scroll-stopping hooks, punchy captions, and 15-sec Reel scripts."},{"name":"J.A.R.V.I.S. Web Designer","rule":"Build sleek, dark-mode responsive single-file HTML/CSS websites."}]');
let chatMemory = [];
let lastGeneratedHTML = '';
let lastContext = 'Initial boot.';
let attachedFile = null;
let recognition = null;
let liveCallActive = false;
let audioCtx = null, analyser = null, micStream = null, animFrame = null;

/* Extension Hook for Geeta Offline Core (Phase 2) */
window.GEETA_BRIDGE = null;

window.addEventListener('load', () => {
  if (!apiKey) document.getElementById('keyModal').classList.add('open');
  renderSkills();
  updateStatus();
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
  speakMaya("Neural link active. Tap the orb for a live voice call.");
}

function toggleGhostMode() {
  document.body.classList.toggle('ghost-mode');
  speakMaya(document.body.classList.contains('ghost-mode') ? 'Ghost mode active.' : 'Interface restored.');
}

function switchTab(name, el) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('panel-' + name).classList.add('active');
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
    const orb = document.getElementById('orb');

    function pulse() {
      if (!liveCallActive) return;
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      const scale = 1 + Math.min(avg / 140, 0.35);
      orb.style.transform = `scale(${scale})`;
      animFrame = requestAnimationFrame(pulse);
    }
    pulse();
  } catch (e) {}
}

function stopAudioRipple() {
  cancelAnimationFrame(animFrame);
  if (micStream) micStream.getTracks().forEach(t => t.stop());
  if (audioCtx) audioCtx.close();
  document.getElementById('orb').style.transform = 'scale(1)';
}

function toggleLiveCall() {
  if (liveCallActive) {
    liveCallActive = false;
    if (recognition) recognition.stop();
    window.speechSynthesis.cancel();
    stopAudioRipple();
    document.getElementById('orb').classList.remove('listening');
    document.getElementById('orbText').textContent = 'LIVE CALL';
    document.getElementById('orbSub').textContent = 'Tap: Talk | 2x: Ghost';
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
    document.getElementById('orb').classList.add('listening');
    document.getElementById('orbText').textContent = 'LISTENING...';
    document.getElementById('orbSub').textContent = 'Tap orb to hang up';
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
  document.getElementById('orbText').textContent = 'MAYA SPEAKING';
  utter.onend = () => {
    if (resumeCall && liveCallActive) listenCycle();
    else if (!liveCallActive) document.getElementById('orbText').textContent = 'LIVE CALL';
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

  if (lower.startsWith('geeta') && window.GEETA_BRIDGE) {
    return window.GEETA_BRIDGE(promptText);
  }

  if (lower.includes('ghost mode')) { toggleGhostMode(); return; }

  if (lower.includes('can it be better') || lower.includes('make it better')) {
    const reply = await askGemini(`You are Maya, a sharp J.A.R.V.I.S.-style AI co-pilot. The user asked "${promptText}" regarding: "${lastContext}". Upgrade it to be 10x sharper, bolder, and higher-converting.`);
    lastContext = reply;
    addMessage(reply, 'maya');
    return speakMaya(reply, fromVoiceCall);
  }

  if (lower.includes('design a website') || lower.includes('build a website')) {
    switchTab('web', document.querySelectorAll('.tab')[1]);
    speakMaya("Designing your website live now.", false);
    const html = await askGemini(`Create a stunning single-file responsive dark-mode HTML/CSS/JS website for: "${promptText}". Return ONLY raw HTML starting with <!DOCTYPE html> and no markdown fences.`);
    lastGeneratedHTML = html.replace(/```html|```/g, '').trim();
    document.getElementById('webFrame').srcdoc = lastGeneratedHTML;
    lastContext = `Built website: ${promptText}`;
    addMessage("🌐 Website rendered in <b>Web Studio</b>.", 'maya');
    return speakMaya("Your website is live in Web Studio.", fromVoiceCall);
  }

  if (lower.includes('learn skill') || lower.includes('learn a new skill')) {
    const topic = promptText.replace(/maya|learn a new skill|learn skill/gi, '').trim();
    const rule = await askGemini(`Write a concise 2-sentence expert execution rule so an AI can perform this skill flawlessly: "${topic}".`);
    skills.push({ name: topic.toUpperCase(), rule });
    localStorage.setItem('maya_skills', JSON.stringify(skills));
    renderSkills();
    addMessage(`🧠 <b>New Skill Learned:</b> ${topic}<br><i>${rule}</i>`, 'maya');
    return speakMaya(`New skill learned and saved: ${topic}`, fromVoiceCall);
  }

  const skillContext = skills.map(s => `- ${s.name}: ${s.rule}`).join('\n');
  const fileToSend = attachedFile;
  clearFile();

  chatMemory.push(`User: ${promptText}`);
  if (chatMemory.length > 6) chatMemory = chatMemory.slice(-6);

  const reply = await askGemini(`You are Maya, a charismatic, hyper-capable J.A.R.V.I.S.-style AI co-pilot. Learned Skills:\n${skillContext}\nRecent chat:\n${chatMemory.join('\n')}\nRules: Keep spoken answers punchy, direct, and natural (2-4 sentences unless asked for deep detail). User: ${promptText}`, fileToSend);

  chatMemory.push(`Maya: ${reply}`);
  lastContext = reply;
  addMessage(reply, 'maya');
  speakMaya(reply, fromVoiceCall);
}

async function askGemini(prompt, fileObj = null) {
  if (!apiKey) { openSettings(); return "Please paste your free Gemini API key in settings first."; }
  try {
    const parts = [{ text: prompt }];
    if (fileObj) parts.push({ inline_data: { mime_type: fileObj.mimeType, data: fileObj.base64 } });
    const res = await fetch(`https://googleapis.com{apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }] })
    });
    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response received.";
  } catch (e) { return "Network connection interrupted."; }
}

function renderSkills() {
  document.getElementById('skillsList').innerHTML = skills.map((s, i) => `
    <div class="skill-card" style="margin-top:8px;">
      <div><div style="font-size:13px;font-weight:700;color:#fff;">${s.name}</div><div style="font-size:11px;color:#aaa;margin-top:2px;">${s.rule}</div></div>
