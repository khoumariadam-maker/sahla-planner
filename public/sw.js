// Sahla Planner service worker: makes the app installable, shows an offline page and receives phone notifications.
// It never caches your data: pages always come from the network.
const CACHE = "sp-v2";
const ICON = "/icons/icon-192.png";
const BADGE = "/icons/badge-96.png";
const ASSETS = ["/offline.html", ICON, "/icons/icon-512.png", BADGE];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
  }
});

// ---------------------------------------------------------------- notifications
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : "" }; }
  const actions = Array.isArray(d.actions) ? d.actions.slice(0, 2) : [];
  e.waitUntil(self.registration.showNotification(d.title || "Sahla Planner", {
    body: d.body || "",
    icon: ICON,
    badge: BADGE,
    tag: d.tag || undefined,
    renotify: !!d.tag,
    silent: !!d.silent,
    vibrate: [60, 40, 60],
    timestamp: Date.now(),
    data: { url: d.url || "/", actions },
    actions: actions.map((a) => ({ action: a.action, title: a.title })),
  }));
});

async function tellApp(msg) {
  const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  list.forEach((c) => c.postMessage(msg));
  return list;
}

self.addEventListener("notificationclick", (e) => {
  const n = e.notification;
  const data = n.data || {};
  n.close();

  // a button: run it in the background, confirm briefly, refresh any open window
  if (e.action) {
    const a = (data.actions || []).find((x) => x.action === e.action) || {};
    e.waitUntil((async () => {
      let text = "Could not do that. Open the app and try there.";
      try {
        const r = await fetch("/api/push/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: e.action, sig: a.sig }) });
        const j = await r.json();
        if (j.ok) text = j.message || "Done";
      } catch (_) { /* offline */ }
      await tellApp({ type: "sp-refresh" });
      await self.registration.showNotification(text, { tag: "sp-ack", icon: ICON, badge: BADGE, silent: true, timestamp: Date.now() });
      await new Promise((ok) => setTimeout(ok, 2500));
      (await self.registration.getNotifications({ tag: "sp-ack" })).forEach((x) => x.close());
    })());
    return;
  }

  // the notification itself: open (or bring forward) the app on the right page
  e.waitUntil((async () => {
    const url = data.url || "/";
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const win = list.find((c) => new URL(c.url).origin === self.location.origin);
    if (win) {
      win.postMessage({ type: "sp-open", url });
      return win.focus();
    }
    return self.clients.openWindow(url);
  })());
});

// the browser renewed the subscription: register the new one
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    const old = e.oldSubscription;
    const key = old && old.options && old.options.applicationServerKey;
    if (!key) return;
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await fetch("/api/push/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), label: "Phone" }) });
  })());
});
