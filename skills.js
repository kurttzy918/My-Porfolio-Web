// Skills page: Firebase comments + replies (POS app), template download counters.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getFirestore, collection, addDoc, orderBy, query, limit, where, doc,
  setDoc, onSnapshot, serverTimestamp, increment
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCPO2-UTGd7zW7oC7Mlc_OVE9gpvjnwu8E",
  authDomain: "database-ebd7e.firebaseapp.com",
  databaseURL: "https://database-ebd7e-default-rtdb.firebaseio.com",
  projectId: "database-ebd7e",
  storageBucket: "database-ebd7e.firebasestorage.app",
  messagingSenderId: "724637840187",
  appId: "1:724637840187:web:160067b752c43e68197d1e",
  measurementId: "G-J0WR8ZK7SL"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const IS_LOCAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].includes(location.hostname);

const esc = s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };
function fmt(v) {
  try {
    const d = v?.toDate ? v.toDate() : new Date(v);
    if (isNaN(d.getTime())) return 'Just now';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return 'Just now'; }
}

function notifyOwner(p) {
  const body = new FormData();
  body.append('_subject', `New reply on "${p.service}" comment`);
  body.append('service', p.service);
  body.append('replying_to', p.parentName);
  body.append('original_comment', p.parentMessage);
  body.append('reply_from', p.name);
  body.append('reply_message', p.message);
  fetch('https://formspree.io/f/mzdqvwqy', { method: 'POST', body, headers: { Accept: 'application/json' } })
    .catch(e => console.warn('Reply notification failed:', e));
}

function renderComment(listEl, service, id, data) {
  const item = document.createElement('div');
  item.className = 'comment-item';
  item.innerHTML = `
    <div class="comment-head"><strong>${esc(data.name || 'Anonymous')}</strong><span>${fmt(data.createdAt)}</span></div>
    <p class="comment-msg">${esc(data.message || '')}</p>
    <button type="button" class="reply-btn"><i class="fas fa-reply"></i> Reply</button>
    <div class="reply-list"></div>
    <form class="reply-form">
      <input class="rf-name" type="text" placeholder="Your name" required maxlength="80" />
      <textarea class="rf-msg" placeholder="Write a reply..." required maxlength="1000"></textarea>
      <div class="reply-actions">
        <button type="button" class="btn btn-ghost rf-cancel" style="padding:.4rem .9rem;font-size:.8rem">Cancel</button>
        <button type="submit" class="btn btn-solid rf-send" style="padding:.4rem .9rem;font-size:.8rem">Send reply</button>
      </div>
    </form>`;
  listEl.appendChild(item);

  const replyBtn = item.querySelector('.reply-btn');
  const replyForm = item.querySelector('.reply-form');
  const replyList = item.querySelector('.reply-list');

  replyBtn.addEventListener('click', () => {
    replyForm.classList.toggle('open');
    if (replyForm.classList.contains('open')) replyForm.querySelector('.rf-name').focus();
  });
  item.querySelector('.rf-cancel').addEventListener('click', () => replyForm.classList.remove('open'));

  onSnapshot(query(collection(db, "service_comments", id, "replies"), orderBy("createdAt", "asc")), rs => {
    replyList.innerHTML = '';
    rs.forEach(r => {
      const rd = r.data() || {};
      const ri = document.createElement('div');
      ri.className = 'comment-item';
      ri.style.borderBottom = 'none';
      ri.innerHTML = `<div class="comment-head"><strong>${esc(rd.name || 'Anonymous')}</strong><span>${fmt(rd.createdAt)}</span></div><p class="comment-msg">${esc(rd.message || '')}</p>`;
      replyList.appendChild(ri);
    });
  }, err => console.warn('Replies error:', id, err));

  replyForm.addEventListener('submit', async e => {
    e.preventDefault();
    const name = replyForm.querySelector('.rf-name').value.trim();
    const message = replyForm.querySelector('.rf-msg').value.trim();
    if (!name || !message) return;
    const sendBtn = replyForm.querySelector('.rf-send');
    sendBtn.disabled = true;
    try {
      await addDoc(collection(db, "service_comments", id, "replies"), { name, message, createdAt: serverTimestamp() });
      notifyOwner({ service, name, message, parentName: data.name || 'Anonymous', parentMessage: data.message || '' });
      replyForm.reset();
      replyForm.classList.remove('open');
    } catch (err) {
      console.error('Reply error:', err);
      alert('Could not post your reply. Please try again.');
    }
    sendBtn.disabled = false;
  });
}

// Comment lists per service
document.querySelectorAll('[data-svc-list]').forEach(listEl => {
  const service = listEl.dataset.svcList;
  const q = query(collection(db, "service_comments"), where("service", "==", service), limit(50));
  onSnapshot(q, snap => {
    if (snap.empty) {
      listEl.innerHTML = '<p class="muted-note" style="padding:.6rem 0">No comments yet. Be the first!</p>';
      return;
    }
    const items = snap.docs
      .map(d => ({ id: d.id, data: d.data() || {} }))
      .sort((a, b) => (b.data.createdAt?.toMillis?.() || 0) - (a.data.createdAt?.toMillis?.() || 0));
    listEl.innerHTML = '';
    items.forEach(({ id, data }) => renderComment(listEl, service, id, data));
  }, err => {
    console.warn('Service comments error:', service, err);
    listEl.innerHTML = '<p class="muted-note">Comments could not be loaded.</p>';
  });
});

// Comment forms
document.querySelectorAll('.svc-form').forEach(form => {
  const service = form.dataset.svc;
  const status = form.querySelector('.sc-status');
  const btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.querySelector('.sc-name').value.trim();
    const message = form.querySelector('.sc-msg').value.trim();
    if (!name || !message) return;
    btn.disabled = true;
    const label = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Posting...';
    try {
      await addDoc(collection(db, "service_comments"), { service, name, message, createdAt: serverTimestamp() });
      status.textContent = 'Comment posted!';
      status.className = 'msg ok';
      form.reset();
    } catch (err) {
      console.error('Service comment error:', err);
      status.textContent = 'Could not post. Please try again later.';
      status.className = 'msg err';
    }
    btn.disabled = false;
    btn.innerHTML = label;
    setTimeout(() => { status.className = 'msg sc-status'; }, 4000);
  });
});

// Download counters (same Firestore documents as before)
const IS_OWNER = (() => { try { return localStorage.getItem('portfolioOwner') === '1'; } catch { return false; } })();
document.querySelectorAll('.dl-count').forEach(el => {
  const fileId = el.dataset.file;
  onSnapshot(doc(db, "downloads", fileId), snap => {
    el.textContent = snap.exists() ? (snap.data().count || 0).toLocaleString() : '0';
  }, e => console.warn('Download counter error:', fileId, e));
  const link = el.closest('.card')?.querySelector('a[download]');
  if (link) link.addEventListener('click', () => {
    if (IS_LOCAL || IS_OWNER) return;
    setDoc(doc(db, "downloads", fileId), { count: increment(1), lastDownload: serverTimestamp() }, { merge: true })
      .catch(e => console.warn('download count failed', e));
  });
});


// Auto-sync from the channel's uploads playlist: latest long videos and latest reels
const YT_API_KEY = 'AIzaSyArzaM06ujZ8ChjNUdYk4VRI81DhkbBaWM';
const YT_UPLOADS = 'UUYWgTqYpbJkC23Tk-I7YhTA';
const attr = s => esc(s).replace(/"/g, '&quot;');

function parseDuration(iso) {
  const m = /P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?/.exec(iso || '');
  if (!m) return 0;
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
}
const isReel = v => v.secs <= 60 || v.hasShortsTag;

function videoCard(v, reel) {
  return `<div class="yt-card${reel ? ' reel' : ''}"><iframe src="https://www.youtube-nocookie.com/embed/${v.id}" title="${attr(v.title)}" loading="lazy" allowfullscreen></iframe><div class="cap">${esc(v.title)}</div></div>`;
}

function feedError(box, what) {
  box.innerHTML = `<p class="feed-msg">Couldn't load ${what} right now. <a href="https://www.youtube.com/@KurtCreates1994" target="_blank" rel="noopener">Watch them on YouTube</a>.</p>`;
}

async function loadYouTube() {
  const vBox = document.getElementById('latestVideos');
  const rBox = document.getElementById('latestReels');
  if (!vBox && !rBox) return;
  try {
    const pl = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${YT_UPLOADS}&maxResults=50&key=${YT_API_KEY}`, { cache: 'no-store' });
    if (!pl.ok) throw new Error('playlistItems ' + pl.status);
    const ids = ((await pl.json()).items || []).map(i => i.contentDetails?.videoId).filter(Boolean);
    if (!ids.length) return;

    const vr = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${ids.join(',')}&key=${YT_API_KEY}`, { cache: 'no-store' });
    if (!vr.ok) throw new Error('videos ' + vr.status);
    const all = ((await vr.json()).items || []).map(v => {
      const title = v.snippet?.title || 'YouTube video';
      return {
        id: v.id,
        title,
        date: new Date(v.snippet?.publishedAt || 0),
        secs: parseDuration(v.contentDetails?.duration),
        hasShortsTag: /#shorts/i.test(title + ' ' + (v.snippet?.description || ''))
      };
    }).sort((a, b) => b.date - a.date);

    const reels = all.filter(isReel).slice(0, 6);
    const videos = all.filter(v => !isReel(v)).slice(0, 6);
    if (vBox) vBox.innerHTML = videos.length ? videos.map(v => videoCard(v, false)).join('') : '<p class="feed-msg">No long videos yet.</p>';
    if (rBox) rBox.innerHTML = reels.length ? reels.map(v => videoCard(v, true)).join('') : '<p class="feed-msg">No reels yet.</p>';
  } catch (err) {
    console.warn('YouTube feed error:', err);
    if (vBox) feedError(vBox, 'videos');
    if (rBox) feedError(rBox, 'reels');
  }
}
loadYouTube();
setInterval(loadYouTube, 5 * 60 * 1000);