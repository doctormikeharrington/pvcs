/**
 * PVCS — Psychiatrist open-shift claim page (Jan 4 – Apr 4 2027).
 *
 * Same pattern as final-shift-claims.gs: page lists the open shifts, first
 * person to claim one gets it (atomic via LockService), the shift disappears
 * from the list, and the claimer + Dr. Harrington get a confirmation email.
 *
 * Shifts are listed as INDIVIDUAL DAYS so a psychiatrist can take part of a
 * block. Anyone can claim several in a row — each claim is a separate click.
 *
 * setup() is FIRST in this file on purpose (the editor's Run button runs the
 * first function). It is idempotent — safe to re-run, never clears data.
 * To offer more shifts later: add a row to the Shifts tab
 * (ID, Shift label, OPEN) — the page picks it up automatically, no redeploy.
 */
const ADMIN_EMAIL = 'harringtonmike@hotmail.com';
const TZ = 'America/Winnipeg';
const SHIFTS_TAB = 'Shifts';
const PROP_SHEET_ID = 'PSYCH_JAN_APR_2027_SHEET_ID';

/* Open shifts in the Jan 4 – Apr 4 2027 schedule, one row per day.
 * DAY shifts are listed first and flagged as the priority on the page. */
const INITIAL_SHIFTS = [
  ['Sat Jan 16 — Day'],
  ['Sun Jan 17 — Day'],
  ['Thu Feb 18 — Day'],
  ['Fri Feb 19 — Day'],
  ['Sat Feb 20 — Day'],
  ['Sun Feb 21 — Day'],
  ['Sat Mar 27 — Day'],
  ['Sun Mar 28 — Day'],
  ['Mon Mar 29 — Day'],
  ['Tue Mar 30 — Day'],
  ['Wed Mar 31 — Day'],
  ['Thu Apr 1 — Day'],
  ['Fri Apr 2 — Day'],
  ['Sat Apr 3 — Day'],
  ['Sun Apr 4 — Day'],
  ['Sat Jan 23 — Evening'],
  ['Sun Jan 24 — Evening'],
  ['Mon Feb 8 — Evening'],
  ['Tue Feb 9 — Evening'],
  ['Wed Feb 10 — Evening'],
  ['Thu Feb 11 — Evening'],
  ['Fri Feb 12 — Evening'],
  ['Sat Feb 13 — Evening'],
  ['Sun Feb 14 — Evening'],
  ['Mon Feb 22 — Evening'],
  ['Tue Feb 23 — Evening'],
  ['Wed Feb 24 — Evening'],
  ['Thu Feb 25 — Evening'],
  ['Fri Feb 26 — Evening'],
  ['Sat Feb 27 — Evening'],
  ['Sun Feb 28 — Evening'],
  ['Mon Mar 8 — Evening'],
  ['Tue Mar 9 — Evening'],
  ['Wed Mar 10 — Evening'],
  ['Thu Mar 11 — Evening'],
  ['Mon Mar 22 — Evening'],
  ['Tue Mar 23 — Evening'],
  ['Wed Mar 24 — Evening'],
  ['Thu Mar 25 — Evening'],
  ['Fri Mar 26 — Evening'],
  ['Sat Mar 27 — Evening'],
  ['Sun Mar 28 — Evening']
];

function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(PROP_SHEET_ID);
  let ss;
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('PVCS Psychiatrist Shift Claims — Jan-Apr 2027');
    id = ss.getId();
    props.setProperty(PROP_SHEET_ID, id);
  }
  let sh = ss.getSheetByName(SHIFTS_TAB);
  if (!sh) {
    sh = ss.getSheets()[0].getName() === 'Sheet1' && ss.getSheets().length === 1
      ? ss.getSheets()[0].setName(SHIFTS_TAB)
      : ss.insertSheet(SHIFTS_TAB);
    sh.getRange(1, 1, 1, 6).setValues([['ID', 'Shift', 'Status', 'Claimed by', 'Email', 'Claimed at']]);
    sh.getRange(1, 1, 1, 6).setFontWeight('bold');
    sh.setColumnWidth(2, 320); sh.setColumnWidth(4, 160); sh.setColumnWidth(5, 220); sh.setColumnWidth(6, 150);
    sh.setFrozenRows(1);
    const rows = INITIAL_SHIFTS.map(function (s, i) { return [i + 1, s[0], 'OPEN', '', '', '']; });
    sh.getRange(2, 1, rows.length, 6).setValues(rows);
  }
  if (!ss.getSheetByName(SCHEDULE_TAB)) setupSchedule();
  if (!ss.getSheetByName(TEAM_TAB)) setupTeam();
  Logger.log('sheet=' + ss.getUrl());
  Logger.log('webapp=' + (ScriptApp.getService().getUrl() || 'not deployed yet'));
}

function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
  return SpreadsheetApp.openById(id).getSheetByName(SHIFTS_TAB);
}

function getOpenShifts_() {
  const data = sheet_().getDataRange().getValues();
  const out = [];
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][2]).toUpperCase() === 'OPEN') out.push({ id: data[i][0], label: data[i][1] });
  }
  return out;
}

function getOpenShifts() { return getOpenShifts_(); }

function claimShift(id, name, email) {
  name = String(name || '').trim();
  email = String(email || '').trim();
  if (!name || !email) {
    return { ok: false, msg: 'Please enter both your name and your email address.', shifts: getOpenShifts_() };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, msg: "That email address doesn't look right — please check it and try again.", shifts: getOpenShifts_() };
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet_();
    const data = sh.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(id)) {
        if (String(data[i][2]).toUpperCase() !== 'OPEN') {
          return { ok: false, msg: 'Sorry — that shift was just claimed by someone else.', shifts: getOpenShifts_() };
        }
        const stamp = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
        sh.getRange(i + 1, 3, 1, 4).setValues([['CLAIMED', name, email, stamp]]);
        const label = data[i][1];
        try {
          applyClaimToSchedule_(label, name, email, stamp);
        } catch (err) {
          Logger.log('schedule update failed: ' + err);
        }
        try {
          MailApp.sendEmail({
            to: email,
            cc: ADMIN_EMAIL,
            subject: 'PVCS shift confirmed: ' + label,
            body: name + ',\n\nYou have claimed this PVCS shift:\n\n' + label +
                  '\n\nRecorded ' + stamp + '. Dr. Harrington has been copied on this confirmation ' +
                  'and will add it to the published schedule.'
          });
        } catch (err) {}
        return { ok: true, msg: 'Confirmed — you have ' + label + '. A confirmation email is on its way. You may claim another shift below.', shifts: getOpenShifts_() };
      }
    }
    return { ok: false, msg: 'Shift not found — please reload the page.', shifts: getOpenShifts_() };
  } finally {
    lock.releaseLock();
  }
}

function claimPage_() {
  var html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f4f6f9;margin:0;padding:24px;color:#1f2937}
.card{max-width:560px;margin:0 auto;background:#fff;border:1px solid #dde3ea;border-radius:10px;padding:24px}
h1{font-size:1.25rem;color:#1f3a5f;margin:0 0 4px}
p.sub{color:#5a6675;font-size:.9rem;margin:0 0 18px}
.shift{border:1px solid #dde3ea;border-radius:8px;padding:12px 14px;margin-bottom:10px}
.shift b{color:#1f3a5f}
button{background:#1f3a5f;color:#fff;border:0;border-radius:6px;padding:8px 14px;font-size:.9rem;cursor:pointer}
button.confirm{background:#2c7a7b}
button.cancel{background:#94a3b8}
input{width:100%;box-sizing:border-box;padding:8px;margin:6px 0;border:1px solid #cbd5e1;border-radius:6px;font-size:.95rem}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.msg{padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:.92rem}
.ok{background:#ecfdf5;border:1px solid #34d399}
.bad{background:#fef2f2;border:1px solid #fca5a5}
.empty{color:#5a6675;font-style:italic}
h2{font-size:1rem;color:#1f3a5f;margin:18px 0 8px}
.pri{color:#b91c1c;font-size:.8rem;font-weight:700;margin-left:6px}
</style></head><body><div class="card">
<h1>PVCS &mdash; Open Psychiatrist Shifts (Jan 4 &ndash; Apr 4, 2027)</h1>
<p class="sub">First come, first served &mdash; a shift disappears as soon as someone claims it. Claim as many as you like, one at a time. You will receive a confirmation email for each.</p>
<p class="sub" style="color:#b91c1c;font-weight:600">Day shifts are our highest priority to cover.</p>
<div id="msg"></div><div id="list"><p class="empty">Loading&hellip;</p></div>
</div>
<script>
var open=null,last=[];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function msg(t,ok){document.getElementById('msg').innerHTML = t ? ('<div class="msg '+(ok?'ok':'bad')+'">'+esc(t)+'</div>') : '';}
function render(shifts){
  last = shifts;
  var el = document.getElementById('list');
  if(!shifts.length){ el.innerHTML = '<p class="empty">No open shifts remain.</p>'; return; }
  function card(s){
    var head;
    if(open === s.id){
      head = '<b>'+esc(s.label)+'</b>' +
             '<input id="nm" placeholder="Your name">' +
             '<input id="em" type="email" placeholder="Your email">' +
             '<div class="row"><button class="confirm" data-act="go" data-id="'+s.id+'">Confirm claim</button>' +
             '<button class="cancel" data-act="cancel">Cancel</button></div>';
    } else {
      head = '<div class="row"><b>'+esc(s.label)+'</b>' +
             '<button data-act="pick" data-id="'+s.id+'">Claim</button></div>';
    }
    return '<div class="shift">'+head+'</div>';
  }
  var days = shifts.filter(function(s){ return /— Day/.test(s.label); });
  var eves = shifts.filter(function(s){ return !/— Day/.test(s.label); });
  var h = '';
  if(days.length) h += '<h2>Day shifts (08:00&ndash;17:00)<span class="pri">PRIORITY</span></h2>' + days.map(card).join('');
  if(eves.length) h += '<h2>Evening shifts (17:00&ndash;08:00)</h2>' + eves.map(card).join('');
  el.innerHTML = h;
}
function pick(id){ open = id; render(last); }
function go(id){
  var n = document.getElementById('nm').value, e = document.getElementById('em').value;
  msg('Claiming…', true);
  google.script.run.withSuccessHandler(function(r){ open=null; msg(r.msg, r.ok); render(r.shifts); }).claimShift(id, n, e);
}
// NOTE: inline onclick attributes get stripped by the Apps Script sanitizer,
// so button actions MUST go through this delegated listener.
document.getElementById('list').addEventListener('click', function(ev){
  var b = ev.target;
  while (b && b.tagName !== 'BUTTON') b = b.parentElement;
  if (!b) return;
  var act = b.getAttribute('data-act');
  var id = Number(b.getAttribute('data-id'));
  if (act === 'pick') pick(id);
  else if (act === 'cancel') pick(null);
  else if (act === 'go') go(id);
});
google.script.run.withSuccessHandler(render).getOpenShifts();
</scr` + `ipt></body></html>`;
  return HtmlService.createHtmlOutput(html)
    .setTitle('PVCS — Open Psychiatrist Shifts')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ==========================================================================
 * GIVE-UP PAGE  (added 2026-10-19)
 * URL: <web app url>?page=giveup
 * A psychiatrist picks their name, sees the shifts they are scheduled for,
 * and releases one. It is marked GIVEN UP on the Schedule tab and appended to
 * the Shifts tab as OPEN, so it appears on the claim page immediately.
 * Run setupSchedule() ONCE to build the Schedule tab.
 * ======================================================================== */

const SCHEDULE_TAB = 'Schedule';
const SCHEDULE_START = '2027-01-04';
// One entry per day from SCHEDULE_START: "DayName|EveningName", days separated by ";"
const SCHEDULE_PAIRS = 'Bolton|Sala;Bolton|Sala;Bolton|Sala;Bolton|Sala;Bolton|Sala;Bolton|Sala;Bolton|Sala;Kuzenko|Sylvestre;Konrad|Sylvestre;Bolton|Sylvestre;Konrad|Sylvestre;Kuzenko|Sylvestre;OPEN|Sylvestre;OPEN|Sylvestre;Okoye|Palay;Okoye|Palay;Okoye|Palay;Okoye|Palay;Okoye|Palay;Okoye|OPEN;Okoye|OPEN;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Okoye;Classen/Paletta|Sala;Classen/Paletta|Sala;Classen/Paletta|Sala;Classen/Paletta|Sala;Classen/Paletta|Sala;Classen/Paletta|Sala;Classen/Paletta|Sala;Brainch|Sylvestre;Brainch|Sylvestre;Brainch|Sylvestre;Brainch|Sylvestre;Brainch|Sylvestre;Brainch|Sylvestre;Brainch|Sylvestre;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;OPEN|Okoye;OPEN|Okoye;OPEN|Okoye;OPEN|Okoye;Okoye|OPEN;Okoye|OPEN;Okoye|OPEN;Okoye|OPEN;Okoye|OPEN;Okoye|OPEN;Okoye|OPEN;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;Kuzenko|Okoye;Brainch|OPEN;Brainch|OPEN;Brainch|OPEN;Brainch|OPEN;Brainch|Okoye;Brainch|Okoye;Brainch|Okoye;Sareen|Classen;Sareen|Classen;Sareen|Classen;Sareen|Classen;Sareen|Classen;Sareen|Classen;Sareen|Classen;Konrad|OPEN;Konrad|OPEN;Konrad|OPEN;Konrad|OPEN;Konrad|OPEN;OPEN|OPEN;OPEN|OPEN;OPEN|Gill;OPEN|Gill;OPEN|Gill;OPEN|Gill;OPEN|Gill;OPEN|Gill;OPEN|Gill';

function scheduleRows_() {
  const p = SCHEDULE_START.split('-');
  const start = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  const out = [];
  SCHEDULE_PAIRS.split(';').forEach(function (pair, i) {
    const d = new Date(start.getTime());
    d.setDate(d.getDate() + i);
    const iso = Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
    const nm = pair.split('|');
    out.push([iso, 'Day', nm[0]]);
    out.push([iso, 'Evening', nm[1]]);
  });
  return out;
}

function setupSchedule() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
  const ss = SpreadsheetApp.openById(id);
  let sh = ss.getSheetByName(SCHEDULE_TAB);
  if (!sh) sh = ss.insertSheet(SCHEDULE_TAB);
  if (sh.getLastRow() > 1) {
    throw new Error('Schedule tab already has data. setupSchedule() would wipe give-ups and claims, so it refuses to run. Clear the tab by hand first if you really mean to rebuild it.');
  }
  sh.clear();
  sh.getRange(1, 1, 1, 5)
    .setValues([['Date', 'Type', 'Assigned to', 'Status', 'Given up at']])
    .setFontWeight('bold');
  const out = scheduleRows_().map(function (r) {
    return [r[0], r[1], r[2], r[2] === 'OPEN' ? 'OPEN' : 'SCHEDULED', ''];
  });
  sh.getRange(2, 1, out.length, 5).setValues(out);
  sh.setFrozenRows(1);
  Logger.log('Schedule tab written: ' + out.length + ' rows');
}

function scheduleSheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
  return SpreadsheetApp.openById(id).getSheetByName(SCHEDULE_TAB);
}

function isoOf_(v) {
  return (v instanceof Date) ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v);
}

function labelFor_(iso, type) {
  const p = iso.split('-');
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return Utilities.formatDate(d, TZ, 'EEE MMM d') + ' — ' + type;
}

function getNames() {
  try { syncScheduleFromClaims_(); } catch (err) { Logger.log('sync failed: ' + err); }
  const vals = scheduleSheet_().getDataRange().getValues().slice(1);
  const seen = {};
  vals.forEach(function (r) {
    if (r[2] && r[2] !== 'OPEN' && r[3] === 'SCHEDULED') seen[r[2]] = true;
  });
  return Object.keys(seen).sort();
}

function getMyShifts(name) {
  if (!name) return [];
  const vals = scheduleSheet_().getDataRange().getValues().slice(1);
  const out = [];
  vals.forEach(function (r) {
    if (String(r[2]) === String(name) && r[3] === 'SCHEDULED') {
      const iso = isoOf_(r[0]);
      out.push({ key: iso + '|' + r[1], label: labelFor_(iso, r[1]) });
    }
  });
  return out;
}

function giveUpShift(key, name) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const sh = scheduleSheet_();
    const vals = sh.getDataRange().getValues();
    for (let i = 1; i < vals.length; i++) {
      if (isoOf_(vals[i][0]) + '|' + vals[i][1] !== key) continue;
      if (String(vals[i][2]) !== String(name) || vals[i][3] !== 'SCHEDULED') {
        return { ok: false, msg: 'That shift is no longer yours to give up.', shifts: getMyShifts(name) };
      }
      const stamp = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
      sh.getRange(i + 1, 4, 1, 2).setValues([['GIVEN UP', stamp]]);

      const label = labelFor_(isoOf_(vals[i][0]), vals[i][1]);
      const shifts = sheet_();
      const sv = shifts.getDataRange().getValues();
      let maxId = 0;
      for (let k = 1; k < sv.length; k++) maxId = Math.max(maxId, Number(sv[k][0]) || 0);
      shifts.appendRow([maxId + 1, label, 'OPEN', '', '', '']);

      try {
        MailApp.sendEmail({
          to: ADMIN_EMAIL,
          bcc: teamEmails_().join(','),
          subject: 'PVCS open shift available: ' + label,
          body: 'An on-call shift has become available.\n\n'
              + '    ' + label + '\n\n'
              + 'Given up by Dr. ' + name + '.\n\n'
              + 'First come, first served. Claim it here:\n'
              + claimUrl_() + '\n\n'
              + 'You are receiving this as a member of the PVCS psychiatrist group.\n'
        });
      } catch (err) {
        Logger.log('mail failed: ' + err);
      }
      return { ok: true, msg: 'Given up: ' + label + '. It is now open for others to claim.', shifts: getMyShifts(name) };
    }
    return { ok: false, msg: 'Shift not found.', shifts: getMyShifts(name) };
  } finally {
    lock.releaseLock();
  }
}

function giveUpPage_() {
  var html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f4f6f9;margin:0;padding:24px;color:#1f2937}
.card{max-width:560px;margin:0 auto;background:#fff;border:1px solid #dde3ea;border-radius:10px;padding:24px}
h1{font-size:1.25rem;color:#1f3a5f;margin:0 0 4px}
p.sub{color:#5a6675;font-size:.9rem;margin:0 0 18px}
.shift{border:1px solid #dde3ea;border-radius:8px;padding:12px 14px;margin-bottom:10px}
.shift b{color:#1f3a5f}
button{background:#1f3a5f;color:#fff;border:0;border-radius:6px;padding:8px 14px;font-size:.9rem;cursor:pointer}
button.confirm{background:#b91c1c}
button.cancel{background:#94a3b8}
select{width:100%;box-sizing:border-box;padding:8px;margin:6px 0 16px;border:1px solid #cbd5e1;border-radius:6px;font-size:.95rem}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.msg{padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:.92rem}
.ok{background:#ecfdf5;border:1px solid #34d399}
.bad{background:#fef2f2;border:1px solid #fca5a5}
.empty{color:#5a6675;font-style:italic}
.warn{font-size:.85rem;color:#5a6675;margin:6px 0 0}
</style></head><body><div class="card">
<h1>PVCS &mdash; Give Up a Shift (Jan 4 &ndash; Apr 4, 2027)</h1>
<p class="sub">Choose your name, then release any shift you cannot work. It becomes available on the claim page straight away. Your name stays on the published schedule until someone else claims it.</p>
<div id="msg"></div>
<select id="who"><option value="">Loading names&hellip;</option></select>
<div id="list"></div>
</div>
<script>
var open=null,last=[],who='';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function msg(t,ok){document.getElementById('msg').innerHTML = t ? ('<div class="msg '+(ok?'ok':'bad')+'">'+esc(t)+'</div>') : '';}
function render(shifts){
  last = shifts || [];
  var el = document.getElementById('list');
  if(!who){ el.innerHTML = ''; return; }
  if(!last.length){ el.innerHTML = '<p class="empty">No shifts scheduled for you in this period.</p>'; return; }
  el.innerHTML = last.map(function(s){
    var head;
    if(open === s.key){
      head = '<b>'+esc(s.label)+'</b>' +
             '<p class="warn">This cannot be undone from here.</p>' +
             '<div class="row"><button class="confirm" data-act="go" data-key="'+esc(s.key)+'">Yes, give it up</button>' +
             '<button class="cancel" data-act="cancel">Cancel</button></div>';
    } else {
      head = '<div class="row"><b>'+esc(s.label)+'</b>' +
             '<button data-act="pick" data-key="'+esc(s.key)+'">Give up</button></div>';
    }
    return '<div class="shift">'+head+'</div>';
  }).join('');
}
function load(){
  msg('', true); open=null;
  if(!who){ render([]); return; }
  google.script.run.withSuccessHandler(render).getMyShifts(who);
}
document.getElementById('who').addEventListener('change', function(ev){ who = ev.target.value; load(); });
// NOTE: inline onclick attributes get stripped by the Apps Script sanitizer,
// so button actions MUST go through this delegated listener.
document.getElementById('list').addEventListener('click', function(ev){
  var b = ev.target;
  while (b && b.tagName !== 'BUTTON') b = b.parentElement;
  if (!b) return;
  var act = b.getAttribute('data-act');
  if (act === 'pick') { open = b.getAttribute('data-key'); render(last); }
  else if (act === 'cancel') { open = null; render(last); }
  else if (act === 'go') {
    msg('Releasing...', true);
    google.script.run.withSuccessHandler(function(r){
      open=null; msg(r.msg, r.ok); render(r.shifts);
    }).giveUpShift(b.getAttribute('data-key'), who);
  }
});
google.script.run.withSuccessHandler(function(names){
  var sel = document.getElementById('who');
  sel.innerHTML = '<option value="">Select your name...</option>' +
    names.map(function(n){ return '<option>'+esc(n)+'</option>'; }).join('');
}).getNames();
</scr` + `ipt></body></html>`;
  return HtmlService.createHtmlOutput(html)
    .setTitle('PVCS - Give Up a Shift')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ==========================================================================
 * CLAIM -> SCHEDULE WRITE-THROUGH  (added 2026-10-30)
 * A claim now updates the Schedule tab: the claimer becomes "Assigned to"
 * (surname, matching the tab's convention) with Status SCHEDULED, so the
 * give-up page lists the shift under the new owner. Column F ("Claimed")
 * records who claimed it and when.
 * syncScheduleFromClaims_() repairs any claims made before this fix (or
 * entered by hand in the Shifts tab). It runs every time the give-up page
 * loads and can also be run from the editor. It only acts on the LATEST
 * Shifts row for each shift, so a shift claimed and then given up again
 * (which appends a new OPEN row) is left alone.
 * ======================================================================== */

const MONTHS_ = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

function pad2_(n) { return (n < 10 ? '0' : '') + n; }

// "Fri Nov 27 — Day" / "Thu Dec 31 — Evening (New Year's Eve)" -> "2026-11-27|Day"
function keyFromLabel_(label) {
  const m = String(label).match(/^\s*[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})\s*[—–-]\s*(Day|Evening)/);
  if (!m || MONTHS_[m[1]] === undefined) return null;
  const sp = SCHEDULE_START.split('-');
  const startY = Number(sp[0]), startM = Number(sp[1]) - 1;
  const mon = MONTHS_[m[1]];
  const y = mon < startM ? startY + 1 : startY;
  return y + '-' + pad2_(mon + 1) + '-' + pad2_(Number(m[2])) + '|' + m[3];
}

function titleCase_(w) {
  w = String(w || '').trim();
  return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '';
}

// Surname as used on the Schedule tab. Prefers the Team tab (matched by
// email, then by last word of the typed name); falls back to the typed name.
function surnameFor_(name, email) {
  const typedLast = String(name || '').trim().split(/\s+/).pop() || '';
  let team = [];
  try {
    const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
    const t = SpreadsheetApp.openById(id).getSheetByName(TEAM_TAB);
    if (t) team = t.getDataRange().getValues().slice(1);
  } catch (err) {}
  const em = String(email || '').trim().toLowerCase();
  for (let i = 0; i < team.length; i++) {
    if (em && String(team[i][1]).trim().toLowerCase() === em) {
      return String(team[i][0]).trim().split(/\s+/).pop();
    }
  }
  for (let i = 0; i < team.length; i++) {
    const last = String(team[i][0]).trim().split(/\s+/).pop();
    if (last && last.toLowerCase() === typedLast.toLowerCase()) return last;
  }
  return titleCase_(typedLast);
}

// Returns true if the Schedule tab was changed.
function applyClaimToSchedule_(label, name, email, stamp) {
  const key = keyFromLabel_(label);
  if (!key) return false;
  const sh = scheduleSheet_();
  if (!sh) return false;
  if (!sh.getRange(1, 6).getValue()) sh.getRange(1, 6).setValue('Claimed').setFontWeight('bold');
  const surname = surnameFor_(name, email);
  if (!surname) return false;
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (isoOf_(vals[i][0]) + '|' + vals[i][1] !== key) continue;
    if (String(vals[i][2]) === surname && vals[i][3] === 'SCHEDULED') return false;
    const prev = (vals[i][2] && vals[i][2] !== 'OPEN') ? ' (from ' + vals[i][2] + ')' : '';
    const when = (stamp instanceof Date) ? Utilities.formatDate(stamp, TZ, 'yyyy-MM-dd HH:mm:ss') : String(stamp || '');
    sh.getRange(i + 1, 3, 1, 2).setValues([[surname, 'SCHEDULED']]);
    sh.getRange(i + 1, 6).setValue('Claimed by ' + surname + ' ' + when + prev);
    return true;
  }
  return false;
}

function syncScheduleFromClaims_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return 0;
  try {
    const rows = sheet_().getDataRange().getValues().slice(1);
    const latest = {};
    rows.forEach(function (r) {
      const key = keyFromLabel_(r[1]);
      if (key) latest[key] = r;            // later rows win
    });
    let changed = 0;
    Object.keys(latest).forEach(function (key) {
      const r = latest[key];
      const st = String(r[2]).toUpperCase();
      if ((st === 'CLAIMED' || st === 'ASSIGNED') && String(r[3]).trim()) {
        if (applyClaimToSchedule_(r[1], r[3], r[4], r[5])) changed++;
      }
    });
    return changed;
  } finally {
    lock.releaseLock();
  }
}

// Run from the editor to repair the Schedule tab by hand.
function syncScheduleFromClaims() {
  Logger.log('Schedule rows updated: ' + syncScheduleFromClaims_());
}

function doGet(e) {
  if (e && e.parameter && e.parameter.page === 'giveup') return giveUpPage_();
  return claimPage_();
}


/* ==========================================================================
 * PSYCHIATRIST GROUP BROADCAST  (added 2026-10-19)
 * The standard PVCS psychiatrist email group, supplied by Dr. Harrington.
 * Run setupTeam() ONCE to write the Team tab; teamEmails_() reads the tab,
 * so the list can be edited in the sheet afterwards without touching code.
 * ======================================================================== */

const TEAM_TAB = 'Team';
function claimUrl_() { return ScriptApp.getService().getUrl() || ''; }

const TEAM = [
  ['Adegoke Adelufosi', 'aadelufosi@nrha.ca'],
  ['Abdellah Bezzahou', 'ABezzahou@sbgh.mb.ca'],
  ['James Bolton', 'JBOLTON@hsc.mb.ca'],
  ['Navjot Brainch', 'nbrainch@hsc.mb.ca'],
  ['Kristen Braun', 'kbraun9@wrha.mb.ca'],
  ['Christopher Classen', 'cclassen@manitoba-physicians.ca'],
  ['Eunice Gill', 'EGill@hsc.mb.ca'],
  ['Geoffrey Konrad', 'gkonrad2@manitoba-physicians.ca'],
  ['Nina Kuzenko', 'nkuzenko@hsc.mb.ca'],
  ['Kylee Lewis', 'Klewis6@manitoba-physicians.ca'],
  ['Chijioke Okoye', 'cokoye@sharedhealthmb.ca'],
  ['Josh Palay', 'jpalay@sharedhealthmb.ca'],
  ['Antonio Paletta', 'apaletta@wrha.mb.ca'],
  ['Samantha Reimer', 'reimer35@myumanitoba.ca'],
  ['Jennifer Ruzhynsky', 'jruzhynsky@hsc.mb.ca'],
  ['Tanya Sala', 'tsala@hsc.mb.ca'],
  ['Jitender Sareen', 'JSareen@manitoba-physicians.ca'],
  ['Shauna Sawich', 'ssawich@hsc.mb.ca'],
  ['Devon Sylvestre', 'dsylvestre4@sbgh.mb.ca'],
  ['Melina Zylberman', 'mzylberman@manitoba-physicians.ca']
];

function setupTeam() {
  const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
  const ss = SpreadsheetApp.openById(id);
  let sh = ss.getSheetByName(TEAM_TAB);
  if (!sh) sh = ss.insertSheet(TEAM_TAB);
  sh.clear();
  sh.getRange(1, 1, 1, 2).setValues([['Name', 'Email']]).setFontWeight('bold');
  sh.getRange(2, 1, TEAM.length, 2).setValues(TEAM);
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, 2);
  Logger.log('Team tab written: ' + TEAM.length + ' addresses');
}

function teamEmails_() {
  try {
    const id = PropertiesService.getScriptProperties().getProperty(PROP_SHEET_ID);
    const sh = SpreadsheetApp.openById(id).getSheetByName(TEAM_TAB);
    if (!sh) return [];
    return sh.getDataRange().getValues().slice(1)
      .map(function (r) { return String(r[1] || '').trim(); })
      .filter(function (e) { return e && e.indexOf('@') > 0 && e.toLowerCase() !== ADMIN_EMAIL.toLowerCase(); });
  } catch (err) {
    Logger.log('teamEmails_ failed: ' + err);
    return [];
  }
}
