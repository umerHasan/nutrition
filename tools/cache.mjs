import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => f.parentPath.slice(5).replace(/^(.+)$/, "$1/") + f.name);
const hash = createHash("sha256");
for (const file of files)
  hash.update(file).update(readFileSync("dist/" + file));
writeFileSync(
  "dist/sw.js",
  `
const prefix='nourish:'+self.registration.scope+':'
const version=prefix+'${hash.digest("hex")}'
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for (const name of await caches.keys()) if(name.startsWith(prefix)&&name!==version) await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method==='GET' && event.request.url.startsWith(self.registration.scope))
 event.respondWith(caches.open(version).then(async cache=>await cache.match(event.request.mode==='navigate'?'index.html':event.request.url)||fetch(event.request)))
})
`,
);
