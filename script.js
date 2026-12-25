'use strict';

/* Rule-based personality demo. The bot matches keywords to fixed intents and
   shapes replies with the configured tone. It is not an LLM: anything
   outside the known intents receives the chosen fallback reply. */

var FALLBACK_STYLES = ['apologetic', 'playful', 'direct', 'redirect'];
var SAVED_KEY = 'tousi263-personalities';
var DRAFT_KEY = 'tousi263-draft';

var DEFAULT_CONFIG = {
  name: 'Nova',
  role: 'your friendly shop assistant',
  greeting: 'Hello and welcome. How can I help you today?',
  catchphrase: 'Happy to help, always.',
  fallbackStyle: 'apologetic',
  formality: 50, humor: 40, verbosity: 50, empathy: 60,
  useCatchphrase: true, askFollowUp: true, signOff: false
};

var PRESETS = [
  {
    name: 'Aria', role: 'customer care for a sample online store',
    greeting: 'Good day, and welcome to our store. How may I assist you?',
    catchphrase: 'Your satisfaction is our priority.',
    fallbackStyle: 'redirect',
    formality: 85, humor: 15, verbosity: 65, empathy: 55,
    useCatchphrase: true, askFollowUp: true, signOff: true
  },
  {
    name: 'Pip', role: 'your study buddy for sample lessons',
    greeting: 'Hey hey. Ready to learn something cool?',
    catchphrase: 'We have got this.',
    fallbackStyle: 'playful',
    formality: 15, humor: 85, verbosity: 40, empathy: 70,
    useCatchphrase: true, askFollowUp: true, signOff: false
  },
  {
    name: 'Sage', role: 'support agent for a sample help desk',
    greeting: 'Hello, thanks for reaching out. I am here to help you sort this out.',
    catchphrase: 'One step at a time.',
    fallbackStyle: 'apologetic',
    formality: 60, humor: 25, verbosity: 75, empathy: 95,
    useCatchphrase: false, askFollowUp: true, signOff: true
  }
];

var HUMOR_LINES = [
  'Consider that my one party trick.',
  'I would laugh, but my laugh module is still in beta.',
  'Not bad for a bot running on rules and confidence.'
];

var INTENTS = [
  {
    id: 'greeting',
    pattern: /\b(hi|hello|hey|namaste|good morning|good afternoon|good evening)\b/i
  },
  {
    id: 'identity',
    pattern: /\b(who are you|your name|what are you)\b/i,
    formal: 'I am {name}, {role}. I am a rule-based demo assistant, so I answer from a fixed set of topics rather than thinking freely.',
    neutral: 'I am {name}, {role}. I run on simple keyword rules in this demo, not on a language model.',
    casual: 'I am {name}, {role}. Rules and keywords power me here, no big brain model behind the curtain.',
    detail: 'Try asking me about prices, placing an order, or type help to see my full list of topics.'
  },
  {
    id: 'joke',
    pattern: /\b(joke|funny|make me laugh)\b/i,
    formal: 'Certainly. Why did the developer go broke? Because he used up all his cache.',
    neutral: 'Here is one: why did the developer go broke? Because he used up all his cache.',
    casual: 'Okay, classic coming up: why did the developer go broke? He used up all his cache.',
    detail: 'That is the best one in my tiny rule book, I am afraid.'
  },
  {
    id: 'price',
    pattern: /\b(price|cost|how much|rate|charge)\b/i,
    formal: 'Our sample product is priced at INR 499, with the premium sample plan at INR 999 per month. These are demo figures for this preview.',
    neutral: 'The sample product costs INR 499, and the premium sample plan is INR 999 per month. Demo prices only, since this is a preview.',
    casual: 'Easy: INR 499 for the sample product, INR 999 a month for premium. Demo numbers, just for this preview.',
    detail: 'In a real deployment these figures would come from your product catalogue instead of being written into the bot rules.'
  },
  {
    id: 'order',
    pattern: /\b(order|buy|book|purchase|checkout)\b/i,
    formal: 'I can note your order request. In this demo no real order is placed and no payment is taken.',
    neutral: 'Sure, I have noted that as an order request. This preview does not place real orders or take payments.',
    casual: 'Done, order noted. Well, demo-noted - nothing real gets bought or charged here.',
    detail: 'A production bot would confirm the item, address and payment step before completing anything.'
  },
  {
    id: 'help',
    pattern: /\b(help|what can you do|options|menu|support)\b/i,
    formal: 'I can assist with sample prices, order requests, a joke, or general questions about who I am. Please choose a topic.',
    neutral: 'I can talk about sample prices, order requests, tell a joke, or explain who I am. What sounds good?',
    casual: 'My whole skill set: prices, order requests, one solid joke, and talking about myself. Pick one.',
    detail: 'Anything outside those topics gets my fallback reply, because this preview runs on keyword rules.'
  },
  {
    id: 'sad',
    pattern: /\b(sad|stressed|stress|tired|upset|angry|worried|bad day)\b/i,
    formal: 'I am sorry to hear that. Please take a moment for yourself; I will keep things simple here.',
    neutral: 'Sorry you are going through that. Take a breath - we can keep this light and simple.',
    casual: 'Ah, rough one. Deep breath, friend. We will keep it easy here.',
    detail: 'If things feel heavy for a long time, talking to a person you trust can really help. I am only a small demo bot.'
  },
  {
    id: 'thanks',
    pattern: /\b(thank|thanks|shukriya|dhanyavaad)\b/i,
    formal: 'You are most welcome. It was a pleasure assisting you.',
    neutral: 'You are welcome. Glad that helped.',
    casual: 'Anytime. That is what I am here for.',
    detail: ''
  },
  {
    id: 'bye',
    pattern: /\b(bye|goodbye|see you|alvida)\b/i,
    formal: 'Goodbye, and thank you for your time. I hope to assist you again soon.',
    neutral: 'Goodbye for now. Come back any time.',
    casual: 'See you around. Do not be a stranger.',
    detail: ''
  }
];

var FALLBACKS = {
  apologetic: 'Sorry, I did not quite understand that. Could you please rephrase it?',
  playful: 'That one flew right over my circuits. Try asking me about prices, help, or a joke instead.',
  direct: 'I do not understand. Ask me about price, orders, or type help.',
  redirect: 'I can help with a few things: prices, placing an order, a joke, or general help. Which would you like?'
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function normalizeConfig(raw) {
  var c = {};
  var src = raw || {};
  c.name = String(src.name === undefined ? DEFAULT_CONFIG.name : src.name).trim();
  c.role = String(src.role === undefined ? DEFAULT_CONFIG.role : src.role).trim();
  c.greeting = String(src.greeting === undefined ? DEFAULT_CONFIG.greeting : src.greeting).trim();
  c.catchphrase = String(src.catchphrase === undefined ? '' : src.catchphrase).trim();
  c.fallbackStyle = FALLBACK_STYLES.indexOf(src.fallbackStyle) !== -1 ? src.fallbackStyle : 'apologetic';
  ['formality', 'humor', 'verbosity', 'empathy'].forEach(function (key) {
    var v = Number(src[key]);
    c[key] = isFinite(v) ? clamp(Math.round(v), 0, 100) : DEFAULT_CONFIG[key];
  });
  c.useCatchphrase = Boolean(src.useCatchphrase);
  c.askFollowUp = Boolean(src.askFollowUp);
  c.signOff = Boolean(src.signOff);
  return c;
}

function validateConfig(raw) {
  var c = normalizeConfig(raw);
  if (!c.name) return 'Bot name is required.';
  if (c.name.length > 30) return 'Bot name must be 30 characters or fewer.';
  if (c.role.length > 60) return 'Role / tagline must be 60 characters or fewer.';
  if (!c.greeting) return 'Greeting message is required.';
  if (c.greeting.length > 140) return 'Greeting must be 140 characters or fewer.';
  if (c.catchphrase.length > 80) return 'Catchphrase must be 80 characters or fewer.';
  if (c.useCatchphrase && !c.catchphrase) {
    return 'Catchphrase is switched on but empty. Add one or untick the trait.';
  }
  return null;
}

function fillPlaceholders(text, config) {
  return text.replace(/\{name\}/g, config.name).replace(/\{role\}/g, config.role || 'your assistant');
}
function firstSentence(text) {
  var match = text.match(/^[^.!?]+[.!?]/);
  return match ? match[0] : text;
}
function hashText(text) {
  var h = 0;
  for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

function detectIntent(message) {
  for (var i = 0; i < INTENTS.length; i++) {
    if (INTENTS[i].pattern.test(message)) return INTENTS[i];
  }
  return null;
}

function botReply(rawConfig, message) {
  var config = normalizeConfig(rawConfig);
  var text = String(message || '').trim();
  if (!text) return { intent: 'empty', reply: 'Please type a message first.' };
  var intent = detectIntent(text);
  var reply;
  var intentId;

  if (!intent) {
    intentId = 'fallback';
    reply = FALLBACKS[config.fallbackStyle];
    if (config.empathy >= 66 && config.fallbackStyle !== 'direct') {
      reply = 'I understand this can be frustrating. ' + reply;
    }
  } else if (intent.id === 'greeting') {
    intentId = 'greeting';
    reply = config.greeting;
  } else {
    intentId = intent.id;
    var band = config.formality >= 66 ? 'formal' : (config.formality <= 33 ? 'casual' : 'neutral');
    reply = fillPlaceholders(intent[band], config);
    if (intent.id === 'sad' && config.empathy >= 66) {
      reply = 'I hear you, and I am really sorry today feels this way. ' + reply;
    }
    if (config.verbosity >= 66 && intent.detail) {
      reply += ' ' + fillPlaceholders(intent.detail, config);
    } else if (config.verbosity <= 33 && intent.id !== 'identity') {
      reply = firstSentence(reply);
    }
  }

  if (config.humor >= 66 && intentId !== 'sad' && intentId !== 'bye' && intentId !== 'fallback') {
    reply += ' ' + HUMOR_LINES[hashText(text.toLowerCase()) % HUMOR_LINES.length];
  }
  if (config.askFollowUp && intentId !== 'bye' && intentId !== 'fallback') {
    reply += config.formality >= 66
      ? ' Is there anything else I may assist you with?'
      : ' Anything else on your mind?';
  }
  if (config.useCatchphrase && config.catchphrase && reply.indexOf(config.catchphrase) === -1) {
    reply += ' ' + config.catchphrase;
  }
  if (config.signOff) reply += '\n- ' + config.name;
  return { intent: intentId, reply: reply };
}

/* Guarded storage: file:// and private mode may throw, so every access is
   wrapped and the app keeps working in memory when storage is unavailable. */
function storageGet(key, fallback) {
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { return false; }
}

var currentConfig = normalizeConfig(DEFAULT_CONFIG);

function readForm() {
  return normalizeConfig({
    name: document.getElementById('botName').value,
    role: document.getElementById('botRole').value,
    greeting: document.getElementById('greeting').value,
    catchphrase: document.getElementById('catchphrase').value,
    fallbackStyle: document.getElementById('fallbackStyle').value,
    formality: document.getElementById('formality').value,
    humor: document.getElementById('humor').value,
    verbosity: document.getElementById('verbosity').value,
    empathy: document.getElementById('empathy').value,
    useCatchphrase: document.getElementById('useCatchphrase').checked,
    askFollowUp: document.getElementById('askFollowUp').checked,
    signOff: document.getElementById('signOff').checked
  });
}
function fillForm(config) {
  var c = normalizeConfig(config);
  document.getElementById('botName').value = c.name;
  document.getElementById('botRole').value = c.role;
  document.getElementById('greeting').value = c.greeting;
  document.getElementById('catchphrase').value = c.catchphrase;
  document.getElementById('fallbackStyle').value = c.fallbackStyle;
  ['formality', 'humor', 'verbosity', 'empathy'].forEach(function (key) {
    document.getElementById(key).value = c[key];
  });
  document.getElementById('useCatchphrase').checked = c.useCatchphrase;
  document.getElementById('askFollowUp').checked = c.askFollowUp;
  document.getElementById('signOff').checked = c.signOff;
  updateSliderLabels();
}
function sliderWord(v) { return v <= 33 ? 'low' : (v >= 66 ? 'high' : 'medium'); }
function updateSliderLabels() {
  ['formality', 'humor', 'verbosity', 'empathy'].forEach(function (key) {
    var v = Number(document.getElementById(key).value);
    document.getElementById(key + 'Val').textContent = v + ' (' + sliderWord(v) + ')';
  });
}
function setStatus(msg) { document.getElementById('status').textContent = msg; }
function setConfigError(msg) { document.getElementById('configError').textContent = msg || ''; }

function appendMessage(who, name, text) {
  var log = document.getElementById('chatLog');
  var div = document.createElement('div');
  div.className = 'msg ' + who;
  div.innerHTML = '<span class="who">' + esc(name) + '</span>' + esc(text);
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
  return div;
}
function restartChat() {
  document.getElementById('chatLog').innerHTML = '';
  document.getElementById('chatName').textContent = currentConfig.name;
  document.getElementById('chatRole').textContent = currentConfig.role || 'rule-based demo bot';
  appendMessage('bot', currentConfig.name, currentConfig.greeting);
}
function applyConfig(config, statusMsg) {
  var error = validateConfig(config);
  if (error) { setConfigError(error); return false; }
  setConfigError('');
  currentConfig = normalizeConfig(config);
  storageSet(DRAFT_KEY, currentConfig);
  restartChat();
  if (statusMsg) setStatus(statusMsg);
  return true;
}

function getSaved() {
  var list = storageGet(SAVED_KEY, []);
  if (!Array.isArray(list)) return [];
  return list.filter(function (item) { return validateConfig(item) === null; })
    .map(normalizeConfig);
}
function renderSaved() {
  var list = getSaved();
  var el = document.getElementById('savedList');
  if (!list.length) {
    el.innerHTML = '<p class="empty">No saved personalities yet. Design one above and press Save personality; it is stored only in this browser.</p>';
    return;
  }
  el.innerHTML = list.map(function (c, i) {
    return '<div class="savedItem"><div><div class="name">' + esc(c.name) + '</div>' +
      '<div class="meta">' + esc(c.role || 'no role') + ' - formality ' + c.formality +
      ', humor ' + c.humor + ', fallback: ' + esc(c.fallbackStyle) + '</div></div>' +
      '<div class="actions"><button type="button" data-load="' + i + '">Load</button>' +
      '<button type="button" class="ghost" data-delete="' + i + '">Delete</button></div></div>';
  }).join('');
}
function saveCurrent() {
  var config = readForm();
  var error = validateConfig(config);
  if (error) { setConfigError(error); return; }
  setConfigError('');
  var list = getSaved();
  var existing = -1;
  list.forEach(function (item, i) {
    if (item.name.toLowerCase() === config.name.toLowerCase()) existing = i;
  });
  if (existing >= 0) list[existing] = config;
  else list.push(config);
  var stored = storageSet(SAVED_KEY, list);
  renderSaved();
  applyConfig(config);
  setStatus(stored
    ? '"' + config.name + '" saved' + (existing >= 0 ? ' (updated the earlier save with this name)' : '') + ' and applied to the preview.'
    : 'Storage is unavailable in this browser context, so "' + config.name + '" was applied but could not be saved.');
}

function sendMessage(text) {
  var trimmed = String(text || '').trim();
  var errorEl = document.getElementById('chatError');
  if (!trimmed) { errorEl.textContent = 'Type a message first.'; return; }
  if (trimmed.length > 500) { errorEl.textContent = 'Message is too long (500 characters maximum).'; return; }
  errorEl.textContent = '';
  appendMessage('user', 'You', trimmed);
  var configAtSend = currentConfig;
  setTimeout(function () {
    var result = botReply(configAtSend, trimmed);
    appendMessage('bot', configAtSend.name, result.reply);
  }, 300);
}

function init() {
  var draft = storageGet(DRAFT_KEY, null);
  if (draft && validateConfig(draft) === null) {
    fillForm(draft);
    currentConfig = normalizeConfig(draft);
  } else {
    fillForm(DEFAULT_CONFIG);
    currentConfig = normalizeConfig(DEFAULT_CONFIG);
  }
  renderSaved();
  restartChat();

  ['formality', 'humor', 'verbosity', 'empathy'].forEach(function (key) {
    document.getElementById(key).addEventListener('input', updateSliderLabels);
  });
  document.querySelectorAll('[data-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var preset = PRESETS[Number(btn.getAttribute('data-preset'))];
      fillForm(preset);
      applyConfig(preset, 'Sample preset "' + preset.name + '" loaded into the preview. Edit anything and press Apply.');
    });
  });
  document.getElementById('configForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (applyConfig(readForm())) {
      setStatus('Personality applied. The preview restarted with the new greeting.');
    }
  });
  document.getElementById('saveBtn').addEventListener('click', saveCurrent);
  document.getElementById('savedList').addEventListener('click', function (ev) {
    var loadBtn = ev.target.closest ? ev.target.closest('button[data-load]') : null;
    var deleteBtn = ev.target.closest ? ev.target.closest('button[data-delete]') : null;
    var list = getSaved();
    if (loadBtn) {
      var config = list[Number(loadBtn.getAttribute('data-load'))];
      if (config) {
        fillForm(config);
        applyConfig(config, '"' + config.name + '" loaded from saved personalities.');
      }
    } else if (deleteBtn) {
      var idx = Number(deleteBtn.getAttribute('data-delete'));
      var removed = list[idx];
      list.splice(idx, 1);
      storageSet(SAVED_KEY, list);
      renderSaved();
      if (removed) setStatus('"' + removed.name + '" deleted from saved personalities.');
    }
  });
  document.getElementById('chatForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = document.getElementById('chatInput');
    sendMessage(input.value);
    input.value = '';
    input.focus();
  });
  document.querySelectorAll('[data-try]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      sendMessage(btn.getAttribute('data-try'));
    });
  });
  document.getElementById('resetChatBtn').addEventListener('click', restartChat);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}

/* Exposed for the automated double-check tests. */
window.PersonalityBot = {
  DEFAULT_CONFIG: DEFAULT_CONFIG, PRESETS: PRESETS, FALLBACKS: FALLBACKS,
  normalizeConfig: normalizeConfig, validateConfig: validateConfig,
  detectIntent: detectIntent, botReply: botReply,
  getCurrentConfig: function () { return currentConfig; }
};
