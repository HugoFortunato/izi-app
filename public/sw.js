self.addEventListener("push", (event) => {
  let data = {
    title: "izi",
    body: "Você tem um horário chegando.",
    url: "/appointments",
  };

  try {
    data = { ...data, ...event.data.json() };
  } catch {
    const text = event.data?.text();
    if (text) data.body = text;
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      data: { url: data.url || "/appointments" },
      icon: "/favicon.png",
      badge: "/favicon.png",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/appointments";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const existing = clients.find((client) => client.url.includes(url));
        if (existing) {
          return existing.focus();
        }
        return self.clients.openWindow(url);
      })
  );
});
