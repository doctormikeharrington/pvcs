/**
 * RETIRED 2026-12-11 — old PVCS PA give-away claim page.
 * Open shifts now live on the PA/Resident master system (pa-resident-master.gs).
 * This deployment URL stays alive only to send people to the new page.
 * The old give-away trigger was removed (removeOldTriggers); the give-away form now
 * feeds the new system. Previous code: pa-shift-claims-webapp.gs in the PVCS Website folder.
 */
const NEW_URL = 'https://script.google.com/macros/s/AKfycbxr-mfdCCBda3zYDEv2CoVOVfhUp2VefLGzz6gdV2xwff3ambTar1mBWincM7nhRTFg/exec';
const ADMIN_EMAIL = 'harringtonmike@hotmail.com';

function removeOldTriggers() {
  const t = ScriptApp.getProjectTriggers();
  t.forEach(function (x) { ScriptApp.deleteTrigger(x); });
  Logger.log('removed ' + t.length + ' trigger(s)');
}

function sendNotice(name, email) {
  name = String(name || '').trim(); email = String(email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, msg: "That email address doesn't look right. Check it and try again." };
  MailApp.sendEmail({
    to: email, cc: ADMIN_EMAIL,
    subject: 'PVCS open shifts have moved to a new page',
    body: (name ? name + ',\n\n' : '') +
      'We have updated how open PVCS shifts are offered. All open PA and resident shifts, including give-aways, ' +
      'are now on one page, which shows only the shifts open to you at the time:\n\n' + NEW_URL +
      '\n\nThe link in earlier emails no longer lists shifts. Please use the new page from now on.\n\nThank you.'
  });
  return { ok: true, msg: 'Sent. Check your email for the new link, or use the button above.' };
}

function doGet() {
  var html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f4f6f9;margin:0;padding:24px;color:#1f2937}
.card{max-width:560px;margin:0 auto;background:#fff;border:1px solid #dde3ea;border-radius:10px;padding:24px}
h1{font-size:1.25rem;color:#1f3a5f;margin:0 0 8px}p{font-size:.95rem;line-height:1.5;margin:0 0 14px}
a.btn{display:inline-block;background:#1f3a5f;color:#fff;text-decoration:none;border-radius:6px;padding:10px 16px;font-size:.95rem;margin-bottom:18px}
input{width:100%;box-sizing:border-box;padding:8px;margin:4px 0 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:.95rem}
button{background:#fff;color:#1f3a5f;border:1px solid #1f3a5f;border-radius:6px;padding:8px 14px;font-size:.9rem;cursor:pointer}
.small{font-size:.85rem;color:#5a6675}.msg{padding:10px 14px;border-radius:8px;margin-top:12px;font-size:.92rem}
.ok{background:#ecfdf5;border:1px solid #34d399}.bad{background:#fef2f2;border:1px solid #fca5a5}
</style></head><body><div class="card">
<h1>PVCS open shifts have moved</h1>
<p>We have updated how open PVCS shifts are offered. All open PA and resident shifts, including give-aways, are now on one page that shows only the shifts open to you at the time.</p>
<a class="btn" href="${NEW_URL}" target="_top">Go to the new open-shift page</a>
<p class="small">Want the new link by email? Enter your name and email and we will send it to you.</p>
<input id="nm" placeholder="Your name"><input id="em" type="email" placeholder="Your email">
<button id="go">Email me the new link</button><div id="msg"></div>
</div>
<script>
function msg(t,ok){document.getElementById('msg').innerHTML='<div class="msg '+(ok?'ok':'bad')+'">'+t.replace(/</g,'&lt;')+'</div>';}
document.getElementById('go').addEventListener('click',function(){
  var n=document.getElementById('nm').value,e=document.getElementById('em').value;
  if(!e){msg('Enter your email first.',false);return;}
  msg('Sending…',true);
  google.script.run.withSuccessHandler(function(r){msg(r.msg,r.ok);}).withFailureHandler(function(){msg('Could not send. Use the button above.',false);}).sendNotice(n,e);
});
</scr` + `ipt></body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle('PVCS — Open shifts have moved').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
