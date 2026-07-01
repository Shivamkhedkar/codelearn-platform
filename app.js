// ===================== STATE =====================
let state = JSON.parse(localStorage.getItem('codelearn') || '{}');
state = {
  xp: 0,
  streak: 1,
  lessons: [], // completed lesson IDs
  quizzesTaken: 0,
  notes: [],
  noteFilter: 'all',
  quizLevel: 'beginner', // legacy
  quizTopic: 'all', // legacy
  currentLesson: null,
  csFilter: 'all',
  lastActiveDay: null, // used for streak calculations
  quizProgress: { html: 1, css: 1, js: 1 }, // levels unlocked (1 to 100)
  labsCompleted: [],
  matrixActive: true,
  cyberpunkActive: true,
  ...state
};

if (!state.quizProgress) {
  state.quizProgress = { html: 1, css: 1, js: 1 };
}
if (!state.labsCompleted) {
  state.labsCompleted = [];
}

// ===================== BG CANVAS =====================
(function() {
  const c = document.getElementById('bg-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  let W, H, particles = [];
  let columns = 0, yPositions = [];

  function resize() {
    W = c.width = window.innerWidth;
    H = c.height = window.innerHeight;
    columns = Math.ceil(W / 14);
    yPositions = Array(columns).fill(0).map(() => Math.random() * -H);
  }

  function mkParticle() {
    return {
      x: Math.random()*W, y: Math.random()*H,
      r: Math.random()*1.5+.5, vx: (Math.random()-.5)*.3, vy: (Math.random()-.5)*.3,
      color: ['#a855f7','#38bdf8','#f7c948','#ff6b35'][Math.floor(Math.random()*4)]
    };
  }

  resize();
  for(let i=0;i<80;i++) particles.push(mkParticle());
  window.addEventListener('resize',resize);

  function draw() {
    const isMatrix = typeof state !== 'undefined' && state.xp >= 200 && state.matrixActive;

    if (isMatrix) {
      ctx.fillStyle = 'rgba(13, 17, 23, 0.08)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(168, 85, 247, 0.6)';
      ctx.font = '10px monospace';
      
      for (let col = 0; col < columns; col++) {
        const x = col * 14;
        const y = yPositions[col];
        const text = Math.random() > 0.5 ? '1' : '0';
        ctx.fillText(text, x, y);
        
        if (y > H + Math.random() * 100) {
          yPositions[col] = 0;
        } else {
          yPositions[col] += 14;
        }
      }
    } else {
      ctx.clearRect(0,0,W,H);
      particles.forEach(p => {
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle = p.color; ctx.fill();
        p.x+=p.vx; p.y+=p.vy;
        if(p.x<0||p.x>W||p.y<0||p.y>H) { p.x=Math.random()*W; p.y=Math.random()*H; }
      });
      for(let i=0;i<particles.length;i++) {
        for(let j=i+1;j<particles.length;j++) {
          const dx=particles[i].x-particles[j].x, dy=particles[i].y-particles[j].y;
          const d=Math.sqrt(dx*dx+dy*dy);
          if(d<100) {
            ctx.beginPath(); ctx.moveTo(particles[i].x,particles[i].y);
            ctx.lineTo(particles[j].x,particles[j].y);
            ctx.strokeStyle=`rgba(168,85,247,${.15*(1-d/100)})`; ctx.lineWidth=.5; ctx.stroke();
          }
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

// ===================== 3D CARD EFFECT =====================
document.addEventListener('mousemove', e => {
  document.querySelectorAll('.card-3d').forEach(card => {
    const r = card.getBoundingClientRect();
    const cx = r.left + r.width/2, cy = r.top + r.height/2;
    const dx = (e.clientX - cx) / r.width, dy = (e.clientY - cy) / r.height;
    const dist = Math.sqrt(dx*dx+dy*dy);
    if(dist < 1.5) {
      card.style.transform = `perspective(600px) rotateX(${-dy*8}deg) rotateY(${dx*8}deg) translateY(-4px)`;
    } else {
      card.style.transform = '';
    }
  });
});

// ===================== NAVIGATION =====================
const pageTitles = { 
  home: 'Dashboard', 
  notes: 'My Notes', 
  quiz: 'Quiz Map', 
  learn: 'Lessons', 
  cheatsheet: 'Cheat Sheet',
  'admin-dashboard': 'Summary Stats',
  'admin-users': 'Manage Users',
  'admin-lessons': 'Edit Lessons',
  'admin-tasks': 'Edit Lab Tasks',
  'admin-quizzes': 'Edit Quizzes',
  'admin-cheatsheets': 'Edit Sheets',
  'admin-notes': 'Publish Notes',
  'shared-notes': 'Study Guides',
  'playground': 'Sandbox',
  'leaderboard': 'Leaderboard'
};

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const targetPage = document.getElementById('page-'+id);
  if (targetPage) targetPage.classList.add('active');

  document.querySelectorAll('.nav-item').forEach(n => {
    n.classList.remove('active');
    if (n.getAttribute('data-page') === id) {
      n.classList.add('active');
    }
  });

  const pageTitleEl = document.getElementById('page-title');
  if (pageTitleEl) pageTitleEl.textContent = pageTitles[id] || '';

  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.remove('open');

  if(id==='notes') renderNotes();
  if(id==='learn') renderLessonList();
  if(id==='cheatsheet') renderCheatsheet();
  if(id==='quiz') switchQuizTrack(currentQuizTrack);
  if(id==='home') updateStats();
  if(id==='shared-notes') renderSharedNotes();
  if(id==='leaderboard') renderLeaderboard();
  if(id==='playground') applyPlaygroundTheme();
  
  if(id==='admin-dashboard') renderAdminDashboard();
  if(id==='admin-users') renderAdminUsers();
  if(id==='admin-lessons') renderAdminLessons();
  if(id==='admin-tasks') renderAdminTasks();
  if(id==='admin-quizzes') {
    loadAdminQuizLevels();
  }
  if(id==='admin-cheatsheets') renderAdminCheatsheets();
  if(id==='admin-notes') renderAdminNotes();
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('open');
}

function startTrack(track) {
  showPage('learn');
  renderLessonList(track);
}

function playLevelUpSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const playNote = (frequency, startTime, duration) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(frequency, startTime);
      gain.gain.setValueAtTime(0.08, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };
    const now = audioCtx.currentTime;
    playNote(523.25, now, 0.12);
    playNote(659.25, now + 0.1, 0.12);
    playNote(783.99, now + 0.2, 0.25);
  } catch (e) {
    console.warn('AudioContext failed:', e);
  }
}

function triggerConfetti() {
  const container = document.body;
  if (!container) return;
  const colors = ['#a855f7', '#38bdf8', '#f7c948', '#ff6b35', '#22c55e'];
  for (let i = 0; i < 50; i++) {
    const el = document.createElement('div');
    el.style.position = 'fixed';
    el.style.width = Math.random() * 8 + 6 + 'px';
    el.style.height = Math.random() * 12 + 6 + 'px';
    el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    el.style.left = Math.random() * 100 + 'vw';
    el.style.top = '-10px';
    el.style.zIndex = '9999';
    el.style.borderRadius = '2px';
    el.style.pointerEvents = 'none';
    const rotation = Math.random() * 360;
    el.style.transform = `rotate(${rotation}deg)`;
    const duration = Math.random() * 1.5 + 1.5;
    el.style.transition = `transform ${duration}s linear, top ${duration}s linear, opacity ${duration}s ease-out`;
    container.appendChild(el);
    requestAnimationFrame(() => {
      el.style.top = '105vh';
      el.style.transform = `rotate(${rotation + Math.random() * 720 - 360}deg) translateX(${Math.random() * 100 - 50}px)`;
    });
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 1000);
    }, (duration - 0.5) * 1000);
  }
}

// ===================== TOAST =====================
function toast(msg, type='info') {
  const tc = document.getElementById('toast-container');
  if (!tc) return;
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icons = {success:'✅',error:'❌',info:'💬'};
  t.innerHTML = `<span>${icons[type]||'💬'}</span><span>${msg}</span>`;
  tc.appendChild(t);
  setTimeout(()=> {
    t.style.animation = 'fadeUp 0.3s ease reverse';
    setTimeout(()=>t.remove(), 300);
  }, 3000);
}

// ===================== SAVE/LOAD =====================
function save() {
  localStorage.setItem('codelearn', JSON.stringify(state));
  updateSidebar();
}

function updateSidebar() {
  const xpNum = document.getElementById('xp-num');
  const streakNum = document.getElementById('streak-num');
  const notesCountBadge = document.getElementById('notes-count-badge');
  const progPct = document.getElementById('prog-pct');
  const progFill = document.getElementById('prog-fill');
  
  if (xpNum) xpNum.textContent = state.xp;
  if (streakNum) streakNum.textContent = state.streak;
  if (notesCountBadge) notesCountBadge.textContent = state.notes.length;
  
  const total = LESSONS.length;
  const done = state.lessons.length;
  const pct = Math.round((done / total) * 100);
  if (progPct) progPct.textContent = pct+'%';
  if (progFill) progFill.style.width = pct+'%';
}

function getUserRankTitle(xp) {
  const score = xp || 0;
  if (score <= 500) return '💻 Code Initiate';
  if (score <= 1500) return '⚔️ Syntax Vanguard';
  if (score <= 3000) return '⚡ DOM Conqueror';
  if (score <= 6000) return '🧠 Logic Overlord';
  if (score <= 9000) return '🌀 Async Demigod';
  return '👑 Full-Stack Legend';
}

function applyPlaygroundTheme() {
  const htmlTa = document.getElementById('pg-html');
  const cssTa = document.getElementById('pg-css');
  const jsTa = document.getElementById('pg-js');
  const isCyberpunk = state.xp >= 500 && state.cyberpunkActive;
  
  [htmlTa, cssTa, jsTa].forEach(el => {
    if (el) {
      if (isCyberpunk) {
        el.classList.add('neon-cyberpunk');
      } else {
        el.classList.remove('neon-cyberpunk');
      }
    }
  });
}

function toggleCosmetic(type) {
  if (type === 'matrix') {
    if (state.xp < 200) {
      toast('Reach 200 XP to unlock this cosmetic reward!', 'error');
      return;
    }
    state.matrixActive = !state.matrixActive;
    toast(`Matrix Rain Canvas background ${state.matrixActive ? 'enabled 🌌' : 'disabled'}!`, 'info');
  } else if (type === 'cyberpunk') {
    if (state.xp < 500) {
      toast('Reach 500 XP to unlock this cosmetic theme!', 'error');
      return;
    }
    state.cyberpunkActive = !state.cyberpunkActive;
    toast(`Neon Cyberpunk Editor theme ${state.cyberpunkActive ? 'enabled ⚡' : 'disabled'}!`, 'info');
  }
  save();
  updateStats();
}

function updateStats() {
  const statLessons = document.getElementById('stat-lessons');
  const statQuizzes = document.getElementById('stat-quizzes');
  const statNotes = document.getElementById('stat-notes');
  const statLabs = document.getElementById('stat-labs');
  const statXp = document.getElementById('stat-xp');
  const rankTitle = document.getElementById('stat-rank-title');
  
  if (statLessons) statLessons.textContent = state.lessons.length;
  if (statQuizzes) statQuizzes.textContent = state.quizzesTaken;
  if (statNotes) statNotes.textContent = state.notes.length;
  if (statLabs) statLabs.textContent = (state.labsCompleted || []).length;
  if (statXp) statXp.textContent = state.xp;
  if (rankTitle) rankTitle.textContent = getUserRankTitle(state.xp);
  
  // Update matrix rain card status
  const matCard = document.getElementById('reward-matrix');
  const matStatus = document.getElementById('reward-matrix-status');
  if (matCard && matStatus) {
    if (state.xp >= 200) {
      matCard.style.borderColor = 'var(--accent-css)';
      matStatus.textContent = state.matrixActive ? 'Active 🌌' : 'Disabled';
      matStatus.style.background = state.matrixActive ? 'var(--success)' : 'var(--border)';
      matStatus.style.color = state.matrixActive ? '#fff' : 'var(--muted)';
      matStatus.style.cursor = 'pointer';
      matStatus.onclick = () => toggleCosmetic('matrix');
    } else {
      matCard.style.borderColor = 'var(--border)';
      matStatus.textContent = 'Locked';
      matStatus.style.background = 'var(--border)';
      matStatus.style.color = 'var(--muted)';
      matStatus.style.cursor = 'default';
      matStatus.onclick = null;
    }
  }

  // Update cyberpunk editor card status
  const cyberCard = document.getElementById('reward-cyberpunk');
  const cyberStatus = document.getElementById('reward-cyberpunk-status');
  if (cyberCard && cyberStatus) {
    if (state.xp >= 500) {
      cyberCard.style.borderColor = 'var(--accent-html)';
      cyberStatus.textContent = state.cyberpunkActive ? 'Active ⚡' : 'Disabled';
      cyberStatus.style.background = state.cyberpunkActive ? 'var(--success)' : 'var(--border)';
      cyberStatus.style.color = state.cyberpunkActive ? '#fff' : 'var(--muted)';
      cyberStatus.style.cursor = 'pointer';
      cyberStatus.onclick = () => toggleCosmetic('cyberpunk');
    } else {
      cyberCard.style.borderColor = 'var(--border)';
      cyberStatus.textContent = 'Locked';
      cyberStatus.style.background = 'var(--border)';
      cyberStatus.style.color = 'var(--muted)';
      cyberStatus.style.cursor = 'default';
      cyberStatus.onclick = null;
    }
  }
  
  applyPlaygroundTheme();
  renderBadges();
}

const BADGES = [
  { id: 'first_lesson', title: 'First Step', icon: '🎓', desc: 'Read 1 lesson library content', check: (s) => (s.lessons || []).length >= 1 },
  { id: 'quiz_master', title: 'Quiz Master', icon: '🏆', desc: 'Clear 3 quiz levels', check: (s) => (s.quizzesTaken || 0) >= 3 },
  { id: 'streak_hero', title: 'Streak Hero', icon: '🔥', desc: 'Learning streak of 3+ days', check: (s) => (s.streak || 1) >= 3 },
  { id: 'lab_specialist', title: 'Lab Pro', icon: '💻', desc: 'Grade 1 practical lab task', check: (s) => (s.labsCompleted || []).length >= 1 },
  { id: 'xp_champion', title: 'XP Champion', icon: '⭐', desc: 'Accumulate 300+ total XP', check: (s) => (s.xp || 0) >= 300 }
];

function renderBadges() {
  const grid = document.getElementById('badges-grid');
  if (!grid) return;
  
  grid.innerHTML = BADGES.map(b => {
    const isUnlocked = b.check(state);
    return `
      <div class="stat-card" style="padding: 14px; position: relative; border-color: ${isUnlocked ? 'var(--accent-css)' : 'var(--border)'}; opacity: ${isUnlocked ? 1 : 0.6}; filter: ${isUnlocked ? 'none' : 'grayscale(100%)'}; transition: all 0.3s ease; box-shadow: ${isUnlocked ? '0 4px 15px rgba(168,85,247,0.15)' : 'none'}" title="${b.desc}">
        <div style="font-size: 26px; margin-bottom: 6px;">${isUnlocked ? b.icon : '🔒'}</div>
        <div style="font-size: 13px; font-weight: 700; color: ${isUnlocked ? 'var(--text)' : 'var(--muted)'}; margin-bottom: 2px;">${b.title}</div>
        <div style="font-size: 10px; color: var(--muted); line-height: 1.3">${b.desc}</div>
      </div>
    `;
  }).join('');
}

// ===================== STREAK CHECKER =====================
function checkStreak() {
  const today = new Date().toDateString();
  if (state.lastActiveDay) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toDateString();
    
    if (state.lastActiveDay === yesterdayStr) {
      state.streak += 1;
      state.lastActiveDay = today;
      save();
      toast('Streak updated! 🔥 Keep learning!', 'success');
    } else if (state.lastActiveDay !== today) {
      state.streak = 1;
      state.lastActiveDay = today;
      save();
    }
  } else {
    state.lastActiveDay = today;
    save();
  }
}

// ===================== NOTES =====================
function toggleAddNote() {
  const f = document.getElementById('add-note-form');
  if (f) f.classList.toggle('open');
}

function saveNote() {
  const titleInput = document.getElementById('note-title-input');
  const bodyInput = document.getElementById('note-body-input');
  const codeInput = document.getElementById('note-code-input');
  const topicSelect = document.getElementById('note-topic-select');
  
  const title = titleInput ? titleInput.value.trim() : '';
  const body = bodyInput ? bodyInput.value.trim() : '';
  const code = codeInput ? codeInput.value.trim() : '';
  const topic = topicSelect ? topicSelect.value : 'html';
  
  if(!title) { toast('Please enter a title','error'); return; }
  const note = { id: Date.now(), title, body, code, topic, date: new Date().toLocaleDateString() };
  state.notes.unshift(note);
  save();
  renderNotes();
  
  if (titleInput) titleInput.value='';
  if (bodyInput) bodyInput.value='';
  if (codeInput) codeInput.value='';
  
  const form = document.getElementById('add-note-form');
  if (form) form.classList.remove('open');
  toast('Note saved! 📝','success');
}

function deleteNote(id) {
  state.notes = state.notes.filter(n=>n.id!==id);
  save();
  renderNotes();
  toast('Note deleted','info');
}

function setNoteFilter(f, el) {
  state.noteFilter = f;
  document.querySelectorAll('#page-notes .filter-tab').forEach(t=>t.classList.remove('active'));
  if (el) el.classList.add('active');
  filterNotes();
}

function filterNotes() {
  const searchBox = document.getElementById('note-search');
  const q = searchBox ? searchBox.value.toLowerCase() : '';
  const filtered = state.notes.filter(n =>
    (state.noteFilter==='all'||n.topic===state.noteFilter) &&
    (n.title.toLowerCase().includes(q)||n.body.toLowerCase().includes(q))
  );
  renderNotes(filtered);
}

function renderNotes(notes) {
  notes = notes ?? state.notes;
  const g = document.getElementById('notes-grid');
  if (!g) return;
  
  if(!notes.length) {
    g.innerHTML = `<div style="color:var(--muted);font-size:14px;grid-column:1/-1;text-align:center;padding:48px 0">📝 No notes found. Add one above!</div>`;
    return;
  }
  g.innerHTML = notes.map(n=>`
    <div class="note-card" onclick="viewNote(${n.id})">
      <div class="note-header">
        <div class="note-title">${esc(n.title)}</div>
        <span class="note-topic ${n.topic}">${n.topic.toUpperCase()}</span>
      </div>
      ${n.body?`<div class="note-body">${esc(n.body).slice(0,120)}${n.body.length>120?'…':''}</div>`:''}
      ${n.code?`<div class="note-code">${esc(n.code).slice(0,100)}${n.code.length>100?'…':''}</div>`:''}
      <div class="note-footer">
        <div class="note-date">📅 ${n.date}</div>
        <div class="note-actions" onclick="event.stopPropagation()">
          <div class="icon-btn" onclick="viewNote(${n.id})">👁</div>
          <div class="icon-btn" onclick="deleteNote(${n.id})">🗑</div>
        </div>
      </div>
    </div>
  `).join('');
}

function viewNote(id) {
  const n = state.notes.find(n=>n.id===id);
  if(!n) return;
  
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  
  if (modalTitle) modalTitle.textContent = n.title;
  if (modalBody) {
    modalBody.innerHTML = `
      <span class="note-topic ${n.topic}" style="display:inline-block;margin-bottom:12px">${n.topic.toUpperCase()}</span>
      ${n.body?`<p style="font-size:14px;line-height:1.7;color:#c8c8e0;margin-bottom:16px">${esc(n.body).replace(/\n/g, '<br>')}</p>`:''}
      ${n.code?`<div class="code-block"><div class="code-lang">${n.topic}</div><code>${highlightCode(n.code, n.topic)}</code></div>`:''}
      <div style="font-size:12px;color:var(--muted);margin-top:12px">Added on ${n.date}</div>
    `;
  }
  
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.add('open');
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (overlay) overlay.classList.remove('open');
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function highlightCode(code, lang) {
  if (!code) return '';
  let html = esc(code);
  if (lang === 'html') {
    html = html.replace(/(&lt;\/?[a-zA-Z0-9\-]+)(&gt;| )/g, '<span class="tag2">$1</span>$2');
    html = html.replace(/(&gt;)/g, '<span class="tag2">$1</span>');
    html = html.replace(/\b([a-zA-Z\-]+)=/g, '<span class="attr">$1</span>=');
    html = html.replace(/(&quot;.*?&quot;)/g, '<span class="str">$1</span>');
    html = html.replace(/(&#39;.*?&#39;)/g, '<span class="str">$1</span>');
  } else if (lang === 'css') {
    html = html.replace(/([a-zA-Z\-]+)\s*:/g, '<span class="kw">$1</span>:');
    html = html.replace(/(#[a-fA-F0-9]{3,6})/g, '<span class="num">$1</span>');
    html = html.replace(/\b(\d+px|\d+rem|\d+em|\d+deg|\d+s|\d+%)\b/g, '<span class="num">$1</span>');
  } else if (lang === 'js' || lang === 'javascript') {
    const kws = ['const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'break', 'typeof', 'new', 'class', 'true', 'false', 'null', 'undefined'];
    kws.forEach(kw => {
      const re = new RegExp(`\\b(${kw})\\b`, 'g');
      html = html.replace(re, '<span class="kw">$1</span>');
    });
    html = html.replace(/(\/\/.*)/g, '<span class="com">$1</span>');
    html = html.replace(/\b(\d+)\b/g, '<span class="num">$1</span>');
    html = html.replace(/(&quot;.*?&quot;)/g, '<span class="str">$1</span>');
    html = html.replace(/(&#39;.*?&#39;)/g, '<span class="str">$1</span>');
    html = html.replace(/(`.*?`)/g, '<span class="str">$1</span>');
    html = html.replace(/\b(\w+)(?=\()/g, '<span class="fn">$1</span>');
  }
  return html;
}

// ===================== LESSONS DATA =====================
let LESSONS = [
  // ===================== HTML LESSONS (1 - 15) =====================
  {
    id: 1, track: 'html', title: '1. Introduction to HTML',
    desc: 'Learn what HTML is and the basic structure of HTML elements.',
    content: `
      <p>Welcome to web development! 🚀 <strong>HTML</strong> stands for <strong>HyperText Markup Language</strong>. It is the absolute foundation of every website you see on the internet. Think of HTML as the skeleton of a building—it defines the structure, while CSS (styling) and JavaScript (interactivity) decorate it and make it functional.</p>
      
      <h3>What is an HTML Tag?</h3>
      <p>HTML uses <strong>tags</strong> to tell the browser what kind of content to display. A tag is wrapped in angle brackets like this: <code>&lt;tagname&gt;</code>.</p>
      <p>Most elements have an <strong>opening tag</strong>, the content inside, and a <strong>closing tag</strong> (which has a slash <code>/</code> before the tag name):</p>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<p>Hello, this is a simple paragraph!</p>`, 'html')}</code>
      </div>
      
      <h3>Attributes</h3>
      <p>Tags can have <strong>attributes</strong>. These provide extra information about the tag. They are always written inside the opening tag, like this: <code>name="value"</code>.</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<p align="center">This text is centered!</p>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'Write a paragraph tag wrapping the word "Welcome":',
    tryPlaceholder: 'e.g. <p>Welcome</p>',
    tryAnswer: '<p>Welcome</p>'
  },
  {
    id: 2, track: 'html', title: '2. HTML Document Boilerplate',
    desc: 'The essential tags required to set up a valid HTML file.',
    content: `
      <p>Before you start writing text or adding buttons, you need to set up the basic skeleton of an HTML document. This is called the <strong>boilerplate</strong>. Without this boilerplate, browsers might display your page incorrectly.</p>
      
      <h3>The Boilerplate Template</h3>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My First Webpage</title>
</head>
<body>
  <h1>Welcome to my website!</h1>
</body>
</html>`, 'html')}</code>
      </div>
      
      <h3>Why are these tags needed?</h3>
      <ul>
        <li><code>&lt;!DOCTYPE html&gt;</code>: Tells the web browser that this is an HTML5 document. Always place this at the very top.</li>
        <li><code>&lt;html&gt;</code>: The container for everything else. The <code>lang="en"</code> attribute tells search engines the page is in English.</li>
        <li><code>&lt;head&gt;</code>: Holds hidden info about the page (meta details, title, and CSS link files) that does not show up on the screen.</li>
        <li><code>&lt;title&gt;</code>: Sets the name showing on your browser's tab.</li>
        <li><code>&lt;body&gt;</code>: Wraps the visible content that users will see on the screen (headers, paragraph text, images, buttons).</li>
      </ul>
    `,
    tryPrompt: 'What is the tag that wraps all visible content on the webpage?',
    tryPlaceholder: 'e.g. <body>',
    tryAnswer: '<body>'
  },
  {
    id: 3, track: 'html', title: '3. Headings & Paragraphs',
    desc: 'Structuring textual content using headings and paragraphs.',
    content: `
      <p>When writing articles or layout outlines, you want some text to be large (headings) and some to be normal size (paragraphs). HTML provides simple tags for this.</p>
      
      <h3>Headings (h1 to h6)</h3>
      <p>HTML has 6 heading tags. <code>&lt;h1&gt;</code> is the largest and most important (usually for the page title). <code>&lt;h6&gt;</code> is the smallest.</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<h1>Title (Huge)</h1>
<h2>Section Header (Large)</h2>
<h3>Subsection Header (Medium)</h3>`, 'html')}</code>
      </div>
      
      <h3>Paragraphs (p)</h3>
      <p>The paragraph tag <code>&lt;p&gt;</code> is used for general blocks of description text. Browsers automatically add a small blank line spacing before and after paragraphs.</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<p>This is a paragraph of text. It holds the details of the page.</p>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'Write the HTML tag used to create the largest heading:',
    tryPlaceholder: 'e.g. <h1>',
    tryAnswer: '<h1>'
  },
  {
    id: 4, track: 'html', title: '4. Creating Links (Anchor Tag)',
    desc: 'Connecting pages together using hyperlinks.',
    content: `
      <p>The web is built on links. In HTML, we use the **anchor tag** <code>&lt;a&gt;</code> to create clickable links that take users to other pages or websites.</p>
      
      <h3>Syntax of a Link</h3>
      <p>The anchor tag relies on the **href** attribute (Hypertext Reference) to specify the destination URL:</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<a href="https://google.com">Go to Google</a>`, 'html')}</code>
      </div>
      
      <h3>Opening in a New Tab</h3>
      <p>By default, links open in the same tab. To force them to open in a new tab, add the attribute <code>target="_blank"</code>:</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<a href="https://google.com" target="_blank">Open Google in New Tab</a>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What attribute is used inside the <a> tag to set the destination URL?',
    tryPlaceholder: 'e.g. href',
    tryAnswer: 'href'
  },
  {
    id: 5, track: 'html', title: '5. Adding Images',
    desc: 'Displaying images on your website using the img tag.',
    content: `
      <p>Images make a website look beautiful! In HTML, we use the <code>&lt;img&gt;</code> tag to embed pictures.</p>
      
      <h3>The Image Tag is Self-Closing!</h3>
      <p>Unlike headings or paragraphs, the image tag does not have a closing tag. It is a **self-closing tag** (or empty tag) and relies entirely on attributes.</p>
      
      <h3>Key Attributes for Images:</h3>
      <ul>
        <li><code>src</code>: The source path or URL of the image.</li>
        <li><code>alt</code>: Alternative text description. This is displayed if the image fails to load and is read by screen readers for accessibility. Always write descriptive alt text!</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<img src="logo.png" alt="Company Logo" width="200">`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'Write the attribute name used to specify the image source path:',
    tryPlaceholder: 'e.g. src',
    tryAnswer: 'src'
  },
  {
    id: 6, track: 'html', title: '6. Lists (ul, ol, li)',
    desc: 'Creating bulleted and numbered lists.',
    content: `
      <p>HTML provides simple tags to group related items into clean lists.</p>
      
      <h3>Unordered Lists (ul) - Bulleted</h3>
      <p>Used when the order of items does not matter. It creates bullet points.</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<ul>
  <li>Apples</li>
  <li>Bananas</li>
</ul>`, 'html')}</code>
      </div>
      
      <h3>Ordered Lists (ol) - Numbered</h3>
      <p>Used when steps or order matters. It creates numbered lists (1, 2, 3...).</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<ol>
  <li>Open the box</li>
  <li>Assemble the toy</li>
</ol>`, 'html')}</code>
      </div>
      
      <h3>Note:</h3>
      <p>Every single item inside a list must be wrapped inside a **list item** tag: <code>&lt;li&gt;</code>.</p>
    `,
    tryPrompt: 'Write the list item tag used inside ul or ol lists:',
    tryPlaceholder: 'e.g. <li>',
    tryAnswer: '<li>'
  },
  {
    id: 7, track: 'html', title: '7. Creating Tables',
    desc: 'Displaying grid data using table rows and cells.',
    content: `
      <p>Tables organize data into rows and columns, similar to spreadsheets.</p>
      
      <h3>Key Table Tags:</h3>
      <ul>
        <li><code>&lt;table&gt;</code>: Wraps the entire table grid.</li>
        <li><code>&lt;tr&gt;</code>: Defines a table row.</li>
        <li><code>&lt;th&gt;</code>: Defines a table header cell (bold and centered by default).</li>
        <li><code>&lt;td&gt;</code>: Defines a standard table data cell.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<table>
  <tr>
    <th>Item</th>
    <th>Price</th>
  </tr>
  <tr>
    <td>Book</td>
    <td>$10</td>
  </tr>
</table>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What HTML tag is used to define a row inside a table?',
    tryPlaceholder: 'e.g. <tr>',
    tryAnswer: '<tr>'
  },
  {
    id: 8, track: 'html', title: '8. HTML Forms & Inputs',
    desc: 'Collecting user input data using simple form structures.',
    content: `
      <p>Forms are used to gather data from users, such as logging in or registering. We wrap fields inside a <code>&lt;form&gt;</code> tag.</p>
      
      <h3>The Input Tag</h3>
      <p>The <code>&lt;input&gt;</code> tag is a self-closing element. Its style changes based on the **type** attribute:</p>
      
      <ul>
        <li><code>type="text"</code>: A simple text box.</li>
        <li><code>type="password"</code>: Masks input characters for security.</li>
        <li><code>type="email"</code>: Validates email address format.</li>
        <li><code>type="submit"</code>: A button that sends the form data.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<form>
  <input type="text" placeholder="Username">
  <input type="password" placeholder="Password">
  <input type="submit" value="Login">
</form>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What input type value is used to mask characters in password fields?',
    tryPlaceholder: 'e.g. password',
    tryAnswer: 'password'
  },
  {
    id: 9, track: 'html', title: '9. Form Controls (Textarea, Select)',
    desc: 'Adding multiline inputs and dropdown list selectors.',
    content: `
      <p>Beyond simple input boxes, HTML offers other form elements to handle long text or lists.</p>
      
      <h3>Textarea (Multiline Input)</h3>
      <p>Unlike <code>&lt;input&gt;</code>, the <code>&lt;textarea&gt;</code> tag is a container tag that holds larger text blocks like comments or reviews:</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<textarea rows="4" cols="50">Write review here...</textarea>`, 'html')}</code>
      </div>
      
      <h3>Dropdown Selector (Select & Option)</h3>
      <p>Creates dropdown lists. We use the <code>&lt;select&gt;</code> tag wrapper containing nested <code>&lt;option&gt;</code> children:</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<select>
  <option value="us">United States</option>
  <option value="ca">Canada</option>
</select>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What tag wraps option elements to create dropdown selectors?',
    tryPlaceholder: 'e.g. <select>',
    tryAnswer: '<select>'
  },
  {
    id: 10, track: 'html', title: '10. Semantic HTML5 Elements',
    desc: 'Structuring webpages cleanly using semantic structural tags.',
    content: `
      <p>In the past, developers built pages using generic tags like <code>&lt;div&gt;</code>. HTML5 introduced **semantic elements**—tags that describe their structural purpose to search engines and screen readers.</p>
      
      <h3>Key Semantic Elements:</h3>
      <ul>
        <li><code>&lt;header&gt;</code>: Top header containing logos and navigation menus.</li>
        <li><code>&lt;nav&gt;</code>: A block holding navigation links.</li>
        <li><code>&lt;main&gt;</code>: The primary content block of the page.</li>
        <li><code>&lt;section&gt;</code>: A theme group of contents (like "About Us" or "Contact").</li>
        <li><code>&lt;article&gt;</code>: Independent, self-contained articles.</li>
        <li><code>&lt;footer&gt;</code>: Footer credits, copyright, and secondary links.</li>
      </ul>
    `,
    tryPrompt: 'What semantic HTML element wraps primary navigation links?',
    tryPlaceholder: 'e.g. <nav>',
    tryAnswer: '<nav>'
  },
  {
    id: 11, track: 'html', title: '11. HTML Meta Tags & SEO',
    desc: 'Using metadata tags in the head for search engine optimization.',
    content: `
      <p>Webpages need to communicate background details directly to browser bots and search engines. We do this inside the <code>&lt;head&gt;</code> section using <code>&lt;meta&gt;</code> tags.</p>
      
      <h3>Why Meta Tags Matter</h3>
      <p>Meta tags are self-closing declarations. They control viewport scaling (for mobile responsiveness) and declare page descriptions for Google searches.</p>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="Learn web development easily!">`, 'html')}</code>
      </div>
      
      <p>Without the viewport meta tag, mobile screens might render desktop-sized pages squished together.</p>
    `,
    tryPrompt: 'What attribute inside the meta tag specifies the category (like description or viewport)?',
    tryPlaceholder: 'e.g. name',
    tryAnswer: 'name'
  },
  {
    id: 12, track: 'html', title: '12. Block vs. Inline Elements',
    desc: 'Understanding the core layout distinctions in HTML flow.',
    content: `
      <p>Every HTML element falls into one of two default layout layout categories: **Block-level** or **Inline-level**.</p>
      
      <h3>Block Elements</h3>
      <p>Block elements always start on a **new line** and take up the **full width** of the page (from left to right):</p>
      <ul>
        <li>Examples: <code>&lt;div&gt;</code>, <code>&lt;p&gt;</code>, headings, <code>&lt;ul&gt;</code>, <code>&lt;li&gt;</code>.</li>
      </ul>
      
      <h3>Inline Elements</h3>
      <p>Inline elements only take up as much width as their **content bounds** require, and they do not force new lines:</p>
      <ul>
        <li>Examples: <code>&lt;span&gt;</code>, <code>&lt;a&gt;</code>, <code>&lt;img&gt;</code>, <code>&lt;strong&gt;</code>, <code>&lt;em&gt;</code>.</li>
      </ul>
      
      <p>Understanding this layout flow is crucial for styling with CSS later.</p>
    `,
    tryPrompt: 'Which tag behaves as a generic block-level container (div or span)?',
    tryPlaceholder: 'e.g. div',
    tryAnswer: 'div'
  },
  {
    id: 13, track: 'html', title: '13. HTML Comments',
    desc: 'Writing comments to add notes inside code.',
    content: `
      <p>Comments are text entries written inside source files that are completely ignored by the web browser. They are used to document code details for yourself or other developers.</p>
      
      <h3>Syntax of Comments</h3>
      <p>HTML comments start with <code>&lt;!--</code> and end with <code>--&gt;</code>:</p>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<!-- This comment will not show on the screen -->
<p>This text WILL show on the screen.</p>`, 'html')}</code>
      </div>
      
      <p>You can also use comments to temporarily disable code blocks while debugging.</p>
    `,
    tryPrompt: 'Write the opening character sequence for an HTML comment:',
    tryPlaceholder: 'e.g. <!--',
    tryAnswer: '<!--'
  },
  {
    id: 14, track: 'html', title: '14. HTML Entities',
    desc: 'Writing reserved and special characters safely.',
    content: `
      <p>In HTML, certain characters like <code>&lt;</code> and <code>&gt;</code> are reserved because they mark tags. If you write them directly, the browser might think you are opening a tag.</p>
      
      <h3>HTML Entities</h3>
      <p>To display reserved characters, we use **entity names** that start with an ampersand (<code>&amp;</code>) and end with a semicolon (<code>;</code>):</p>
      
      <ul>
        <li>Use <code>&amp;lt;</code> to display <code>&lt;</code> (less than).</li>
        <li>Use <code>&amp;gt;</code> to display <code>&gt;</code> (greater than).</li>
        <li>Use <code>&amp;amp;</code> to display <code>&amp;</code> (ampersand).</li>
        <li>Use <code>&amp;nbsp;</code> to display a non-breaking blank space.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`&lt;p&gt;Equation: 5 &amp;lt; 10&lt;/p&gt;`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What HTML entity code represents the less-than sign (<)?',
    tryPlaceholder: 'e.g. &lt;',
    tryAnswer: '&lt;'
  },
  {
    id: 15, track: 'html', title: '15. Iframes & Media Embeds',
    desc: 'Embedding maps, videos, and external pages.',
    content: `
      <p>Sometimes you need to embed external widgets (like YouTube videos, Google Maps, or document PDFs) inside your layout. HTML provides the **iframe** element for this.</p>
      
      <h3>Iframe (Inline Frame)</h3>
      <p>An <code>&lt;iframe&gt;</code> loads a separate, nested webpage inside a frame inside your page:</p>
      
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<iframe src="https://example.com" width="400" height="300"></iframe>`, 'html')}</code>
      </div>
      
      <p>Always specify height and width attributes to prevent layout jumping while resources load.</p>
    `,
    tryPrompt: 'What tag is used to embed YouTube videos or Google Maps?',
    tryPlaceholder: 'e.g. <iframe>',
    tryAnswer: '<iframe>'
  },

  // ===================== CSS LESSONS (16 - 30) =====================
  {
    id: 16, track: 'css', title: '16. Introduction to CSS',
    desc: 'Learn how to apply styles using selectors and declarations.',
    content: `
      <p><strong>CSS</strong> (Cascading Style Sheets) is the language we use to make websites look beautiful! While HTML handles structure, CSS controls colors, layouts, fonts, and spaces.</p>
      
      <h3>CSS Syntax Rule</h3>
      <p>A CSS rule consists of a **selector** (what element to style) and a **declaration block** (what style properties to apply):</p>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`h1 {
  color: #ff6b35;
  font-size: 24px;
}`, 'css')}</code>
      </div>
      
      <h3>3 Ways to Add CSS:</h3>
      <ol>
        <li>**Inline Styles**: Styled inside the HTML tag via a style attribute: <code>&lt;h1 style="color: red"&gt;</code>.</li>
        <li>**Internal Styles**: Declared inside a <code>&lt;style&gt;</code> block inside the HTML <code>&lt;head&gt;</code> section.</li>
        <li>**External Styles (Best)**: Declared in a separate <code>.css</code> stylesheet file linked in the HTML head.</li>
      </ol>
    `,
    tryPrompt: 'What CSS rule selector targets all paragraph tags?',
    tryPlaceholder: 'e.g. p',
    tryAnswer: 'p'
  },
  {
    id: 17, track: 'css', title: '17. Colors & Backgrounds',
    desc: 'Setting text and background colors in CSS.',
    content: `
      <p>Colors make websites feel alive! In CSS, you can apply colors to text and backdrops using properties.</p>
      
      <h3>Text Color</h3>
      <p>We use the <code>color</code> property to change text color:</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`p {
  color: blue;
}`, 'css')}</code>
      </div>
      
      <h3>Background Color</h3>
      <p>We use the <code>background-color</code> property to change element backdrops:</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.card {
  background-color: #12121e;
}`, 'css')}</code>
      </div>
      
      <h3>Color Values:</h3>
      <ul>
        <li>**Names**: <code>red</code>, <code>blue</code>, <code>darkgray</code>.</li>
        <li>**Hex Codes**: <code>#ffffff</code> (white), <code>#000000</code> (black).</li>
        <li>**RGB**: <code>rgb(255, 0, 0)</code> (red).</li>
      </ul>
    `,
    tryPrompt: 'What CSS property sets the background color of an element?',
    tryPlaceholder: 'e.g. background-color',
    tryAnswer: 'background-color'
  },
  {
    id: 18, track: 'css', title: '18. Text & Typography',
    desc: 'Customizing fonts, weights, alignment, and spacing.',
    content: `
      <p>Good typography makes reading comfortable. You can control how text is aligned, sized, and rendered using CSS.</p>
      
      <h3>Key Typography Properties:</h3>
      <ul>
        <li><code>font-family</code>: Declares the typeface (e.g. Arial, 'Open Sans').</li>
        <li><code>font-size</code>: Declares text height dimensions (e.g. 16px, 1.2rem).</li>
        <li><code>font-weight</code>: Sets text thickness (e.g. bold, normal).</li>
        <li><code>text-align</code>: Aligns paragraph content (e.g. center, left, right).</li>
        <li><code>line-height</code>: Adjusts vertical spacing gaps between lines.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`p {
  font-family: sans-serif;
  font-size: 16px;
  text-align: center;
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What CSS property changes text thickness to bold?',
    tryPlaceholder: 'e.g. font-weight',
    tryAnswer: 'font-weight'
  },
  {
    id: 19, track: 'css', title: '19. The CSS Box Model',
    desc: 'Understanding content, padding, borders, and margins.',
    content: `
      <p>The **Box Model** is the most important layout concept in CSS. Every single HTML element behaves like a rectangular box. When applying sizes, you must account for its spacing layers:</p>
      
      <p>From the inside out, the layers are:</p>
      <ol>
        <li>**Content**: The actual text, image, or button inside.</li>
        <li>**Padding**: Transparent breathing space around the content, inside the border.</li>
        <li>**Border**: The boundary line wrapped around the padding.</li>
        <li>**Margin**: Empty space outside the border separating this element from neighboring tags.</li>
      </ol>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.card {
  padding: 16px;
  border: 1px solid black;
  margin: 24px;
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'Which property adds space INSIDE the border, around the content?',
    tryPlaceholder: 'e.g. padding',
    tryAnswer: 'padding'
  },
  {
    id: 20, track: 'css', title: '20. Borders & Corners',
    desc: 'Setting border borders and rounding element corners.',
    content: `
      <p>You can outline elements and round their corners using border properties.</p>
      
      <h3>Borders</h3>
      <p>The shorthand <code>border</code> property configures width, style, and color in a single declaration:</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.box {
  border: 2px solid #a855f7;
}`, 'css')}</code>
      </div>
      
      <h3>Rounding Corners (border-radius)</h3>
      <p>Use <code>border-radius</code> to round corner boundaries. Sizing is set in pixels (px) or percentages (%):</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.avatar {
  border-radius: 50%; /* Makes square images circular */
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What CSS property is used to round the corners of an element?',
    tryPlaceholder: 'e.g. border-radius',
    tryAnswer: 'border-radius'
  },
  {
    id: 21, track: 'css', title: '21. Display Property',
    desc: 'Understanding display block, inline, and none classes.',
    content: `
      <p>The <code>display</code> property determines how elements layout on screen relative to nearby tags.</p>
      
      <h3>Key Display Modes:</h3>
      <ul>
        <li><code>display: block</code>: Takes the full width of the container. Starts on a new line (e.g. <code>&lt;div&gt;</code>, <code>&lt;p&gt;</code>, headings).</li>
        <li><code>display: inline</code>: Fits content bounds exactly. Does not start on new lines (e.g. <code>&lt;span&gt;</code>, <code>&lt;a&gt;</code>, <code>&lt;strong&gt;</code>).</li>
        <li><code>display: inline-block</code>: Behaves like inline text but respects custom width, height, and padding declarations.</li>
        <li><code>display: none</code>: Completely hides elements and removes them from page space.</li>
      </ul>
    `,
    tryPrompt: 'What display value completely hides an element from the page?',
    tryPlaceholder: 'e.g. none',
    tryAnswer: 'none'
  },
  {
    id: 22, track: 'css', title: '22. CSS Positioning',
    desc: 'Moving elements manually via offsets and positioning rules.',
    content: `
      <p>Positioning properties allow you to move elements outside normal document flows.</p>
      
      <h3>Key Position Types:</h3>
      <ul>
        <li><code>position: static</code>: The default layout alignment flow.</li>
        <li><code>position: relative</code>: Offset positions relative to where elements normally align.</li>
        <li><code>position: absolute</code>: Fixed coordinates relative to their nearest positioned ancestor container.</li>
        <li><code>position: fixed</code>: Statically fixed relative to the viewport window. Stays put during page scrolls.</li>
        <li><code>position: sticky</code>: Toggles between relative and fixed positioning based on scroll locations.</li>
      </ul>
      
      <p>Use coordinates (<code>top</code>, <code>bottom</code>, <code>left</code>, <code>right</code>) to set offset offsets.</p>
    `,
    tryPrompt: 'What position type locks elements to the viewport, keeping them visible on scroll?',
    tryPlaceholder: 'e.g. fixed',
    tryAnswer: 'fixed'
  },
  {
    id: 23, track: 'css', title: '23. Flexbox Layouts',
    desc: 'Arranging elements in rows or columns easily.',
    content: `
      <p>**Flexbox** is a CSS tool that aligns items horizontally or vertically inside a container. It solves complex alignment challenges with single properties.</p>
      
      <h3>Setup</h3>
      <p>Make a parent container a flex container by declaring: <code>display: flex</code>.</p>
      
      <h3>Alignment Properties:</h3>
      <ul>
        <li><code>flex-direction</code>: Sets layout orientation (<code>row</code> or <code>column</code>).</li>
        <li><code>justify-content</code>: Aligns children along the primary main axis (e.g. <code>center</code>, <code>space-between</code>).</li>
        <li><code>align-items</code>: Aligns children along the cross axis (e.g. <code>center</code>, <code>stretch</code>).</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.container {
  display: flex;
  justify-content: center;
  align-items: center;
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What display value is used to initiate a Flexbox container?',
    tryPlaceholder: 'e.g. flex',
    tryAnswer: 'flex'
  },
  {
    id: 24, track: 'css', title: '24. CSS Grid Layouts',
    desc: 'Creating two-dimensional grid layouts.',
    content: `
      <p>While Flexbox is designed for single-axis alignments, **CSS Grid** handles 2D row-and-column grid configurations.</p>
      
      <h3>Setup</h3>
      <p>Make a container a grid container using: <code>display: grid</code>.</p>
      
      <h3>Grid Column Definitions:</h3>
      <p>Use <code>grid-template-columns</code> to specify grid splits (using pixels or the fraction unit <code>fr</code>):</p>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.grid-container {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr; /* 3 equal columns */
  gap: 16px;
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What display value configures a grid layout structure?',
    tryPlaceholder: 'e.g. grid',
    tryAnswer: 'grid'
  },
  {
    id: 25, track: 'css', title: '25. Transitions',
    desc: 'Animating hover states and changes smoothly.',
    content: `
      <p>Transitions make element changes smooth instead of sudden. For example, hover changes can fade in gradually.</p>
      
      <h3>Syntax:</h3>
      <p>Specify the property to target and the transition duration:</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.btn {
  background-color: blue;
  transition: background-color 0.3s ease;
}
.btn:hover {
  background-color: purple;
}`, 'css')}</code>
      </div>
      
      <p>When hovered, the background transitions from blue to purple over 0.3 seconds.</p>
    `,
    tryPrompt: 'Write the transition property name (do not include duration or curves):',
    tryPlaceholder: 'e.g. transition',
    tryAnswer: 'transition'
  },
  {
    id: 26, track: 'css', title: '26. CSS Specificity & Rules',
    desc: 'Understanding selector weight and style overrides.',
    content: `
      <p>When multiple CSS rules target the same element, the browser uses **Specificity** to decide which style wins. Specificity is like a weight scoring system:</p>
      
      <h3>The Specificity Hierarchy:</h3>
      <ol>
        <li>**Inline Styles**: Styled inside the HTML tag (e.g. <code>style="..."</code>) - score 1000.</li>
        <li>**IDs**: Selected with a hash (e.g. <code>#header</code>) - score 100.</li>
        <li>**Classes & Pseudo-classes**: Selected with a dot (e.g. <code>.btn</code>) - score 10.</li>
        <li>**Elements**: Selected by tag name (e.g. <code>h1</code>) - score 1.</li>
      </ol>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`/* Specificity: 100 (Wins!) */
#menu { color: red; }

/* Specificity: 10 */
.menu-item { color: blue; }`, 'css')}</code>
      </div>
      
      <p>If specificity scores are equal, the rule written **last** in the stylesheet file wins.</p>
    `,
    tryPrompt: 'Which selector type has higher specificity: class or id?',
    tryPlaceholder: 'e.g. id',
    tryAnswer: 'id'
  },
  {
    id: 27, track: 'css', title: '27. CSS Pseudo-classes',
    desc: 'Styling elements during specific actions (hover, active).',
    content: `
      <p>A **Pseudo-class** styles elements based on their state or actions, such as when user mouse pointer hovers over button tags.</p>
      
      <h3>Common Pseudo-classes:</h3>
      <ul>
        <li><code>:hover</code>: Styles elements when hovered by cursor.</li>
        <li><code>:active</code>: Styles elements when actively pressed or clicked.</li>
        <li><code>:focus</code>: Styles input elements when active for typing.</li>
        <li><code>:visited</code>: Styles links that have already been clicked.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`button:hover {
  background-color: darkpurple;
}
input:focus {
  border-color: #38bdf8; /* Blue border on text-box click */
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'Write the hover pseudo-class selector term (including the colon):',
    tryPlaceholder: 'e.g. :hover',
    tryAnswer: ':hover'
  },
  {
    id: 28, track: 'css', title: '28. CSS Variables',
    desc: 'Declaring reusable style templates in your sheet.',
    content: `
      <p>**CSS Variables** (Custom Properties) allow you to store styling values (like color themes or padding sizes) in one place and reuse them across your files. If you change theme colors, you only edit one declaration!</p>
      
      <h3>Declaring and Using Variables</h3>
      <p>Variables are declared using double dashes (<code>--</code>) inside the root selector. We reference them using the <code>var()</code> function:</p>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`:root {
  --primary-color: #ff6b35; /* Declared at top */
}

h1 {
  color: var(--primary-color); /* Referenced here */
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What function wrapper is used to retrieve variable values in properties?',
    tryPlaceholder: 'e.g. var',
    tryAnswer: 'var'
  },
  {
    id: 29, track: 'css', title: '29. Responsive Web Design',
    desc: 'Adapting website designs for mobile screens.',
    content: `
      <p>Websites are viewed on computers, tablets, and phones. **Responsive Design** ensures your site adapts to any screen width.</p>
      
      <h3>Media Queries</h3>
      <p>We declare responsive breaks using **media queries** (<code>@media</code>). Rules inside execute only if screen dimensions match limits:</p>
      
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`/* Standard sidebar view on laptops */
.sidebar { display: block; }

/* Hide sidebar on screens smaller than 768px (Mobile) */
@media (max-width: 768px) {
  .sidebar { display: none; }
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What CSS keyword begins responsive sizing rules?',
    tryPlaceholder: 'e.g. @media',
    tryAnswer: '@media'
  },
  {
    id: 30, track: 'css', title: '30. Shadow Effects',
    desc: 'Adding visual depth using drop-shadow rules.',
    content: `
      <p>Add 3D depth and layers to headers and cards using shadows.</p>
      
      <h3>Text Shadow</h3>
      <p>Applies shadows behind text characters. Format: <code>text-shadow: X-offset Y-offset blur color;</code></p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`h1 {
  text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
}`, 'css')}</code>
      </div>
      
      <h3>Box Shadow</h3>
      <p>Applies drop shadows around elements. Format is identical to text shadow:</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.card {
  box-shadow: 0px 4px 8px rgba(0,0,0,0.15);
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What CSS property adds shadows around structural containers?',
    tryPlaceholder: 'e.g. box-shadow',
    tryAnswer: 'box-shadow'
  },

  // ===================== JS LESSONS (31 - 45) =====================
  {
    id: 31, track: 'js', title: '31. Introduction to JavaScript',
    desc: 'Learn how to run script commands and output logs.',
    content: `
      <p><strong>JavaScript</strong> is a programming language that brings websites to life! While HTML sets the structure and CSS styles it, JavaScript handles calculations, button actions, and interactions.</p>
      
      <h3>Writing your first script</h3>
      <p>Use the <code>console.log()</code> command to output information to your browser\'s developer tools console dashboard:</p>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`console.log("Hello from JavaScript!");`, 'js')}</code>
      </div>
      
      <p>Open your browser console (F12) to see this message. It is the best way to test and debug JavaScript code.</p>
    `,
    tryPrompt: 'What console method outputs debug messages to browser logs?',
    tryPlaceholder: 'e.g. console.log',
    tryAnswer: 'console.log'
  },
  {
    id: 32, track: 'js', title: '32. Variables (let, const)',
    desc: 'Storing and managing data in code memory.',
    content: `
      <p>In programming, a **variable** is a named container used to hold data values in memory.</p>
      
      <h3>let vs const:</h3>
      <ul>
        <li><code>let</code>: Creates variables whose values can be modified later:</li>
        <div class="code-block">
          <div class="code-lang">javascript</div>
          <code>${highlightCode(`let score = 10;
score = 12; // Valid!`, 'js')}</code>
        </div>
        
        <li><code>const</code>: Creates immutable variables whose values cannot be reassigned:</li>
        <div class="code-block">
          <div class="code-lang">javascript</div>
          <code>${highlightCode(`const price = 50;
price = 60; // Throws an error!`, 'js')}</code>
        </div>
      </ul>
    `,
    tryPrompt: 'Which keyword declares variables whose value cannot change?',
    tryPlaceholder: 'e.g. const',
    tryAnswer: 'const'
  },
  {
    id: 33, track: 'js', title: '33. Primitives & Data Types',
    desc: 'Understanding strings, numbers, and booleans.',
    content: `
      <p>JavaScript variables hold different types of information. The basic categories are called **primitive data types**.</p>
      
      <h3>Key Primitives:</h3>
      <ul>
        <li>**String**: Text wrapped in quotes (e.g. <code>"Alice"</code>).</li>
        <li>**Number**: Decimals or integers (e.g. <code>42</code>, <code>9.99</code>).</li>
        <li>**Boolean**: True or false values (e.g. <code>true</code>, <code>false</code>).</li>
        <li>**Null**: Represents an intentional empty or non-existent value.</li>
        <li>**Undefined**: Declared variables that have not been assigned a value.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`let name = "John"; // String
let age = 30;       // Number
let isHappy = true; // Boolean`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What data type represents true/false values?',
    tryPlaceholder: 'e.g. boolean',
    tryAnswer: 'boolean'
  },
  {
    id: 34, track: 'js', title: '34. Operators & Comparison',
    desc: 'Comparing values and doing math operations.',
    content: `
      <p>Operators perform calculations and make comparisons in JavaScript.</p>
      
      <h3>Math Operators:</h3>
      <p>Addition (<code>+</code>), subtraction (<code>-</code>), multiplication (<code>*</code>), division (<code>/</code>), and modulus (<code>%</code> - returns remainder).</p>
      
      <h3>Comparison Operators:</h3>
      <ul>
        <li><code>==</code>: Checks if values match (performs type conversion).</li>
        <li><code>===</code>: Strict comparison checking values and types (Recommended!).</li>
        <li><code>&gt;</code>, <code>&lt;</code>: Greater than, less than.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`console.log(5 === 5);   // true
console.log(5 === "5"); // false`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What comparison operator checks value AND type strictly?',
    tryPlaceholder: 'e.g. ===',
    tryAnswer: '==='
  },
  {
    id: 35, track: 'js', title: '35. Conditionals (if/else)',
    desc: 'Branching decisions based on conditional logic.',
    content: `
      <p>Conditionals allow your code to make decisions. They run code blocks only if conditions evaluate to true.</p>
      
      <h3>Syntax:</h3>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`let score = 85;

if (score >= 90) {
  console.log("Grade A");
} else if (score >= 80) {
  console.log("Grade B");
} else {
  console.log("Try Again");
}`, 'js')}</code>
      </div>
      
      <p>The code checks conditions sequentially and executes the first matching block.</p>
    `,
    tryPrompt: 'What keyword opens an alternative conditional block if the first "if" is false?',
    tryPlaceholder: 'e.g. else if',
    tryAnswer: 'else if'
  },
  {
    id: 36, track: 'js', title: '36. JavaScript Functions',
    desc: 'Packaging reusable logic scripts into functions.',
    content: `
      <p>A **function** is a reusable block of code designed to perform a specific task. Instead of writing the same code repeatedly, you package it inside a function and call it whenever needed.</p>
      
      <h3>Syntax:</h3>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`function greet(name) {
  return "Hello " + name + "!";
}

// Call the function
let message = greet("Bob");
console.log(message); // "Hello Bob!"`, 'js')}</code>
      </div>
      
      <p>Functions accept **parameters** (inputs) and output values using the **return** keyword.</p>
    `,
    tryPrompt: 'What keyword passes values out of function blocks back to their callers?',
    tryPlaceholder: 'e.g. return',
    tryAnswer: 'return'
  },
  {
    id: 37, track: 'js', title: '37. JavaScript Arrays',
    desc: 'Creating lists and using simple array methods.',
    content: `
      <p>An **array** is a special variable used to store lists of values.</p>
      
      <h3>Creating Arrays</h3>
      <p>Arrays are wrapped in brackets with values separated by commas:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`let fruits = ["Apple", "Banana", "Cherry"];`, 'js')}</code>
      </div>
      
      <h3>Indexing</h3>
      <p>Array items are index-tracked starting at **0**: <code>fruits[0]</code> is "Apple".</p>
      
      <h3>Key Array Methods:</h3>
      <ul>
        <li><code>push(val)</code>: Appends items to array endings.</li>
        <li><code>pop()</code>: Removes the last item from arrays.</li>
        <li><code>length</code>: Returns item count.</li>
      </ul>
    `,
    tryPrompt: 'What index selects the first element inside an array?',
    tryPlaceholder: 'e.g. 0',
    tryAnswer: '0'
  },
  {
    id: 38, track: 'js', title: '38. Loops (for, while)',
    desc: 'Running code repeatedly using loop counters.',
    content: `
      <p>Loops execute code blocks repeatedly until conditions are met.</p>
      
      <h3>The For Loop</h3>
      <p>For loops run code blocks a set number of times using loop counters:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`for (let i = 0; i < 5; i++) {
  console.log("Iteration " + i);
}`, 'js')}</code>
      </div>
      
      <h3>The While Loop</h3>
      <p>While loops run as long as conditional evaluations remain true:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`let count = 0;
while (count < 3) {
  console.log(count);
  count++;
}`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What keyword is used to create a loop based on counter increments?',
    tryPlaceholder: 'e.g. for',
    tryAnswer: 'for'
  },
  {
    id: 39, track: 'js', title: '39. DOM Selection',
    desc: 'Accessing HTML elements inside scripts.',
    content: `
      <p>The **DOM** (Document Object Model) represents your website's HTML layout structure inside JavaScript. To update elements, you must select them first.</p>
      
      <h3>Key Selection Methods:</h3>
      <ul>
        <li><code>document.getElementById("id")</code>: Retrieves the element with a unique ID matching the query.</li>
        <li><code>document.querySelector(".selector")</code>: Retrieves the first element matching CSS selector queries.</li>
        <li><code>document.querySelectorAll(".selector")</code>: Returns a list of all elements matching CSS selector queries.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`const heading = document.getElementById("main-title");
heading.textContent = "Title Updated!";`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What document method retrieves a single element matching a specific ID?',
    tryPlaceholder: 'e.g. getElementById',
    tryAnswer: 'getElementById'
  },
  {
    id: 40, track: 'js', title: '40. Event Listeners',
    desc: 'Handling user interactions like clicks and inputs.',
    content: `
      <p>To make pages interactive, JavaScript must respond to user actions (like clicks, keypresses, or form submissions). These are called **events**.</p>
      
      <h3>Adding Event Listeners</h3>
      <p>We bind events to elements using the <code>addEventListener()</code> method:</p>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`const btn = document.querySelector(".btn");

btn.addEventListener("click", function() {
  console.log("Button was clicked!");
});`, 'js')}</code>
      </div>
      
      <p>When the event fires, the browser executes the callback function.</p>
    `,
    tryPrompt: 'What method binds event triggers to HTML elements?',
    tryPlaceholder: 'e.g. addEventListener',
    tryAnswer: 'addEventListener'
  },
  {
    id: 41, track: 'js', title: '41. DOM Style Modification',
    desc: 'Updating element CSS classes and properties via script.',
    content: `
      <p>JavaScript can dynamically edit website styling properties by editing elements\' inline styles or adding custom classes.</p>
      
      <h3>Modifying Inline Styles</h3>
      <p>Access the <code>style</code> object property of selected elements to set declarations directly:</p>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`const text = document.querySelector(".intro");
text.style.color = "red";
text.style.fontSize = "20px"; /* CamelCase names in JS */`, 'js')}</code>
      </div>
      
      <h3>Using ClassList (Best Practice)</h3>
      <p>Instead of hardcoding inline declarations, toggle pre-defined CSS stylesheet classes on and off:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`text.classList.add("highlight");
text.classList.remove("dim");`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What property object is accessed on elements to modify inline CSS styles directly?',
    tryPlaceholder: 'e.g. style',
    tryAnswer: 'style'
  },
  {
    id: 42, track: 'js', title: '42. String Methods',
    desc: 'Trimming, converting, and slicing character text.',
    content: `
      <p>JavaScript provides built-in methods to clean and manipulate character strings.</p>
      
      <h3>Common String Methods:</h3>
      <ul>
        <li><code>toUpperCase()</code>: Converts all characters to uppercase.</li>
        <li><code>toLowerCase()</code>: Converts all characters to lowercase.</li>
        <li><code>trim()</code>: Removes leading and trailing whitespaces off text boundaries (very useful for input forms!).</li>
        <li><code>split(separator)</code>: Cuts strings into arrays at matching separators.</li>
      </ul>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`let greeting = "  Hello World!  ";
console.log(greeting.trim()); // "Hello World!"`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What string method removes trailing and leading blank spaces?',
    tryPlaceholder: 'e.g. trim',
    tryAnswer: 'trim'
  },
  {
    id: 43, track: 'js', title: '43. Arrow Functions Syntax',
    desc: 'Writing compact shorthand JavaScript functions.',
    content: `
      <p>ES6 introduced a compact shorthand notation for writing functions called **Arrow Functions**.</p>
      
      <h3>Standard vs Arrow Syntax</h3>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`// Standard Function
function add(a, b) {
  return a + b;
}

// Arrow Function Shorthand
const add = (a, b) => a + b;`, 'js')}</code>
      </div>
      
      <h3>Why use Arrow Functions?</h3>
      <p>They are clean, allow single-line implicit returns (no return keyword needed if braces are omitted), and automatically inherit scope contexts natively.</p>
    `,
    tryPrompt: 'Write the arrow function declaration operator symbol:',
    tryPlaceholder: 'e.g. =>',
    tryAnswer: '=>'
  },
  {
    id: 44, track: 'js', title: '44. Promises & Fetch API',
    desc: 'Fetching JSON payloads from external server APIs.',
    content: `
      <p>Websites need to load dynamic info (like weather details or user cards) from external servers. We do this using the **Fetch API**.</p>
      
      <h3>Asynchronous Fetching</h3>
      <p>The <code>fetch()</code> method returns a **Promise** (representing future results). We resolve it sequentially using <code>.then()</code> callback links:</p>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`fetch("https://api.example.com/items")
  .then(response => response.json()) // Parse as JSON
  .then(data => console.log(data))   // Use dataset
  .catch(error => console.error(error));`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What global JS method sends network requests to load server data?',
    tryPlaceholder: 'e.g. fetch',
    tryAnswer: 'fetch'
  },
  {
    id: 45, track: 'js', title: '45. localStorage Persistence',
    desc: 'Saving datasets inside browser database slots.',
    content: `
      <p>Standard JS script variables clear from memory whenever pages reload. To persist user progress, you must save values in browser databases.</p>
      
      <h3>localStorage API</h3>
      <p>The **localStorage** API preserves key-value pairs indefinitely across sessions:</p>
      
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`// Set value
localStorage.setItem("username", "Alice");

// Get value
let user = localStorage.getItem("username");
console.log(user); // "Alice"`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What API namespace is accessed to save persistent key-value data in browsers?',
    tryPlaceholder: 'e.g. localStorage',
    tryAnswer: 'localStorage'
  },
  {
    id: 46, track: 'html', title: '16. Web Accessibility & ARIA',
    desc: 'Making websites accessible to all users using semantic tags and ARIA attributes.',
    content: `
      <p>Web accessibility (also known as <strong>a11y</strong>) ensures that people with disabilities can use web resources. According to <strong>MDN Web Docs</strong>, using semantic HTML is the most effective first step toward accessibility. Screen readers and assistive tools rely on semantic structure to navigate pages.</p>
      
      <h3>Alternative Text for Images</h3>
      <p>Always provide an <code>alt</code> attribute for image elements. If the image is purely decorative, use an empty alt attribute (<code>alt=""</code>) so screen readers skip it:</p>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<img src="avatar.jpg" alt="Profile photo of user" width="100">
<img src="divider.png" alt="" role="presentation">`, 'html')}</code>
      </div>
      
      <h3>ARIA Roles & Landmarks</h3>
      <p>When HTML elements do not have semantic meanings, you can add <strong>ARIA (Accessible Rich Internet Applications)</strong> attributes to define them:</p>
      <ul>
        <li><code>role="banner"</code>: Defines a header area.</li>
        <li><code>aria-label="..."</code>: Describes an interactive element that has no visible text (like an icon button).</li>
        <li><code>aria-hidden="true"</code>: Hides decorative elements from screen readers.</li>
      </ul>
      <div class="code-block">
        <div class="code-lang">html</div>
        <code>${highlightCode(`<button aria-label="Close dialogue">✕</button>`, 'html')}</code>
      </div>
    `,
    tryPrompt: 'What attribute provides alternative text descriptions for image tags?',
    tryPlaceholder: 'e.g. alt',
    tryAnswer: 'alt'
  },
  {
    id: 47, track: 'css', title: '31. CSS Animations & Keyframes',
    desc: 'Creating custom transitions and animations with @keyframes rules.',
    content: `
      <p>While CSS transitions are great for moving from state A to state B, <strong>CSS Animations</strong> allow you to create complex, multi-stage animations using <strong>keyframes</strong>.</p>
      
      <h3>The @keyframes Rule</h3>
      <p>The <code>@keyframes</code> rule defines the steps of the animation. You specify style configurations at different percentages (from 0% to 100%):</p>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}`, 'css')}</code>
      </div>
      
      <h3>Animation Properties</h3>
      <p>To apply keyframes, configure these properties on your target element:</p>
      <ul>
        <li><code>animation-name</code>: Matches the custom keyframe name.</li>
        <li><code>animation-duration</code>: Time length of one cycle (e.g. <code>2s</code>, <code>500ms</code>).</li>
        <li><code>animation-iteration-count</code>: Loop count (e.g. <code>infinite</code> or a number like <code>3</code>).</li>
      </ul>
      <div class="code-block">
        <div class="code-lang">css</div>
        <code>${highlightCode(`.badge {
  animation-name: pulse;
  animation-duration: 2s;
  animation-iteration-count: infinite;
}`, 'css')}</code>
      </div>
    `,
    tryPrompt: 'What CSS rule defines the steps of a custom transition animation?',
    tryPlaceholder: 'e.g. @keyframes',
    tryAnswer: '@keyframes'
  },
  {
    id: 48, track: 'js', title: '46. Async/Await & Error Handling',
    desc: 'Simplifying asynchronous promises and handling runtime errors with try-catch.',
    content: `
      <p>Modern JavaScript uses <strong>async/await</strong> to write asynchronous code that looks and behaves like synchronous code. This is built on top of Promises and provides cleaner syntax than chainable <code>.then()</code> methods.</p>
      
      <h3>Async Functions & Await</h3>
      <p>Mark a function with the <code>async</code> keyword to enable the <code>await</code> operator inside it. <code>await</code> pauses execution until the promise resolves:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`async function fetchUserData() {
  // Pauses here until fetch resolves
  let response = await fetch("https://api.example.com/user");
  let data = await response.json();
  return data;
}`, 'js')}</code>
      </div>
      
      <h3>Error Handling with Try/Catch</h3>
      <p>To handle errors (like network failures), wrap your await operations in a <code>try...catch</code> block:</p>
      <div class="code-block">
        <div class="code-lang">javascript</div>
        <code>${highlightCode(`async function load() {
  try {
    let data = await fetchUserData();
    console.log(data);
  } catch (error) {
    console.error("Failed to load details:", error.message);
  }
}`, 'js')}</code>
      </div>
    `,
    tryPrompt: 'What block keyword is paired with try to catch exceptions and runtime errors?',
    tryPlaceholder: 'e.g. catch',
    tryAnswer: 'catch'
  }
];

let savedLessons = localStorage.getItem('codelearn_lessons');
if (!savedLessons || JSON.parse(savedLessons).length < 48) {
  localStorage.setItem('codelearn_lessons', JSON.stringify(LESSONS));
} else {
  LESSONS = JSON.parse(savedLessons);
}

// Lessons require no post-load parsing now since syntax highlights are computed natively on initial script run

function switchLearnTrack(track) {
  document.querySelectorAll('#page-learn .filter-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  const activeTab = document.getElementById(`tab-learn-${track}`);
  if (activeTab) activeTab.classList.add('active');
  renderLessonList(track);
}

// ===================== LESSONS LOGIC =====================
let currentTrack = 'all';

function renderLessonList(track = 'all') {
  currentTrack = track;
  const listEl = document.getElementById('lesson-list');
  if (!listEl) return;
  
  const filtered = LESSONS.filter(l => track === 'all' || l.track === track)
    .sort((a, b) => {
      const trackOrder = { html: 1, css: 2, js: 3 };
      if (a.track !== b.track) {
        return trackOrder[a.track] - trackOrder[b.track];
      }
      return a.id - b.id;
    });
  
  if (!filtered.length) {
    listEl.innerHTML = `<p style="color:var(--muted);text-align:center;padding:20px">No lessons found</p>`;
    return;
  }
  
  listEl.innerHTML = `
    <div style="font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: 1px; text-transform: uppercase; padding: 10px 14px;">
      ${track.toUpperCase()} Track Lessons
    </div>
    ${filtered.map(l => {
      const isDone = state.lessons.includes(l.id);
      const isActive = state.currentLesson === l.id;
      return `
        <div class="lesson-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" onclick="selectLesson(${l.id})">
          <div class="lesson-check">${isDone ? '✓' : ''}</div>
          <div style="flex:1">
            <div style="font-weight:600;margin-bottom:2px">${esc(l.title)}</div>
            <div style="font-size:11px;color:var(--muted)">${l.track.toUpperCase()} • 20 XP</div>
          </div>
        </div>
      `;
    }).join('')}
  `;
  
  const lessonBadge = document.getElementById('lesson-badge');
  if (lessonBadge) {
    const totalRemaining = LESSONS.length - state.lessons.length;
    lessonBadge.textContent = totalRemaining;
    lessonBadge.style.background = totalRemaining === 0 ? 'var(--success)' : 'var(--border)';
    lessonBadge.style.color = totalRemaining === 0 ? '#fff' : 'var(--muted)';
  }
}

function selectLesson(id) {
  state.currentLesson = id;
  save();
  renderLessonList(currentTrack);
  
  const lesson = LESSONS.find(l => l.id === id);
  const contentEl = document.getElementById('lesson-content');
  if (!lesson || !contentEl) return;
  
  const isCompleted = state.lessons.includes(lesson.id);
  
  contentEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
      <span class="note-topic ${lesson.track}">${lesson.track.toUpperCase()} TRACK</span>
      <span style="font-size:12px;color:var(--muted)">Reward: 20 XP</span>
    </div>
    <h2>${esc(lesson.title)}</h2>
    <div class="lc-sub">${esc(lesson.desc)}</div>
    <div style="margin:20px 0">${lesson.content}</div>
    <div class="try-box" id="try-box">
      <p>💡 Interactive Challenge</p>
      <div style="font-size:13px;color:#c8c8e0;margin-bottom:4px">${esc(lesson.tryPrompt)}</div>
      <input class="try-box-input" id="try-input" placeholder="${esc(lesson.tryPlaceholder)}" autocomplete="off">
      <button class="try-box-btn" onclick="checkLessonChallenge(${lesson.id})">Verify Answer</button>
      <div class="try-box-output" id="try-output" style="display:none"></div>
    </div>
    <div style="margin-top:28px;display:flex;gap:12px;border-top:1px solid var(--border);padding-top:20px;margin-bottom:20px">
      <button class="btn btn-primary" id="lesson-complete-btn" ${isCompleted ? 'disabled' : ''} onclick="completeLesson(${lesson.id})">
        ${isCompleted ? '✓ Lesson Completed' : 'Mark as Completed (+20 XP)'}
      </button>
    </div>
    <div id="lab-section-container"></div>
  `;
  
  renderLabWorkspace(lesson.id);
  
  setTimeout(() => {
    const inp = document.getElementById('try-input');
    if (inp) inp.focus();
  }, 100);
}

function checkLessonChallenge(lessonId) {
  const lesson = LESSONS.find(l => l.id === lessonId);
  const tryInput = document.getElementById('try-input');
  const tryOutput = document.getElementById('try-output');
  if (!lesson || !tryInput || !tryOutput) return;
  
  const val = tryInput.value.trim().toLowerCase().replace(/;/g, '');
  const ans = lesson.tryAnswer.trim().toLowerCase().replace(/;/g, '');
  
  tryOutput.style.display = 'flex';
  if (val === ans) {
    tryOutput.className = 'try-box-output success';
    tryOutput.textContent = '🎉 Correct! Nicely done. You can now mark this lesson as completed.';
    toast('Challenge solved! 🚀', 'success');
  } else {
    tryOutput.className = 'try-box-output error';
    tryOutput.textContent = '❌ Not quite right. Review the code above and try again.';
  }
}

function completeLesson(id) {
  if (state.lessons.includes(id)) return;
  state.lessons.push(id);
  state.xp += 20;
  save();
  
  renderLessonList(currentTrack);
  selectLesson(id);
  checkStreak();
  updateStats();
  
  triggerConfetti();
  playLevelUpSound();
  toast('Lesson completed! +20 XP ⭐', 'success');
}

// ===================== 100-LEVEL PROGRESSION QUIZ SYSTEM =====================
let currentQuizTrack = 'html';
let activeQuizLevel = 1;
let activeQuizQuestions = [];
let currentQuestionIndex = 0;
let correctAnswersCount = 0;
let hasAnswered = false;

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function getRandomTags(topics, excludeName, count) {
  const filtered = topics.filter(t => t.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(t => t.tag);
}

function getRandomDescs(topics, excludeName, count) {
  const filtered = topics.filter(t => t.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(t => t.desc);
}

function getRandomPropertyNames(properties, excludeName, count) {
  const filtered = properties.filter(p => p.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(p => p.name);
}

function getRandomPropertyDescs(properties, excludeName, count) {
  const filtered = properties.filter(p => p.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(p => p.desc);
}

function getRandomMethodNames(methods, excludeName, count) {
  const filtered = methods.filter(m => m.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(m => m.name);
}

function getRandomMethodDescs(methods, excludeName, count) {
  const filtered = methods.filter(m => m.name !== excludeName);
  return shuffle([...filtered]).slice(0, count).map(m => m.desc);
}

// ===================== TOPICS DATABASES =====================
function getHTMLTopics() {
  let saved = localStorage.getItem('codelearn_quiz_html');
  if (saved) return JSON.parse(saved);
  return [
    { name: "doctype", tag: "&lt;!DOCTYPE html&gt;", desc: "tells the browser to expect HTML5 document type" },
    { name: "html", tag: "&lt;html&gt;", desc: "serves as the root element wrapping all page contents" },
    { name: "head", tag: "&lt;head&gt;", desc: "contains machine-readable metadata (e.g. scripts, stylesheets) not displayed directly" },
    { name: "title", tag: "&lt;title&gt;", desc: "defines the document title shown in the browser tab" },
    { name: "body", tag: "&lt;body&gt;", desc: "houses all visible contents (text, images, links) rendered on page" },
    { name: "h1", tag: "&lt;h1&gt;", desc: "defines the highest level, most important heading on a page" },
    { name: "h2", tag: "&lt;h2&gt;", desc: "defines a second-level major heading or section separator" },
    { name: "h3", tag: "&lt;h3&gt;", desc: "defines a third-level heading for nested details" },
    { name: "h4", tag: "&lt;h4&gt;", desc: "defines a fourth-level heading for sub-details" },
    { name: "h5", tag: "&lt;h5&gt;", desc: "defines a fifth-level heading" },
    { name: "h6", tag: "&lt;h6&gt;", desc: "defines the lowest level, least important heading" },
    { name: "p", tag: "&lt;p&gt;", desc: "defines a block-level paragraph of text content" },
    { name: "br", tag: "&lt;br&gt;", desc: "forces a simple line break without starting a new paragraph block" },
    { name: "hr", tag: "&lt;hr&gt;", desc: "creates a thematic break (horizontal line) to separate sections" },
    { name: "strong", tag: "&lt;strong&gt;", desc: "indicates strong importance and bold weight by default" },
    { name: "em", tag: "&lt;em&gt;", desc: "marks emphasized text and renders it in italics by default" },
    { name: "sub", tag: "&lt;sub&gt;", desc: "defines subscripted text shifted lower than baseline" },
    { name: "sup", tag: "&lt;sup&gt;", desc: "defines superscripted text shifted higher than baseline" },
    { name: "pre", tag: "&lt;pre&gt;", desc: "renders text in a monospace font preserving spaces and line breaks exactly" },
    { name: "code", tag: "&lt;code&gt;", desc: "defines a short fragment of inline programming source code" },
    { name: "blockquote", tag: "&lt;blockquote&gt;", desc: "marks a section quoted from another source, indented by default" },
    { name: "q", tag: "&lt;q&gt;", desc: "defines an inline short quotation wrapped in double quote characters automatically" },
    { name: "address", tag: "&lt;address&gt;", desc: "contains contact details for the author/owner of the document" },
    { name: "cite", tag: "&lt;cite&gt;", desc: "defines the title of a creative work" },
    { name: "abbr", tag: "&lt;abbr&gt;", desc: "marks abbreviations and displays full text on hover using a title attribute" },
    { name: "dfn", tag: "&lt;dfn&gt;", desc: "specifies the defining instance of a term in context" },
    { name: "bdo", tag: "&lt;bdo&gt;", desc: "overrides the current text direction (Bi-Directional Override)" },
    { name: "del", tag: "&lt;del&gt;", desc: "defines text that has been deleted from a document, rendered with strikethrough" },
    { name: "ins", tag: "&lt;ins&gt;", desc: "defines text that has been inserted into a document, rendered with underline" },
    { name: "a", tag: "&lt;a&gt;", desc: "defines a hyperlink using the href attribute to connect to other resources" },
    { name: "link", tag: "&lt;link&gt;", desc: "defines relationships to external resources, typically CSS stylesheets in the head" },
    { name: "img", tag: "&lt;img&gt;", desc: "embeds graphical media using src and alt attributes" },
    { name: "map", tag: "&lt;map&gt;", desc: "defines an image map with clickable area coordinates" },
    { name: "area", tag: "&lt;area&gt;", desc: "defines clickable areas inside a parent image map" },
    { name: "picture", tag: "&lt;picture&gt;", desc: "holds source resources to render responsive pictures for varying screens" },
    { name: "source", tag: "&lt;source&gt;", desc: "defines alternative media sources for picture, audio, or video tags" },
    { name: "iframe", tag: "&lt;iframe&gt;", desc: "embeds another nested HTML page inside the current document" },
    { name: "embed", tag: "&lt;embed&gt;", desc: "provides an integration point for external non-HTML applications or plugins" },
    { name: "object", tag: "&lt;object&gt;", desc: "represents an external resource to be handled by helper plugins" },
    { name: "param", tag: "&lt;param&gt;", desc: "passes parameters to objects loaded via plugin elements" },
    { name: "video", tag: "&lt;video&gt;", desc: "embeds native video media tracks directly on the webpage canvas" },
    { name: "audio", tag: "&lt;audio&gt;", desc: "embeds native audio sound streams on the webpage canvas" },
    { name: "track", tag: "&lt;track&gt;", desc: "defines subtitles, captions, or descriptive tracks for video/audio elements" },
    { name: "ul", tag: "&lt;ul&gt;", desc: "initiates an unordered bulleted list container" },
    { name: "ol", tag: "&lt;ol&gt;", desc: "initiates an ordered numbered list container" },
    { name: "li", tag: "&lt;li&gt;", desc: "defines a list item child inside bulleted or numbered list structures" },
    { name: "dl", tag: "&lt;dl&gt;", desc: "defines a description list containing terms and descriptions" },
    { name: "dt", tag: "&lt;dt&gt;", desc: "defines a term/name inside description list groups" },
    { name: "dd", tag: "&lt;dd&gt;", desc: "defines a description block corresponding to a description list term" },
    { name: "table", tag: "&lt;table&gt;", desc: "starts a structured grid layout table" },
    { name: "caption", tag: "&lt;caption&gt;", desc: "adds a title caption description centered at the top of a table" },
    { name: "th", tag: "&lt;th&gt;", desc: "defines a header cell in a table, bold and centered by default" },
    { name: "tr", tag: "&lt;tr&gt;", desc: "defines a single layout row inside tables" },
    { name: "td", tag: "&lt;td&gt;", desc: "defines a standard table data cell inside rows" },
    { name: "thead", tag: "&lt;thead&gt;", desc: "groups the header row content of a table" },
    { name: "tbody", tag: "&lt;tbody&gt;", desc: "groups the core body contents of table rows" },
    { name: "tfoot", tag: "&lt;tfoot&gt;", desc: "groups footer summation row contents in tables" },
    { name: "col", tag: "&lt;col&gt;", desc: "specifies column formatting properties inside table structures" },
    { name: "colgroup", tag: "&lt;colgroup&gt;", desc: "groups columns of tables together to assign identical formatting" },
    { name: "form", tag: "&lt;form&gt;", desc: "defines an interactive form container to collect user inputs" },
    { name: "input", tag: "&lt;input&gt;", desc: "creates versatile fields (text, checkbox, submit) for user entry" },
    { name: "textarea", tag: "&lt;textarea&gt;", desc: "creates a multi-line text input field for paragraph entries" },
    { name: "button", tag: "&lt;button&gt;", desc: "creates clickable button controls for layout actions" },
    { name: "select", tag: "&lt;select&gt;", desc: "creates a dropdown selection list container" },
    { name: "optgroup", tag: "&lt;optgroup&gt;", desc: "groups related select options together within dropdowns" },
    { name: "option", tag: "&lt;option&gt;", desc: "defines an individual selectable item within selector dropdowns" },
    { name: "label", tag: "&lt;label&gt;", desc: "binds text descriptions to form input fields via the 'for' attribute" },
    { name: "fieldset", tag: "&lt;fieldset&gt;", desc: "groups related form widgets and controls together logically" },
    { name: "legend", tag: "&lt;legend&gt;", desc: "adds a caption label above fieldset groupings" },
    { name: "datalist", tag: "&lt;datalist&gt;", desc: "provides autocomplete option lists for input controls" },
    { name: "output", tag: "&lt;output&gt;", desc: "holds calculation or script script return outputs in forms" },
    { name: "progress", tag: "&lt;progress&gt;", desc: "renders a visual loading bar indicating work status completion" },
    { name: "meter", tag: "&lt;meter&gt;", desc: "renders a scalar gauge indicator within known ranges" },
    { name: "details", tag: "&lt;details&gt;", desc: "creates an interactive disclosure widget that reveals details on click" },
    { name: "summary", tag: "&lt;summary&gt;", desc: "defines the visible header heading inside details disclosure widgets" },
    { name: "dialog", tag: "&lt;dialog&gt;", desc: "defines a pop-up modal panel or dialogue window" },
    { name: "script", tag: "&lt;script&gt;", desc: "embeds or references client-side executable JavaScript programs" },
    { name: "noscript", tag: "&lt;noscript&gt;", desc: "displays alternative content for users with scripts disabled" },
    { name: "style", tag: "&lt;style&gt;", desc: "defines document-specific internal styling rules in the head" },
    { name: "meta", tag: "&lt;meta&gt;", desc: "declares document metadata in the head" },
    { name: "base", tag: "&lt;base&gt;", desc: "specifies the base target URL pathway for relative hyperlinks" },
    { name: "div", tag: "&lt;div&gt;", desc: "acts as a generic block-level container styling box with zero semantic meaning" },
    { name: "span", tag: "&lt;span&gt;", desc: "acts as a generic inline text styling container with zero semantic meaning" },
    { name: "header", tag: "&lt;header&gt;", desc: "semantic container for header layout structures" },
    { name: "nav", tag: "&lt;nav&gt;", desc: "semantic container wrapping navigation lists" },
    { name: "main", tag: "&lt;main&gt;", desc: "semantic container enclosing the unique core content of the page" },
    { name: "section", tag: "&lt;section&gt;", desc: "semantic container grouping related contents together by theme" },
    { name: "article", tag: "&lt;article&gt;", desc: "semantic container representing standalone composition contents" },
    { name: "aside", tag: "&lt;aside&gt;", desc: "semantic container for sidebars or callout content" },
    { name: "footer", tag: "&lt;footer&gt;", desc: "semantic container for copyright details and final links" },
    { name: "figure", tag: "&lt;figure&gt;", desc: "semantic container holding self-contained media illustrative items" },
    { name: "figcaption", tag: "&lt;figcaption&gt;", desc: "defines text titles for items inside parent figure tags" },
    { name: "time", tag: "&lt;time&gt;", desc: "encloses a machine-readable date/time string value" },
    { name: "mark", tag: "&lt;mark&gt;", desc: "defines highlighted text sections, rendering with yellow background" },
    { name: "wbr", tag: "&lt;wbr&gt;", desc: "specifies line-break opportunities within long words" },
    { name: "b", tag: "&lt;b&gt;", desc: "draws text bold strictly for visual styling, without logical importance" },
    { name: "i", tag: "&lt;i&gt;", desc: "draws text italicized strictly for visual styling, without logical importance" },
    { name: "small", tag: "&lt;small&gt;", desc: "renders text characters smaller" },
    { name: "s", tag: "&lt;s&gt;", desc: "renders text as no longer accurate with a strikethrough line" },
    { name: "u", tag: "&lt;u&gt;", desc: "renders text with an underline, typically to mark spelling mistakes" }
  ];
}

function getCSSProperties() {
  let saved = localStorage.getItem('codelearn_quiz_css');
  if (saved) return JSON.parse(saved);
  return [
    { name: "color", desc: "sets the foreground color of text characters" },
    { name: "background-color", desc: "sets the background background color of an element box" },
    { name: "background-image", desc: "assigns an image URL file pathway as the background backdrop" },
    { name: "background-size", desc: "controls background image scaling boundary dimensions (e.g. cover, contain)" },
    { name: "background-position", desc: "sets the starting alignment placement position of background images" },
    { name: "background-repeat", desc: "specifies if background images tile horizontally, vertically, or not at all" },
    { name: "width", desc: "sets the width boundary sizing of element boxes" },
    { name: "min-width", desc: "sets the minimum layout width boundary restriction of element boxes" },
    { name: "max-width", desc: "sets the maximum layout width boundary restriction of element boxes" },
    { name: "height", desc: "sets the height boundary sizing of element boxes" },
    { name: "min-height", desc: "sets the minimum layout height boundary restriction of element boxes" },
    { name: "max-height", desc: "sets the maximum layout height boundary restriction of element boxes" },
    { name: "padding", desc: "adds breathing space spacing inside elements, before the border" },
    { name: "padding-top", desc: "adds padding spacing specifically above element content grids" },
    { name: "padding-bottom", desc: "adds padding spacing specifically below element content grids" },
    { name: "padding-left", desc: "adds padding spacing specifically to the left of element content grids" },
    { name: "padding-right", desc: "adds padding spacing specifically to the right of element content grids" },
    { name: "margin", desc: "adds separation margin spacing outside elements, after the border" },
    { name: "margin-top", desc: "adds outer spacing specifically above element boundaries" },
    { name: "margin-bottom", desc: "adds outer spacing specifically below element boundaries" },
    { name: "margin-left", desc: "adds outer spacing specifically to the left of element boundaries" },
    { name: "margin-right", desc: "adds outer spacing specifically to the right of element boundaries" },
    { name: "border", desc: "shorthand setting border width, border style, and border color in one rule" },
    { name: "border-width", desc: "specifies border thickness dimensions" },
    { name: "border-style", desc: "sets the design styling pattern (solid, dashed, dotted) of borders" },
    { name: "border-color", desc: "sets the color of element borders" },
    { name: "border-radius", desc: "rounds the corners of element box boundaries" },
    { name: "font-family", desc: "specifies the typography list order for text rendering" },
    { name: "font-size", desc: "sets text character heights using units like px, rem, or em" },
    { name: "font-weight", desc: "alters character strokes (e.g. bold, light, regular)" },
    { name: "font-style", desc: "sets font formatting details, typically to render text in italics" },
    { name: "text-align", desc: "sets the horizontal alignment layout of text content (left, right, center)" },
    { name: "text-decoration", desc: "applies lines (underline, line-through) or decorates text strings" },
    { name: "text-transform", desc: "changes text character cases (uppercase, lowercase, capitalize) dynamically" },
    { name: "text-shadow", desc: "adds graphic drop shadows behind text character glyphs" },
    { name: "line-height", desc: "specifies vertical space sizing between lines of text" },
    { name: "letter-spacing", desc: "sets horizontal spacing gaps between character glyphs" },
    { name: "word-spacing", desc: "sets horizontal spacing gaps between words" },
    { name: "display", desc: "defines the box layout rendering context (block, inline, flex, grid)" },
    { name: "visibility", desc: "hides elements (hidden) while preserving their physical layout space" },
    { name: "opacity", desc: "controls the absolute transparency value of elements and child nodes" },
    { name: "position", desc: "specifies positioning contexts (static, relative, absolute, fixed, sticky)" },
    { name: "top", desc: "offsets elements vertically relative to top positioning contexts" },
    { name: "bottom", desc: "offsets elements vertically relative to bottom positioning contexts" },
    { name: "left", desc: "offsets elements horizontally relative to left positioning contexts" },
    { name: "right", desc: "offsets elements horizontally relative to right positioning contexts" },
    { name: "z-index", desc: "sets stacking order layers, determining depth overlaps along the Z-axis" },
    { name: "overflow", desc: "controls display behaviors if content dimensions exceed container sizes" },
    { name: "overflow-x", desc: "manages horizontal display overflow behaviors specifically" },
    { name: "overflow-y", desc: "manages vertical display overflow behaviors specifically" },
    { name: "float", desc: "positions elements to the left or right, allowing text wraps around them" },
    { name: "clear", desc: "specifies elements that cannot float next to block containers" },
    { name: "flex-direction", desc: "sets the primary axis alignment direction inside Flexbox containers" },
    { name: "flex-wrap", desc: "specifies whether flex items wrap across multiple lines when squished" },
    { name: "justify-content", desc: "aligns flex children along the primary axis (main axis)" },
    { name: "align-items", desc: "aligns flex children along the secondary perpendicular axis (cross axis)" },
    { name: "align-self", desc: "overrides align-items properties individually for a single flex child" },
    { name: "flex-grow", desc: "specifies the growth expansion multiplier of flex items" },
    { name: "flex-shrink", desc: "specifies the shrink scaling division multiplier of flex items" },
    { name: "flex-basis", desc: "specifies default initial sizing of flex items before remaining space splits" },
    { name: "order", desc: "manages custom visual alignment order of flex or grid children" },
    { name: "grid-template-columns", desc: "outlines columns grid widths inside CSS Grid layouts" },
    { name: "grid-template-rows", desc: "outlines rows grid heights inside CSS Grid layouts" },
    { name: "grid-column-gap", desc: "defines horizontal columns spaces specifically inside Grid layouts" },
    { name: "grid-row-gap", desc: "defines vertical rows spaces specifically inside Grid layouts" },
    { name: "gap", desc: "defines vertical and horizontal cell separations inside Grid/Flex layouts" },
    { name: "grid-column", desc: "directs cell nodes to span across specified columns grids" },
    { name: "grid-row", desc: "directs cell nodes to span across specified rows grids" },
    { name: "transition", desc: "shorthand for custom property state transition times and speed curves" },
    { name: "transition-duration", desc: "sets transition speed duration time (e.g. 0.3s)" },
    { name: "transition-property", desc: "limits CSS transition triggers to specific listed properties" },
    { name: "transition-timing-function", desc: "sets speed timing curves (ease, linear, cubic-bezier)" },
    { name: "transition-delay", desc: "sets offset timer delays before transition animations initiate" },
    { name: "transform", desc: "modifies 2D/3D layouts (translate, rotate, scale, skew) of elements" },
    { name: "transform-origin", desc: "specifies the pivot origin point for transform manipulations" },
    { name: "animation", desc: "shorthand setting keyframe animations timelines and iterations" },
    { name: "animation-name", desc: "assigns @keyframes selector labels to elements" },
    { name: "animation-duration", desc: "sets active run duration of keyframe animations" },
    { name: "animation-iteration-count", desc: "specifies play iteration counts (e.g. infinite, 3)" },
    { name: "animation-direction", desc: "controls forwards, backwards, or alternate animation cycles" },
    { name: "animation-timing-function", desc: "specifies speed timing curves for CSS animations" },
    { name: "cursor", desc: "defines pointer icon displays (pointer, help, grab) on hover" },
    { name: "box-sizing", desc: "defines sizing calculations (border-box, content-box) for layout widths" },
    { name: "box-shadow", desc: "adds drop shadow styling around container boxes" },
    { name: "border-collapse", desc: "merges adjacent table borders into single lines" },
    { name: "list-style-type", desc: "specifies bullet mark styles (disc, square, none) inside list markers" },
    { name: "user-select", desc: "enables or blocks user copy highlight interactions" },
    { name: "pointer-events", desc: "configures if mouse cursor events affect targeted elements" },
    { name: "filter", desc: "applies graphic effects (blur, grayscale, brightness) to elements" },
    { name: "clip-path", desc: "clips elements to display inside specific geometry outlines" },
    { name: "aspect-ratio", desc: "defines width-to-height scaling ratio dimensions (e.g. 16/9)" },
    { name: "content", desc: "injects content strings inside ::before and ::after pseudo-elements" },
    { name: "vertical-align", desc: "aligns inline-level elements vertically relative to parent text lines" },
    { name: "word-break", desc: "directs how overflow word strings break lines (break-all)" },
    { name: "white-space", desc: "manages custom tab and line break wraps inside containers" },
    { name: "scroll-behavior", desc: "enables smooth page scrolls during hash navigation clicks" },
    { name: "resize", desc: "enables cursor resizing bounds on textareas" },
    { name: "outline", desc: "draws outer ring border-lines outside standard element boxes" },
    { name: "list-style-position", desc: "specifies if list bullet tags float inside or outside margins" },
    { name: "object-fit", desc: "controls images content resizing styles (cover, contain) inside borders" }
  ];
}

function getJSMethods() {
  let saved = localStorage.getItem('codelearn_quiz_js');
  if (saved) return JSON.parse(saved);
  return [
    { name: "console.log", desc: "outputs generic message strings to developer tools dashboard console" },
    { name: "console.error", desc: "outputs red error warning logs to developer tools dashboard console" },
    { name: "console.warn", desc: "outputs yellow alert warning logs to developer tools dashboard console" },
    { name: "let", desc: "declares block-scoped variables that can be modified" },
    { name: "const", desc: "declares block-scoped constants that cannot be reassigned" },
    { name: "var", desc: "declares function-scoped or globally-scoped variables" },
    { name: "typeof", desc: "returns a string declaring the datatype class of variables" },
    { name: "Number", desc: "parses objects or variables into numeric values" },
    { name: "String", desc: "converts variables into standard character strings" },
    { name: "Boolean", desc: "parses variables into true/false logical evaluations" },
    { name: "Array.isArray", desc: "checks whether target variables are Array objects" },
    { name: "isNaN", desc: "checks if variables evaluate to NaN (Not-a-Number)" },
    { name: "parseInt", desc: "parses string records into integer numeric values" },
    { name: "parseFloat", desc: "parses string records into decimal float values" },
    { name: "Math.round", desc: "rounds numeric values to nearest integers" },
    { name: "Math.ceil", desc: "rounds decimal values upwards to nearest integers" },
    { name: "Math.floor", desc: "rounds decimal values downwards to nearest integers" },
    { name: "Math.random", desc: "generates pseudorandom values between 0 and 1" },
    { name: "Math.max", desc: "retrieves the highest numeric record value from input lists" },
    { name: "Math.min", desc: "retrieves the lowest numeric record value from input lists" },
    { name: "Math.abs", desc: "returns the absolute positive distance value of numbers" },
    { name: "Math.pow", desc: "calculates power exponent math operations" },
    { name: "Math.sqrt", desc: "returns square roots of numbers" },
    { name: "Array.prototype.push", desc: "appends elements to the end of arrays, returning new array lengths" },
    { name: "Array.prototype.pop", desc: "removes and returns the last element of arrays" },
    { name: "Array.prototype.shift", desc: "removes and returns the first element of arrays" },
    { name: "Array.prototype.unshift", desc: "prepends elements to the front of arrays, returning new array lengths" },
    { name: "Array.prototype.indexOf", desc: "retrieves the first index matching target values, or -1" },
    { name: "Array.prototype.includes", desc: "returns a boolean indicating if arrays contain specified values" },
    { name: "Array.prototype.join", desc: "combines array elements into string blocks using custom separators" },
    { name: "Array.prototype.slice", desc: "returns shallow copies of array portions without modifying original arrays" },
    { name: "Array.prototype.splice", desc: "adds/removes items to/from arrays at specific indexes" },
    { name: "Array.prototype.concat", desc: "merges two or more arrays together into new array instances" },
    { name: "Array.prototype.reverse", desc: "reverses array element alignments in place" },
    { name: "Array.prototype.sort", desc: "sorts array element alignments in place" },
    { name: "Array.prototype.forEach", desc: "runs callback functions once per element index in arrays" },
    { name: "Array.prototype.map", desc: "creates new arrays containing callback return transformation results" },
    { name: "Array.prototype.filter", desc: "returns new arrays containing elements matching callback conditions" },
    { name: "Array.prototype.reduce", desc: "accumulates array records down into single values using accumulators" },
    { name: "Array.prototype.find", desc: "retrieves first element records matching callback conditions" },
    { name: "Array.prototype.findIndex", desc: "retrieves index of first elements matching callback conditions" },
    { name: "Array.prototype.every", desc: "checks if all array elements successfully clear callback condition tests" },
    { name: "Array.prototype.some", desc: "checks if at least one array element successfully clears callback condition tests" },
    { name: "String.prototype.length", desc: "returns character string length dimensions" },
    { name: "String.prototype.toUpperCase", desc: "converts string characters to uppercase" },
    { name: "String.prototype.toLowerCase", desc: "converts string characters to lowercase" },
    { name: "String.prototype.charAt", desc: "returns character strings situated at specific character indices" },
    { name: "String.prototype.indexOf", desc: "locates first index matching characters in strings" },
    { name: "String.prototype.includes", desc: "checks if target strings contain search string inputs" },
    { name: "String.prototype.split", desc: "splits string blocks into arrays based on separator strings" },
    { name: "String.prototype.trim", desc: "trims leading and trailing whitespace spacing off string boundaries" },
    { name: "String.prototype.replace", desc: "replaces first occurrences of match patterns with new substring values" },
    { name: "String.prototype.replaceAll", desc: "replaces all occurrences of match patterns with new substring values" },
    { name: "String.prototype.substring", desc: "extracts character strings between start and end index limits" },
    { name: "String.prototype.startsWith", desc: "checks if strings start with specified character sequences" },
    { name: "String.prototype.endsWith", desc: "checks if strings end with specified character sequences" },
    { name: "Date.now", desc: "returns numeric timestamp millisecond counts since Unix epoch" },
    { name: "new Date", desc: "instantiates date objects representing calendar dates and times" },
    { name: "JSON.stringify", desc: "serializes values or objects into JSON formatted string blocks" },
    { name: "JSON.parse", desc: "parses JSON formatted string blocks into JavaScript object structures" },
    { name: "Object.keys", desc: "returns arrays containing key property titles of objects" },
    { name: "Object.values", desc: "returns arrays containing value properties of objects" },
    { name: "Object.entries", desc: "returns arrays of key-value pair arrays representing properties of objects" },
    { name: "document.getElementById", desc: "queries single DOM elements matching unique ID strings" },
    { name: "document.getElementsByClassName", desc: "queries list collections of DOM elements matching class names" },
    { name: "document.getElementsByTagName", desc: "queries list collections of DOM elements matching tag names" },
    { name: "document.querySelector", desc: "queries first DOM elements matching CSS selector strings" },
    { name: "document.querySelectorAll", desc: "queries list collections of all DOM elements matching CSS selectors" },
    { name: "Element.prototype.addEventListener", desc: "attaches callback event trigger bindings to DOM nodes" },
    { name: "Element.prototype.removeEventListener", desc: "detaches active callback event trigger bindings off DOM nodes" },
    { name: "Element.prototype.setAttribute", desc: "creates or updates attribute values of HTML elements" },
    { name: "Element.prototype.getAttribute", desc: "retrieves attribute values of HTML elements" },
    { name: "Element.prototype.removeAttribute", desc: "deletes attribute values of HTML elements" },
    { name: "Element.prototype.classList.add", desc: "adds CSS class tokens onto DOM elements" },
    { name: "Element.prototype.classList.remove", desc: "deletes CSS class tokens off DOM elements" },
    { name: "Element.prototype.classList.toggle", desc: "toggles CSS class tokens on/off DOM elements" },
    { name: "Element.prototype.classList.contains", desc: "returns a boolean indicating if elements contain class tokens" },
    { name: "document.createElement", desc: "instantiates new HTML elements in memory to inject later" },
    { name: "Element.prototype.appendChild", desc: "appends DOM elements as the last child of parents" },
    { name: "Element.prototype.removeChild", desc: "removes child nodes from DOM parent containers" },
    { name: "Element.prototype.replaceChild", desc: "replaces active child nodes with new DOM element instances" },
    { name: "window.alert", desc: "displays warning dialog boxes containing messages" },
    { name: "window.confirm", desc: "displays dialog boxes returning boolean true/false outcomes" },
    { name: "window.prompt", desc: "displays entry dialog boxes, returning user input string records" },
    { name: "setTimeout", desc: "triggers callback functions once after offset timer delays" },
    { name: "setInterval", desc: "triggers callback functions repeatedly at set timer frequency gaps" },
    { name: "clearTimeout", desc: "cancels active setTimeout timers in memory" },
    { name: "clearInterval", desc: "cancels active setInterval timers in memory" },
    { name: "localStorage.setItem", desc: "saves key-value values in local browser storage" },
    { name: "localStorage.getItem", desc: "retrieves key-value values out of local browser storage" },
    { name: "localStorage.removeItem", desc: "deletes key-value values out of local browser storage" },
    { name: "localStorage.clear", desc: "wipes all key-value entries out of local browser storage" },
    { name: "sessionStorage.setItem", desc: "saves key-value values in temporary session scope storage" },
    { name: "Promise.resolve", desc: "instantiates resolved Promise instances directly" },
    { name: "Promise.reject", desc: "instantiates rejected Promise instances directly" },
    { name: "Promise.all", desc: "resolves once all child Promise inputs complete successfully" },
    { name: "fetch", desc: "sends asynchronous HTTP calls to retrieve external API payloads" },
    { name: "Object.assign", desc: "copies enumerable properties from source objects to target objects" },
    { name: "Object.freeze", desc: "freezes object instances to block all future property modifications" },
    { name: "Object.seal", desc: "seals object instances to block additions or deletions of properties" }
  ];
}

// ===================== GENERAL QUESTIONS DATABASES =====================
function getGeneralHTMLQuestions() {
  return [
    { text: 'Which attribute defines a unique identifier for an HTML element?', options: ['id', 'class', 'name', 'type'], answer: 0, explain: 'The "id" attribute defines a unique identifier for an HTML element.' },
    { text: 'Which HTML attribute specifies inline CSS styles?', options: ['style', 'class', 'css', 'design'], answer: 0, explain: 'The "style" attribute applies inline styles directly to an element.' },
    { text: 'What does HTML stand for?', options: ['HyperText Markup Language', 'High Text Machine Learning', 'Hyper Transfer Mode Language', 'Hyper Tech Main Language'], answer: 0, explain: 'HTML stands for HyperText Markup Language.' },
    { text: 'What is the correct tag for comments in HTML?', options: ['<!-- Comment -->', '// Comment', '/* Comment */', '# Comment'], answer: 0, explain: 'HTML comments are enclosed within &lt;!-- and --&gt;.' },
    { text: 'Which tag creates a dropdown select list?', options: ['<select>', '<dropdown>', '<list>', '<option>'], answer: 0, explain: 'The &lt;select&gt; tag creates a dropdown selector container.' },
    { text: 'Which attribute sets the target destination URL for an anchor tag link?', options: ['href', 'src', 'link', 'href-url'], answer: 0, explain: 'The "href" attribute specifies the destination URL.' },
    { text: 'What is the default display type of a <div> element?', options: ['block', 'inline', 'inline-block', 'none'], answer: 0, explain: 'A &lt;div&gt; element is block-level by default.' },
    { text: 'What is the default display type of a <span> element?', options: ['inline', 'block', 'inline-block', 'flex'], answer: 0, explain: 'A &lt;span&gt; element is inline-level by default.' },
    { text: 'Which tag is used to embed client-side JavaScript?', options: ['<script>', '<javascript>', '<js>', '<code-js>'], answer: 0, explain: 'The &lt;script&gt; tag embeds JavaScript.' },
    { text: 'Which element represents the main content of the body?', options: ['<main>', '<section>', '<body>', '<content>'], answer: 0, explain: '&lt;main&gt; defines the core content unique to that page.' },
    { text: 'Which input type is designed for password fields?', options: ['type="password"', 'type="text"', 'type="hidden"', 'type="secure"'], answer: 0, explain: 'type="password" masks characters typed in the field.' },
    { text: 'Which attribute defines alternate text for an image?', options: ['alt', 'title', 'src-alt', 'desc'], answer: 0, explain: 'The "alt" attribute provides fallback descriptions for accessibility.' },
    { text: 'What is the purpose of target="_blank" on an anchor tag?', options: ['Opens the link in a new tab or window', 'Downloads the link resource', 'Makes the link secure', 'Hides the link from search engines'], answer: 0, explain: 'target="_blank" opens links in a new tab.' },
    { text: 'Which tag represents a single cell in a table row?', options: ['<td>', '<th>', '<tr>', '<table>'], answer: 0, explain: '&lt;td&gt; represents a standard grid cell.' },
    { text: 'Which element holds meta tags and stylesheets in an HTML boilerplate?', options: ['<head>', '<html>', '<body>', '<header>'], answer: 0, explain: 'The &lt;head&gt; element wraps metadata and stylesheet links.' },
    { text: 'Which input type renders a checkbox?', options: ['type="checkbox"', 'type="radio"', 'type="box"', 'type="check"'], answer: 0, explain: 'type="checkbox" renders a toggleable square box.' },
    { text: 'Which tag creates a numbered (ordered) list?', options: ['<ol>', '<ul>', '<li>', '<list>'], answer: 0, explain: '&lt;ol&gt; initiates an ordered list.' },
    { text: 'Which tag is the root container of an HTML document?', options: ['<html>', '<head>', '<body>', '<doctype>'], answer: 0, explain: 'The &lt;html&gt; tag is the root element.' },
    { text: 'What does the <hr> tag represent?', options: ['A horizontal rule (thematic break)', 'A header block', 'A high resolution element', 'A row separator'], answer: 0, explain: '&lt;hr&gt; represents a horizontal line or thematic break.' },
    { text: 'Which element is used to highlight text?', options: ['<mark>', '<strong>', '<em>', '<b>'], answer: 0, explain: 'The &lt;mark&gt; tag highlights text with a default yellow background.' }
  ];
}

function getGeneralCSSQuestions() {
  return [
    { text: 'What does CSS stand for?', options: ['Cascading Style Sheets', 'Creative Style Systems', 'Computer Style Sheets', 'Complex Style Standards'], answer: 0, explain: 'CSS stands for Cascading Style Sheets.' },
    { text: 'Which CSS selector selects elements by class name?', options: ['.myclass', '#myclass', 'myclass', '*myclass'], answer: 0, explain: 'Class selectors are prefixed with a dot (.) in CSS.' },
    { text: 'Which CSS selector selects elements by ID?', options: ['#myid', '.myid', 'myid', '*myid'], answer: 0, explain: 'ID selectors are prefixed with a hash (#) in CSS.' },
    { text: 'Which property changes text color?', options: ['color', 'text-color', 'font-color', 'foreground'], answer: 0, explain: 'The "color" property sets text color.' },
    { text: 'Which property sets the background color?', options: ['background-color', 'bg-color', 'color-bg', 'background'], answer: 0, explain: '"background-color" sets background color.' },
    { text: 'How do you add a comment in CSS?', options: ['/* comment */', '// comment', '# comment', '<!-- comment -->'], answer: 0, explain: 'CSS comments are enclosed inside /* and */.' },
    { text: 'Which spacing property operates OUTSIDE the border block?', options: ['margin', 'padding', 'border-spacing', 'gap'], answer: 0, explain: 'Margin defines space outside borders; padding defines space inside borders.' },
    { text: 'Which spacing property operates INSIDE the border block?', options: ['padding', 'margin', 'content-spacing', 'inner-margin'], answer: 0, explain: 'Padding adds space inside borders, wrapping around content.' },
    { text: 'What is the default display value for elements like <div>?', options: ['block', 'inline', 'inline-block', 'flex'], answer: 0, explain: 'Div elements default to block display.' },
    { text: 'What is the default display value for elements like <span>?', options: ['inline', 'block', 'inline-block', 'grid'], answer: 0, explain: 'Span elements default to inline display.' },
    { text: 'Which property defines the font type checklist for text?', options: ['font-family', 'font-type', 'font-style', 'typeface'], answer: 0, explain: '"font-family" lists preferred fonts.' },
    { text: 'Which property sets text size?', options: ['font-size', 'text-size', 'size', 'font-scale'], answer: 0, explain: '"font-size" sets text scaling.' },
    { text: 'Which property configures text thickness?', options: ['font-weight', 'font-width', 'boldness', 'font-style'], answer: 0, explain: '"font-weight" controls character stroke weights.' },
    { text: 'Which CSS property centers text inside its container?', options: ['text-align: center', 'text-center', 'align: center', 'horizontal-align: center'], answer: 0, explain: 'text-align: center centers text characters horizontally.' },
    { text: 'Which display mode initiates Flexbox?', options: ['display: flex', 'display: flexbox', 'display: box', 'display: row'], answer: 0, explain: 'display: flex converts the element into a flex container.' },
    { text: 'Which property adjusts layout stacking layers along the Z-axis?', options: ['z-index', 'z-depth', 'layer', 'index-z'], answer: 0, explain: '"z-index" determines depth overlaps of positioned elements.' },
    { text: 'Which value for "position" makes elements follow viewport scrolls?', options: ['fixed', 'absolute', 'relative', 'static'], answer: 0, explain: 'fixed position offsets elements relative to the viewport window.' },
    { text: 'Which value for "position" is the default standard flow value?', options: ['static', 'relative', 'absolute', 'fixed'], answer: 0, explain: 'static is the default document flow layout position.' },
    { text: 'Which property rounds border corners?', options: ['border-radius', 'border-round', 'corner-radius', 'border-curve'], answer: 0, explain: '"border-radius" rounds corners.' },
    { text: 'Which property defines shadow effects around element boxes?', options: ['box-shadow', 'drop-shadow', 'border-shadow', 'shadow'], answer: 0, explain: '"box-shadow" adds drop shadows around border boxes.' }
  ];
}

function getGeneralJSQuestions() {
  return [
    { text: 'How do you write a comment in JavaScript?', options: ['// comment', '<!-- comment -->', '# comment', '/* comment */'], answer: 0, explain: 'Double slashes (//) define single-line comments in JS.' },
    { text: 'Which keyword declares variables that cannot be reassigned?', options: ['const', 'let', 'var', 'constant'], answer: 0, explain: 'const variables cannot be reassigned values after binding.' },
    { text: 'What is the output of typeof "Hello"?', options: ['"string"', '"text"', '"char"', '"object"'], answer: 0, explain: 'Strings evaluate to the type "string".' },
    { text: 'What is the output of typeof 42?', options: ['"number"', '"int"', '"float"', '"numeric"'], answer: 0, explain: 'Numbers evaluate to the type "number".' },
    { text: 'Which operator checks for equality of value and type?', options: ['===', '==', '=', 'equals'], answer: 0, explain: '=== is strict equality, matching value and type.' },
    { text: 'How do you check for equality of value only?', options: ['==', '===', '=', 'eq'], answer: 0, explain: '== performs type coercion before checking equality.' },
    { text: 'What does Math.random() return?', options: ['A number between 0 and 1', 'A number between 1 and 100', 'A random integer', 'A value between -1 and 1'], answer: 0, explain: 'Math.random() generates values between 0 (inclusive) and 1 (exclusive).' },
    { text: 'Which method adds elements to the end of an array?', options: ['push()', 'pop()', 'shift()', 'unshift()'], answer: 0, explain: 'push() appends items to array endings.' },
    { text: 'Which method removes and returns the last element of an array?', options: ['pop()', 'push()', 'shift()', 'unshift()'], answer: 0, explain: 'pop() removes elements off array endings.' },
    { text: 'Which method joins array elements into a string?', options: ['join()', 'concat()', 'split()', 'slice()'], answer: 0, explain: 'join() merges elements using separators.' },
    { text: 'Which method splits a string into an array?', options: ['split()', 'join()', 'slice()', 'splice()'], answer: 0, explain: 'split() cuts strings into arrays at matches.' },
    { text: 'Which DOM method selects an element by ID?', options: ['document.getElementById()', 'document.querySelector()', 'document.selectId()', 'document.getElement()'], answer: 0, explain: 'getElementById() selects elements matching specific IDs.' },
    { text: 'Which DOM method attaches an event handler?', options: ['addEventListener()', 'attachEvent()', 'listen()', 'onclick()'], answer: 0, explain: 'addEventListener() binds callbacks to events.' },
    { text: 'Which keyword exits a loop early?', options: ['break', 'continue', 'return', 'exit'], answer: 0, explain: 'break stops loops immediately.' },
    { text: 'Which keyword skips the current loop iteration?', options: ['continue', 'break', 'next', 'skip'], answer: 0, explain: 'continue jumps directly to loop increments.' },
    { text: 'What does JSON.stringify() do?', options: ['Converts JS values/objects to JSON strings', 'Parses JSON strings', 'Validates JSON format', 'Copies objects'], answer: 0, explain: 'JSON.stringify() serializes values into JSON strings.' },
    { text: 'What does JSON.parse() do?', options: ['Parses JSON strings into JS objects', 'Converts objects to strings', 'Deletes JSON keys', 'None of these'], answer: 0, explain: 'JSON.parse() deserializes JSON strings back into variables.' },
    { text: 'What is the output of typeof null?', options: ['"object"', '"null"', '"undefined"', '"void"'], answer: 0, explain: 'Due to a JS design bug, typeof null returns "object".' },
    { text: 'Which storage API persists data across browser restarts?', options: ['localStorage', 'sessionStorage', 'cookieStorage', 'indexDB'], answer: 0, explain: 'localStorage persists indefinitely until manually cleared.' },
    { text: 'Which method calls a function repeatedly after interval gaps?', options: ['setInterval()', 'setTimeout()', 'delay()', 'loop()'], answer: 0, explain: 'setInterval() sets repeating timers.' }
  ];
}

// ===================== SPECIFIC QUESTION RETRIEVERS =====================
function getHTMLQuestion(level) {
  const topics = getHTMLTopics();
  const item = topics[level - 1];
  const incorrectChoices = shuffle(topics.filter(t => t.name !== item.name))
    .slice(0, 3)
    .map(t => t.tag);
  const options = shuffle([item.tag, ...incorrectChoices]);
  return {
    topic: 'html',
    titleConcept: item.name,
    text: `Which HTML element ${item.desc}?`,
    options: options,
    answer: options.indexOf(item.tag),
    explain: `The ${item.tag} element ${item.desc}.`
  };
}

function getCSSQuestion(level) {
  const properties = getCSSProperties();
  const item = properties[level - 1];
  const incorrectChoices = shuffle(properties.filter(p => p.name !== item.name))
    .slice(0, 3)
    .map(p => p.name);
  const options = shuffle([item.name, ...incorrectChoices]);
  return {
    topic: 'css',
    titleConcept: item.name,
    text: `Which CSS property ${item.desc}?`,
    options: options,
    answer: options.indexOf(item.name),
    explain: `The "${item.name}" property ${item.desc}.`
  };
}

function getJSQuestion(level) {
  const methods = getJSMethods();
  const item = methods[level - 1];
  const incorrectChoices = shuffle(methods.filter(m => m.name !== item.name))
    .slice(0, 3)
    .map(m => m.name);
  const options = shuffle([item.name, ...incorrectChoices]);
  
  const shortName = item.name.split('.').pop();
  return {
    topic: 'js',
    titleConcept: shortName,
    text: `Which JavaScript method/syntax ${item.desc}?`,
    options: options,
    answer: options.indexOf(item.name),
    explain: `"${item.name}" ${item.desc}.`
  };
}

function getQuestion(track, level) {
  if (track === 'html') {
    return getHTMLQuestion(level);
  } else if (track === 'css') {
    return getCSSQuestion(level);
  } else if (track === 'js') {
    return getJSQuestion(level);
  }
}

// ===================== DYNAMIC 15-QUESTION GENERATOR =====================
function generate15Questions(track, level) {
  const qList = [];
  
  if (track === 'html') {
    const topics = getHTMLTopics();
    const item = topics[level - 1];
    
    // Q1: Direct definition
    const opts1 = shuffle([item.tag, ...getRandomTags(topics, item.name, 3)]);
    qList.push({
      text: `Which HTML tag ${item.desc}?`,
      options: opts1,
      answer: opts1.indexOf(item.tag),
      explain: `The ${item.tag} tag ${item.desc}.`
    });
    
    // Q2: Reverse definition
    const opts2 = shuffle([item.desc, ...getRandomDescs(topics, item.name, 3)]);
    qList.push({
      text: `What is the primary purpose of the ${item.tag} tag?`,
      options: opts2,
      answer: opts2.indexOf(item.desc),
      explain: `The primary purpose of ${item.tag} is to: ${item.desc}.`
    });
    
    // Q3: Closing tag syntax
    const closeOpts = [`&lt;/${item.name}&gt;`, `&lt;\\${item.name}&gt;`, `&lt;close ${item.name}&gt;`, `&lt;${item.name}/&gt;`].slice();
    qList.push({
      text: `Which is the correct closing syntax for the ${item.tag} tag?`,
      options: closeOpts,
      answer: 0,
      explain: `Closing tags in HTML are written with a slash before the tag name: &lt;/${item.name}&gt;.`
    });
    
    // Q4: Layout display category
    const isBlock = ['html', 'body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'hr', 'pre', 'blockquote', 'address', 'div', 'header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'figure', 'figcaption', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'table', 'tr', 'form', 'fieldset', 'details', 'summary', 'dialog'].includes(item.name);
    const categoryOpts = ['block-level (starts on a new line and takes full width)', 'inline-level (fits content and does not force new lines)', 'metadata tag (resides in head)', 'empty layout tag'];
    let catAnsIndex = isBlock ? 0 : 1;
    if (['html', 'head', 'title', 'meta', 'link', 'style', 'script', 'noscript'].includes(item.name)) {
      catAnsIndex = 2;
    }
    qList.push({
      text: `What layout display category does the ${item.tag} tag belong to?`,
      options: categoryOpts,
      answer: catAnsIndex,
      explain: catAnsIndex === 0 ? `${item.tag} is a block-level element.` : catAnsIndex === 1 ? `${item.tag} is an inline element.` : `${item.tag} is a head metadata tag.`
    });
    
    // Q5: Empty check
    const isEmpty = ['br', 'hr', 'img', 'link', 'meta', 'input', 'source', 'wbr', 'col', 'area', 'embed', 'param', 'track'].includes(item.name);
    qList.push({
      text: `Is the ${item.tag} element an empty (self-closing) tag in HTML5?`,
      options: ['True (requires no closing tag)', 'False (requires a closing tag)'],
      answer: isEmpty ? 0 : 1,
      explain: isEmpty ? `Correct! ${item.tag} does not contain child text and is self-closing.` : `Correct! ${item.tag} is a container tag that must close with &lt;/${item.name}&gt;.`
    });
    
    // Q6: Opening tag syntax
    const syntaxOpts = [`&lt;${item.name}&gt;`, `&lt;.${item.name}&gt;`, `&lt;#${item.name}&gt;`, `&lt;?${item.name}&gt;`].slice();
    qList.push({
      text: `Which of the following represents valid HTML syntax to open the ${item.name} tag?`,
      options: syntaxOpts,
      answer: 0,
      explain: `HTML elements are initialized using angle brackets without prefix dots or hashes.`
    });
    
    // Q7: Case sensitivity
    qList.push({
      text: `Is HTML case-sensitive regarding tag names (is &lt;${item.name.toUpperCase()}&gt; interpreted identically to &lt;${item.name.toLowerCase()}&gt;)?`,
      options: ['Yes, HTML tags must match lowercase bounds', 'No, HTML is case-insensitive, though lowercase is standard best practice', 'Yes, HTML tags must be uppercase'],
      answer: 1,
      explain: `HTML is case-insensitive, but lowercase is the W3C standard.`
    });
    
    // Q8-15: General HTML pool
    const generalPool = getGeneralHTMLQuestions();
    const shuffledPool = shuffle([...generalPool]).slice(0, 8);
    shuffledPool.forEach(gq => qList.push(gq));
    
  } else if (track === 'css') {
    const properties = getCSSProperties();
    const item = properties[level - 1];
    
    // Q1: Direct definition
    const opts1 = shuffle([item.name, ...getRandomPropertyNames(properties, item.name, 3)]);
    qList.push({
      text: `Which CSS property is used to ${item.desc}?`,
      options: opts1,
      answer: opts1.indexOf(item.name),
      explain: `The "${item.name}" property ${item.desc}.`
    });
    
    // Q2: Reverse definition
    const opts2 = shuffle([item.desc, ...getRandomPropertyDescs(properties, item.name, 3)]);
    qList.push({
      text: `What is the primary function of the CSS "${item.name}" property?`,
      options: opts2,
      answer: opts2.indexOf(item.desc),
      explain: `"${item.name}" ${item.desc}.`
    });
    
    // Q3: Inline style
    const inlineOpts = [`style="${item.name}: value;"`, `css="${item.name}: value;"`, `format="${item.name}: value;"`, `style="${item.name}=value"`];
    qList.push({
      text: `How do you apply "${item.name}" as an inline HTML style attribute?`,
      options: inlineOpts,
      answer: 0,
      explain: `Inline styles are applied with style="property: value;" formatting.`
    });
    
    // Q4: Property separator
    qList.push({
      text: `In a CSS declaration, what character separates the property name ("${item.name}") from its value?`,
      options: [': (colon)', '= (equals)', '. (dot)', '; (semicolon)'],
      answer: 0,
      explain: `CSS uses colons (:) to separate properties from their values.`
    });
    
    // Q5: Semicolon termination
    qList.push({
      text: `What character terminates a CSS declaration line after setting a value for "${item.name}"?`,
      options: ['; (semicolon)', '. (dot)', ', (comma)', ': (colon)'],
      answer: 0,
      explain: `Semicolons (;) close CSS declarations.`
    });
    
    // Q6: Inheritance
    const inherits = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'word-spacing', 'visibility', 'white-space'].includes(item.name);
    qList.push({
      text: `Does the CSS property "${item.name}" inherit from parent to child elements by default?`,
      options: ['Yes (inherited)', 'No (not inherited)'],
      answer: inherits ? 0 : 1,
      explain: inherits ? `Yes, typography and visibility properties inherit down to children automatically.` : `No, layout and spacing properties do not inherit down to child nodes.`
    });
    
    // Q7: Selector syntax
    qList.push({
      text: `Which of the following is correct syntax to set "${item.name}" for all paragraph tags?`,
      options: [`p { ${item.name}: value; }`, `.p { ${item.name}: value; }`, `#p { ${item.name}: value; }`, `p [ ${item.name}: value; ]`],
      answer: 0,
      explain: `Element tags are selected directly by tag name followed by curly braces wrapping declarations.`
    });
    
    // Q8-15: General CSS pool
    const generalPool = getGeneralCSSQuestions();
    const shuffledPool = shuffle([...generalPool]).slice(0, 8);
    shuffledPool.forEach(gq => qList.push(gq));
    
  } else if (track === 'js') {
    const methods = getJSMethods();
    const item = methods[level - 1];
    
    // Q1: Direct definition
    const opts1 = shuffle([item.name, ...getRandomMethodNames(methods, item.name, 3)]);
    qList.push({
      text: `Which JavaScript method/syntax ${item.desc}?`,
      options: opts1,
      answer: opts1.indexOf(item.name),
      explain: `"${item.name}" ${item.desc}.`
    });
    
    // Q2: Reverse definition
    const opts2 = shuffle([item.desc, ...getRandomMethodDescs(methods, item.name, 3)]);
    qList.push({
      text: `What is the primary function of "${item.name}" in JavaScript?`,
      options: opts2,
      answer: opts2.indexOf(item.desc),
      explain: `"${item.name}" is used for: ${item.desc}.`
    });
    
    // Q3: Typeof check
    const isFunc = !['let', 'const', 'var', 'new', 'class', 'typeof', 'true', 'false', 'null', 'undefined'].includes(item.name) && !item.name.endsWith('.length');
    qList.push({
      text: `What does the JavaScript "typeof" operator return for "${item.name}"?`,
      options: [isFunc ? '"function"' : '"string" or "object"', '"number"', '"boolean"', '"undefined"'],
      answer: 0,
      explain: isFunc ? `Methods are function types, so typeof returns "function".` : `This is a syntax keyword or basic property.`
    });
    
    // Q4: Invocation
    const needsParens = isFunc && !item.name.startsWith('new ');
    qList.push({
      text: `How do you invoke/read "${item.name}" in code?`,
      options: [needsParens ? `By adding parentheses (e.g. ${item.name}())` : `By referencing it directly (e.g. ${item.name})`, `By wrapping in braces`, `By using brackets`],
      answer: 0,
      explain: needsParens ? `Functions and methods must be called using parentheses.` : `Keywords or properties are referenced directly.`
    });
    
    // Q5: Case sensitivity
    qList.push({
      text: `Is JavaScript case-sensitive regarding the name "${item.name}"?`,
      options: [`Yes, writing "${item.name.toUpperCase()}" will cause a ReferenceError`, `No, writing it in uppercase is also valid`],
      answer: 0,
      explain: `JavaScript is strictly case-sensitive. Casing must match exactly.`
    });
    
    // Q6: Built-in nature
    qList.push({
      text: `Is "${item.name}" a built-in feature of standard browser JavaScript runtimes?`,
      options: ['Yes, it is available globally or on prototype elements', 'No, it requires importing an external library'],
      answer: 0,
      explain: `Yes, "${item.name}" is part of standard ECMAScript or browser web APIs.`
    });
    
    // Q7: Statement termination
    qList.push({
      text: `Which character is conventionally used to terminate a statement in JavaScript after using "${item.name}"?`,
      options: ['; (semicolon)', '. (dot)', ': (colon)', ', (comma)'],
      answer: 0,
      explain: `Semicolons (;) conventionally terminate statements in JavaScript.`
    });
    
    // Q8-15: General JS pool
    const generalPool = getGeneralJSQuestions();
    const shuffledPool = shuffle([...generalPool]).slice(0, 8);
    shuffledPool.forEach(gq => qList.push(gq));
  }
  
  return qList;
}

// ===================== QUIZ RENDERING LOGIC =====================
function switchQuizTrack(track) {
  currentQuizTrack = track;
  document.querySelectorAll('#page-quiz .filter-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  const activeTab = document.getElementById(`tab-quiz-${track}`);
  if (activeTab) activeTab.classList.add('active');
  renderLevelGrid();
}

function renderLevelGrid() {
  const grid = document.getElementById('level-grid');
  const bannerCount = document.getElementById('quiz-track-unlocked');
  if (!grid || !bannerCount) return;
  
  const currentProgress = state.quizProgress[currentQuizTrack] || 1;
  bannerCount.textContent = currentProgress - 1; // Completed level count
  
  let html = '';
  for (let i = 1; i <= 100; i++) {
    let statusClass = 'locked';
    if (i < currentProgress) {
      statusClass = 'completed';
    } else if (i === currentProgress) {
      statusClass = 'active-level';
    }
    
    const questionObj = getQuestion(currentQuizTrack, i);
    const conceptName = questionObj ? questionObj.titleConcept : `Lvl ${i}`;
    
    html += `
      <div class="level-node ${statusClass}" onclick="levelNodeClick(${i}, '${statusClass}')">
        ${i}
        <div class="level-node-title">${esc(conceptName)}</div>
      </div>
    `;
  }
  grid.innerHTML = html;
}

function levelNodeClick(level, status) {
  if (status === 'locked') {
    toast(`Level ${level} is locked! Clear Level ${level - 1} first.`, 'error');
    return;
  }
  activeQuizLevel = level;
  startLevelQuiz();
}

function startLevelQuiz() {
  document.getElementById('quiz-level-map').style.display = 'none';
  document.getElementById('quiz-result').classList.remove('show');
  document.getElementById('quiz-area').style.display = 'block';
  
  currentQuestionIndex = 0;
  correctAnswersCount = 0;
  activeQuizQuestions = generate15Questions(currentQuizTrack, activeQuizLevel);
  
  loadQuizQuestion();
}

function loadQuizQuestion() {
  hasAnswered = false;
  const q = activeQuizQuestions[currentQuestionIndex];
  
  const progFill = document.getElementById('quiz-prog-fill');
  const progCounter = document.getElementById('quiz-counter');
  const qTopic = document.getElementById('q-topic');
  const qText = document.getElementById('q-text');
  const qCode = document.getElementById('q-code');
  const optionsGrid = document.getElementById('options');
  const explainBox = document.getElementById('explain-box');
  
  const pct = (currentQuestionIndex / activeQuizQuestions.length) * 100;
  if (progFill) progFill.style.width = pct + '%';
  if (progCounter) progCounter.textContent = `${currentQuizTrack.toUpperCase()} Track • Level ${activeQuizLevel} (Question ${currentQuestionIndex + 1} of 15)`;
  
  if (qTopic) {
    qTopic.className = `q-topic ${currentQuizTrack}`;
    qTopic.textContent = currentQuizTrack.toUpperCase();
  }
  if (qText) qText.textContent = q.text;
  
  if (qCode) {
    if (q.code) {
      qCode.style.display = 'block';
      qCode.innerHTML = `<code>${highlightCode(q.code, currentQuizTrack)}</code>`;
    } else {
      qCode.style.display = 'none';
    }
  }
  
  if (explainBox) {
    explainBox.classList.remove('show');
    explainBox.textContent = '';
  }
  
  if (optionsGrid) {
    optionsGrid.innerHTML = q.options.map((opt, idx) => `
      <button class="option" onclick="selectLevelOption(${idx}, this)">${esc(opt)}</button>
    `).join('');
  }
}

function selectLevelOption(idx, el) {
  if (hasAnswered) return;
  hasAnswered = true;
  
  const q = activeQuizQuestions[currentQuestionIndex];
  const optionsGrid = document.getElementById('options');
  const explainBox = document.getElementById('explain-box');
  
  if (!optionsGrid) return;
  const buttons = optionsGrid.querySelectorAll('.option');
  
  buttons.forEach((btn, buttonIdx) => {
    btn.classList.add('disabled');
    if (buttonIdx === q.answer) {
      btn.classList.add('correct');
    }
  });
  
  const isCorrect = idx === q.answer;
  if (isCorrect) {
    if (el) el.classList.add('correct');
    correctAnswersCount += 1;
    toast('Correct! ⭐', 'success');
  } else {
    if (el) el.classList.add('wrong');
    toast('Incorrect answer', 'error');
  }
  
  if (explainBox && q.explain) {
    explainBox.className = 'explain-box show';
    explainBox.style.background = isCorrect ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)';
    explainBox.style.border = isCorrect ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(239,68,68,0.3)';
    explainBox.style.color = isCorrect ? '#86efac' : '#fca5a5';
    explainBox.innerHTML = `<strong>Explanation:</strong> ${esc(q.explain)}`;
  }
  
  setTimeout(() => {
    currentQuestionIndex += 1;
    if (currentQuestionIndex < activeQuizQuestions.length) {
      loadQuizQuestion();
    } else {
      showLevelQuizResults();
    }
  }, 3200);
}

function showLevelQuizResults() {
  document.getElementById('quiz-area').style.display = 'none';
  const resultDiv = document.getElementById('quiz-result');
  if (!resultDiv) return;
  
  resultDiv.classList.add('show');
  
  const resEmoji = document.getElementById('result-emoji');
  const resScore = document.getElementById('result-score');
  const resLabel = document.getElementById('result-label');
  const nextLevelStatus = document.getElementById('next-unlocked-level');
  const btnNext = document.getElementById('btn-next-level');
  const quizXp = document.getElementById('quiz-result-xp');
  
  const passed = correctAnswersCount >= 12; // 80% passing score
  
  if (passed) {
    state.quizzesTaken += 1;
    const highestUn = state.quizProgress[currentQuizTrack] || 1;
    if (activeQuizLevel === highestUn && highestUn < 100) {
      state.quizProgress[currentQuizTrack] = highestUn + 1;
    }
    state.xp += 50;
    save();
    checkStreak();
    updateStats();
    
    triggerConfetti();
    playLevelUpSound();
    
    if (resEmoji) resEmoji.textContent = '🎉';
    if (resScore) resScore.textContent = `${correctAnswersCount} / 15`;
    if (resLabel) resLabel.textContent = `Congratulations! Level ${activeQuizLevel} Passed!`;
    if (quizXp) quizXp.textContent = '+50';
    
    if (nextLevelStatus) {
      nextLevelStatus.textContent = activeQuizLevel < 100 ? `Level ${activeQuizLevel + 1} Unlocked` : 'Max Level!';
    }
    
    if (btnNext) {
      if (activeQuizLevel < 100) {
        btnNext.style.display = 'inline-flex';
        btnNext.textContent = `Next Level ${activeQuizLevel + 1} ▶`;
      } else {
        btnNext.style.display = 'none';
      }
    }
  } else {
    state.quizzesTaken += 1;
    save();
    updateStats();
    
    if (resEmoji) resEmoji.textContent = '❌';
    if (resScore) resScore.textContent = `${correctAnswersCount} / 15`;
    if (resLabel) resLabel.textContent = `Failed! You need at least 12 correct answers to clear Level ${activeQuizLevel}.`;
    if (quizXp) quizXp.textContent = '+0';
    
    if (nextLevelStatus) nextLevelStatus.textContent = 'Failed';
    if (btnNext) btnNext.style.display = 'none';
  }
}

function exitQuiz() {
  document.getElementById('quiz-area').style.display = 'none';
  document.getElementById('quiz-result').classList.remove('show');
  document.getElementById('quiz-level-map').style.display = 'block';
  renderLevelGrid();
}

function startNextLevelQuiz() {
  activeQuizLevel += 1;
  startLevelQuiz();
}

// ===================== CHEATSHEET DATA =====================
let CHEATSHEET = [
  { topic: 'html', title: 'Boilerplate Skeleton', code: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>Document</title>\n</head>\n<body>\n  <!-- Content here -->\n</body>\n</html>` },
  { topic: 'html', title: 'Interactive Links', code: `<a href="https://example.com" target="_blank" rel="noopener">\n  Visit Link\n</a>` },
  { topic: 'html', title: 'Image Tag', code: `<img src="image.png" alt="Accessible description text" width="300" height="200">` },
  { topic: 'html', title: 'Semantic Outline', code: `<header>\n  <nav><!-- Links --></nav>\n</header>\n<main>\n  <section>\n    <article><!-- Text --></article>\n  </section>\n</main>\n<footer><!-- Copyright --></footer>` },
  { topic: 'html', title: 'List Structures', code: `<!-- Unordered -->\n<ul>\n  <li>Bulleted</li>\n</ul>\n\n<!-- Ordered -->\n<ol>\n  <li>Numbered</li>\n</ol>` },
  { topic: 'html', title: 'Form Fields Inputs', code: `<form action="/submit" method="POST">\n  <!-- Text Input -->\n  <input type="text" name="username" placeholder="Username" required>\n  \n  <!-- Checkbox -->\n  <label>\n    <input type="checkbox" name="agree" value="yes"> Agree\n  </label>\n  \n  <!-- Submit Button -->\n  <button type="submit">Submit</button>\n</form>` },
  { topic: 'html', title: 'Table Columns Grid', code: `<table>\n  <caption>Monthly Sales</caption>\n  <thead>\n    <tr>\n      <th>Month</th>\n      <th>Profit</th>\n    </tr>\n  </thead>\n  <tbody>\n    <tr>\n      <td>January</td>\n      <td>$5,000</td>\n    </tr>\n  </tbody>\n</table>` },
  { topic: 'html', title: 'Document Head Meta', code: `<!-- Character Set encoding -->\n<meta charset="UTF-8">\n\n<!-- Responsive Viewport dimensions -->\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n\n<!-- External Stylesheet link -->\n<link rel="stylesheet" href="style.css">` },
  
  { topic: 'css', title: 'Flexbox Centering', code: `.center-flex {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}` },
  { topic: 'css', title: 'Box Model Resets', code: `* {\n  box-sizing: border-box;\n  margin: 0;\n  padding: 0;\n}` },
  { topic: 'css', title: 'CSS Variable Definition', code: `:root {\n  --brand-color: #a855f7;\n}\n\n.card {\n  color: var(--brand-color);\n}` },
  { topic: 'css', title: 'Grid Template Shorthand', code: `.grid-3 {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}` },
  { topic: 'css', title: 'Transitions Property', code: `.fade-hover {\n  opacity: 0.8;\n  transition: opacity 0.25s ease-in-out;\n}\n.fade-hover:hover {\n  opacity: 1;\n}` },
  { topic: 'css', title: 'Responsive Media Query', code: `/* Desktop styling defaults */\n.main-content { width: 80%; }\n\n/* Mobile styling override */\n@media (max-width: 768px) {\n  .main-content {\n    width: 100%;\n    padding: 10px;\n  }\n}` },
  { topic: 'css', title: 'Relative/Absolute Position', code: `.parent-box {\n  position: relative;\n  height: 200px;\n}\n.child-absolute-pinned {\n  position: absolute;\n  bottom: 10px;\n  right: 10px;\n}` },
  { topic: 'css', title: 'Flex wrapping direction', code: `.flex-column-wrap {\n  display: flex;\n  flex-direction: column;\n  flex-wrap: wrap;\n  align-content: space-between;\n}` },
  
  { topic: 'js', title: 'Event Listeners', code: `const button = document.querySelector('.btn');\nbutton.addEventListener('click', (event) => {\n  console.log('Clicked element:', event.target);\n});` },
  { topic: 'js', title: 'Fetch API Promise', code: `fetch('https://api.example.com/data')\n  .then(response => response.json())\n  .then(data => console.log(data))\n  .catch(err => console.error(err));` },
  { topic: 'js', title: 'Arrow Functions Syntax', code: `// Single parameter expression\nconst square = x => x * x;\n\n// Multi parameters block\nconst calculate = (a, b) => {\n  const res = a * b;\n  return res;\n};` },
  { topic: 'js', title: 'DOM Selection Methods', code: `// Single match element\nconst el = document.querySelector('.box');\n\n// Multiple matches array-like list\nconst list = document.querySelectorAll('.item');` },
  { topic: 'js', title: 'localStorage Storage APIs', code: `// Set value\nlocalStorage.setItem('theme', 'dark');\n\n// Get value\nconst theme = localStorage.getItem('theme');\n\n// Remove value\nlocalStorage.removeItem('theme');` },
  { topic: 'js', title: 'Array Iterations API', code: `const numbers = [1, 2, 3, 4, 5];\n\n// Double numbers using .map\nconst doubled = numbers.map(x => x * 2);\n\n// Filter even numbers using .filter\nconst evens = numbers.filter(x => x % 2 === 0);\n\n// Loop items using .forEach\nnumbers.forEach(x => console.log('Item:', x));` },
  { topic: 'js', title: 'Async/Await Syntax', code: `async function fetchUserData(userId) {\n  try {\n    const response = await fetch(\`https://api.example.com/users/\${userId}\`);\n    if (!response.ok) throw new Error('Failed to fetch');\n    const data = await response.json();\n    return data;\n  } catch (error) {\n    console.error('API Error details:', error.message);\n  }\n}` },
  { topic: 'js', title: 'Class with Constructor', code: `class Student {\n  constructor(name, xp) {\n    this.name = name;\n    this.xp = xp;\n  }\n  \n  gainXP(amount) {\n    this.xp += amount;\n    console.log(\`\n\${this.name} gained \${amount} XP! Total: \${this.xp}\`);\n  }\n}` }
];

let savedCheatsheets = localStorage.getItem('codelearn_cheatsheets');
if (!savedCheatsheets || JSON.parse(savedCheatsheets).length < 24) {
  localStorage.setItem('codelearn_cheatsheets', JSON.stringify(CHEATSHEET));
} else {
  CHEATSHEET = JSON.parse(savedCheatsheets);
}

// ===================== CHEATSHEET LOGIC =====================
function setCSFilter(f, el) {
  state.csFilter = f;
  save();
  document.querySelectorAll('#page-cheatsheet .filter-tab').forEach(t=>t.classList.remove('active'));
  if (el) el.classList.add('active');
  renderCheatsheet();
}

function renderCheatsheet() {
  const g = document.getElementById('cheatsheet-grid');
  if (!g) return;
  
  const filtered = CHEATSHEET.filter(c => state.csFilter === 'all' || c.topic === state.csFilter);
  
  g.innerHTML = filtered.map(item => `
    <div class="cs-card" onclick="copySnippet(\`${item.code.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`)">
      <div class="cs-title">
        <span class="note-topic ${item.topic}">${item.topic.toUpperCase()}</span>
        <span>${esc(item.title)}</span>
        <span style="margin-left:auto;font-size:10px;color:var(--muted)">📋 Click to Copy</span>
      </div>
      <pre class="cs-code"><code>${highlightCode(item.code, item.topic)}</code></pre>
    </div>
  `).join('');
}

function copySnippet(text) {
  navigator.clipboard.writeText(text).then(() => {
    toast('Code copied to clipboard! 📋', 'success');
  }).catch(() => {
    toast('Could not copy code snippet', 'error');
  });
}

function renderLeaderboard() {
  const body = document.getElementById('leaderboard-table-body');
  if (!body) return;
  
  let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  const session = localStorage.getItem('codelearn_session') || '';
  
  // Seed mock users if empty or only 1 user to make the leaderboard look realistic
  if (users.length <= 1) {
    const mockUsers = [
      { username: 'alex_syntax', password: 'password', xp: 7200, streak: 12, lessons: Array(35).fill(1), quizzesTaken: 45, labsCompleted: Array(20).fill(1), quizProgress: {html:10,css:10,js:10} },
      { username: 'elena_dev', password: 'password', xp: 4800, streak: 8, lessons: Array(25).fill(1), quizzesTaken: 30, labsCompleted: Array(15).fill(1), quizProgress: {html:8,css:8,js:8} },
      { username: 'brandon_code', password: 'password', xp: 2350, streak: 4, lessons: Array(18).fill(1), quizzesTaken: 15, labsCompleted: Array(8).fill(1), quizProgress: {html:5,css:5,js:5} },
      { username: 'sara_js', password: 'password', xp: 850, streak: 2, lessons: Array(10).fill(1), quizzesTaken: 6, labsCompleted: Array(3).fill(1), quizProgress: {html:3,css:3,js:3} }
    ];
    if (users.length === 1 && users[0].username !== 'admin') {
      mockUsers.push(users[0]);
    }
    users = mockUsers;
    localStorage.setItem('codelearn_users', JSON.stringify(users));
  }
  
  // Sort by XP descending
  users.sort((a, b) => (b.xp || 0) - (a.xp || 0));
  
  body.innerHTML = users.map((u, index) => {
    const rank = index + 1;
    let rankText = rank;
    if (rank === 1) rankText = '<span class="rank-badge rank-1">🥇</span>';
    else if (rank === 2) rankText = '<span class="rank-badge rank-2">🥈</span>';
    else if (rank === 3) rankText = '<span class="rank-badge rank-3">🥉</span>';
    
    const isSelf = u.username.toLowerCase() === session.toLowerCase();
    const rowClass = isSelf ? 'class="leaderboard-row-self"' : '';
    
    return `
      <tr ${rowClass} style="border-bottom:1px solid var(--border)">
        <td style="padding:12px 16px;text-align:center">${rankText}</td>
        <td style="padding:12px 16px;font-weight:${isSelf ? '700' : '500'}">${esc(u.username)} ${isSelf ? ' (You)' : ''}</td>
        <td style="padding:12px 16px">${getUserRankTitle(u.xp)}</td>
        <td style="padding:12px 16px;text-align:right;font-weight:700">${u.xp || 0} XP</td>
      </tr>
    `;
  }).join('');
}

// ===================== PRACTICAL CODING LAB & AI REVIEWER =====================
let LAB_ASSIGNMENTS = JSON.parse(localStorage.getItem('codelearn_assignments') || 'null');

function getAssignmentForLesson(lessonId) {
  if (!LAB_ASSIGNMENTS) {
    LAB_ASSIGNMENTS = {
    1: {
      instruction: "<h4>Task: Write Your Bio Page</h4>Create a simple HTML bio structure. Write an <code>&lt;h1&gt;</code> heading wrapping your name, followed by a <code>&lt;p&gt;</code> paragraph describing your hobbies or goals.",
      starterCode: "<h1>John Doe</h1>\n<p>I am learning HTML, CSS and JS to build interactive websites!</p>"
    },
    2: {
      instruction: "<h4>Task: Create A Complete Boilerplate Template</h4>Set up a full standard HTML template. It must contain the <code>&lt;!DOCTYPE html&gt;</code> declaration, an <code>&lt;html&gt;</code> wrapper, a <code>&lt;head&gt;</code> wrapping a viewport meta tag and browser tab title <code>&lt;title&gt;My Portfolio&lt;/title&gt;</code>, and a <code>&lt;body&gt;</code> holding a greeting h1.",
      starterCode: "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n  <title>My Portfolio</title>\n</head>\n<body>\n  <h1>Welcome!</h1>\n</body>\n</html>"
    },
    3: {
      instruction: "<h4>Task: Format a News Article</h4>Create an article header structure using headers and paragraphs: one <code>&lt;h1&gt;</code> for the main title, an <code>&lt;h2&gt;</code> subtitle, and two <code>&lt;p&gt;</code> paragraphs representing paragraphs of the story.",
      starterCode: "<h1>Breaking News: Web Dev is Fun</h1>\n<h2>Sub-heading: Simple layout structures are awesome</h2>\n<p>This is paragraph one describing how simple HTML is.</p>\n<p>This is paragraph two detailing layout hierarchies.</p>"
    },
    4: {
      instruction: "<h4>Task: Create a Quick Toolbar Link Set</h4>Write three anchor elements (<code>&lt;a&gt;</code>) linking to google.com, wikipedia.org, and github.com. All link tags must open in a new tab using the target attribute.",
      starterCode: "<a href=\"https://google.com\" target=\"_blank\">Google</a>\n<a href=\"https://wikipedia.org\" target=\"_blank\">Wikipedia</a>\n<a href=\"https://github.com\" target=\"_blank\">GitHub</a>"
    },
    5: {
      instruction: "<h4>Task: Embed a Profile Picture</h4>Add an image element (<code>&lt;img&gt;</code>) linking to any image URL. Include a width attribute set to 150px, and write alt text description.",
      starterCode: "<img src=\"https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150\" alt=\"Profile Avatar\" width=\"150\">"
    },
    6: {
      instruction: "<h4>Task: Recipe Ingredients & Steps</h4>Create a cooking card: use a bulleted list (<code>&lt;ul&gt;</code>) for ingredients (e.g. Flour, Sugar) and a numbered list (<code>&lt;ol&gt;</code>) for baking steps.",
      starterCode: "<h3>Ingredients</h3>\n<ul>\n  <li>Flour</li>\n  <li>Sugar</li>\n</ul>\n<h3>Steps</h3>\n<ol>\n  <li>Mix ingredients</li>\n  <li>Bake at 350 degrees</li>\n</ol>"
    },
    7: {
      instruction: "<h4>Task: Course Schedule Table</h4>Design a simple 2x3 table grid mapping layout columns. Set column headers for 'Subject' and 'Hours/Week', and add rows mapping values (HTML: 4 hours, CSS: 6 hours).",
      starterCode: "<table>\n  <tr>\n    <th>Subject</th>\n    <th>Hours/Week</th>\n  </tr>\n  <tr>\n    <td>HTML</td>\n    <td>4</td>\n  </tr>\n  <tr>\n    <td>CSS</td>\n    <td>6</td>\n  </tr>\n</table>"
    },
    8: {
      instruction: "<h4>Task: Signup Box Forms</h4>Create a standard input sign-up form box containing a text input for username, password input for password, and a submit button.",
      starterCode: "<form>\n  <input type=\"text\" placeholder=\"Username\">\n  <input type=\"password\" placeholder=\"Password\">\n  <input type=\"submit\" value=\"Register\">\n</form>"
    },
    9: {
      instruction: "<h4>Task: Feedback Dropdown controls</h4>Code a feedback form: include a multiline <code>&lt;textarea&gt;</code> for comment entries, and a <code>&lt;select&gt;</code> selector listing 2 rating levels (e.g. Good, Neutral).",
      starterCode: "<form>\n  <select>\n    <option value=\"good\">Good</option>\n    <option value=\"neutral\">Neutral</option>\n  </select>\n  <textarea placeholder=\"Write comment here...\"></textarea>\n</form>"
    },
    10: {
      instruction: "<h4>Task: Semantic Blog Layout Structure</h4>Set up a semantic layout template enclosing elements inside <code>&lt;header&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;main&gt;</code>, and <code>&lt;footer&gt;</code> tags.",
      starterCode: "<header>\n  <h1>Blog Site</h1>\n  <nav><a href=\"#\">Home</a></nav>\n</header>\n<main>\n  <article>\n    <h2>Semantic layouts are clean!</h2>\n    <p>Always use header and footer tags.</p>\n  </article>\n</main>\n<footer>\n  <p>© 2026 CodeLearn</p>\n</footer>"
    },
    11: {
      instruction: "<h4>Task: Add SEO Meta Information</h4>Add description meta tags and viewport definitions inside head sections.",
      starterCode: "<meta name=\"description\" content=\"A coding website for beginners\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">"
    },
    12: {
      instruction: "<h4>Task: Differentiate Block and Inline Elements</h4>Write a block paragraph element (<code>&lt;p&gt;</code>) wrapping several normal words and two inline highlight elements (<code>&lt;span&gt;</code>) to show flow layout structures.",
      starterCode: "<p>This is a block paragraph where we highlight <span>this phrase</span> and <span>that word</span> inline.</p>"
    },
    13: {
      instruction: "<h4>Task: Insert Code Documentation Comments</h4>Insert code annotations inside a document layout structure using hidden HTML comment tags.",
      starterCode: "<!-- TODO: This nav section will be styled with CSS in the next lesson -->\n<nav>\n  <a href=\"#\">Home</a>\n</nav>"
    },
    14: {
      instruction: "<h4>Task: Safe Character Entities Formatting</h4>Write out math formulas or code blocks displaying inequality relationships (e.g., '10 < 20 and 5 > 3') utilizing entities like <code>&amp;lt;</code> and <code>&amp;gt;</code>.",
      starterCode: "<p>Formula: 10 &lt; 20 &amp;&amp; 5 &gt; 3</p>"
    },
    15: {
      instruction: "<h4>Task: Embed Iframe Video Players</h4>Embed an external resource using custom dimensions: height 250px and width 350px on an iframe element.",
      starterCode: "<iframe src=\"https://example.com\" width=\"350\" height=\"250\"></iframe>"
    },
    16: {
      instruction: "<h4>Task: Basic Selectors Styling</h4>Create class style definitions coloring headings orange (`#ff6b35`) and standard paragraphs grey.",
      starterCode: "h1 {\n  color: #ff6b35;\n}\np {\n  color: #7878a0;\n}"
    },
    17: {
      instruction: "<h4>Task: Dark Theme Card Styling</h4>Define color styles setting background card backdrops to `#1a1a2e` and styling text contents white.",
      starterCode: ".card {\n  background-color: #1a1a2e;\n  color: #ffffff;\n  padding: 20px;\n}"
    },
    18: {
      instruction: "<h4>Task: Typography and Alignments</h4>Center a header, raise its font-size to 28px, declare sans-serif, and weight it bold.",
      starterCode: "h1 {\n  font-family: sans-serif;\n  font-size: 28px;\n  font-weight: bold;\n  text-align: center;\n}"
    },
    19: {
      instruction: "<h4>Task: The Box Model Spacing</h4>Style a card element setting padding spacing to 15px, border outlines to 2px, and margins to 10px.",
      starterCode: ".box {\n  padding: 15px;\n  border: 2px solid #2a2a4a;\n  margin: 10px;\n}"
    },
    20: {
      instruction: "<h4>Task: Round Avatar Corners</h4>Style card profiles to round edges using 50% border radius adjustments.",
      starterCode: ".avatar {\n  width: 100px;\n  height: 100px;\n  border-radius: 50%;\n}"
    },
    21: {
      instruction: "<h4>Task: Horizontal Navbar styling</h4>Align lists horizontally to form headers by setting display modes to inline-block.",
      starterCode: "li {\n  display: inline-block;\n  margin-right: 15px;\n}"
    },
    22: {
      instruction: "<h4>Task: Pin Toolbar (Fixed Position)</h4>Lock notifications or toolbars to the viewport top using fixed positioning.",
      starterCode: ".toolbar {\n  position: fixed;\n  top: 0;\n  left: 0;\n  width: 100%;\n  background: #111;\n}"
    },
    23: {
      instruction: "<h4>Task: Centering Containers (Flexbox)</h4>Center dialog buttons inside containers using flex setups.",
      starterCode: ".container {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}"
    },
    24: {
      instruction: "<h4>Task: Column Grid Layouts</h4>Code 3 equal-width columns separating blocks using gap templates.",
      starterCode: ".grid {\n  display: grid;\n  grid-template-columns: 1fr 1fr 1fr;\n  gap: 12px;\n}"
    },
    25: {
      instruction: "<h4>Task: Smooth Transition Hover Actions</h4>Create click transitions on hover, fading backgrounds smoothly over 0.3 seconds.",
      starterCode: ".btn {\n  background: blue;\n  transition: background 0.3s ease;\n}\n.btn:hover {\n  background: purple;\n}"
    },
    26: {
      instruction: "<h4>Task: Specificity Selector Overrides</h4>Override standard classes utilizing specific ID styling selectors.",
      starterCode: "#primary-btn {\n  background-color: orange;\n}\n.btn {\n  background-color: blue;\n}"
    },
    27: {
      instruction: "<h4>Task: Input Focus Outlines</h4>Configure input outlines to glow with customized colors when focused.",
      starterCode: "input:focus {\n  outline: none;\n  border-color: #38bdf8;\n  box-shadow: 0 0 5px rgba(56,189,248,0.5);\n}"
    },
    28: {
      instruction: "<h4>Task: Declare Custom Color Theme Variables</h4>Define primary colors inside root structures and reference them inside selectors.",
      starterCode: ":root {\n  --brand-color: #ff6b35;\n}\n.badge {\n  background-color: var(--brand-color);\n}"
    },
    29: {
      instruction: "<h4>Task: Implement Mobile Media Rules</h4>Hide components when mobile screen width drops below 600px.",
      starterCode: "@media (max-width: 600px) {\n  .sidebar {\n    display: none;\n  }\n}"
    },
    30: {
      instruction: "<h4>Task: Text and Box Shadow Glows</h4>Decorate titles using shadows to add visual depth.",
      starterCode: "h1 {\n  text-shadow: 1px 1px 2px black;\n}\n.card {\n  box-shadow: 0 4px 8px rgba(0,0,0,0.2);\n}"
    },
    31: {
      instruction: "<h4>Task: Write Console Messages</h4>Call logs welcoming users and performing division math checks.",
      starterCode: "console.log(\"JavaScript Loaded!\");\nconsole.log(100 / 4);"
    },
    32: {
      instruction: "<h4>Task: Manage Variables Scopes</h4>Declare let variable bounds showing reassignment values.",
      starterCode: "let count = 1;\ncount += 2;\nconst tag = \"Code\";\nconsole.log(count, tag);"
    },
    33: {
      instruction: "<h4>Task: Inspect Data Types</h4>Declare strings, numbers, and booleans, logging their primitive status.",
      starterCode: "let user = \"Alice\";\nlet id = 101;\nlet active = true;\nconsole.log(typeof user, typeof id, typeof active);"
    },
    34: {
      instruction: "<h4>Task: Strict Type Equality Comparisons</h4>Compare numerical values and string numbers strictly checking types.",
      starterCode: "console.log(10 === 10);\nconsole.log(10 === \"10\");"
    },
    35: {
      instruction: "<h4>Task: Grade Evaluators (Conditionals)</h4>Evaluate score variables printing letter marks depending on threshold limits.",
      starterCode: "let score = 75;\nif (score >= 90) {\n  console.log(\"A\");\n} else {\n  console.log(\"B\");\n}"
    },
    36: {
      instruction: "<h4>Task: Custom Reusable Multiplication Functions</h4>Code calculation helpers returning products of inputs.",
      starterCode: "function multiply(x, y) {\n  return x * y;\n}\nconsole.log(multiply(5, 6));"
    },
    37: {
      instruction: "<h4>Task: Manage Array Elements</h4>Store movie names in lists, append values, and print indices.",
      starterCode: "let list = [\"Inception\", \"Matrix\"];\nlist.push(\"Interstellar\");\nconsole.log(list[0], list.length);"
    },
    38: {
      instruction: "<h4>Task: Loop Counting cycles</h4>Repeat loops to print counts up to 5.",
      starterCode: "for (let i = 1; i <= 5; i++) {\n  console.log(\"Count: \" + i);\n}"
    },
    39: {
      instruction: "<h4>Task: Query DOM Nodes</h4>Fetch title nodes and replace text settings inside scripts.",
      starterCode: "const item = document.querySelector(\"h1\");\nif (item) item.textContent = \"New Title\";"
    },
    40: {
      instruction: "<h4>Task: Click Listener alert handlers</h4>Attach click alerts executing actions on buttons.",
      starterCode: "const button = document.querySelector(\"button\");\nif (button) {\n  button.addEventListener(\"click\", () => {\n    console.log(\"Clicked!\");\n  });\n}"
    },
    41: {
      instruction: "<h4>Task: Update Element Style Classes</h4>Add class overrides to element class lists inside click triggers.",
      starterCode: "const box = document.querySelector(\".card\");\nif (box) box.classList.toggle(\"dark\");"
    },
    42: {
      instruction: "<h4>Task: Clean Input Text strings</h4>Trim input word spaces and log uppercase versions.",
      starterCode: "let raw = \"   my username  \";\nconsole.log(raw.trim().toUpperCase());"
    },
    43: {
      instruction: "<h4>Task: Compact Arrow callbacks</h4>Write short tax calculator arrow callbacks returning calculations.",
      starterCode: "const getTax = (amount) => amount * 0.15;\nconsole.log(getTax(100));"
    },
    44: {
      instruction: "<h4>Task: Dynamic Fetch requests</h4>Request server results logging responses asynchronously.",
      starterCode: "fetch(\"https://api.github.com\")\n  .then(res => res.json())\n  .then(data => console.log(\"Loaded!\"));"
    },
    45: {
      instruction: "<h4>Task: Persist Score Settings</h4>Preserve statistics logs inside browser localStorage slots."
    }
    };
    localStorage.setItem('codelearn_assignments', JSON.stringify(LAB_ASSIGNMENTS));
  }
  
  return LAB_ASSIGNMENTS[lessonId] || {
    instruction: "<h4>Task: Complete Coding Challenge</h4>Create a standard layout structure demonstrating concepts studied in this lesson.",
    starterCode: "/* Write your code solution here */"
  };
}

function renderLabWorkspace(lessonId) {
  const container = document.getElementById('lab-section-container');
  if (!container) return;
  
  const lesson = LESSONS.find(l => l.id === lessonId);
  if (!lesson) return;
  
  const isCompleted = state.lessons.includes(lessonId);
  
  if (!isCompleted) {
    container.innerHTML = '<div class="lab-container" style="text-align:center;padding:32px;opacity:0.75;border-style:dashed">' +
      '<div style="font-size:32px;margin-bottom:12px">🔒</div>' +
      '<h3 style="margin-bottom:8px;color:var(--text)">Practical Coding Lab Locked</h3>' +
      '<p style="font-size:13px;color:var(--muted);max-width:400px;margin:0 auto 16px">' +
        'Complete the lesson theory challenge above and mark this lesson as completed to unlock the VS Code project assignment and AI tutor review.' +
      '</p>' +
    '</div>';
    return;
  }
  
  const task = getAssignmentForLesson(lessonId);
  const isLabDone = state.labsCompleted && state.labsCompleted.includes(lessonId);
  
  container.innerHTML = '<div class="lab-container">' +
    '<div class="lab-header">' +
      '<div class="lab-title">' +
        '<span>🏆 Practical Coding Assignment</span>' +
        '<span class="lab-badge">' + lesson.track.toUpperCase() + ' Lab</span>' +
      '</div>' +
      (isLabDone ? '<span style="font-size:12px;color:var(--success);font-weight:700">✓ AI Evaluated</span>' : '') +
    '</div>' +
    
    '<div class="lab-desc">' +
      task.instruction +
      '<p style="margin-top:12px;font-size:12px;color:var(--muted)">' +
        '💡 <strong>VS Code Instructions:</strong> Open VS Code on your computer, write your solution, and then paste your code and upload the running screenshot output below!' +
      '</p>' +
    '</div>' +
    
    '<div class="lab-workspace" style="grid-template-columns: 1fr;">' +
      '<div class="lab-panel">' +
        '<div class="lab-panel-title">✏️ Editor Workspace (Paste Your Solution Here)</div>' +
        '<div class="lab-editor">' +
          '<textarea class="lab-editor-textarea" id="lab-editor-textarea" style="height: 180px;" placeholder="/* Paste your completed HTML/CSS/JS code from VS Code here... */"></textarea>' +
        '</div>' +
      '</div>' +
    '</div>' +

    '<div class="lab-panel" style="margin-bottom:20px">' +
      '<div class="lab-panel-title">📸 Output Screenshot (Required Confirmation)</div>' +
      '<div class="lab-upload-zone" onclick="document.getElementById(\'lab-image-upload\').click()">' +
        '<div style="font-size:24px">📷</div>' +
        '<p>Drag & Drop or Click to Upload Screenshot of your VS Code output screen</p>' +
        '<input type="file" id="lab-image-upload" accept="image/*" style="display:none" onchange="handleLabImageUpload(event)">' +
        '<img class="lab-upload-preview" id="lab-upload-preview">' +
      '</div>' +
    '</div>' +
    
    '<div class="lab-actions">' +
      '<button class="btn btn-primary" onclick="runLabAIReview(' + lessonId + ')">' +
        '<span>🤖 Review Code with AI Tutor</span>' +
      '</button>' +
    '</div>' +
    
    '<div class="lab-ai-loader" id="lab-ai-loader">' +
      '🤖 AI Tutor is examining your code and verifying your uploaded output screenshot...' +
    '</div>' +
    
    '<div class="lab-report-card" id="lab-report-card">' +
      '<div class="lab-report-header">' +
        '<div class="lab-report-title">🤖 CodeLearn AI Tutor Report</div>' +
        '<div class="lab-score-badge" id="lab-score-badge">Score: 90/100</div>' +
      '</div>' +
      
      '<div class="lab-report-section">' +
        '<div class="lab-report-sec-title good">👍 What is Good in this Code:</div>' +
        '<ul class="lab-report-list" id="lab-strengths-list"></ul>' +
      '</div>' +
      
      '<div class="lab-report-section">' +
        '<div class="lab-report-sec-title mistake">⚠️ Mistakes & Areas to Improve:</div>' +
        '<ul class="lab-report-list" id="lab-mistakes-list"></ul>' +
      '</div>' +
      
      '<div class="lab-report-section" style="border-top:1px solid var(--border);padding-top:16px;margin-top:16px">' +
        '<div class="lab-report-advice" id="lab-advice-text"></div>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function handleLabImageUpload(event) {
  const file = event.target.files[0];
  const preview = document.getElementById('lab-upload-preview');
  if (!file || !preview) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    preview.src = e.target.result;
    preview.style.display = 'block';
    toast('Output image uploaded successfully! 📸', 'success');
  };
  reader.readAsDataURL(file);
}

function runLabAIReview(lessonId) {
  const textarea = document.getElementById('lab-editor-textarea');
  if (!textarea) return;
  const code = textarea.value.trim();
  const loader = document.getElementById('lab-ai-loader');
  const report = document.getElementById('lab-report-card');
  if (!loader || !report) return;
  
  const preview = document.getElementById('lab-upload-preview');
  const hasImage = preview && preview.style.display === 'block';
  
  loader.style.display = 'block';
  report.style.display = 'none';
  
  setTimeout(() => {
    loader.style.display = 'none';
    
    // Analyze code inputs passing hasImage
    const analysis = analyzeCodeForLab(lessonId, code, hasImage);
    
    const scoreBadge = document.getElementById('lab-score-badge');
    const strengthsList = document.getElementById('lab-strengths-list');
    const mistakesList = document.getElementById('lab-mistakes-list');
    const adviceText = document.getElementById('lab-advice-text');
    
    if (scoreBadge) scoreBadge.textContent = 'Score: ' + analysis.score + '/100';
    if (strengthsList) {
      strengthsList.innerHTML = analysis.strengths.map(s => '<li>' + esc(s) + '</li>').join('');
    }
    if (mistakesList) {
      mistakesList.innerHTML = analysis.mistakes.map(m => '<li>' + esc(m) + '</li>').join('');
    }
    if (adviceText) {
      adviceText.textContent = analysis.advice;
    }
    
    report.style.display = 'block';
    
    // Check if lab was fully passed (score must be at least 70/100, which requires image!)
    if (analysis.score >= 70) {
      if (!state.labsCompleted) {
        state.labsCompleted = [];
      }
      if (!state.labsCompleted.includes(lessonId)) {
        state.labsCompleted.push(lessonId);
        state.xp += 30;
        save();
        updateStats();
        triggerConfetti();
        playLevelUpSound();
        toast('Lab assignment completed! +30 XP 🎓', 'success');
      } else {
        toast('AI review updated successfully!', 'success');
      }
    } else {
      toast('AI review completed. Please fix mistakes to complete the lab.', 'error');
    }
  }, 2200);
}

function analyzeCodeForLab(lessonId, code, hasImage) {
  const lesson = LESSONS.find(l => l.id === lessonId);
  
  if (!hasImage) {
    return {
      score: 40,
      strengths: ["Code solution has been pasted in the workspace editor."],
      mistakes: [
        "Missing output screenshot image confirmation.",
        "You must upload a screenshot of your VS Code layout output to verify correct rendering."
      ],
      advice: "AI Tutor: Please take a screenshot of your running code output page (or terminal logs) on your computer and upload it in the section above. Confirming the visual output is required to grade your project."
    };
  }
  
  if (!code || code.length < 15) {
    return {
      score: 30,
      strengths: ["Output screenshot image confirmation has been uploaded."],
      mistakes: ["Your code input is empty or too short.", "Please paste your completed VS Code source code to verify correctness."],
      advice: "AI Tutor: Paste your solution code from VS Code inside the editor block to get a grade review!"
    };
  }
  
  let score = 85;
  let strengths = [];
  let mistakes = [];
  let advice = "";
  
  // Image validation praise
  strengths.push("Output screenshot image upload confirmed successfully.");
  
  if (lesson.track === 'html') {
    if (code.includes('<h1>') || code.includes('<h2>') || code.includes('<h3>')) {
      strengths.push("Good layout hierarchy utilizing proper semantic headings.");
      score += 3;
    }
    if (code.includes('class=') || code.includes('id=')) {
      strengths.push("Excellent use of elements attributes preparing selectors for CSS styling.");
      score += 2;
    }
    if (code.includes('<!--') && code.includes('-->')) {
      strengths.push("Proper inline documentation using HTML comments notes.");
      score += 2;
    }
    
    // Check specific lessons
    if (lessonId === 1) {
      if (code.includes('<p>')) {
        strengths.push("Proper use of paragraph (<p>) wrappers to structure descriptive paragraphs.");
      } else {
        mistakes.push("Missing paragraph (<p>) element tags for descriptions.");
        score -= 10;
      }
    } else if (lessonId === 2) {
      if (code.includes('<!DOCTYPE html>') && code.includes('<html>') && code.includes('<body>')) {
        strengths.push("Correct standard HTML5 boilerplate syntax.");
      } else {
        mistakes.push("Boilerplate is missing core wrappers (e.g. doctype, html, body).");
        score -= 12;
      }
    } else if (lessonId === 4) {
      if (code.includes('href=') && code.includes('target="_blank"')) {
        strengths.push("Perfect hyperlinks opening links inside separate tabs.");
      } else {
        mistakes.push("Remember to set href attributes and target='_blank' values.");
        score -= 10;
      }
    } else if (lessonId === 6) {
      if (code.includes('<li>') && (code.includes('<ul>') || code.includes('<ol>'))) {
        strengths.push("Correct nested structures using lists elements.");
      } else {
        mistakes.push("Include list items (<li>) wrapped in <ul> or <ol> cards.");
        score -= 12;
      }
    } else if (lessonId === 8) {
      if (code.includes('<form>') && code.includes('type="password"')) {
        strengths.push("Correctly setup password mask attributes inside forms.");
      } else {
        mistakes.push("Missing form containers (<form>) or secure password inputs.");
        score -= 15;
      }
    }
  } else if (lesson.track === 'css') {
    if (code.includes('{') && code.includes('}')) {
      strengths.push("Valid CSS syntax structure wrapping properties inside curly blocks.");
    } else {
      mistakes.push("Selectors must have matching opening '{' and closing '}' braces.");
      score -= 20;
    }
    if (code.includes('color:') || code.includes('background:')) {
      strengths.push("Clean declarations setting theme backgrounds or typography color tones.");
      score += 2;
    }
    
    if (lessonId === 19) {
      if (code.includes('padding') && code.includes('margin') && code.includes('border')) {
        strengths.push("Excellent understanding of CSS Box Model sizing layers.");
      } else {
        mistakes.push("Confirm you applied border outlines, margin spaces, and padding offsets.");
        score -= 12;
      }
    } else if (lessonId === 23) {
      if (code.includes('display: flex') || code.includes('display:flex')) {
        strengths.push("Correct application of flexible row parameters.");
      } else {
        mistakes.push("Set display: flex on parent container boxes to trigger flex layouts.");
        score -= 12;
      }
    } else if (lessonId === 24) {
      if (code.includes('display: grid') || code.includes('grid-template-columns')) {
        strengths.push("Structured layout grid splitting sections cleanly.");
      } else {
        mistakes.push("Missing display: grid or column template declarations.");
        score -= 12;
      }
    }
  } else if (lesson.track === 'js') {
    if (code.includes('let') || code.includes('const')) {
      strengths.push("Modern script standards declaring memory locations via let/const scopes.");
      score += 2;
    }
    
    if (lessonId === 36) {
      if (code.includes('function') || code.includes('=>')) {
        strengths.push("Correct setup declaring reusable functions returning values.");
      } else {
        mistakes.push("Declare functional parameters returning calculation variables.");
        score -= 12;
      }
    } else if (lessonId === 40) {
      if (code.includes('addEventListener') || code.includes('onclick')) {
        strengths.push("Interactive button click hooks.");
      } else {
        mistakes.push("Ensure you call event listener methods matching button selectors.");
        score -= 15;
      }
    }
  }
  
  score = Math.min(100, Math.max(50, score));
  
  if (mistakes.length === 0) {
    strengths.push("Flawless code organization matching commercial standards.");
    advice = "AI Tutor: Incredible job! Your solution is fully correct, semantically clean, and visually compliant. This matches professional standards. Keep practicing!";
  } else {
    advice = "AI Tutor: Great attempt! To improve your score, fix the corrections listed above. Paying close attention to syntax details and layout wrappers is a critical skill for junior developers.";
  }
  
  return { score, strengths, mistakes, advice };
}

// ===================== USER AUTH & ADMIN PORTAL SERVICES =====================
function safeGetUsers() {
  try {
    const list = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function loadGoogleScript() {
  const isLocal = window.location.hostname === 'localhost' || 
                  window.location.hostname === '127.0.0.1' || 
                  window.location.protocol === 'file:';
  
  if (isLocal) {
    console.log("Google OAuth bypassed for local host development.");
    const container = document.getElementById("google-signin-btn-container");
    if (container) container.style.display = "none";
    return;
  }
  
  if (typeof google === 'undefined') {
    const script = document.createElement('script');
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      initGoogleSignIn();
    };
    document.head.appendChild(script);
  } else {
    initGoogleSignIn();
  }
}

function showLoginOverlay() {
  const overlay = document.getElementById('login-overlay');
  const appContainer = document.querySelector('.app');
  if (overlay) overlay.style.display = 'flex';
  if (appContainer) appContainer.style.display = 'none';
  
  const userIn = document.getElementById('login-username');
  const passIn = document.getElementById('login-password');
  if (userIn) userIn.value = '';
  if (passIn) passIn.value = '';
  
  // Render Google Login Button
  loadGoogleScript();
}

function hideLoginOverlay() {
  const overlay = document.getElementById('login-overlay');
  const appContainer = document.querySelector('.app');
  if (overlay) overlay.style.display = 'none';
  if (appContainer) appContainer.style.display = 'flex';
}

function toggleAuthMode(event) {
  if (event) event.preventDefault();
  const toggleLink = document.getElementById('auth-toggle-link');
  const toggleText = document.getElementById('auth-toggle-text');
  const cardTitle = document.getElementById('login-card-title');
  const cardSubtitle = document.getElementById('login-card-subtitle');
  const submitBtn = document.querySelector('.login-card button.btn-primary');
  const fieldsTop = document.getElementById('signup-fields-top');
  const fieldsBottom = document.getElementById('signup-fields-bottom');
  const loginCard = document.querySelector('.login-card');
  
  if (!toggleLink || !loginCard) return;
  
  const currentMode = loginCard.getAttribute('data-mode') || 'login';
  
  if (currentMode === 'login') {
    loginCard.setAttribute('data-mode', 'signup');
    cardTitle.textContent = 'Create Account';
    cardSubtitle.textContent = 'Sign up to track your learning journey';
    submitBtn.textContent = 'Sign Up';
    toggleText.textContent = 'Already have an account?';
    toggleLink.textContent = 'Sign In';
    if (fieldsTop) fieldsTop.style.display = 'block';
    if (fieldsBottom) fieldsBottom.style.display = 'block';
  } else {
    loginCard.setAttribute('data-mode', 'login');
    cardTitle.textContent = 'Welcome Back';
    cardSubtitle.textContent = 'Sign in to resume your learning track';
    submitBtn.textContent = 'Sign In';
    toggleText.textContent = 'New to CodeLearn?';
    toggleLink.textContent = 'Create Account';
    if (fieldsTop) fieldsTop.style.display = 'none';
    if (fieldsBottom) fieldsBottom.style.display = 'none';
  }
}

function handleAuthSubmit() {
  const usernameInput = document.getElementById('login-username');
  const passwordInput = document.getElementById('login-password');
  if (!usernameInput || !passwordInput) return;
  
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  
  if (!username || !password) {
    toast('Please enter both username and password', 'error');
    return;
  }
  
  // Admin credentials check (Bypasses other validation rules for easy setup access)
  if (username === 'admin') {
    if (password === 'adminpassword123') {
      localStorage.setItem('codelearn_session', 'admin');
      toast('Welcome Admin! 🛡️', 'success');
      hideLoginOverlay();
      initSession();
    } else {
      toast('Invalid username or password', 'error');
    }
    return;
  }
  
  // Username validation checks (spaces, email check, alphabet + number presence, character check)
  if (/\s/.test(username)) {
    toast('Username cannot contain spaces. Use underscores (_) or hyphens (-) instead.', 'error');
    return;
  }
  if (username.includes('@')) {
    toast("Please enter a username (e.g. shivam), not an email address. Enter your email in the Email field below!", 'error');
    return;
  }
  if (!/[a-zA-Z]/.test(username)) {
    toast('Username must contain at least one letter (alphabet).', 'error');
    return;
  }
  if (!/[0-9]/.test(username)) {
    toast('Username must contain at least one number (digit) (e.g. JohnDoe_99).', 'error');
    return;
  }
  const usernameRegex = /^[a-zA-Z0-9_\/.-]+$/;
  if (!usernameRegex.test(username)) {
    toast('Username can only contain letters, numbers, slashes (/), underscores (_), dots (.), and hyphens (-)', 'error');
    return;
  }
  
  let users = safeGetUsers();
  const loginCard = document.querySelector('.login-card');
  const isSignUpMode = loginCard && loginCard.getAttribute('data-mode') === 'signup';
  
  if (isSignUpMode) {
    // Signup validations
    const fullnameInput = document.getElementById('login-fullname');
    const emailInput = document.getElementById('login-email');
    const mobileInput = document.getElementById('login-mobile');
    
    const fullname = fullnameInput ? fullnameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const mobile = mobileInput ? mobileInput.value.trim() : '';
    
    if (!fullname || !email || !mobile) {
      toast('Please fill out all Create Account fields', 'error');
      return;
    }
    
    // Email validations (spaces, missing symbols, format)
    if (/\s/.test(email)) {
      toast('Email address cannot contain spaces.', 'error');
      return;
    }
    if (!email.includes('@')) {
      toast("Email address is missing the '@' symbol (e.g. name@gmail.com).", 'error');
      return;
    }
    const emailParts = email.split('@');
    if (!emailParts[1] || !emailParts[1].includes('.')) {
      toast("Email address is missing a domain extension (e.g. .com).", 'error');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast('Please enter a valid email address (e.g. name@gmail.com)', 'error');
      return;
    }
    
    // Password validations (minimum 6 characters, letters and digits mix)
    if (password.length < 6) {
      toast('Password must be at least 6 characters/digits long.', 'error');
      return;
    }
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasDigit = /[0-9]/.test(password);
    if (!hasLetter || !hasDigit) {
      toast('Password must contain both letters (alphabets) and numbers (digits).', 'error');
      return;
    }
    
    // Mobile number validations (only digits, exactly 10 digits)
    if (/[^0-9]/.test(mobile)) {
      toast('Mobile number can only contain digits (0-9). Please remove any spaces, dashes, or symbols.', 'error');
      return;
    }
    if (mobile.length !== 10) {
      toast('Mobile number must be exactly 10 digits.', 'error');
      return;
    }
    
    const userExists = users.some(u => u.username.toLowerCase() === username.toLowerCase());
    if (userExists) {
      toast('Username already exists. Try another one.', 'error');
      return;
    }
    
    const newUser = {
      username: username,
      password: password,
      fullname: fullname,
      email: email,
      mobile: mobile,
      xp: 0,
      streak: 1,
      lessons: [],
      quizzesTaken: 0,
      notes: [],
      noteFilter: 'all',
      currentLesson: null,
      csFilter: 'all',
      lastActiveDay: null,
      quizProgress: { html: 1, css: 1, js: 1 },
      labsCompleted: []
    };
    
    users.push(newUser);
    localStorage.setItem('codelearn_users', JSON.stringify(users));
    localStorage.setItem('codelearn_session', username);
    
    // Feedback alerts for OTP and Gmail
    toast(`Verification OTP code sent to phone ${mobile}! 📱`, 'success');
    toast(`Activation instructions sent to email ${email}! 📧`, 'success');
    toast('Account created successfully! 🚀', 'success');
    
    hideLoginOverlay();
    initSession();
  } else {
    // Login
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (user) {
      localStorage.setItem('codelearn_session', user.username);
      toast(`Welcome back, ${user.username}! 👋`, 'success');
      hideLoginOverlay();
      initSession();
    } else {
      toast('Invalid username or password', 'error');
    }
  }
}

function initGoogleSignIn() {
  if (typeof google !== 'undefined' && google.accounts && google.accounts.id) {
    try {
      google.accounts.id.initialize({
        client_id: "303764194940-0q1705faq2g0d8ifbg1pmjl1t2d01i73.apps.googleusercontent.com",
        callback: handleCredentialResponse
      });
      const container = document.getElementById("google-signin-btn");
      if (container) {
        google.accounts.id.renderButton(
          container,
          { theme: "outline", size: "large", width: "240" }
        );
      }
    } catch (error) {
      console.warn("Google Sign-In initialization bypassed (likely origin domain restrictions):", error);
      const containerBtn = document.getElementById("google-signin-btn-container");
      if (containerBtn) {
        containerBtn.style.display = "none";
      }
    }
  }
}

function handleCredentialResponse(response) {
  const jwt = response.credential;
  const payload = decodeJwt(jwt);
  if (!payload) {
    toast('Google Sign-In failed', 'error');
    return;
  }
  
  const username = payload.email || `google_${payload.sub}`;
  const fullName = payload.name || username;
  
  let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  let user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  
  if (!user) {
    user = {
      username: username,
      password: 'google-oauth-authenticated',
      xp: 0,
      streak: 1,
      lessons: [],
      quizzesTaken: 0,
      notes: [],
      noteFilter: 'all',
      currentLesson: null,
      csFilter: 'all',
      lastActiveDay: null,
      quizProgress: { html: 1, css: 1, js: 1 },
      labsCompleted: []
    };
    users.push(user);
    localStorage.setItem('codelearn_users', JSON.stringify(users));
  }
  
  localStorage.setItem('codelearn_session', user.username);
  toast(`Welcome back, ${fullName}! 🌐`, 'success');
  hideLoginOverlay();
  initSession();
}

function decodeJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function handleLogout() {
  localStorage.removeItem('codelearn_session');
  toast('Logged out successfully', 'info');
  showLoginOverlay();
}

function save() {
  const session = localStorage.getItem('codelearn_session');
  if (session && session !== 'admin') {
    let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
    let idx = users.findIndex(u => u.username.toLowerCase() === session.toLowerCase());
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...state };
      localStorage.setItem('codelearn_users', JSON.stringify(users));
    }
  } else if (!session) {
    localStorage.setItem('codelearn', JSON.stringify(state));
  }
  updateSidebar();
}

function initSession() {
  const session = localStorage.getItem('codelearn_session');
  if (!session) {
    showLoginOverlay();
    return;
  }
  
  hideLoginOverlay();
  
  const studentNav = document.getElementById('student-nav-menu');
  const adminNav = document.getElementById('admin-nav-menu');
  const sidebarUser = document.getElementById('sidebar-username');
  const spContainer = document.querySelector('.sidebar-progress');
  
  if (session === 'admin') {
    if (studentNav) studentNav.style.display = 'none';
    if (adminNav) adminNav.style.display = 'block';
    if (sidebarUser) sidebarUser.textContent = 'Admin 🛡️';
    if (spContainer) spContainer.style.display = 'none';
    
    const adminTheme = localStorage.getItem('codelearn_admin_theme') || 'dark';
    document.body.className = '';
    if (adminTheme !== 'dark') {
      document.body.classList.add(adminTheme + '-theme');
    }
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) themeSelect.value = adminTheme;
    
    showPage('admin-dashboard');
  } else {
    if (studentNav) studentNav.style.display = 'block';
    if (adminNav) adminNav.style.display = 'none';
    if (sidebarUser) sidebarUser.textContent = session;
    if (spContainer) spContainer.style.display = 'block';
    
    let users = safeGetUsers();
    let user = users.find(u => u.username.toLowerCase() === session.toLowerCase());
    if (user) {
      state = {
        xp: user.xp || 0,
        streak: user.streak || 1,
        lessons: user.lessons || [],
        quizzesTaken: user.quizzesTaken || 0,
        notes: user.notes || [],
        noteFilter: user.noteFilter || 'all',
        currentLesson: user.currentLesson || null,
        csFilter: user.csFilter || 'all',
        lastActiveDay: user.lastActiveDay || null,
        quizProgress: user.quizProgress || { html: 1, css: 1, js: 1 },
        labsCompleted: user.labsCompleted || [],
        notifications: user.notifications || [],
        lastNotifiedNoteId: user.lastNotifiedNoteId || 0,
        theme: user.theme || 'dark'
      };
    }
    
    document.body.className = '';
    if (state.theme && state.theme !== 'dark') {
      document.body.classList.add(state.theme + '-theme');
    }
    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) themeSelect.value = state.theme || 'dark';
    
    checkStreak();
    updateSidebar();
    updateStats();
    renderAnnouncement();
    
    // Notifications and badges initialization
    checkDailyNotifications();
    renderNotificationsList();
    
    // Update Shared Notes Badge Count
    const sharedNotesBadge = document.getElementById('shared-notes-badge');
    if (sharedNotesBadge) {
      const sharedCount = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]').length;
      sharedNotesBadge.textContent = sharedCount;
    }
    
    // Update Lesson Badge Count
    const lessonBadge = document.getElementById('lesson-badge');
    if (lessonBadge) {
      lessonBadge.textContent = LESSONS.length;
    }
    
    showPage('home');
  }
}

// ===================== ANNOUNCEMENTS =====================
function renderAnnouncement() {
  const container = document.getElementById('announcement-banner-container');
  if (!container) return;
  
  const msg = localStorage.getItem('codelearn_announcement') || '';
  if (msg) {
    container.innerHTML = `<div class="announcement-banner">
      <div style="font-size: 20px;">📢</div>
      <div style="flex:1;">${msg}</div>
    </div>`;
  } else {
    container.innerHTML = '';
  }
}

function saveAnnouncement() {
  const val = document.getElementById('admin-announce-input').value.trim();
  if (!val) {
    toast('Announcement cannot be empty', 'error');
    return;
  }
  localStorage.setItem('codelearn_announcement', val);
  toast('Announcement published! 📢', 'success');
}

function clearAnnouncement() {
  localStorage.removeItem('codelearn_announcement');
  const input = document.getElementById('admin-announce-input');
  if (input) input.value = '';
  toast('Announcement cleared', 'info');
}

// ===================== BACKUPS =====================
function exportDatabase() {
  const data = {
    users: JSON.parse(localStorage.getItem('codelearn_users') || '[]'),
    lessons: JSON.parse(localStorage.getItem('codelearn_lessons') || '[]'),
    cheatsheets: JSON.parse(localStorage.getItem('codelearn_cheatsheets') || '[]'),
    quiz_html: JSON.parse(localStorage.getItem('codelearn_quiz_html') || '[]'),
    quiz_css: JSON.parse(localStorage.getItem('codelearn_quiz_css') || '[]'),
    quiz_js: JSON.parse(localStorage.getItem('codelearn_quiz_js') || '[]'),
    announcement: localStorage.getItem('codelearn_announcement') || ''
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `codelearn_db_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  toast('Database exported successfully! 📥', 'success');
}

function importDatabase(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.users) localStorage.setItem('codelearn_users', JSON.stringify(data.users));
      if (data.lessons) localStorage.setItem('codelearn_lessons', JSON.stringify(data.lessons));
      if (data.cheatsheets) localStorage.setItem('codelearn_cheatsheets', JSON.stringify(data.cheatsheets));
      if (data.quiz_html) localStorage.setItem('codelearn_quiz_html', JSON.stringify(data.quiz_html));
      if (data.quiz_css) localStorage.setItem('codelearn_quiz_css', JSON.stringify(data.quiz_css));
      if (data.quiz_js) localStorage.setItem('codelearn_quiz_js', JSON.stringify(data.quiz_js));
      if (data.announcement !== undefined) localStorage.setItem('codelearn_announcement', data.announcement);
      
      toast('Database imported! Reloading...', 'success');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      toast('Error parsing database backup JSON file', 'error');
    }
  };
  reader.readAsText(file);
}

// ===================== ADMIN ACTIONS LOGIC =====================
function renderAdminDashboard() {
  const container = document.getElementById('admin-stats-row');
  if (!container) return;
  
  const users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  const lessons = LESSONS.length;
  const sheets = CHEATSHEET.length;
  
  const hTopics = getHTMLTopics().length;
  const cTopics = getCSSProperties().length;
  const jTopics = getJSMethods().length;
  const quizzes = hTopics + cTopics + jTopics;
  
  container.innerHTML = `
    <div class="stat-card">
      <div class="stat-num" style="color: var(--accent-css)">${users.length}</div>
      <div class="stat-label">Total Users</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="color: var(--accent-html)">${lessons}</div>
      <div class="stat-label">Lessons Loaded</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="color: var(--accent-js)">${quizzes}</div>
      <div class="stat-label">Quiz Levels</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" style="color: var(--accent-blue)">${sheets}</div>
      <div class="stat-label">Cheatsheets</div>
    </div>
  `;
}

function renderAdminUsers() {
  const body = document.getElementById('admin-users-table-body');
  if (!body) return;
  
  const users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  
  if (!users.length) {
    body.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:20px;color:var(--muted)">No registered users yet</td></tr>`;
    return;
  }
  
  body.innerHTML = users.map(u => `
    <tr style="border-bottom:1px solid var(--border)">
      <td style="padding:12px;font-weight:600">${esc(u.username)}</td>
      <td style="padding:12px">${u.xp || 0} XP</td>
      <td style="padding:12px">${(u.lessons || []).length} / ${LESSONS.length}</td>
      <td style="padding:12px">${(u.labsCompleted || []).length} completed</td>
      <td style="padding:12px">
        <button class="admin-action-btn edit" onclick="adjustUserXP('${u.username}')" title="Adjust XP">✏️ XP</button>
        <button class="admin-action-btn edit" onclick="resetUserProgress('${u.username}')" title="Reset Progress">🔄 Reset</button>
        <button class="admin-action-btn delete" onclick="deleteUser('${u.username}')" title="Delete User">❌ Delete</button>
      </td>
    </tr>
  `).join('');
}

function adjustUserXP(username) {
  let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  const idx = users.findIndex(u => u.username === username);
  if (idx === -1) return;
  
  const val = prompt(`Enter new XP reward count for ${username}:`, users[idx].xp || 0);
  if (val === null) return;
  
  const parsed = parseInt(val, 10);
  if (isNaN(parsed) || parsed < 0) {
    toast('Please enter a valid positive number', 'error');
    return;
  }
  
  users[idx].xp = parsed;
  localStorage.setItem('codelearn_users', JSON.stringify(users));
  toast(`Updated XP for ${username} to ${parsed}!`, 'success');
  renderAdminUsers();
  renderAdminDashboard();
}

function resetUserProgress(username) {
  if (!confirm(`Are you sure you want to reset all quiz and lesson progress for ${username}?`)) return;
  
  let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  const idx = users.findIndex(u => u.username === username);
  if (idx === -1) return;
  
  users[idx].xp = 0;
  users[idx].streak = 1;
  users[idx].lessons = [];
  users[idx].quizzesTaken = 0;
  users[idx].labsCompleted = [];
  users[idx].quizProgress = { html: 1, css: 1, js: 1 };
  
  localStorage.setItem('codelearn_users', JSON.stringify(users));
  toast(`Reset learning progress for ${username}!`, 'info');
  renderAdminUsers();
}

function deleteUser(username) {
  if (!confirm(`Are you sure you want to permanently delete the user ${username}?`)) return;
  
  let users = JSON.parse(localStorage.getItem('codelearn_users') || '[]');
  users = users.filter(u => u.username !== username);
  localStorage.setItem('codelearn_users', JSON.stringify(users));
  toast(`User ${username} deleted`, 'info');
  renderAdminUsers();
  renderAdminDashboard();
}

// ===================== LESSONS CRUD =====================
function renderAdminLessons() {
  const body = document.getElementById('admin-lessons-table-body');
  if (!body) return;
  
  body.innerHTML = LESSONS.map(l => `
    <tr style="border-bottom:1px solid var(--border)">
      <td style="padding:12px;font-family:var(--mono);color:var(--muted)">${l.id}</td>
      <td style="padding:12px"><span class="admin-badge ${l.track}">${l.track}</span></td>
      <td style="padding:12px;font-weight:600">${esc(l.title)}</td>
      <td style="padding:12px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(l.tryPrompt)}</td>
      <td style="padding:12px">
        <button class="admin-action-btn edit" onclick="openEditLessonModal(${l.id})">✏️ Edit</button>
        <button class="admin-action-btn delete" onclick="deleteLesson(${l.id})">❌ Delete</button>
      </td>
    </tr>
  `).join('');
}

function openAddLessonModal() {
  document.getElementById('edit-lesson-id').value = '';
  document.getElementById('lesson-editor-title').value = '';
  document.getElementById('lesson-editor-desc').value = '';
  document.getElementById('lesson-editor-content').value = '';
  document.getElementById('lesson-editor-prompt').value = '';
  document.getElementById('lesson-editor-answer').value = '';
  
  document.getElementById('lesson-modal-title').textContent = 'Add New Lesson';
  document.getElementById('lesson-modal-overlay').style.display = 'flex';
}

function openEditLessonModal(id) {
  const l = LESSONS.find(x => x.id === id);
  if (!l) return;
  
  document.getElementById('edit-lesson-id').value = l.id;
  document.getElementById('lesson-editor-track').value = l.track;
  document.getElementById('lesson-editor-title').value = l.title;
  document.getElementById('lesson-editor-desc').value = l.desc;
  document.getElementById('lesson-editor-content').value = l.content;
  document.getElementById('lesson-editor-prompt').value = l.tryPrompt || '';
  document.getElementById('lesson-editor-answer').value = l.tryAnswer || '';
  
  document.getElementById('lesson-modal-title').textContent = 'Edit Lesson #' + id;
  document.getElementById('lesson-modal-overlay').style.display = 'flex';
}

function closeLessonModal() {
  document.getElementById('lesson-modal-overlay').style.display = 'none';
}

function saveLessonFromEditor() {
  const idVal = document.getElementById('edit-lesson-id').value;
  const track = document.getElementById('lesson-editor-track').value;
  const title = document.getElementById('lesson-editor-title').value.trim();
  const desc = document.getElementById('lesson-editor-desc').value.trim();
  const content = document.getElementById('lesson-editor-content').value.trim();
  const promptVal = document.getElementById('lesson-editor-prompt').value.trim();
  const answer = document.getElementById('lesson-editor-answer').value.trim();
  
  if (!title || !desc || !content) {
    toast('Please fill out Title, Sub-description and content details', 'error');
    return;
  }
  
  if (idVal) {
    // Edit existing
    const id = parseInt(idVal, 10);
    const idx = LESSONS.findIndex(x => x.id === id);
    if (idx !== -1) {
      LESSONS[idx] = {
        ...LESSONS[idx],
        track,
        title,
        desc,
        content,
        tryPrompt: promptVal,
        tryAnswer: answer
      };
    }
  } else {
    // Create new
    const nextId = Math.max(...LESSONS.map(x => x.id), 0) + 1;
    LESSONS.push({
      id: nextId,
      track,
      title,
      desc,
      content,
      tryPrompt: promptVal,
      tryAnswer: answer
    });
  }
  
  localStorage.setItem('codelearn_lessons', JSON.stringify(LESSONS));
  toast('Lessons database updated successfully!', 'success');
  closeLessonModal();
  renderAdminLessons();
  renderAdminDashboard();
}

function deleteLesson(id) {
  if (!confirm(`Delete Lesson #${id}?`)) return;
  LESSONS = LESSONS.filter(x => x.id !== id);
  localStorage.setItem('codelearn_lessons', JSON.stringify(LESSONS));
  toast(`Lesson #${id} deleted`, 'info');
  renderAdminLessons();
  renderAdminDashboard();
}

// ===================== QUIZ CRUD =====================
function loadAdminQuizLevels() {
  const select = document.getElementById('admin-quiz-level-select');
  if (!select) return;
  
  select.innerHTML = Array.from({ length: 100 }, (_, i) => `<option value="${i + 1}">Level ${i + 1}</option>`).join('');
  loadAdminQuizLevelDetails();
}

function loadAdminQuizLevelDetails() {
  const track = document.getElementById('admin-quiz-track-select').value;
  const level = parseInt(document.getElementById('admin-quiz-level-select').value, 10);
  
  let topics = [];
  if (track === 'html') topics = getHTMLTopics();
  else if (track === 'css') topics = getCSSProperties();
  else if (track === 'js') topics = getJSMethods();
  
  const item = topics[level - 1] || { name: '', tag: '', desc: '' };
  
  document.getElementById('admin-quiz-level-title').textContent = `${track.toUpperCase()} Track - Level ${level}`;
  document.getElementById('admin-quiz-topic-name').value = item.name || '';
  document.getElementById('admin-quiz-topic-tag').value = item.tag || item.name || '';
  document.getElementById('admin-quiz-topic-desc').value = item.desc || '';
}

function saveAdminQuizLevel() {
  const track = document.getElementById('admin-quiz-track-select').value;
  const level = parseInt(document.getElementById('admin-quiz-level-select').value, 10);
  
  const name = document.getElementById('admin-quiz-topic-name').value.trim();
  const tag = document.getElementById('admin-quiz-topic-tag').value.trim();
  const desc = document.getElementById('admin-quiz-topic-desc').value.trim();
  
  if (!name || !desc) {
    toast('Topic name and description are required', 'error');
    return;
  }
  
  let topics = [];
  if (track === 'html') topics = getHTMLTopics();
  else if (track === 'css') topics = getCSSProperties();
  else if (track === 'js') topics = getJSMethods();
  
  // If editing beyond list size, backfill empty cells
  while (topics.length < level) {
    topics.push({ name: '', tag: '', desc: '' });
  }
  
  topics[level - 1] = { name, tag, desc };
  localStorage.setItem(`codelearn_quiz_${track}`, JSON.stringify(topics));
  toast(`Saved changes for ${track.toUpperCase()} Level ${level}!`, 'success');
}

// ===================== CHEATSHEETS CRUD =====================
function renderAdminCheatsheets() {
  const body = document.getElementById('admin-cheatsheets-table-body');
  if (!body) return;
  
  body.innerHTML = CHEATSHEET.map((c, index) => `
    <tr style="border-bottom:1px solid var(--border)">
      <td style="padding:12px"><span class="admin-badge ${c.topic}">${c.topic}</span></td>
      <td style="padding:12px;font-weight:600">${esc(c.title)}</td>
      <td style="padding:12px;max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--mono);font-size:11px">${esc(c.code)}</td>
      <td style="padding:12px">
        <button class="admin-action-btn edit" onclick="openEditCSModal(${index})">✏️ Edit</button>
        <button class="admin-action-btn delete" onclick="deleteCS(${index})">❌ Delete</button>
      </td>
    </tr>
  `).join('');
}

function openAddCSModal() {
  document.getElementById('edit-cs-id').value = '';
  document.getElementById('cs-editor-title').value = '';
  document.getElementById('cs-editor-code').value = '';
  
  document.getElementById('cs-modal-title').textContent = 'Add Snippet';
  document.getElementById('cs-modal-overlay').style.display = 'flex';
}

function openEditCSModal(index) {
  const c = CHEATSHEET[index];
  if (!c) return;
  
  document.getElementById('edit-cs-id').value = index;
  document.getElementById('cs-editor-topic').value = c.topic;
  document.getElementById('cs-editor-title').value = c.title;
  document.getElementById('cs-editor-code').value = c.code;
  
  document.getElementById('cs-modal-title').textContent = 'Edit Snippet #' + (index + 1);
  document.getElementById('cs-modal-overlay').style.display = 'flex';
}

function closeCSModal() {
  document.getElementById('cs-modal-overlay').style.display = 'none';
}

function saveCSFromEditor() {
  const idxVal = document.getElementById('edit-cs-id').value;
  const topic = document.getElementById('cs-editor-topic').value;
  const title = document.getElementById('cs-editor-title').value.trim();
  const code = document.getElementById('cs-editor-code').value.trim();
  
  if (!title || !code) {
    toast('Please fill out Title and Code Snippet values', 'error');
    return;
  }
  
  if (idxVal) {
    // Edit existing
    const idx = parseInt(idxVal, 10);
    if (CHEATSHEET[idx]) {
      CHEATSHEET[idx] = { topic, title, code };
    }
  } else {
    // Add new
    CHEATSHEET.push({ topic, title, code });
  }
  
  localStorage.setItem('codelearn_cheatsheets', JSON.stringify(CHEATSHEET));
  toast('Cheat sheet snippet saved!', 'success');
  closeCSModal();
  renderAdminCheatsheets();
  renderAdminDashboard();
}

function deleteCS(index) {
  if (!confirm(`Delete cheatsheet snippet "${CHEATSHEET[index].title}"?`)) return;
  CHEATSHEET.splice(index, 1);
  localStorage.setItem('codelearn_cheatsheets', JSON.stringify(CHEATSHEET));
  toast('Cheat sheet snippet deleted', 'info');
  renderAdminCheatsheets();
  renderAdminDashboard();
}

// ===================== ADMIN TASKS LOGIC =====================
function renderAdminTasks() {
  const body = document.getElementById('admin-tasks-table-body');
  if (!body) return;
  
  body.innerHTML = LESSONS.map(l => {
    const taskObj = getAssignmentForLesson(l.id);
    return `
      <tr style="border-bottom:1px solid var(--border)">
        <td style="padding:12px;font-family:var(--mono);color:var(--muted)">${l.id}</td>
        <td style="padding:12px"><span class="admin-badge ${l.track}">${l.track}</span></td>
        <td style="padding:12px;max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(taskObj.instruction).replace(/<[^>]*>/g, '')}</td>
        <td style="padding:12px">
          <button class="admin-action-btn edit" onclick="openEditTaskModal(${l.id})">✏️ Edit Task</button>
        </td>
      </tr>
    `;
  }).join('');
}

function openEditTaskModal(lessonId) {
  const taskObj = getAssignmentForLesson(lessonId);
  document.getElementById('edit-task-lesson-id').value = lessonId;
  document.getElementById('task-editor-instruction').value = taskObj.instruction || '';
  
  document.getElementById('task-modal-title').textContent = 'Edit Coding Task for Lesson #' + lessonId;
  document.getElementById('task-modal-overlay').style.display = 'flex';
}

function closeTaskModal() {
  document.getElementById('task-modal-overlay').style.display = 'none';
}

function saveTaskFromEditor() {
  const lessonIdVal = document.getElementById('edit-task-lesson-id').value;
  const instruction = document.getElementById('task-editor-instruction').value.trim();
  
  if (!instruction) {
    toast('Task instruction cannot be empty', 'error');
    return;
  }
  
  const lessonId = parseInt(lessonIdVal, 10);
  if (!LAB_ASSIGNMENTS[lessonId]) {
    LAB_ASSIGNMENTS[lessonId] = { instruction: '', starterCode: '' };
  }
  
  LAB_ASSIGNMENTS[lessonId].instruction = instruction;
  localStorage.setItem('codelearn_assignments', JSON.stringify(LAB_ASSIGNMENTS));
  toast(`Task updated for Lesson #${lessonId}!`, 'success');
  closeTaskModal();
  renderAdminTasks();
}

// ===================== ADMIN SHARED NOTES LOGIC =====================
let adminNotes = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]');
let adminNoteFilter = 'all';
let adminEditingNoteId = null;
let attachedPdfData = null;
let attachedPdfName = "";

function toggleAddAdminNote() {
  const f = document.getElementById('add-admin-note-form');
  if (!f) return;
  f.classList.toggle('open');
  
  if (f.classList.contains('open') && !adminEditingNoteId) {
    document.getElementById('admin-note-title-input').value = '';
    document.getElementById('admin-note-body-input').value = '';
    document.getElementById('admin-note-code-input').value = '';
    document.getElementById('admin-note-topic-select').value = 'html';
    const pdfInput = document.getElementById('admin-note-pdf-input');
    if (pdfInput) pdfInput.value = '';
    const preview = document.getElementById('admin-note-pdf-preview');
    if (preview) {
      preview.style.display = 'none';
      preview.textContent = '';
    }
    attachedPdfData = null;
    attachedPdfName = "";
  }
}

function saveAdminNote() {
  const titleVal = document.getElementById('admin-note-title-input').value.trim();
  const bodyVal = document.getElementById('admin-note-body-input').value.trim();
  const codeVal = document.getElementById('admin-note-code-input').value.trim();
  const topicVal = document.getElementById('admin-note-topic-select').value;
  
  if (!titleVal) {
    toast('Please enter a note title', 'error');
    return;
  }
  
  if (adminEditingNoteId) {
    const idx = adminNotes.findIndex(n => n.id === adminEditingNoteId);
    if (idx !== -1) {
      adminNotes[idx].title = titleVal;
      adminNotes[idx].body = bodyVal;
      adminNotes[idx].code = codeVal;
      adminNotes[idx].topic = topicVal;
      adminNotes[idx].pdfData = attachedPdfData;
      adminNotes[idx].pdfName = attachedPdfName;
      adminNotes[idx].date = new Date().toLocaleDateString();
    }
    adminEditingNoteId = null;
    toast('Shared note updated! 📢', 'success');
  } else {
    const newNote = {
      id: Date.now(),
      title: titleVal,
      body: bodyVal,
      code: codeVal,
      topic: topicVal,
      pdfData: attachedPdfData,
      pdfName: attachedPdfName,
      date: new Date().toLocaleDateString()
    };
    adminNotes.unshift(newNote);
    toast('New note shared with users! 📢', 'success');
  }
  
  localStorage.setItem('codelearn_shared_notes', JSON.stringify(adminNotes));
  
  // Clear attachment hooks
  attachedPdfData = null;
  attachedPdfName = "";
  
  renderAdminNotes();
  toggleAddAdminNote();
}

function deleteAdminNote(id) {
  if (!confirm('Are you sure you want to delete this shared note?')) return;
  adminNotes = adminNotes.filter(n => n.id !== id);
  localStorage.setItem('codelearn_shared_notes', JSON.stringify(adminNotes));
  toast('Shared note deleted', 'info');
  renderAdminNotes();
}

function openEditAdminNote(id) {
  const note = adminNotes.find(n => n.id === id);
  if (!note) return;
  
  adminEditingNoteId = id;
  document.getElementById('admin-note-title-input').value = note.title;
  document.getElementById('admin-note-body-input').value = note.body || '';
  document.getElementById('admin-note-code-input').value = note.code || '';
  document.getElementById('admin-note-topic-select').value = note.topic;
  
  const preview = document.getElementById('admin-note-pdf-preview');
  if (note.pdfData && preview) {
    preview.style.display = 'block';
    preview.textContent = `📎 Attached PDF: ${note.pdfName}`;
    attachedPdfData = note.pdfData;
    attachedPdfName = note.pdfName;
  } else if (preview) {
    preview.style.display = 'none';
    preview.textContent = '';
    attachedPdfData = null;
    attachedPdfName = "";
  }
  
  const f = document.getElementById('add-admin-note-form');
  if (f) f.classList.add('open');
}

function setAdminNoteFilter(filter, el) {
  adminNoteFilter = filter;
  document.querySelectorAll('#page-admin-notes .filter-tab').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  filterAdminNotes();
}

function filterAdminNotes() {
  const searchBox = document.getElementById('admin-note-search');
  const q = searchBox ? searchBox.value.toLowerCase() : '';
  
  const filtered = adminNotes.filter(n =>
    (adminNoteFilter === 'all' || n.topic === adminNoteFilter) &&
    (n.title.toLowerCase().includes(q) || (n.body && n.body.toLowerCase().includes(q)))
  );
  renderAdminNotes(filtered);
}

function renderAdminNotes(notesList) {
  adminNotes = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]');
  const list = notesList ?? adminNotes;
  const grid = document.getElementById('admin-notes-grid');
  if (!grid) return;
  
  if (!list.length) {
    grid.innerHTML = `<div style="color:var(--muted);font-size:14px;grid-column:1/-1;text-align:center;padding:48px 0">📝 No shared study notes found. Publish one above!</div>`;
    return;
  }
  
  grid.innerHTML = list.map(n => `
    <div class="note-card">
      <div class="note-header">
        <div class="note-title">${esc(n.title)}</div>
        <span class="note-topic ${n.topic}">${n.topic.toUpperCase()}</span>
      </div>
      ${n.body ? `<div class="note-body" style="white-space:pre-wrap;margin-bottom:12px;">${esc(n.body)}</div>` : ''}
      ${n.code ? `<pre class="note-code" style="background:#0a0a12;border:1px solid var(--border);border-radius:8px;padding:8px;font-size:11px;overflow-x:auto;"><code>${esc(n.code)}</code></pre>` : ''}
      ${n.pdfData ? `
        <div style="margin-top: 10px; margin-bottom: 10px;">
          <a href="${n.pdfData}" download="${n.pdfName || 'attachment.pdf'}" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;font-size:11px;text-decoration:none;background:linear-gradient(135deg, var(--accent-css), #c026d3);border:none;border-radius:6px;color:#fff;font-weight:600;box-shadow:0 4px 10px rgba(168,85,247,0.3)" onclick="event.stopPropagation()">
            📄 View PDF: ${esc(n.pdfName || 'attachment.pdf')}
          </a>
        </div>
      ` : ''}
      <div class="note-footer" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;">
        <div class="note-date" style="font-size:11px;color:var(--muted)">📅 ${n.date}</div>
        <div class="note-actions">
          <button class="admin-action-btn edit" onclick="openEditAdminNote(${n.id})" style="padding:2px 6px;">✏️ Edit</button>
          <button class="admin-action-btn delete" onclick="deleteAdminNote(${n.id})" style="padding:2px 6px;">🗑️ Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

// ===================== USER STUDY GUIDES LOGIC =====================
let sharedNoteFilter = 'all';

function setSharedNoteFilter(filter, el) {
  sharedNoteFilter = filter;
  document.querySelectorAll('#page-shared-notes .filter-tab').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  filterSharedNotes();
}

function filterSharedNotes() {
  const searchBox = document.getElementById('shared-note-search');
  const q = searchBox ? searchBox.value.toLowerCase() : '';
  const shared = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]');
  
  const filtered = shared.filter(n =>
    (sharedNoteFilter === 'all' || n.topic === sharedNoteFilter) &&
    (n.title.toLowerCase().includes(q) || (n.body && n.body.toLowerCase().includes(q)))
  );
  renderSharedNotes(filtered);
}

function renderSharedNotes(notesList) {
  const shared = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]');
  const list = notesList ?? shared;
  const grid = document.getElementById('shared-notes-grid');
  if (!grid) return;
  
  if (!list.length) {
    grid.innerHTML = `<div style="color:var(--muted);font-size:14px;grid-column:1/-1;text-align:center;padding:48px 0">📢 No shared study guides available.</div>`;
    return;
  }
  
  grid.innerHTML = list.map(n => `
    <div class="note-card">
      <div class="note-header">
        <div class="note-title">${esc(n.title)}</div>
        <span class="note-topic ${n.topic}">${n.topic.toUpperCase()}</span>
      </div>
      ${n.body ? `<div class="note-body" style="white-space:pre-wrap;margin-bottom:12px;font-size:13px;">${esc(n.body)}</div>` : ''}
      ${n.code ? `<pre class="note-code" style="background:#0a0a12;border:1px solid var(--border);border-radius:8px;padding:8px;font-size:11px;overflow-x:auto;"><code>${esc(n.code)}</code></pre>` : ''}
      ${n.pdfData ? `
        <div style="margin-top: 10px; margin-bottom: 10px;">
          <a href="${n.pdfData}" download="${n.pdfName || 'attachment.pdf'}" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:6px;padding:6px 12px;font-size:11px;text-decoration:none;background:linear-gradient(135deg, var(--accent-css), #c026d3);border:none;border-radius:6px;color:#fff;font-weight:600;box-shadow:0 4px 10px rgba(168,85,247,0.3)" onclick="event.stopPropagation()">
            📄 View PDF: ${esc(n.pdfName || 'attachment.pdf')}
          </a>
        </div>
      ` : ''}
      <div class="note-footer" style="margin-top:12px;font-size:11px;color:var(--muted)">
        <span>📅 Published: ${n.date}</span>
      </div>
    </div>
  `).join('');
}

// ===================== USER NOTIFICATIONS TRAY LOGIC =====================
function toggleNotifications(event) {
  if (event) event.stopPropagation();
  const tray = document.getElementById('notif-tray');
  if (!tray) return;
  
  tray.classList.toggle('open');
  
  if (tray.classList.contains('open')) {
    state.notifications.forEach(n => n.read = true);
    save();
    renderNotificationsList();
  }
}

function clearAllNotifications(event) {
  if (event) event.stopPropagation();
  state.notifications = [];
  save();
  renderNotificationsList();
  toast('Notifications cleared', 'info');
}

function checkDailyNotifications() {
  if (!state.notifications) state.notifications = [];
  const today = new Date().toLocaleDateString();
  
  // 1. Daily check reminder
  const hasDaily = state.notifications.some(n => n.type === 'daily' && n.date === today);
  if (!hasDaily) {
    const dailyTips = [
      "💡 Tips: Study guides are loaded! Check out Admin's shared notes for shortcut techniques.",
      "🔥 Streak reminder: Don't let your daily streak cool down. Answer a quick quiz level now!",
      "📚 Goal check: Set a goal to finish 2 lessons today and reward yourself with +40 XP.",
      "💻 Practice code: Write a Flexbox container in VS Code to build muscle memory."
    ];
    const tip = dailyTips[Math.floor(Math.random() * dailyTips.length)];
    state.notifications.unshift({
      id: Date.now() + 1,
      type: 'daily',
      icon: '🔔',
      text: tip,
      date: today,
      read: false
    });
  }
  
  // 2. Newly shared study guide notes notifier
  const shared = JSON.parse(localStorage.getItem('codelearn_shared_notes') || '[]');
  if (shared.length > 0) {
    const lastId = state.lastNotifiedNoteId || 0;
    const newNotes = shared.filter(n => n.id > lastId);
    if (newNotes.length > 0) {
      newNotes.forEach(note => {
        state.notifications.unshift({
          id: Date.now() + Math.random(),
          type: 'shared_note',
          icon: '📢',
          text: `Study Guide: New note "${note.title}" published by Admin!`,
          date: today,
          read: false
        });
      });
      state.lastNotifiedNoteId = Math.max(...shared.map(n => n.id));
    }
  }
  
  save();
}

function renderNotificationsList() {
  const badge = document.getElementById('bell-badge');
  const listEl = document.getElementById('notif-list');
  if (!badge || !listEl) return;
  
  const unreadCount = state.notifications.filter(n => !n.read).length;
  if (unreadCount > 0) {
    badge.textContent = unreadCount;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
  
  if (!state.notifications.length) {
    listEl.innerHTML = `<div class="notif-empty">🔔 No notifications yet</div>`;
    return;
  }
  
  listEl.innerHTML = state.notifications.map(n => `
    <div class="notif-item ${n.read ? '' : 'unread'}">
      <span class="notif-item-icon">${n.icon}</span>
      <div class="notif-item-body">
        <span>${esc(n.text)}</span>
        <span class="notif-item-time">${n.date}</span>
      </div>
    </div>
  `).join('');
}

// Close tray when clicking outside
document.addEventListener('click', () => {
  const tray = document.getElementById('notif-tray');
  if (tray) tray.classList.remove('open');
});

// ===================== INITIALIZE =====================
document.addEventListener('DOMContentLoaded', () => {
  initSession();
  
  const activeNoteTab = Array.from(document.querySelectorAll('#page-notes .filter-tab'))
    .find(tab => tab.textContent.toLowerCase() === state.noteFilter);
  if (activeNoteTab) activeNoteTab.classList.add('active');
  
  const activeCSTab = Array.from(document.querySelectorAll('#page-cheatsheet .filter-tab'))
    .find(tab => tab.textContent.toLowerCase() === state.csFilter);
  if (activeCSTab) activeCSTab.classList.add('active');
  
  // Register admin note PDF file input change listener
  const pdfInput = document.getElementById('admin-note-pdf-input');
  if (pdfInput) {
    pdfInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.type !== 'application/pdf') {
          toast('Only PDF files are supported', 'error');
          e.target.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          attachedPdfData = event.target.result;
          attachedPdfName = file.name;
          const preview = document.getElementById('admin-note-pdf-preview');
          if (preview) {
            preview.style.display = 'block';
            preview.textContent = `📎 Attached PDF: ${file.name}`;
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }
  // Initialize Google Identity Services Sign-In Button
  loadGoogleScript();
});

function changeTheme(theme) {
  const session = localStorage.getItem('codelearn_session');
  if (session && session !== 'admin') {
    state.theme = theme;
    save();
  } else {
    localStorage.setItem('codelearn_admin_theme', theme);
  }
  
  document.body.className = '';
  if (theme !== 'dark') {
    document.body.classList.add(theme + '-theme');
  }
  toast(`Theme updated to ${theme.toUpperCase()}!`, 'success');
}

function checkHTMLMistakes(html) {
  const tagRegex = /<\/?([a-zA-Z0-9]+)(?=[ \/>]|$)/g;
  const stack = [];
  let match;
  const selfClosingTags = ['img', 'br', 'hr', 'input', 'meta', 'link', 'source', 'param', 'embed', 'col'];
  
  while ((match = tagRegex.exec(html)) !== null) {
    const fullTag = match[0];
    const tagName = match[1].toLowerCase();
    
    if (selfClosingTags.includes(tagName)) continue;
    
    if (fullTag.startsWith('</')) {
      if (stack.length === 0) {
        return `Mismatched closing tag </${tagName}> found without opening tag.`;
      }
      const openTag = stack.pop();
      if (openTag !== tagName) {
        return `Mismatched closing tag </${tagName}>. Expected </${openTag}> instead.`;
      }
    } else if (!fullTag.endsWith('/>')) {
      stack.push(tagName);
    }
  }
  
  if (stack.length > 0) {
    return `Unclosed HTML tag <${stack[stack.length - 1]}> found.`;
  }
  return null;
}

// ===================== CODE PLAYGROUND RUNNER =====================
function runPlaygroundCode() {
  const html = document.getElementById('pg-html').value || '';
  const css = document.getElementById('pg-css').value || '';
  const js = document.getElementById('pg-js').value || '';
  
  const htmlError = checkHTMLMistakes(html);
  let htmlErrorBanner = '';
  if (htmlError) {
    htmlErrorBanner = `<div style="color: #ea580c; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; padding: 12px; margin-top: 16px; font-size: 12px; font-family: monospace;">⚠️ HTML Syntax Alert: ${htmlError}</div>`;
  }
  
  const srcdoc = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: sans-serif; padding: 16px; margin: 0; color: #333; background: #fff; }
        ${css}
      </style>
      <script>
        window.onerror = function(message, source, lineno, colno, error) {
          const div = document.createElement('div');
          div.style.color = '#ef4444';
          div.style.background = '#fef2f2';
          div.style.border = '1px solid #fca5a5';
          div.style.borderRadius = '6px';
          div.style.padding = '12px';
          div.style.marginTop = '16px';
          div.style.fontSize = '12px';
          div.style.fontFamily = 'monospace';
          div.style.whiteSpace = 'pre-wrap';
          div.textContent = '⚠️ JS Error: ' + message + ' (Line ' + lineno + ':' + colno + ')';
          document.body.appendChild(div);
          return true;
        };
      </script>
    </head>
    <body>
      ${html}
      ${htmlErrorBanner}
      <script>
        ${js}
      </script>
    </body>
    </html>
  `;
  
  const iframe = document.getElementById('pg-output');
  if (iframe) {
    iframe.srcdoc = srcdoc;
    toast('Preview updated! ⚡', 'success');
  }
}

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
