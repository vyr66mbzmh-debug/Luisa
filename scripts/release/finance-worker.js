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
function form(error = false) {
  return reply(
    `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Luisa · Owner sign-in</title>
 <style>body{color:#12344d;background:#fcfaf7;margin:0;font:16px/1.5 system-ui}header{padding:15px 5vw;background:#12344d;color:white;border-bottom:2px solid #bf9858;font:24px Georgia}main{margin:12vh auto;width:min(86%,380px)}h1{font:36px Georgia}label,input,button{display:block}input,button{box-sizing:border-box;margin:10px 0;width:100%;padding:12px;border:1px solid #a6b6c2;border-radius:5px;font:inherit}button{border-color:#12344d;background:#12344d;color:white;cursor:pointer}small{color:#85612f}</style>
 <header>Luisa</header><main><small>Private backup</small><h1>Quantitative Finance</h1>
 <form method="post" action="/login"><input type="hidden" name="username" autocomplete="username" value="Owner">
 <label>Owner password<input type="password" required autofocus name="password" autocomplete="current-password"></label>
 ${error ? '<p role="alert">Check the backup password and try again.</p>' : ""}<button>Sign in</button></form></main></html>`,
    error ? 401 : 200,
    { "Content-Type": "text/html; charset=UTF-8" },
  );
}
const cookie = "__Host-luisa-finance";
const session = (value, seconds) =>
  cookie +
  "=" +
  value +
  "; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=" +
  seconds;
async function mac(key, body) {
  return hex(await crypto.subtle.sign("HMAC", key, bytes(body)));
}
async function valid(key, body, signature) {
  if (!/^[a-f0-9]{64}$/.test(signature)) return false;
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(signature.match(/../g), (x) => parseInt(x, 16)),
    bytes(body),
  );
}
const types = {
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
  const key = await crypto.subtle.importKey(
    "raw",
    await hash("session:" + secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const now = Math.floor(Date.now() / 1000);
  if (req.method === "POST") {
    if (req.headers.get("Origin") !== u.origin) return reply(null, 403);
    if (path === "/logout")
      return reply(null, 303, { Location: "/", "Set-Cookie": session("", 0) });
    if (
      path !== "/login" ||
      req.headers.get("Content-Type") !== "application/x-www-form-urlencoded" ||
      Number(req.headers.get("Content-Length") || "0") > 1024
    )
      return reply(null, 400);
    const given = (await req.formData()).get("password");
    if (
      typeof given !== "string" ||
      !(await valid(key, "login:" + given, await mac(key, "login:" + secret)))
    )
      return form(true);
    const exp = String(now + 43200),
      sig = await mac(key, "owner:" + u.host + ":" + exp);
    return reply(null, 303, {
      Location: home,
      "Set-Cookie": session(exp + "." + sig, 43200),
    });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return reply(null, 405);
  const m = (req.headers.get("Cookie") || "").match(
    /(?:^|; *)__Host-luisa-finance=(\d{10})\.([a-f0-9]{64})(?:;|$)/,
  );
  const ok =
    m &&
    +m[1] > now &&
    (await valid(key, "owner:" + u.host + ":" + m[1], m[2]));
  if (!ok) return path === "/" ? form() : reply(null, 401);
  if (path === "/") return reply(null, 302, { Location: home });
  if (path === "/quantitative-finance.html")
    return reply(null, 302, {
      Location: "https://fmq-6d9.pages.dev/quantitative-finance",
    });
  if (!/^\/[a-z0-9_.\/-]+$/i.test(path)) return reply(null, 404);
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
