// PAWNOTE Care 웹 푸시: 알림 표시 + 누르면 해당 화면 열기
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: "PAWNOTE Care", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "PAWNOTE Care", { body: d.body || "", data: { url: d.url || "/notifications" }, icon: "/icon.png", badge: "/icon.png" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/", self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
    for (const w of ws) if (w.url === url && "focus" in w) return w.focus();
    return clients.openWindow(url);
  }));
});
