'use strict';
// Only used by the copy on claude.ai: saves progress to that page's private storage. Does nothing on GitHub Pages.

(async () => {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const doc = db.doc('data/users/' + (await user.id()) + '/main'),
      snap = await doc.get();
    if (snap.exists) merge(JSON.parse(JSON.stringify(snap.data())));
    if (!snap.metadata?.fromCache) cloud = doc;
    save();
    if (!$('home').hidden) home();
  } catch {}
})();
