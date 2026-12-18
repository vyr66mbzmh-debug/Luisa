// Only these two course directories are online. Never forward credentials,
// query strings or redirects to another host, or serve the SPA on a miss.
const origin = 'https://luisa-finance-ec7431.pages.dev';
const course = '/resources/teaching/v003/quant-finance/';
const types = {html:'text/html', css:'text/css', js:'text/javascript', json:'application/json', pdf:'application/pdf'};
function refuse(status) {
  return new Response(null, {status, headers:{'Cache-Control':'no-store'}});
}

export async function onRequest({request, env}) {
  if (!['HEAD','GET'].includes(request.method)) return refuse(405);
  const url = new URL(request.url);
  let path = url.pathname;
  if (path === course) path += 'index.html';
  if (!/^\/resources\/teaching\/v003\/quant-finance(?:-intro)?\/(?:[\w-]+\/)*[\w-]+\.(html|js|css|json|pdf)$/.test(path))
    return refuse(404);
  const index = path === course + 'index.html';
  try {
    const response = await fetch(origin + path, {method:request.method, redirect:'manual'});
    if (!response.ok) return refuse(response.status === 404 ? 404 : 502);
    const type = response.headers.get('content-type')?.split(';')[0];
    if (type !== types[path.split('.').pop()]) return refuse(502);
    const headers = new Headers({'Content-Type':type,'Cache-Control':'private, no-store',
      'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'same-origin'});
    const policy = response.headers.get('content-security-policy');
    if (policy) headers.set('Content-Security-Policy', policy);
    if (!index || request.method === 'HEAD') return new Response(response.body, {headers});

    // The pack is versioned separately. Take navigation and tools from THIS
    // deployment, even when the pack was published before the site.
    const shell = await env.ASSETS.fetch(new URL('/finance-course',url).href);
    if (!shell.ok) return refuse(502);
    const header = (await shell.text()).match(/<header class="top library-header"[\s\S]*?<\/header>/)?.[0];
    const html = await response.text();
    if (!header || !/<body[^>]*>\s*<header /.test(html)) return refuse(502);
    const navigation = header.replace(/(src|href)="(?!https?:\/\/)(?:\.\/)?/g, '$1="/');
    const head = '<link rel="manifest" href="/manifest.webmanifest">' +
      '<link rel="apple-touch-icon" href="/assets/luisa/icon-192.png">' +
      '<link rel="stylesheet" href="/luisa.css"><link rel="stylesheet" href="/assets/luisa/banner.css">' +
      '<script defer src="/assets/luisa/banner.js"></script><script defer src="/app-navigation.js"></script>' +
      '<script defer src="/assets/luisa/name-wheel.js" data-roster="/assets/luisa/al-wheel.json"></script>';
    const page = html.replace(/<link [^>]*href="\.\.\/[^"]+"[^>]*>|<script [^>]*src="\.\.\/[^"]+"[^>]*><\/script>/g,'')
      .replace('</head>', head + '</head>')
      .replace(/<body[^>]*>\s*<header [\s\S]*?<\/header>/, () => '<body class="finance-library">' + navigation);
    return new Response(page, {headers});
  } catch {
    return refuse(502);
  }
}
