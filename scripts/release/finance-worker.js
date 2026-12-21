// Dedicated Pages deployment. All static objects are ciphertext, including the viewer.
// Never expose the underlying asset binding, even on a cache miss.
const enc = new TextEncoder();
const bytes = (s) => enc.encode(s);
const hex = (b) =>
  Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
const hash = (s) => crypto.subtle.digest("SHA-256", bytes(s));
const home = "/resources/teaching/v003/quant-finance/index.html";
const policy = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy":
    "frame-ancestors 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; connect-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'self'",
};
const reply = (body, status, extra = {}) =>
  new Response(body, { status, headers: { ...policy, ...extra } });
const types = {
  webmanifest: "application/manifest+json",
  js: "text/javascript",
  css: "text/css",
  html: "text/html",
  json: "application/json",
  pdf: "application/pdf",
  png: "image/png",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  webp: "image/webp",
};
async function handle(req, env) {
  const u = new URL(req.url),
    path = u.pathname,
    secret = env.FINANCE_SECRET;
  if (!secret || !/^[a-zA-Z0-9_-]{43}$/.test(secret)) return reply(null, 503);
  // The Cloudflare companion is public. The key only decrypts stored assets.
  if (req.method !== "GET" && req.method !== "HEAD") return reply(null, 405);
  if (path === "/login" || path === "/logout")
    return reply(null, 302, { Location: "/" });
  if (path === "/") return reply(null, 302, { Location: home });
  if (path === "/quantitative-finance.html")
    return reply(null, 302, {
      Location: "https://fmq-6d9.pages.dev/quantitative-finance",
    });
  if (!/^\/[a-z0-9_.\/-]+$/i.test(path)) return reply(null, 404);
  // Previously requested objects can survive removal from the uploaded pack.
  // Reject old reading paths before asking the asset binding for ciphertext.
  if (
    /^\/resources\/teaching\/v003\/quant-finance\/(?:lesson-pdf\/t\d+-l\d+-summary|teacher\/t\d+-l\d+-chapter|textbook\/chapter-\d+)\.pdf$/i.test(
      path,
    )
  )
    return reply(null, 404);
  const type = types[path.split(".").pop()];
  if (typeof type !== "string") return reply(null, 404);
  const token = hex(await hash(path));
  const asset = await env.ASSETS.fetch(
    new Request(new URL("/sealed/" + token + ".bin", u.origin)),
  );
  if (!asset.ok) return reply(null, 404);
  const blob = new Uint8Array(await asset.arrayBuffer());
  const aes = await crypto.subtle.importKey(
    "raw",
    await hash("pack:" + secret),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const clear = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: blob.slice(0, 12), additionalData: bytes(path) },
    aes,
    blob.slice(12),
  );
  return reply(req.method === "HEAD" ? null : clear, 200, {
    "Content-Type": type,
    "Content-Length": String(clear.byteLength),
  });
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch {
      return reply(null, 503);
    }
  },
};
