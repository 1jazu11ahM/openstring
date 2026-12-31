'use strict';
// One progress on every device: Supabase sign-in and sync (same account as QuizCraft and Flip). Table: openstring, see supabase/setup.sql.

const SB_URL = 'https://qwhdrdbryslzpjoewvli.supabase.co',
  SB_KEY = 'sb_publishable_ke35DS0n31oBosXc7rV9Kg_3jHg2C72'; // public key, safe to share: the table's rules only let you see your own row
let sb = null,
  user = null,
  syncState = '',
  lastSync = 0,
  inSync = false,
  syncAgain = false,
  syncT;

const progress = () => ({ items: S.items, days: S.days, course: S.course, wiped: S.wiped });
// the same text whatever order the keys come in, so we only upload real changes
const stable = v =>
  v && typeof v === 'object'
    ? '{' +
      Object.keys(v)
        .sort()
        .map(k => k + ':' + stable(v[k]))
        .join() +
      '}'
    : String(v);

function scheduleSync(ms = 1500) {
  if (!user) return;
  clearTimeout(syncT);
  syncT = setTimeout(sync, ms);
}
// Download, join with what's here (merge keeps the newer record of each note), then upload if anything is new.
async function sync() {
  if (!sb || !user) return;
  if (inSync) {
    syncAgain = true;
    return;
  }
  if (!navigator.onLine) return setSync('offline');
  inSync = true;
  setSync('busy');
  try {
    const id = user.id,
      { data: row, error } = await sb.from('openstring').select('data').eq('user_id', id).maybeSingle();
    if (error) throw error;
    const before = stable(progress());
    merge(row?.data);
    try {
      localStorage.setItem('openstring', JSON.stringify(S));
    } catch {}
    if (stable(progress()) !== stable(row?.data || {})) {
      const up = await sb
        .from('openstring')
        .upsert({ user_id: id, data: progress(), updated_at: new Date().toISOString() });
      if (up.error) throw up.error;
    }
    lastSync = Date.now();
    setSync('ok');
    if (stable(progress()) !== before) {
      if (!$('home').hidden) home();
      if (!$('course').hidden) course();
      if (!$('map').hidden) map();
    }
  } catch (e) {
    console.warn('sync failed', e);
    setSync(navigator.onLine ? 'error' : 'offline');
  } finally {
    inSync = false;
    if (syncAgain) {
      syncAgain = false;
      scheduleSync(400);
    }
  }
}
function setSync(s) {
  syncState = s;
  drawSync();
}
function drawSync() {
  const on = !!user;
  $('homeSync').hidden = on || !sb;
  $('syT').textContent = on ? 'One progress everywhere: on' : 'One progress everywhere';
  $('syM').textContent = !sb
    ? 'Sync needs the internet. Check your connection and reopen the app.'
    : !on
      ? 'Sign in with the same account as QuizCraft and Flip. Do it once on each device.'
      : `${user.email || 'Signed in'}. ` +
        ({
          ok: `Synced at ${new Date(lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.`,
          busy: 'Syncing…',
          offline: "You're offline. It will sync when you reconnect.",
          error: "Couldn't sync. Your progress is safe here and it will try again.",
        }[syncState] || '');
  $('syForm').hidden = on || !sb;
  $('syOut').hidden = !on;
}
const authMsg = t => ($('syE').textContent = t);
$('syForm').onsubmit = async e => {
  e.preventDefault();
  const email = $('syMail').value.trim(),
    password = $('syPass').value;
  if (!email || !password) return authMsg('Enter your email and password.');
  authMsg('Signing in…');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  authMsg(error ? error.message : '');
  if (!error) $('syPass').value = '';
};
$('syG').onclick = async () => {
  if (navigator.standalone) authMsg('If Google opens outside the app, use your email and password here instead.');
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname },
  });
  if (error) authMsg(error.message);
};
$('syOut').onclick = async () => {
  await sync();
  await sb.auth.signOut({ scope: 'local' }); // this device only: QuizCraft, Flip and other devices stay signed in
};
$('homeSync').onclick = () => show('opts');

// called when the Supabase library has loaded (last script tag in index.html)
function initSync() {
  if (sb || !window.supabase || window.claude) return;
  sb = supabase.createClient(SB_URL, SB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'openstring-auth' },
  });
  sb.auth.onAuthStateChange((ev, session) => {
    const was = user?.id;
    user = session?.user || null;
    if (user && user.id !== was) setTimeout(sync, 0);
    drawSync();
  });
  drawSync();
}
if (window.claude) $('syBox').hidden = true; // the claude.ai copy can't reach Supabase
drawSync();
setInterval(() => {
  if (!document.hidden) sync();
}, 120000);
document.addEventListener('visibilitychange', () => (document.hidden ? sync() : scheduleSync(300)));
addEventListener('online', () => sync());
