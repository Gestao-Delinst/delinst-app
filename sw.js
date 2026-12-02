/* DELINST App · service worker
   - abre rápido: entrega o que está guardado e busca a versão nova em segundo plano;
   - sem internet: mostra a última versão carregada;
   - atualização automática e silenciosa: a versão nova vale na próxima abertura, sem faixa pedindo para atualizar. */
const CACHE = "delinst-v1";
const NUCLEO = ["./", "index.html", "manifest.webmanifest", "emblema.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(NUCLEO)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  const proprio = url.origin === location.origin;
  const fonte = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!proprio && !fonte) return;            /* banco e IA (etapas 2 e 3) nunca passam pelo cache */
  e.respondWith(caches.open(CACHE).then(async c => {
    const guardado = await c.match(r, { ignoreSearch: proprio });
    const rede = fetch(r).then(resp => { if (resp && (resp.ok || resp.type === "opaque")) c.put(r, resp.clone()); return resp; }).catch(() => null);
    if (guardado) { e.waitUntil(rede); return guardado; }
    const resp = await rede;
    if (resp) return resp;
    if (r.mode === "navigate") return (await c.match("index.html")) || Response.error();
    return Response.error();
  }));
});
