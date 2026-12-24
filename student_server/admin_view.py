"""Private account directory rendered by the ADA gateway."""

ADMIN_PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{ role|title }} · Luisa administration</title><style>
:root{color-scheme:light;--ink:#153448;--quiet:#526878;--line:#d5dfe3;--green:#116057;--paper:#fff}
*{box-sizing:border-box}body{margin:0;background:#f2f5f5;color:var(--ink);font:16px/1.5 system-ui,sans-serif}
header{background:#102b43;color:white;border-bottom:3px solid #bd9450}
.bar,main{width:min(1240px,100%);margin:auto;padding:0 clamp(16px,4vw,52px)}
.bar,.tools,nav,.directory-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.bar{min-height:68px;padding-block:12px}.luisa-logo{width:88px;height:44px;object-fit:contain;background:white;border-radius:4px}
.context{border-left:1px solid #69808a;padding-left:14px;color:#e0e8ec}.tools{margin-left:auto}
.tools a,.tools button{color:white;font:inherit;font-size:.88rem}.tools .luisa-signout{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:37px;height:35px;padding:0;cursor:pointer;background:#102b43;color:#f0d6a1;border:1px solid #b69a65;border-radius:6px}
th a{display:inline-flex;gap:4px;align-items:baseline;color:inherit;text-decoration:none}th a:hover{text-decoration:underline}
.mobile-sort{display:none}.copy-line{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:.5rem}
.controls .name-form{border-bottom:1px solid var(--line);padding-bottom:12px}
@media(max-width:800px){.mobile-sort{display:flex;align-items:end;gap:8px;flex-wrap:wrap;padding:0 16px 12px}.mobile-sort label{font-size:.8rem}}
@media(max-width:760px){.luisa-logo{width:60px;height:36px}}
h1,h2,p{margin:0}h1{font:normal clamp(2.2rem,5vw,3.5rem)/1.1 Georgia,serif;letter-spacing:-.035em;margin:36px 0 22px}
nav{gap:6px;margin-bottom:22px}nav a{display:inline-flex;align-items:center;gap:9px;padding:9px 15px;border-radius:7px;color:var(--ink);text-decoration:none;font-weight:650}
nav a[aria-current=page]{background:var(--ink);color:white}.count{font-size:.8rem;border:1px solid currentColor;border-radius:18px;padding:0 7px}
.display-link{margin:0 0 18px}.display-link a{color:var(--green)}
.card,.notice,.password-box{border:1px solid var(--line);border-radius:12px;background:var(--paper);box-shadow:0 3px 14px #15344808}
.utilities{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:12px;margin:16px 0}
.utilities details{padding:13px 18px}.utilities summary{font-weight:650}.utilities form,.controls form{margin-top:14px;display:grid;gap:10px}
summary{cursor:pointer;color:var(--green)}label{display:grid;gap:4px;font-size:.9rem;font-weight:550}
input,textarea,select,button{font:inherit;border:1px solid #9cabb3;border-radius:6px;padding:8px 10px;max-width:100%}
input,textarea,select{background:white;color:var(--ink);min-width:0}button{background:var(--green);border-color:var(--green);color:white;cursor:pointer;width:fit-content;font-weight:600}
:focus-visible{outline:3px solid #c37b20;outline-offset:3px}
.directory-head{padding:20px 22px;justify-content:space-between;gap:4px}h2{font-size:1.25rem}.hint{color:var(--quiet);font-size:.88rem}
table{width:100%;border-spacing:0;table-layout:fixed}th,td{text-align:left;padding:12px 14px;vertical-align:top;overflow-wrap:anywhere}
thead th{background:#eaf0f1;color:#455d68;font-size:.79rem;border-block:1px solid var(--line)}
tbody tr+tr>*{border-top:1px solid #e3e9eb}tbody tr:hover{background:#f8faf9}
.id{font-weight:650;font-variant-numeric:tabular-nums}.badge{display:inline-block;color:#165a46;background:#e4f2ea;padding:2px 9px;border-radius:20px;font-size:.82rem;font-weight:650}
.off{background:#f8e8e2;color:#873e29}.note{display:block;color:var(--quiet);font-size:.82rem;margin-top:4px}
.controls{font-size:.9rem}.controls form{padding-bottom:6px}.controls select,.controls input{width:100%}
.notice,.password-box{padding:14px 20px;margin:14px 0;border-left:4px solid var(--green)}.password-box code{font-size:1.1rem;overflow-wrap:anywhere}
main{padding-bottom:48px}form{margin:0}.empty{color:var(--quiet)}
@media(max-width:800px){.bar{gap:8px}.directory-head{padding:16px}.context{font-size:.9rem}
table,tbody,tr,td{display:block}thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
tbody tr{padding:12px 16px;border-top:1px solid var(--line)}tbody tr+tr>*{border:0}
td{display:grid;grid-template-columns:minmax(100px,35%) 1fr;gap:8px;padding:4px 0}td:before{content:attr(data-title);color:var(--quiet);font-size:.85rem}.controls{width:100%}
}
@media(max-width:520px){.tools{width:100%;margin:4px 0 0}.bar{padding-block:10px}h1{margin-top:22px}}
.home-logo{background:transparent;border:0;padding:0;display:flex}.title-tools{display:flex;align-items:baseline;gap:14px}.password-key,.tools .library-tool{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px}.password-key{align-self:center;color:#89672d;border:1px solid #d1bc95;border-radius:8px}.library-tool svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8}
body{background:#f8f6f1}.card{border-radius:9px}.controls summary{color:#193b56}
nav[aria-label]{display:grid;grid-template-columns:repeat(4,1fr);gap:0;background:white;border:1px solid #d7dddf;border-radius:10px;overflow:hidden}
nav[aria-label] a{justify-content:center;border-radius:0;padding:16px 6px;border-right:1px solid #e4e6e5;border-bottom:3px solid transparent}
nav[aria-label] a[aria-current=page]{border-bottom-color:#d7aa58;background:#102e48}
nav[aria-label] a:hover:not([aria-current]){background:#f1eee6}.count{opacity:.85}
.filters{display:flex;gap:10px;flex-wrap:wrap;margin:0 18px 18px}.filters input{flex:1 1 200px}
.delete{margin-top:14px;border-top:1px solid #efdad5;padding-top:10px}.controls .delete summary{color:#922b27}.delete button{background:#922b27;border-color:#922b27}
[hidden]{display:none!important}
@media(max-width:660px){nav[aria-label]{grid-template-columns:1fr 1fr}.filters>*{width:100%}}
</style>
<link rel="stylesheet" href="{{ url_for('admin_tool_asset', name='banner.css') }}">
<script defer src="{{ url_for('admin_tool_asset', name='banner.js') }}"></script></head><body>
{% macro token() %}<input type=hidden name=_csrf value="{{ csrf }}">{% endmacro %}
{% macro remove_account(group,identifier,login) %}
<details><summary>Reset usage</summary>
<form method="post" action="{{ url_for('reset_usage',role=group) }}">{{ token() }}
<input type="hidden" name="identifier" value="{{ identifier }}">
<p>Clear the sign-in count for {{ login }}. Keep the current session and last-use details. The next login opens Home.</p>
<button>Confirm reset for {{ login }}</button></form></details>
<details class="delete"><summary>Delete account…</summary>
<form method="post" action="{{ url_for('delete_account',role=group) }}">{{ token() }}
<input type="hidden" name="identifier" value="{{ identifier }}">
<p>Permanently remove this account, its saved work and linked class or device records. This cannot be undone.</p>
<label>Type {{ login }} to confirm<input name="confirm" required autocomplete="off" spellcheck="false"></label>
<button>Delete permanently</button></form></details>
{% endmacro %}
<header><div class="bar"><form method="post" action="{{ url_for('admin_home') }}/logout">{{ token() }}<input type="hidden" name="library" value="1"><button class="home-logo" aria-label="Sign out of admin and open Luisa" title="Sign out of admin and open Luisa"><img class="luisa-logo" src="{{ url_for('admin_logo') }}" alt="Luisa golden spiral logo"></button></form><span class="context">Administration</span><div class="tools">
<a class="library-tool" href="https://www.geogebra.org/classic?lang=en" target="_blank" rel="noopener noreferrer" aria-label="Open GeoGebra Classic in a new tab" title="Open GeoGebra Classic in a new tab"><img src="{{ url_for('admin_tool_asset', name='geogebra-gold.png') }}" alt="" width="23" height="23"></a>
<a class="library-tool" aria-label="Open CG100 calculator" title="Open CG100 calculator" href="https://classpad.net/note/#/tools/math" target="_blank" rel="noopener" onclick="window.open(this.href,'_blank','popup,noopener,width='+Math.round(screen.availWidth/4)+',height='+screen.availHeight);return false"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="{{ url_for('admin_tool_asset', name='slide-controls.svg') }}#calculator"/></svg></a>
<a href="{{ url_for('admin_progress') }}" target="_blank" rel="noopener">v{{ release_version }}</a>
<form method="post" action="{{ url_for('admin_home') }}/logout">{{ token() }}<button type="submit" class="luisa-signout" aria-label="Sign out" title="Sign out"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4H5v16h5m-1-8h12m-4-4 4 4-4 4"/></svg></button></form></div></div></header>
<main><div class="title-tools"><h1>Account management</h1><a class="password-key" href="{{ url_for('teacher_password') }}" aria-label="Change admin password" title="Change admin password"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M14.6 3a5.7 5.7 0 0 0-5.2 8L3 17.4V21h3.6v-2.6h2.6v-2.5l2.6-2.6A5.7 5.7 0 1 0 14.6 3Z"/><circle cx="16.5" cy="7.5" r="1"/></svg></a></div>
<p class="display-link"><a href="{{ url_for('admin_display') }}">Display diagnostics</a></p>
<nav aria-label="Account directories">
{% for key, count in directory_counts.items() %}
<a href="{{ url_for('admin_home', role=key) }}"{% if role==key %} aria-current="page"{% endif %}>{{ key|title }} <span class="count">{{ count }}</span></a>{% endfor %}</nav>
{% if notice %}<p class="notice" role="status">{{ notice }}</p>{% endif %}
{% if teacher_password or temp_password %}<section class="password-box" aria-label="Temporary password">
<p>{% if teacher_password %}Give this temporary password to teacher {{ new_teacher }} privately.{% else %}Give this temporary password to pupil {{ temp_school_number }} privately.{% endif %} Copy it before leaving this page. It works until their first successful sign-in or until you replace it.</p>
<div class="copy-line"><code>{{ teacher_password or temp_password }}</code><button type="button" id="copy-password">Copy password</button><span id="copy-status" role="status"></span></div></section>{% endif %}
<p><a href="{{ url_for('picker_admin_editor') }}">Classes and timetable</a></p>
<div class="utilities">
{% if role=='teachers' %}
<details class="card"><summary>Add teacher</summary><form method="post" action="{{ url_for('add_teacher') }}">{{ token() }}
<label>First name (optional)<input name="first_name" maxlength="80" autocomplete="off"></label><label>Teacher acronym <input name="acronym" required maxlength="32" autocomplete="off"></label><button>Add teacher and issue first password</button></form></details>
<p class="card" style="padding:13px 18px">Inviting an existing teacher? Open <strong>Manage</strong>, choose <strong>Issue temporary password</strong> and select <strong>Apply</strong>. Copy the password shown and send it privately. Issuing a replacement invalidates their previous password and signs them out.</p>
{% else %}
<details class="card"><summary>Add students</summary><form method="post" action="{{ url_for('add_roster') }}">{{ token() }}
<label>Class (optional)<input name="class_code" maxlength="12"></label>
<label>Five-digit school numbers, one per line<textarea name="numbers" rows="4" required></textarea></label><button>Add students</button></form></details>
<details class="card"><summary>Print class password slips</summary><form method="post" action="{{ url_for('issue_slips') }}">{{ token() }}
<label>Class<select name="class_code"><option value="">All classes</option>{% for code in classes %}<option>{{ code }}</option>{% endfor %}</select></label>
<p class="hint">Includes active students who have never been issued a password. Print before closing the sheet.</p><button>Create printable slips</button></form></details>
{% endif %}</div>
{% set teachers=role=='teachers' %}{% set title='Teacher' if teachers else 'Student' %}
<section class="card"><div class="directory-head"><h2>{{ title }} accounts</h2><p class="hint">All times GMT · Sign-ins counted since {{ count_since }}.</p></div>
<div class="filters"><input id="directory-search" type="search" placeholder="Search accounts" aria-label="Search accounts">
<select id="directory-status" aria-label="Status"><option value="">All statuses</option><option value="1">Active</option><option value="0">Disabled</option></select>
<select id="directory-sort" aria-label="Order accounts"><option value="">Default order</option><option value="name">Name A–Z</option><option value="stamp">Latest sign-in</option><option value="total">Most sign-ins</option></select>
<button type="button" id="reset-search">Reset filters</button><span class="hint" role="status" id="matches"></span></div>
<script>
document.addEventListener('DOMContentLoaded',()=>{
 const el=id=>document.getElementById(id),search=el('directory-search'),filter=el('directory-status'),sort=el('directory-sort');
 const rows=[...document.querySelectorAll('tbody tr[data-live]')];
 function apply(){
   const term=search.value.toLowerCase().trim(),field=sort.value,ordered=rows.slice();
   if(field)ordered.sort((a,b)=>field==='total'?Number(b.dataset.total)-Number(a.dataset.total):
     field==='name'?a.dataset.name.localeCompare(b.dataset.name):b.dataset.stamp.localeCompare(a.dataset.stamp));
   let total=0;
   for(const row of ordered){
     row.hidden=(filter.value!==''&&filter.value!==row.dataset.live)||![row.dataset.name,row.dataset.login,row.cells[2].textContent].join(' ').toLowerCase().includes(term);
     if(!row.hidden)total++;
     row.parentElement.append(row);
   }
   el('matches').textContent=total+' of '+rows.length;
 }
 search.oninput=filter.onchange=sort.onchange=apply;
 el('reset-search').onclick=()=>{search.value=sort.value=filter.value='';apply()};
});
</script>
<form class="mobile-sort" action="{{ url_for('admin_home') }}" method="get"><input type="hidden" name="role" value="{{ role }}">
<label>Sort by<select name="sort">{% for key,label in headers %}<option value="{{ key }}"{% if key==sort %} selected{% endif %}>{{ label }}</option>{% endfor %}</select></label>
<label>Order<select name="direction"><option value="asc"{% if not descending %} selected{% endif %}>Ascending</option><option value="desc"{% if descending %} selected{% endif %}>Descending</option></select></label><button>Sort</button></form>
<table aria-label="{{ title }} accounts"><thead><tr>{% for key,label in headers %}
<th scope="col"{% if key==sort %} aria-sort="{{ 'descending' if descending else 'ascending' }}"{% endif %}><a href="{{ url_for('admin_home',role=role,sort=key,direction=('desc' if (key==sort and not descending) or (key!=sort and key=='signin') else 'asc')) }}">{{ label }} <span aria-hidden="true">{{ ('↓' if descending else '↑') if key==sort else '↕' }}</span></a></th>
{% endfor %}<th scope="col">Account controls</th></tr></thead><tbody>
{% for row in (staff if teachers else rows) %}{% set identity=row.username if teachers else row.number %}{% set display=row.username if teachers else row.label %}
<tr data-live="{{ 1 if row.active else 0 }}" data-login="{{ display }}" data-name="{{ row.first_name or '' }}" data-stamp="{{ row.stamp or '' }}" data-total="{{ row.count }}"><td class="id" data-title="{{ 'Username' if teachers else 'School number' }}"><span>{{ display }}</span></td>
<td data-title="First name">{{ row.first_name or '—' }}</td>
{% if not teachers %}<td data-title="Class / cohort"><div>{{ row.class_code or '—' }}<span class="note">{{ row.cohort }}</span></div></td>{% endif %}
<td data-title="Access"><div><span class="badge{% if not row.active %} off{% endif %}">{{ 'Active' if row.active else 'Suspended' }}</span>{% if row.force_change %}<span class="note">Password change required</span>{% endif %}</div></td>
<td data-title="Last sign-in">{{ row.last_sign_in }}<span class="note">{{ row.detail }}</span></td><td data-title="Sign-ins">{{ row.count }}</td>
<td data-title="Controls"><details class="controls"><summary aria-label="Manage {{ display }}">Manage</summary>
<form class="name-form" method="post" action="{{ url_for('edit_name', role=role, sort=sort, direction='desc' if descending else 'asc') }}">{{ token() }}
<input type="hidden" name="identifier" value="{{ identity }}"><label>First name<input name="first_name" maxlength="80" value="{{ row.first_name }}" autocomplete="off"></label>{% if not teachers %}<label>Class / cohort<input name="class_code" maxlength="12" value="{{ row.class_code }}"></label>{% endif %}<button>Save details</button></form>
<form method="post" action="{{ url_for('teacher_action' if teachers else 'account_action') }}">{{ token() }}
<input type="hidden" name="{{ 'username' if teachers else 'school_number' }}" value="{{ identity }}">
<label>Action<select name="action">{% if row.active %}<option value="reset">Issue temporary password</option><option value="force">Require password change</option><option value="suspend">Remove access</option>{% else %}<option value="reactivate">Reactivate access</option>{% endif %}<option value="revoke">Revoke all sessions</option></select></label>
{% if row.active %}<label>Optional password for issue<input type="password" name="chosen_password" minlength="8" maxlength="128" autocomplete="new-password"></label>{% endif %}
<button>Apply</button></form>{{ remove_account(role,identity,display) }}</details></td></tr>
{% else %}<tr><td colspan="{{ headers|length + 1 }}" class="empty">No {{ role }} yet.</td></tr>{% endfor %}
</tbody></table></section></main>
{% if teacher_password or temp_password %}<script>
document.getElementById('copy-password').addEventListener('click', async () => {
  const code = document.querySelector('.password-box code');
  const status = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(code.textContent);
    status.textContent = 'Password copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = 'Password selected. Use your device’s Copy command.';
  }
});
</script>{% endif %}</body></html>"""


def directory_counts(connection):
    counts = dict.fromkeys(('students','teachers','rooms','external'), 0)
    counts['students'] = connection.execute('SELECT count(*) FROM accounts').fetchone()[0]
    for category, count in connection.execute('SELECT category,count(*) FROM staff_accounts GROUP BY category'):
        if category in ('teachers','rooms','external'):
            counts[category] = count
    return counts


# Keep this response free of directory rows, session details and forms. The
# measurements stay in this document and are never persisted or sent to ADA.
DISPLAY_PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Display diagnostics · Luisa administration</title>
<link rel="stylesheet" href="{{ url_for('admin_tool_asset', name='banner.css') }}">
<script defer src="{{ url_for('admin_tool_asset', name='banner.js') }}"></script>
<style>
* { box-sizing:border-box }
body { margin:0; color:#153448; background:#f8f6f1; font:clamp(16px,2.3vmin,32px)/1.35 system-ui,sans-serif }
header { background:#102b43; border-bottom:3px solid #bd9450; padding:5px 3vw; display:flex }
header a { color:white }
header img { width:84px; height:42px; object-fit:contain }
header span { margin-left:8px; font-size:16px }
main { width:min(96%,80em); margin:2vmin auto }
h1 { font:normal 1.9em/1.15 Georgia,serif; margin:0 }
p { margin:.45em 0; color:#455d68 }
dl { margin:2vmin 0; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:1px; border:1px solid #d5dfe3; background:#d5dfe3 }
dl div { padding:1.3vmin 2vmin; background:white }
dt { color:#455d68 }
dd { margin:0; font-size:1.38em; font-weight:650; font-variant-numeric:tabular-nums; overflow-wrap:anywhere }
@media(max-width:760px) { dl { grid-template-columns:repeat(2,minmax(0,1fr)) } dd { font-size:1.15em } }
@media(max-height:520px) { dl div { padding-block:2px } dd { font-size:1.1em } h1 { font-size:1.3em } }
</style></head><body>
<header><a class="home-logo" href="{{ url_for('admin_home') }}" aria-label="Back to Administration">
<img class="luisa-logo" src="{{ url_for('admin_logo') }}" alt="Luisa"><span>Administration</span></a></header>
<main><h1>Display diagnostics</h1>
<p>Current Administration view · Width × height in CSS pixels. Lesson and Pirate Game toolbars can differ.</p>
<dl>
<div><dt>Screen reported by browser</dt><dd id="screen-size"></dd></div>
<div><dt>Page layout</dt><dd id="page-size"></dd></div>
<div><dt>Visible page</dt><dd id="visible-size"></dd></div>
<div><dt>Luisa toolbar height</dt><dd id="toolbar"></dd></div>
<div><dt>Visible below toolbar</dt><dd id="usable"></dd></div>
<div><dt>Page orientation</dt><dd id="orientation"></dd></div>
<div><dt>Pixel ratio</dt><dd id="ratio"></dd></div>
<div><dt>Visual viewport scale</dt><dd id="scale"></dd></div>
<div><dt>Touch capability</dt><dd id="touch"></dd></div>
<div><dt>Launch mode</dt><dd id="mode"></dd></div>
<div><dt>Full screen</dt><dd id="fullscreen"></dd></div>
<div><dt>Browser zoom</dt><dd>Unavailable</dd></div>
</dl>
<p>Viewport scale and pixel ratio cannot tell us the browser zoom, system font settings or native panel resolution.</p>
</main>
<script>
(() => {
  const bar=document.querySelector('header');
  const viewport=window.visualViewport;
  const matches=mode=>matchMedia('(display-mode: '+mode+')').matches;
  const unavailable='Unavailable';
  const launchMode=navigator.standalone || ['standalone','minimal-ui','window-controls-overlay'].some(matches)
    ? 'Installed app' : matches('browser') ? 'Browser' : unavailable;
  const dimension=(width,height)=>Math.round(width)+' × '+Math.round(height);
  const number=n=>Number.isFinite(n) ? Math.round(n*1000)/1000 : unavailable;
  function measure(){
    const root=document.documentElement;
    const rect=bar.getBoundingClientRect();
    const full=!!(document.fullscreenElement || document.webkitFullscreenElement || matches('fullscreen'));
    const values={
      'screen-size':screen.width && screen.height ? dimension(screen.width,screen.height) : unavailable,
      'page-size':dimension(root.clientWidth,root.clientHeight),
      'visible-size':viewport ? dimension(viewport.width,viewport.height) : unavailable,
      toolbar:Math.round(rect.height)+' px',
      usable:viewport ? dimension(viewport.width,
        Math.max(0,viewport.height-Math.max(0,rect.bottom-viewport.offsetTop))) : unavailable,
      orientation:root.clientWidth>root.clientHeight ? 'Landscape' : root.clientWidth<root.clientHeight ? 'Portrait' : 'Square',
      ratio:number(window.devicePixelRatio),
      scale:viewport ? number(viewport.scale)+'×' : unavailable,
      touch:navigator.maxTouchPoints==null ? unavailable : navigator.maxTouchPoints>0 ? 'Yes' : 'None reported',
      mode:launchMode,
      fullscreen:full ? 'Yes' : 'No'
    };
    for(const [id,value] of Object.entries(values)){
      const node=document.getElementById(id);
      if(node.textContent!==String(value))node.textContent=value;
    }
  }
  for(const type of ['resize','orientationchange','pageshow','scroll'])window.addEventListener(type,measure);
  for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,measure);
  viewport?.addEventListener('resize',measure);
  viewport?.addEventListener('scroll',measure);
  matchMedia('(display-mode: fullscreen)').addEventListener?.('change',measure);
  if(window.ResizeObserver)new ResizeObserver(measure).observe(bar);
  measure();
})();
</script></body></html>"""
