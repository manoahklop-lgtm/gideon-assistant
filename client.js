// Basic Gideon UI + voice in the browser
const chatLog = document.getElementById('chatLog');
const statusEl = document.getElementById('status');
const textInput = document.getElementById('textInput');
const sendBtn = document.getElementById('sendBtn');
const micBtn = document.getElementById('micBtn');
const micIndicator = document.getElementById('micIndicator');
const ttsToggle = document.getElementById('ttsToggle');
const autoListenToggle = document.getElementById('autoListenToggle');

function addMsg(text, cls) {
  const el = document.createElement('div');
  el.className = `msg ${cls}`;
  el.textContent = text;
  chatLog.appendChild(el);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function speak(text) {
  if (!ttsToggle.checked) return;
  const u = new SpeechSynthesisUtterance(text);
  // Pick a voice that sounds "assistant-y" if available
  const voices = speechSynthesis.getVoices();
  const preferred = voices.find(v => /en(-|_)GB/i.test(v.lang)) || voices.find(v => /en(-|_)US/i.test(v.lang));
  if (preferred) u.voice = preferred;
  u.rate = 1.03;
  u.pitch = 1.02;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

async function send(text) {
  if (!text.trim()) return;
  addMsg(text, 'user'); textInput.value='';
  statusEl.textContent = 'Thinking…';

  try {
    const resp = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [
        { role: 'user', content: text }
      ]})
    });
    const data = await resp.json();
    if (data?.reply) {
      addMsg(data.reply, 'bot');
      speak(data.reply);
    } else {
      addMsg('Hmm, I could not reach the brain right now.', 'bot');
    }
  } catch (e) {
    console.error(e);
    addMsg('Link offline. Please try again.', 'bot');
  } finally {
    statusEl.textContent = 'Online.';
    if (autoListenToggle.checked) {
      startListening(); // chain conversations hands-free
    }
  }
}

sendBtn.addEventListener('click', () => send(textInput.value));
textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') send(textInput.value);
});

// ---- Speech recognition ----
let recognition;
let listening = false;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.onstart = () => {
    listening = true;
    micIndicator.classList.add('listening');
    statusEl.textContent = 'Listening…';
  };
  recognition.onend = () => {
    listening = false;
    micIndicator.classList.remove('listening');
    statusEl.textContent = 'Online.';
  };
  recognition.onresult = (e) => {
    const transcript = Array.from(e.results).map(r => r[0].transcript).join(' ').trim();
    if (transcript) send(transcript);
  };
} else {
  micBtn.disabled = true;
  micBtn.textContent = 'No mic in this browser';
}

function startListening() {
  if (!recognition || listening) return;
  recognition.start();
}

micBtn.addEventListener('mousedown', startListening);
micBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startListening(); });

// Optional: press & hold to stop when released
['mouseup','mouseleave','touchend','touchcancel'].forEach(evt => {
  micBtn.addEventListener(evt, () => {
    if (recognition && listening) recognition.stop();
  });
});
