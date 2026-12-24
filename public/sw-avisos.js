// Avisos no celular (Janela 1). Este arquivo entra no service worker do app pelo
// importScripts do vite-plugin-pwa: o cache de sempre continua igual.
// O aviso traz só título, corpo e o caminho da tela; nunca a nota de um bilhete.

self.addEventListener("push", (evento) => {
  let dados = {};
  try { dados = evento.data ? evento.data.json() : {}; } catch (e) { dados = {}; }
  const titulo = dados.titulo || "Cerne";
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: dados.corpo || "",
    tag: dados.tag || undefined,
    icon: "icons/icone-192.png",
    badge: "icons/icone-192.png",
    data: { url: dados.url || "/" },
  }));
});

// O toque no aviso abre a tela certa: a missão, o bilhete no Mural, o ritual ou Dinheiro.
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const caminho = (evento.notification.data && evento.notification.data.url) || "/";
  const destino = self.registration.scope + "#" + caminho;
  evento.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of abertas) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus();
        if ("navigate" in c) return c.navigate(destino);
        c.postMessage({ tipo: "abrir", caminho });
        return;
      }
    }
    return self.clients.openWindow(destino);
  })());
});
