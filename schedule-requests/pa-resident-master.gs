/**
 * PVCS — PA/Resident shift system (master sheet + claim page).
 * Replaces the per-round claim pages. Deployed at the SAME URL as the
 * Jan–Feb 2027 leftover page (built 2026-12-11).
 *
 * MASTER SHEET "PVCS PA-Resident Master Schedule" (id in Script Properties MASTER_ID):
 *   Shifts  — one row per slot: ID | Date | Shift | Label | Round | Status | Person | Email |
 *             Claimed at | PA only | Given up by | Note
 *             Status: ASSIGNED (scheduled) · OPEN (claimable) · CLAIMED (taken on the page)
 *                     OFFERED (in a request round, before assignRound runs)
 *   Windows — Round | Opens | Closes | Who (PA / Resident / Both / None)
 *             A shift is on the claim page when its row is OPEN and a window for its
 *             Round is open right now for the viewer's group. Rounds overlap freely.
 *             Edit dates in the sheet — no redeploy needed.
 *   Roster  — Name | Website name | Group (PA/Resident) | Email | Seniority hours
 *             Residents are added automatically the first time they claim.
 *
 * PA only = Y on weekday DAY shifts: never shown to residents, whatever the window says.
 * Time zone: every time is America/Winnipeg (sheet time zone + TZ below). No fixed UTC offsets.
 *
 * Other entry points:
 *   onGiveAway(e)        — give-away form trigger: frees the shift in the master sheet, emails PAs.
 *   onRequestSubmit(e)   — request-form trigger: warns by email when pay-period maximums don't add
 *                          up to the overall maximum (they can leave it or use the edit link).
 *   installRequestWarning(formId) — run once per new request form.
 *   assignRound(round, responsesSheetId) — seniority round-robin, writes a Report tab.
 *   exportWebsite()      — writes Jan 2027+ calendars into source/schedule-pa.html.
 *   openShiftList(round) — logs the open-shift list for emails.
 */
const TZ = 'America/Winnipeg';
const ADMIN_EMAIL = 'harringtonmike@hotmail.com';
const CLAIM_URL = 'https://script.google.com/macros/s/AKfycbxr-mfdCCBda3zYDEv2CoVOVfhUp2VefLGzz6gdV2xwff3ambTar1mBWincM7nhRTFg/exec';
const GIVEAWAY_FORM_ID = '1Bgl7CygReQqzt3B6ez8Y_m1tM0WO_dykvEvzxdXq2-E';
const OLD_PA_CLAIMS_ID = '1r0zRmmIRMR5SLIPC6C1psSTv7LfZs2Y5DTU_3LLHbP8';   // old give-away claim sheet
const SITE_FILE_ID = '1ENWzOq-RiJMb28mJGkkVAXEGkeTslGl0';                 // source/schedule-pa.html
const PAY_ANCHOR = '2027-01-01';                                         // pay periods: 14 days from here
const H = ['ID','Date','Shift','Label','Round','Status','Person','Email','Claimed at','PA only','Given up by','Note'];
const C = {ID:0,DATE:1,SHIFT:2,LABEL:3,ROUND:4,STATUS:5,PERSON:6,EMAIL:7,AT:8,PAONLY:9,GAVE:10,NOTE:11};

/* ---------- ONE-TIME MIGRATION (2026-12-11) ---------- */
const ASSIGNED_JANFEB = [["2027-01-01","Day","Alana Ramnauth",""],["2027-01-04","Day","Lindsey Shumila",""],["2027-01-04","Evening","Daniel Fillion",""],["2027-01-05","Day","Lindsey Shumila",""],["2027-01-05","Day","Alana Ramnauth",""],["2027-01-05","Evening","Karin Love",""],["2027-01-06","Day","Lindsey Shumila",""],["2027-01-06","Day","Alana Ramnauth",""],["2027-01-06","Evening","Kylee Barnabe",""],["2027-01-07","Day","Lindsey Shumila",""],["2027-01-07","Day","Alana Ramnauth",""],["2027-01-07","Evening","Jennifer Wilson",""],["2027-01-08","Day","Lindsey Shumila",""],["2027-01-08","Day","Alana Ramnauth",""],["2027-01-08","Evening","Karin Love",""],["2027-01-09","Day","Alana Ramnauth",""],["2027-01-09","Evening","Jennifer Wilson",""],["2027-01-11","Day","Lindsey Shumila",""],["2027-01-11","Day","Alana Ramnauth",""],["2027-01-11","Evening","Kylee Barnabe",""],["2027-01-12","Day","Lindsey Shumila",""],["2027-01-12","Day","Alana Ramnauth",""],["2027-01-12","Evening","Daniel Fillion",""],["2027-01-13","Day","Lindsey Shumila",""],["2027-01-13","Day","Alana Ramnauth",""],["2027-01-13","Evening","Jennifer Wilson",""],["2027-01-14","Day","Lindsey Shumila",""],["2027-01-14","Day","Alana Ramnauth",""],["2027-01-14","Evening","Jennifer Wilson",""],["2027-01-15","Day","Lindsey Shumila",""],["2027-01-15","Day","Alana Ramnauth",""],["2027-01-15","Evening","Karin Love",""],["2027-01-16","Evening","Kylee Barnabe",""],["2027-01-17","Day","Alana Ramnauth",""],["2027-01-18","Day","Lindsey Shumila",""],["2027-01-18","Day","Alana Ramnauth",""],["2027-01-18","Evening","Daniel Fillion",""],["2027-01-19","Day","Lindsey Shumila",""],["2027-01-19","Day","Alana Ramnauth",""],["2027-01-19","Evening","Jennifer Wilson",""],["2027-01-20","Day","Lindsey Shumila",""],["2027-01-20","Day","Alana Ramnauth",""],["2027-01-20","Evening","Jennifer Wilson",""],["2027-01-21","Day","Lindsey Shumila",""],["2027-01-21","Day","Alana Ramnauth",""],["2027-01-21","Evening","Daniel Fillion",""],["2027-01-22","Day","Lindsey Shumila",""],["2027-01-22","Day","Alana Ramnauth",""],["2027-01-23","Day","Alana Ramnauth",""],["2027-01-24","Day","Alana Ramnauth",""],["2027-01-25","Day","Lindsey Shumila",""],["2027-01-25","Day","Alana Ramnauth",""],["2027-01-25","Evening","Daniel Fillion",""],["2027-01-26","Day","Lindsey Shumila",""],["2027-01-26","Evening","Karin Love",""],["2027-01-27","Day","Lindsey Shumila",""],["2027-01-27","Day","Alana Ramnauth",""],["2027-01-28","Day","Lindsey Shumila",""],["2027-01-28","Day","Alana Ramnauth",""],["2027-01-28","Evening","Olivia Coneys",""],["2027-01-29","Day","Lindsey Shumila",""],["2027-01-29","Day","Alana Ramnauth",""],["2027-01-30","Day","Alana Ramnauth","(8–4)"],["2027-01-30","Evening","Jennifer Wilson",""],["2027-01-31","Day","Alana Ramnauth",""],["2027-01-31","Evening","Kylee Barnabe",""],["2027-02-01","Day","Lindsey Shumila",""],["2027-02-01","Day","Alana Ramnauth",""],["2027-02-01","Evening","Daniel Fillion",""],["2027-02-02","Day","Lindsey Shumila",""],["2027-02-02","Day","Olivia Coneys",""],["2027-02-02","Evening","Jennifer Wilson",""],["2027-02-03","Day","Lindsey Shumila",""],["2027-02-03","Evening","Daniel Fillion",""],["2027-02-04","Day","Lindsey Shumila",""],["2027-02-04","Day","Alana Ramnauth",""],["2027-02-05","Day","Lindsey Shumila",""],["2027-02-05","Day","Alana Ramnauth",""],["2027-02-05","Evening","Jennifer Wilson",""],["2027-02-06","Day","Alana Ramnauth",""],["2027-02-06","Evening","Jennifer Wilson",""],["2027-02-07","Day","Alana Ramnauth",""],["2027-02-08","Day","Lindsey Shumila",""],["2027-02-08","Day","Alana Ramnauth",""],["2027-02-08","Evening","Daniel Fillion",""],["2027-02-09","Day","Lindsey Shumila",""],["2027-02-09","Day","Alana Ramnauth",""],["2027-02-09","Evening","Karin Love",""],["2027-02-10","Day","Lindsey Shumila",""],["2027-02-10","Day","Alana Ramnauth",""],["2027-02-10","Evening","Karin Love",""],["2027-02-11","Day","Lindsey Shumila",""],["2027-02-11","Day","Alana Ramnauth",""],["2027-02-11","Evening","Kylee Barnabe",""],["2027-02-12","Day","Lindsey Shumila",""],["2027-02-13","Evening","Kylee Barnabe",""],["2027-02-14","Day","Alana Ramnauth",""],["2027-02-14","Evening","Jennifer Wilson",""],["2027-02-15","Day","Alana Ramnauth",""],["2027-02-15","Evening","Jennifer Wilson",""],["2027-02-16","Day","Lindsey Shumila",""],["2027-02-16","Day","Alana Ramnauth",""],["2027-02-16","Evening","Daniel Fillion",""],["2027-02-17","Day","Lindsey Shumila",""],["2027-02-17","Day","Alana Ramnauth",""],["2027-02-17","Evening","Daniel Fillion",""],["2027-02-18","Day","Lindsey Shumila",""],["2027-02-18","Day","Alana Ramnauth",""],["2027-02-18","Evening","Alana Ramnauth",""],["2027-02-19","Day","Lindsey Shumila",""],["2027-02-19","Day","Alana Ramnauth",""],["2027-02-19","Evening","Karin Love",""],["2027-02-21","Evening","Jennifer Wilson",""],["2027-02-22","Day","Lindsey Shumila",""],["2027-02-22","Day","Alana Ramnauth",""],["2027-02-22","Evening","Olivia Coneys",""],["2027-02-23","Day","Lindsey Shumila",""],["2027-02-23","Day","Alana Ramnauth",""],["2027-02-23","Evening","Karin Love",""],["2027-02-24","Day","Lindsey Shumila",""],["2027-02-24","Day","Alana Ramnauth",""],["2027-02-24","Evening","Karin Love",""],["2027-02-25","Day","Lindsey Shumila",""],["2027-02-25","Day","Alana Ramnauth",""],["2027-02-26","Day","Lindsey Shumila",""],["2027-02-26","Day","Alana Ramnauth",""],["2027-02-27","Day","Alana Ramnauth",""],["2027-02-27","Day","Kylee Barnabe",""],["2027-02-28","Day","Kylee Barnabe",""],["2027-02-28","Day","Alana Ramnauth",""]];
const ROSTER_SEED = [
  ['Jennifer Wilson','Jen','PA','jwilson2@sharedhealthmb.ca',30542.20],
  ['Karin Love','Karin','PA','klove@hsc.mb.ca',26843.50],
  ['Jillian Desautels','Jillian','PA','jdesautels4@sharedhealthmb.ca',22421.00],
  ['Daniel Fillion','Dan','PA','dfillion3@sharedhealthmb.ca',20421.50],
  ['Olivia Coneys','Olivia','PA','oconeys@sharedhealthmb.ca',19055.75],
  ['Kylee Barnabe','Kylee','PA','kbarnabe2@sharedhealthmb.ca',12580.50],
  ['Lindsey Shumila','Lindsey (8–4)','PA','lshumila@wrha.mb.ca',11052.50],
  ['Alana Ramnauth','Alana','PA','aramnauth@hsc.mb.ca',8734.00],
  ['Dana Skaritko','Dana','PA','dskaritko2@sharedhealthmb.ca',6056.75],
  ['Caitlin Wachal','Wachal','Resident','cwachal4@wrha.mb.ca','']
];

function migrate() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('MASTER_ID')) throw new Error('Already migrated: ' + props.getProperty('MASTER_ID'));
  const ss = SpreadsheetApp.create('PVCS PA-Resident Master Schedule');
  ss.setSpreadsheetTimeZone(TZ);
  const sh = ss.getSheets()[0].setName('Shifts');
  const rows = [];
  let id = 0;
  const add = function (date, shift, round, status, person, email, at, gave, note) {
    const d = parseISO_(date);
    rows.push([++id, date, shift, label_(d, shift), round, status, person || '', email || '', at || '',
               paOnly_(d, shift) ? 'Y' : '', gave || '', note || '']);
  };
  // Dec 2026 open shifts from the old give-away sheet (live statuses)
  const old = SpreadsheetApp.openById(OLD_PA_CLAIMS_ID).getSheetByName('Shifts').getDataRange().getValues();
  const decMap = {14:['2026-12-14','Day'],15:['2026-12-18','Day'],17:['2026-12-28','Day'],22:['2026-12-15','Day'],
                  23:['2026-12-16','Day'],24:['2026-12-17','Day'],25:['2026-12-27','Day'],30:['2026-12-18','Evening'],
                  26:['2027-01-01','Day'],27:['2027-01-02','Day'],28:['2027-01-03','Day'],29:['2027-01-04','Day']};
  const moved = [];
  for (let i = 1; i < old.length; i++) {
    const m = decMap[Number(old[i][0])];
    if (!m) continue;
    const round = 'Dec 2026';   // Lindsey/Brittany/Siemens give-ups, incl. Brittany's Jan 1–4
    if (String(old[i][2]).toUpperCase() === 'OPEN') {
      add(m[0], m[1], round, 'OPEN', '', '', '', old[i][6], '');
      moved.push(i + 1);
    } else {
      add(m[0], m[1], round, 'CLAIMED', old[i][3], old[i][4], fmt_(old[i][5]), old[i][6], '');
    }
  }
  // Jan–Feb assignments from the seniority round + base schedule
  ASSIGNED_JANFEB.forEach(function (r) { add(r[0], r[1], 'Jan–Feb 2027', 'ASSIGNED', r[2], '', '', '', r[3]); });
  // Second spots on Jan 2 + Jan 3 (no PA scheduled)
  add('2027-01-02', 'Day', 'Jan–Feb 2027', 'OPEN', '', '', '', '', 'no PA scheduled (spot 2 of 2)');
  add('2027-01-03', 'Day', 'Jan–Feb 2027', 'OPEN', '', '', '', '', 'no PA scheduled (spot 2 of 2)');
  // Jan–Feb leftovers from this morning's claim sheet (live statuses)
  const lid = props.getProperty('PA_LEFTOVER_JAN_FEB_2027_SHEET_ID');
  const left = SpreadsheetApp.openById(lid).getSheetByName('Shifts').getDataRange().getValues();
  for (let i = 1; i < left.length; i++) {
    const p = parseLabel_(String(left[i][1]), 2027);
    if (!p) continue;
    const note = (String(left[i][1]).match(/no PA scheduled \(spot \d of 2\)/) || [''])[0];
    if (String(left[i][2]).toUpperCase() === 'CLAIMED') add(p.date, p.shift, 'Jan–Feb 2027', 'CLAIMED', left[i][3], left[i][4], fmt_(left[i][5]), '', note);
    else add(p.date, p.shift, 'Jan–Feb 2027', 'OPEN', '', '', '', '', note);
  }
  sh.getRange('A:L').setNumberFormat('@');
  sh.getRange(1, 1, 1, H.length).setValues([H]).setFontWeight('bold');
  sh.getRange(2, 1, rows.length, H.length).setValues(rows);
  sh.setFrozenRows(1); sh.setColumnWidth(4, 260);
  const w = ss.insertSheet('Windows');
  w.getRange(1, 1, 1, 4).setValues([['Round','Opens','Closes','Who (PA / Resident / Both / None)']]).setFontWeight('bold');
  const now = new Date();
  w.getRange(2, 1, 5, 4).setValues([
    ['Dec 2026', now, at_('2027-01-04 23:59'), 'Both'],
    ['Jan–Feb 2027', now, at_('2026-12-13 23:59'), 'PA'],
    ['Jan–Feb 2027', at_('2026-12-14 00:00'), at_('2026-12-16 23:59'), 'None'],
    ['Jan–Feb 2027', at_('2026-12-17 00:00'), at_('2027-02-28 23:59'), 'Both'],
    ['Give-aways', now, at_('2027-12-31 23:59'), 'PA']]);
  w.getRange('B2:C20').setNumberFormat('yyyy-mm-dd hh:mm');
  w.setColumnWidth(1, 160); w.setColumnWidth(2, 150); w.setColumnWidth(3, 150);
  const ro = ss.insertSheet('Roster');
  ro.getRange(1, 1, 1, 5).setValues([['Name','Website name','Group','Email','Seniority hours']]).setFontWeight('bold');
  ro.getRange(2, 1, ROSTER_SEED.length, 5).setValues(ROSTER_SEED);
  props.setProperty('MASTER_ID', ss.getId());
  // Retire the old rows so they no longer show on the old claim page
  const oldSh = SpreadsheetApp.openById(OLD_PA_CLAIMS_ID).getSheetByName('Shifts');
  moved.forEach(function (r) { oldSh.getRange(r, 3).setValue('MOVED TO MASTER'); });
  Logger.log('master=' + ss.getUrl() + ' rows=' + rows.length + ' moved=' + moved.length);
}

/** Copies any claim made on the old Jan–Feb sheet after migrate() ran. Safe to re-run. */
function reconcile() {
  const lid = PropertiesService.getScriptProperties().getProperty('PA_LEFTOVER_JAN_FEB_2027_SHEET_ID');
  const left = SpreadsheetApp.openById(lid).getSheetByName('Shifts').getDataRange().getValues();
  const sh = shifts_(); const data = rows_(sh); let n = 0;
  for (let i = 1; i < left.length; i++) {
    if (String(left[i][2]).toUpperCase() !== 'CLAIMED') continue;
    const p = parseLabel_(String(left[i][1]), 2027); if (!p) continue;
    const has = data.some(function (r) { return r[C.DATE] === p.date && r[C.SHIFT] === p.shift && r[C.PERSON] === left[i][3]; });
    if (has) continue;
    for (let j = 1; j < data.length; j++) {
      if (data[j][C.DATE] === p.date && data[j][C.SHIFT] === p.shift && data[j][C.STATUS] === 'OPEN') {
        sh.getRange(j + 1, C.STATUS + 1, 1, 4).setValues([['CLAIMED', left[i][3], left[i][4], fmt_(left[i][5])]]);
        data[j][C.STATUS] = 'CLAIMED'; data[j][C.PERSON] = left[i][3]; n++; break;
      }
    }
  }
  Logger.log('reconciled ' + n);
}

/* ---------- helpers ---------- */
function master_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('MASTER_ID')); }
function shifts_() { return master_().getSheetByName('Shifts'); }
/** Every read of the Shifts tab goes through rows_: Sheets turns an appended "2026-12-20" into a real date,
 *  and one Date in the list makes google.script.run return null (page stuck on "Loading…", 2026-12-31). */
function rows_(sh) {
  return sh.getDataRange().getValues().map(function (r) { if (r[C.DATE] instanceof Date) r[C.DATE] = iso_(r[C.DATE]); return r; });
}
/** Append a Shifts row with every cell kept as plain text, so the date is never converted. */
function addShift_(sh, row) {
  const n = sh.getLastRow() + 1; if (n > sh.getMaxRows()) sh.insertRowAfter(sh.getMaxRows());
  sh.getRange(n, 1, 1, row.length).setNumberFormat('@').setValues([row]);
}
function parseISO_(s) { const p = String(s).split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12); }
function iso_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function at_(s) { return Utilities.parseDate(s, TZ, 'yyyy-MM-dd HH:mm'); }
function fmt_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : String(v || ''); }
function hours_(shift) { return shift === 'Day' ? '(0800–1800)' : '(1730–2230)'; }
function label_(d, shift) { return Utilities.formatDate(d, TZ, 'EEE MMM d') + ' — ' + shift + ' ' + hours_(shift); }
function paOnly_(d, shift) { const w = d.getDay(); return shift === 'Day' && w >= 1 && w <= 5; }
function parseLabel_(s, defaultYear) {
  const M = {jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
  const m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})/i);
  if (!m) return null;
  const mon = M[m[1].toLowerCase()], day = Number(m[2]);
  let year = defaultYear;
  if (!year) { const now = new Date(); year = now.getFullYear(); if (mon < now.getMonth() - 2) year++; }
  const shift = /eve/i.test(s) ? 'Evening' : 'Day';
  return { date: iso_(new Date(year, mon, day, 12)), shift: shift };
}
function windowsNow_() {
  const v = master_().getSheetByName('Windows').getDataRange().getValues(); const now = new Date(); const out = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i]; if (!r[0] || !(r[1] instanceof Date) || !(r[2] instanceof Date)) continue;
    if (now >= r[1] && now <= r[2]) out[r[0]] = { who: String(r[3]).trim().toLowerCase(), closes: r[2] };
  }
  return out;
}
function allowed_(win, group) {
  if (!win) return false;
  return win.who === 'both' || win.who === String(group).toLowerCase();
}
function roster_() {
  const v = master_().getSheetByName('Roster').getDataRange().getValues(); const out = [];
  for (let i = 1; i < v.length; i++) if (v[i][0]) out.push({ name: v[i][0], web: v[i][1], group: v[i][2], email: v[i][3], hours: Number(v[i][4]) || 0, row: i + 1 });
  return out;
}

/* ---------- claim page ---------- */
function getState(group) {
  const pas = roster_().filter(function (p) { return p.group === 'PA'; }).map(function (p) { return { name: p.name, email: p.email }; });
  if (!group) return { pas: pas, shifts: [] };
  const win = windowsNow_(); const data = rows_(shifts_()); const out = []; const today = iso_(new Date());
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (r[C.STATUS] !== 'OPEN' || (r[C.DATE] && r[C.DATE] < today)) continue;   // past shifts are never claimable
    const w = win[r[C.ROUND]];
    if (!allowed_(w, group)) continue;
    if (group === 'Resident' && r[C.PAONLY] === 'Y') continue;
    out.push({ id: r[C.ID], date: r[C.DATE], label: r[C.LABEL] + (r[C.NOTE] && String(r[C.NOTE]).charAt(0) !== '(' ? ' — ' + r[C.NOTE] : ''),
               round: r[C.ROUND], closes: Utilities.formatDate(w.closes, TZ, "h:mm a 'on' EEE MMM d") });
  }
  out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.label < b.label ? -1 : 1); });
  return { pas: pas, shifts: out };
}

function claimShift(id, group, name, email) {
  name = String(name || '').trim(); email = String(email || '').trim();
  if (group !== 'PA' && group !== 'Resident') return { ok: false, msg: 'Choose PA or resident first.' };
  if (!name || !email) return { ok: false, msg: 'Enter both your name and your email address.', state: getState(group) };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, msg: "That email address doesn't look right. Check it and try again.", state: getState(group) };
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = shifts_(); const data = rows_(sh); const win = windowsNow_();
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (String(r[C.ID]) !== String(id)) continue;
      if (r[C.STATUS] !== 'OPEN') return { ok: false, msg: 'Sorry, that shift was just claimed by someone else.', state: getState(group) };
      if (r[C.DATE] && r[C.DATE] < iso_(new Date())) return { ok: false, msg: 'That shift has already passed.', state: getState(group) };
      if (!allowed_(win[r[C.ROUND]], group)) return { ok: false, msg: 'That shift is not open to you right now.', state: getState(group) };
      if (group === 'Resident' && r[C.PAONLY] === 'Y') return { ok: false, msg: 'Weekday day shifts are for PAs only.', state: getState(group) };
      const clash = data.some(function (q) {
        return q[C.DATE] === r[C.DATE] && q[C.SHIFT] === r[C.SHIFT] && String(q[C.PERSON]).toLowerCase() === name.toLowerCase() &&
               (q[C.STATUS] === 'ASSIGNED' || q[C.STATUS] === 'CLAIMED');
      });
      if (clash) return { ok: false, msg: 'You are already on that shift (' + r[C.LABEL] + ').', state: getState(group) };
      const stamp = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
      sh.getRange(i + 1, C.STATUS + 1, 1, 4).setValues([['CLAIMED', name, email, stamp]]);
      if (group === 'Resident') addResident_(name, email);
      try {
        MailApp.sendEmail({ to: email, cc: ADMIN_EMAIL, subject: 'PVCS shift confirmed: ' + r[C.LABEL],
          body: name + ',\n\nYou have claimed this PVCS shift:\n\n' + r[C.LABEL] + '\n\nRecorded ' + stamp +
                '. Dr. Harrington has been copied on this confirmation and will add it to the published schedule.' });
      } catch (err) {}
      return { ok: true, msg: 'Confirmed: you have ' + r[C.LABEL] + '. A confirmation email is on its way. You can claim another shift below.', state: getState(group) };
    }
    return { ok: false, msg: 'Shift not found. Reload the page.', state: getState(group) };
  } finally { lock.releaseLock(); }
}

function addResident_(name, email) {
  const ro = master_().getSheetByName('Roster');
  const has = roster_().some(function (p) { return p.name.toLowerCase() === name.toLowerCase(); });
  if (!has) ro.appendRow([name, name.split(/\s+/).pop(), 'Resident', email, '']);
}

function doGet() {
  var html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f4f6f9;margin:0;padding:24px;color:#1f2937}
.card{max-width:600px;margin:0 auto;background:#fff;border:1px solid #dde3ea;border-radius:10px;padding:24px}
h1{font-size:1.25rem;color:#1f3a5f;margin:0 0 4px}p.sub{color:#5a6675;font-size:.9rem;margin:0 0 14px}
.who{display:flex;gap:8px;margin-bottom:12px}.who button{flex:1}
.shift{border:1px solid #dde3ea;border-radius:8px;padding:10px 14px;margin-bottom:8px}.shift b{color:#1f3a5f}
.cl{font-size:.78rem;color:#5a6675}
button{background:#1f3a5f;color:#fff;border:0;border-radius:6px;padding:8px 14px;font-size:.9rem;cursor:pointer}
button.alt{background:#fff;color:#1f3a5f;border:1px solid #1f3a5f}button.on{background:#1f3a5f;color:#fff}
input,select{width:100%;box-sizing:border-box;padding:8px;margin:4px 0 8px;border:1px solid #cbd5e1;border-radius:6px;font-size:.95rem}
label{font-size:.85rem;color:#5a6675}.row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.msg{padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:.92rem}.ok{background:#ecfdf5;border:1px solid #34d399}.bad{background:#fef2f2;border:1px solid #fca5a5}
.empty{color:#5a6675;font-style:italic}#me{display:none;margin-bottom:12px}
</style></head><body><div class="card">
<h1>PVCS &mdash; Open PA &amp; Resident Shifts</h1>
<p class="sub">First come, first served. A shift disappears as soon as someone claims it. Claim as many as you like, one at a time; you will get a confirmation email for each.</p>
<div class="who"><button class="alt" data-g="PA">I am a PA</button><button class="alt" data-g="Resident">I am a resident</button></div>
<div id="me"><div id="nmwrap"></div><label>Email for your confirmation</label><input id="em" type="email" placeholder="name@example.com"></div>
<div id="msg"></div><div id="list"><p class="empty">Choose PA or resident to see the shifts open to you.</p></div>
</div>
<script>
var G=null,PAS=[];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function msg(t,ok){document.getElementById('msg').innerHTML=t?('<div class="msg '+(ok?'ok':'bad')+'">'+esc(t)+'</div>'):'';}
function fail(){document.getElementById('list').innerHTML='<p class="empty">The shifts did not load. Please reload the page and try again.</p>';}
function fillNames(){var n=document.getElementById('nm');if(G!=='PA'||!n||n.options.length>1)return;PAS.forEach(function(p){var o=document.createElement('option');o.textContent=p.name;n.appendChild(o);});}
function render(st){
  if(!st){fail();return;}
  if(st.pas){PAS=st.pas;fillNames();}
  var el=document.getElementById('list');
  if(!st.shifts.length){el.innerHTML='<p class="empty">No shifts are open to you right now.</p>';return;}
  el.innerHTML=st.shifts.map(function(s){return '<div class="shift"><div class="row"><div><b>'+esc(s.label)+'</b><div class="cl">'+esc(s.round)+' &middot; claiming closes '+esc(s.closes)+'</div></div><button data-act="go" data-id="'+s.id+'">Claim</button></div></div>';}).join('');
}
function nameVal(){var n=document.getElementById('nm');return n?n.value:'';}
function setGroup(g){
  G=g;document.querySelectorAll('.who button').forEach(function(b){b.className=b.getAttribute('data-g')===g?'on':'alt';});
  var w=document.getElementById('nmwrap');
  if(g==='PA'){w.innerHTML='<label>Your name</label><select id="nm"><option value="">Choose your name</option>'+PAS.map(function(p){return '<option>'+esc(p.name)+'</option>';}).join('')+'</select>';
    document.getElementById('nm').addEventListener('change',function(){var p=PAS.filter(function(x){return x.name===nameVal();})[0];if(p&&!document.getElementById('em').value)document.getElementById('em').value=p.email;});}
  else w.innerHTML='<label>Your full name</label><input id="nm" placeholder="First and last name">';
  document.getElementById('me').style.display='block';msg('');document.getElementById('list').innerHTML='<p class="empty">Loading&hellip;</p>';
  google.script.run.withFailureHandler(fail).withSuccessHandler(function(st){if(G===g)render(st);}).getState(g);
}
document.querySelector('.who').addEventListener('click',function(ev){var b=ev.target.closest('button');if(b)setGroup(b.getAttribute('data-g'));});
document.getElementById('list').addEventListener('click',function(ev){
  var b=ev.target.closest('button');if(!b||b.getAttribute('data-act')!=='go')return;
  var n=nameVal(),e=document.getElementById('em').value;
  if(!n||!e){msg('Enter your name and email above first.',false);return;}
  msg('Claiming…',true);
  google.script.run.withFailureHandler(function(){msg('Something went wrong. Reload the page to check whether the shift is yours before trying again.',false);}).withSuccessHandler(function(r){if(!r){msg('Something went wrong. Reload the page to check whether the shift is yours before trying again.',false);return;}msg(r.msg,r.ok);if(r.state)render(r.state);}).claimShift(Number(b.getAttribute('data-id')),G,n,e);
});
google.script.run.withSuccessHandler(function(st){if(st){PAS=st.pas;fillNames();}}).getState(null);
</scr` + `ipt></body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle('PVCS — Open Shifts').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- give-away form ---------- */
function installGiveAway() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'onGiveAway') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onGiveAway').forForm(GIVEAWAY_FORM_ID).onFormSubmit().create();
  Logger.log('give-away trigger installed');
}
function onGiveAway(e) {
  const a = {}; e.response.getItemResponses().forEach(function (ir) { a[ir.getItem().getTitle()] = ir.getResponse(); });
  const who = a['Your name'] || 'A PA'; let date = '', which = '', note = '';
  Object.keys(a).forEach(function (k) {
    if (k.indexOf('Date of the shift') === 0) date = String(a[k]);
    else if (k.indexOf('Which shift') === 0) which = String(a[k]);
    else if (k.indexOf('Note') === 0) note = String(a[k]);
  });
  const p = parseLabel_(date + ' ' + which, null) || (/^\d{4}-\d{2}-\d{2}$/.test(date) ? { date: date, shift: /eve/i.test(which) ? 'Evening' : 'Day' } : null);
  const sh = shifts_(); const data = rows_(sh); let label = date + ' — ' + which; let done = false;
  if (p) {
    label = label_(parseISO_(p.date), p.shift);
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (r[C.DATE] === p.date && r[C.SHIFT] === p.shift && String(r[C.PERSON]).toLowerCase() === String(who).toLowerCase() &&
          (r[C.STATUS] === 'ASSIGNED' || r[C.STATUS] === 'CLAIMED')) {
        sh.getRange(i + 1, C.STATUS + 1, 1, 4).setValues([['OPEN', '', '', '']]);
        sh.getRange(i + 1, C.ROUND + 1).setValue('Give-aways');
        sh.getRange(i + 1, C.GAVE + 1).setValue(who); done = true; break;
      }
    }
  }
  if (!done) {
    const ids = data.slice(1).map(function (r) { return Number(r[C.ID]) || 0; });
    const d = p ? parseISO_(p.date) : null;
    addShift_(sh, [Math.max.apply(null, ids.concat([0])) + 1, p ? p.date : '', p ? p.shift : which, label, 'Give-aways', 'OPEN', '', '', '',
                  d && paOnly_(d, p.shift) ? 'Y' : '', who, note]);
  }
  const emails = roster_().filter(function (x) { return x.group === 'PA'; }).map(function (x) { return x.email; });
  try {
    MailApp.sendEmail({ to: ADMIN_EMAIL, bcc: emails.join(','), subject: 'PVCS PA shift available: ' + label,
      body: who + ' is unable to work the following shift:\n\n' + label + (note ? '\n\nNote: ' + note : '') +
            '\n\nFirst come, first served. Claim it here:\n' + CLAIM_URL +
            '\n\nThe shift disappears from that page as soon as someone claims it, and the claimer gets an automatic confirmation.' });
  } catch (err) { Logger.log('mail failed: ' + err); }
}

/* ---------- request-form mismatch warning ---------- */
function installRequestWarning(formId) {
  ScriptApp.newTrigger('onRequestSubmit').forForm(formId).onFormSubmit().create();
  Logger.log('warning trigger installed on ' + formId);
}
function onRequestSubmit(e) {
  let overall = null, sum = 0, n = 0, name = '';
  e.response.getItemResponses().forEach(function (ir) {
    const t = ir.getItem().getTitle(), v = ir.getResponse();
    if (t === 'Your name') name = v;
    else if (t.indexOf('Maximum number of extra shifts') === 0) overall = Number(v);
    else if (t.indexOf('Maximum extra shifts — pay period') === 0) { sum += Number(v) || 0; n++; }
  });
  const to = e.response.getRespondentEmail();
  if (overall === null || !n || sum === overall || !to) return;
  const cap = Math.min(overall, sum);
  const body = (name ? name + ',\n\n' : '') +
    'Thank you for your request. Your pay-period maximums add up to ' + sum + ', but your overall maximum for the period is ' + overall + '.\n\n' +
    'That is fine if it is what you meant: you will be given no more than ' + cap + ' extra shifts, and never more than the maximum you set for any pay period.\n\n' +
    'If you would like to change it, use this link to edit your answers before the deadline:\n' + e.response.getEditResponseUrl() + '\n\nThank you.';
  try { MailApp.sendEmail({ to: to, subject: 'PVCS shift request: please check your maximums', body: body }); } catch (err) {}
}

/* ---------- seniority assignment ---------- */
/** Shifts to be offered in a request round must be rows with Status OFFERED and that Round.
 *  Reads the form responses sheet, assigns by seniority round-robin (one shift per person per turn,
 *  ranked choices first, then "any other" in date order), honours overall + per-pay-period caps,
 *  sets ASSIGNED/OPEN, and writes a "Report — <round>" tab. Responses by non-roster names are ignored. */
function assignRound(round, responsesSheetId) {
  const sh = shifts_(); const data = rows_(sh);
  const resp = SpreadsheetApp.openById(responsesSheetId).getSheets()[0].getDataRange().getValues();
  const hdr = resp[0].map(String); const col = function (s) { return hdr.findIndex(function (h) { return h.indexOf(s) === 0; }); };
  const iName = col('Your name'), iMax = col('Maximum number of extra shifts'), iOther = col('Any other shifts');
  const iPP = hdr.map(function (h, i) { return h.indexOf('Maximum extra shifts — pay period') === 0 ? i : -1; }).filter(function (i) { return i >= 0; });
  const iRank = hdr.map(function (h, i) { return / choice shift$/.test(h) ? i : -1; }).filter(function (i) { return i >= 0; });
  const year = Number(String(data.find(function (r) { return r[C.ROUND] === round; })[C.DATE]).slice(0, 4));
  const anchor = parseISO_(PAY_ANCHOR);
  const pp = function (iso) { return Math.floor(Math.round((parseISO_(iso) - anchor) / 864e5) / 14); };
  const ppStart = Math.min.apply(null, data.filter(function (r) { return r[C.ROUND] === round; }).map(function (r) { return pp(r[C.DATE]); }));
  const roster = roster_(); const seniority = {}; roster.forEach(function (p) { seniority[p.name] = p.hours; });
  const people = [];
  for (let i = 1; i < resp.length; i++) {
    const nm = resp[i][iName]; if (!(nm in seniority)) continue;
    const toKey = function (s) { const p = parseLabel_(String(s), year); return p ? p.date + '|' + p.shift : null; };
    const ranked = iRank.map(function (j) { return toKey(resp[i][j]); }).filter(Boolean);
    const others = String(resp[i][iOther] || '').split(/,\s*(?=[A-Z][a-z]{2} [A-Z][a-z]{2} \d)/).map(toKey).filter(Boolean)
      .sort().filter(function (k) { return ranked.indexOf(k) < 0; });
    people.push({ name: nm, max: Number(resp[i][iMax]) || 0, caps: iPP.map(function (j) { return Number(resp[i][j]) || 0; }),
                  ranked: ranked, list: ranked.concat(others), got: [], used: iPP.map(function () { return 0; }) });
  }
  people.sort(function (a, b) { return seniority[b.name] - seniority[a.name]; });
  const slots = {}; for (let i = 1; i < data.length; i++) if (data[i][C.ROUND] === round && data[i][C.STATUS] === 'OFFERED') {
    const k = data[i][C.DATE] + '|' + data[i][C.SHIFT]; (slots[k] = slots[k] || []).push(i); }
  let any = true;
  while (any) { any = false;
    people.forEach(function (p) {
      if (p.got.length >= p.max) return;
      for (let x = 0; x < p.list.length; x++) {
        const k = p.list[x]; const q = pp(k.split('|')[0]) - ppStart;
        if (!slots[k] || !slots[k].length || p.got.indexOf(k) >= 0 || q < 0 || q >= p.caps.length || p.used[q] >= p.caps[q]) continue;
        const row = slots[k].shift(); data[row][C.STATUS] = 'ASSIGNED'; data[row][C.PERSON] = p.name;
        sh.getRange(row + 1, C.STATUS + 1, 1, 2).setValues([['ASSIGNED', p.name]]);
        p.got.push(k); p.used[q]++; any = true; return;
      }
    });
  }
  Object.keys(slots).forEach(function (k) { slots[k].forEach(function (row) { sh.getRange(row + 1, C.STATUS + 1).setValue('OPEN'); }); });
  const ss = master_(); const name = ('Report — ' + round).slice(0, 90);
  const old = ss.getSheetByName(name); if (old) ss.deleteSheet(old);
  const rep = ss.insertSheet(name);
  const out = [['PA (seniority order)', 'Given', 'Max wanted', 'Sum of pay-period caps', 'Ranked choices given', 'Shifts']];
  people.forEach(function (p) {
    const rk = p.ranked.map(function (k, i) { return p.got.indexOf(k) >= 0 ? '#' + (i + 1) : null; }).filter(Boolean);
    out.push([p.name, p.got.length, p.max, p.caps.reduce(function (a, b) { return a + b; }, 0), rk.length + ' of ' + p.ranked.length + (rk.length ? ' (' + rk.join(', ') + ')' : ''),
              p.got.sort().map(function (k) { const s = k.split('|'); return label_(parseISO_(s[0]), s[1]).replace(/ \(.*\)$/, ''); }).join('; ')]);
  });
  rep.getRange(1, 1, out.length, out[0].length).setValues(out); rep.getRange(1, 1, 1, 6).setFontWeight('bold');
  Logger.log('assigned; report tab ' + name);
}

/* ---------- outputs ---------- */
function openShiftList(round) {
  const data = rows_(shifts_()).slice(1).filter(function (r) { return r[C.ROUND] === round && r[C.STATUS] === 'OPEN'; });
  const fmt = function (r) { return Utilities.formatDate(parseISO_(r[C.DATE]), TZ, 'EEE MMM d'); };
  const ev = data.filter(function (r) { return r[C.SHIFT] === 'Evening'; }).map(fmt);
  const dy = data.filter(function (r) { return r[C.SHIFT] === 'Day'; }).map(fmt);
  Logger.log('Open evening shifts (1730–2230):\n' + ev.join(', ') + '\n\nOpen day shifts (0800–1800):\n' + dy.join(', '));
}

function exportWebsite() {
  const data = rows_(shifts_()).slice(1).filter(function (r) { return r[C.DATE] >= '2027-01-01'; });
  const web = {}; roster_().forEach(function (p) { web[p.name.toLowerCase()] = p.web; });
  const name = function (r) {
    if (r[C.STATUS] === 'OPEN' || r[C.STATUS] === 'OFFERED') return '<span style="color:#c53030;font-weight:700">OPEN</span>';
    let n = web[String(r[C.PERSON]).toLowerCase()] || String(r[C.PERSON]).split(/\s+/).pop();
    if (/^\(.*\)$/.test(r[C.NOTE])) n = n.replace(/ \(.*\)$/, '') + ' ' + r[C.NOTE];
    return n.replace(/–/g, '&ndash;');
  };
  const byDay = {}; data.forEach(function (r) { (byDay[r[C.DATE] + '|' + r[C.SHIFT]] = byDay[r[C.DATE] + '|' + r[C.SHIFT]] || []).push(r); });
  Object.keys(byDay).forEach(function (k) { byDay[k].sort(function (a, b) { return (a[C.STATUS] === 'OPEN') - (b[C.STATUS] === 'OPEN') || a[C.ID] - b[C.ID]; }); });
  const months = {}; data.forEach(function (r) { months[r[C.DATE].slice(0, 7)] = true; });
  let out = '';
  Object.keys(months).sort().forEach(function (ym) {
    const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5)) - 1;
    const first = new Date(y, m, 1, 12), days = new Date(y, m + 1, 0).getDate();
    out += '\n    <h2 class="mt-3">PA &amp; Residents &mdash; ' + Utilities.formatDate(first, TZ, 'MMMM yyyy') + '</h2>\n' +
      '    <p style="font-size:0.85rem;color:#5a6675;margin-bottom:0.75rem"><span style="color:#1f3a5f;font-weight:600">Day</span> = 08:00&ndash;18:00 &nbsp;&middot;&nbsp; <span style="color:#2c7a7b;font-weight:600">Eve</span> = 17:30&ndash;22:30</p>\n' +
      '    <div class="table-wrap">\n      <table class="cal-table">\n        <thead><tr><th>Sun</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th></tr></thead>\n        <tbody>\n';
    let cells = []; for (let i = 0; i < first.getDay(); i++) cells.push('<td style="background:#fafbfc"></td>');
    for (let d = 1; d <= days; d++) {
      const iso = ym + '-' + ('0' + d).slice(-2); const dl = byDay[iso + '|Day'] || [], el = byDay[iso + '|Evening'] || [];
      cells.push('<td style="vertical-align:top;"><div style="font-weight:700;color:#1f3a5f;margin-bottom:3px">' + d + '</div>' +
        (dl.length ? '<div><span style="color:#1f3a5f;font-weight:600">Day:</span> ' + dl.map(name).join(', ') + '</div>' : '<div style="color:#5a6675"><span style="font-weight:600">Day:</span> &mdash;</div>') +
        (el.length ? '<div><span style="color:#2c7a7b;font-weight:600">Eve:</span> ' + el.map(name).join(', ') + '</div>' : '<div style="color:#5a6675"><span style="font-weight:600">Eve:</span> &mdash;</div>') + '</td>');
    }
    while (cells.length % 7) cells.push('<td style="background:#fafbfc"></td>');
    for (let i = 0; i < cells.length; i += 7) out += '        <tr>' + cells.slice(i, i + 7).join('') + '</tr>\n';
    out += '        </tbody>\n      </table>\n    </div>\n';
  });
  const f = DriveApp.getFileById(SITE_FILE_ID); let s = f.getBlob().getDataAsString('UTF-8');
  const a = s.indexOf('<!-- MASTER-CALENDAR:START -->'), b = s.indexOf('<!-- MASTER-CALENDAR:END -->');
  if (a < 0 || b < 0) throw new Error('Markers not found in schedule-pa.html');
  s = s.slice(0, a) + '<!-- MASTER-CALENDAR:START -->' + out + '    ' + s.slice(b);
  s = s.replace(/Last updated: [A-Za-z]+ \d+, \d{4}/, 'Last updated: ' + Utilities.formatDate(new Date(), TZ, 'MMMM d, yyyy'));
  f.setContent(s);
  Logger.log('website calendar written (' + Object.keys(months).length + ' months)');
}


/* ---------- psychiatrist-evening sync (added 2026-12-11) ---------- */
/** PAs are only offered evenings that have a psychiatrist. Every hour, for Jan 1 – Feb 28 2027 only,
 *  any evening that now has a psychiatrist but no PA row in the master sheet gets an OPEN PA evening
 *  slot (round Jan–Feb 2027, so it follows that round's Windows), and Dr. Harrington gets an email.
 *  March onward is left for the next PA scheduling round. */
const PSYCH_SHEETS = ['1uEBiITeaXz70Dfz8Pl6CpR4k0pTmyjmwdh7u1SwhKo0', '17BQkQ4i9ZM_h59QViGYeNZV7CC34wLHC9FZuIflliKQ'];
const SYNC_FROM = '2027-01-01', SYNC_TO = '2027-02-28', SYNC_ROUND = 'Jan–Feb 2027';

function installPsychSync() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncPsychEvenings') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncPsychEvenings').timeBased().everyHours(1).create();
  syncPsychEvenings();
}

function syncPsychEvenings() {
  const covered = {};
  PSYCH_SHEETS.forEach(function (id) {
    const v = SpreadsheetApp.openById(id).getSheetByName('Schedule').getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      const d = v[i][0] instanceof Date ? iso_(v[i][0]) : String(v[i][0]).trim();
      if (d < SYNC_FROM || d > SYNC_TO || String(v[i][1]).trim() !== 'Evening') continue;
      const st = String(v[i][3]).trim().toUpperCase(), who = String(v[i][2]).trim();
      if (st !== 'OPEN' && who && who.toUpperCase() !== 'OPEN') covered[d] = who;
    }
  });
  const sh = shifts_(); const data = rows_(sh);
  const hasEve = {}; data.slice(1).forEach(function (r) { if (r[C.SHIFT] === 'Evening') hasEve[r[C.DATE]] = true; });
  let maxId = 0; data.slice(1).forEach(function (r) { maxId = Math.max(maxId, Number(r[C.ID]) || 0); });
  const added = [];
  Object.keys(covered).sort().forEach(function (d) {
    if (hasEve[d]) return;
    const dt = parseISO_(d);
    addShift_(sh, [String(++maxId), d, 'Evening', label_(dt, 'Evening'), SYNC_ROUND, 'OPEN', '', '', '', '', '', 'psychiatrist now scheduled']);
    added.push(label_(dt, 'Evening') + ' (psychiatrist: ' + covered[d] + ')');
  });
  if (added.length) {
    try {
      MailApp.sendEmail({ to: ADMIN_EMAIL, subject: 'PVCS: ' + added.length + ' PA evening(s) added to the open-shift page',
        body: 'A psychiatrist is now scheduled on these evenings, so a PA evening slot has been added to the open-shift page:\n\n' +
              added.join('\n') + '\n\n' + CLAIM_URL + '\n\nThe website calendar updates the next time exportWebsite runs.' });
    } catch (err) {}
  }
  Logger.log('psych sync: added ' + added.length);
}

/* ---------- resident request round (no seniority) ----------
 * installResidentFormTrigger()  – run once; builds the form automatically at 00:05 Mon Dec 14
 *                                 (after the PA window closes) and emails Mike the links.
 * createResidentRequestForm()   – builds the form now from the OPEN, non-PA-only rows of RES_ROUND.
 * assignResidents()             – after the deadline: even distribution, no seniority,
 *                                 never over a stated max, only ticked shifts, spread out,
 *                                 no day + evening on the same date. Writes "Report — Residents <round>".
 */
const RES_ROUND = 'Jan–Feb 2027';
const RES_DEADLINE_TEXT = '7:00 p.m., Wednesday, December 16, 2026';
function resHours_(shift) { return shift === 'Day' ? '(0800–1700)' : '(1700–2200)'; }
function resLabel_(iso, shift) { return Utilities.formatDate(parseISO_(iso), TZ, 'EEE MMM d') + ' — ' + shift + ' ' + resHours_(shift); }
function residentOpen_() {
  const data = rows_(shifts_()); const out = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    if (r[C.ROUND] === RES_ROUND && r[C.STATUS] === 'OPEN' && r[C.PAONLY] !== 'Y') out.push({ row: i, date: String(r[C.DATE]), shift: r[C.SHIFT] });
  }
  out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.shift < b.shift ? -1 : 1); });
  return out;
}
function installResidentFormTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'createResidentRequestForm') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('createResidentRequestForm').timeBased().at(Utilities.parseDate('2026-12-14 00:05', TZ, 'yyyy-MM-dd HH:mm')).create();
  Logger.log('resident form will be built at 00:05 Mon Dec 14');
}
function createResidentRequestForm() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('RES_FORM_ID')) { Logger.log('form already exists: ' + props.getProperty('RES_FORM_URL')); return; }
  const open = residentOpen_();
  const uniq = function (shift) { const seen = {}; return open.filter(function (s) { return s.shift === shift; })
      .map(function (s) { const n = open.filter(function (q) { return q.date === s.date && q.shift === shift; }).length;
        return resLabel_(s.date, shift) + (n > 1 ? ' (' + n + ' spots)' : ''); })
      .filter(function (l) { if (seen[l]) return false; seen[l] = 1; return true; }); };
  const ev = uniq('Evening'), dy = uniq('Day');
  const form = FormApp.create('Resident Moonlighting Shifts — January & February 2027');
  form.setDescription(
    'For residents wishing to pick up moonlighting shifts at PVCS in January–February 2027.\n\n' +
    'DEADLINE: ' + RES_DEADLINE_TEXT + '.\n\n' +
    'How assignment works: after the deadline, shifts are distributed as evenly as possible among everyone who ' +
    'responds (no seniority), never exceeding your stated maximum, with your shifts spaced out across the period. ' +
    'You will only be assigned shifts you tick, and never a day and an evening on the same date.\n\n' +
    'You will be emailed a copy of your answers with a link to change them any time before the deadline.');
  try { form.setEmailCollectionType(FormApp.EmailCollectionType.RESPONDER_INPUT); } catch (e) { form.setCollectEmail(true); }
  form.setAllowResponseEdits(true);
  form.setLimitOneResponsePerUser(false);
  form.addTextItem().setTitle('Your name').setRequired(true);
  const total = open.length;
  form.addTextItem().setTitle('Maximum number of moonlighting shifts you want this period').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireNumberBetween(1, total).setHelpText('Enter a whole number from 1 to ' + total + '.').build());
  if (ev.length) form.addCheckboxItem().setTitle('Evening shifts you are willing to work').setChoiceValues(ev).setRequired(false);
  if (dy.length) form.addCheckboxItem().setTitle('Day shifts you are willing to work').setChoiceValues(dy).setRequired(false);
  const ss = SpreadsheetApp.create('Resident Moonlighting Shifts — Jan-Feb 2027 (Responses)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  props.setProperties({ RES_FORM_ID: form.getId(), RES_FORM_URL: form.getPublishedUrl(), RES_RESP_ID: ss.getId() });
  const body = 'The resident request form for ' + RES_ROUND + ' is ready.\n\n' +
    'LIVE link (put this in the resident email):\n' + form.getPublishedUrl() + '\n\n' +
    'Edit link (you):\n' + form.getEditUrl() + '\n\nResponses sheet:\n' + ss.getUrl() + '\n\n' +
    total + ' shifts offered:\n\nEvenings (1700–2200):\n' + (ev.join('\n') || 'none') + '\n\nDays (0800–1700):\n' + (dy.join('\n') || 'none') + '\n\n' +
    'One setting has no script method — set it by hand once:\nSettings > Responses > Send responders a copy of their response > Always.';
  MailApp.sendEmail({ to: ADMIN_EMAIL, subject: 'PVCS resident request form ready — ' + RES_ROUND, body: body });
  Logger.log(body);
}
function assignResidents() {
  const props = PropertiesService.getScriptProperties();
  const resp = SpreadsheetApp.openById(props.getProperty('RES_RESP_ID')).getSheets()[0].getDataRange().getValues();
  const hdr = resp[0].map(String); const col = function (s) { return hdr.findIndex(function (h) { return h.indexOf(s) === 0; }); };
  const iName = col('Your name'), iMax = col('Maximum number'), iEv = col('Evening shifts'), iDy = col('Day shifts'), iMail = col('Email');
  const keyOf = function (lbl) { const p = parseLabel_(String(lbl), null); return p ? p.date + '|' + p.shift : null; };
  // latest response per email wins
  const byPerson = {};
  for (let i = 1; i < resp.length; i++) {
    const nm = String(resp[i][iName] || '').trim(); if (!nm) continue;
    const id = String((iMail >= 0 && resp[i][iMail]) || nm).toLowerCase();
    const ticks = [iEv, iDy].filter(function (j) { return j >= 0; })
      .map(function (j) { return String(resp[i][j] || '').split(/,\s*(?=[A-Z][a-z]{2} [A-Z][a-z]{2} \d)/); })
      .reduce(function (a, b) { return a.concat(b); }, []).map(keyOf).filter(Boolean);
    byPerson[id] = { name: nm, email: iMail >= 0 ? resp[i][iMail] : '', max: Number(resp[i][iMax]) || 0, want: ticks, got: [] };
  }
  const people = Object.keys(byPerson).map(function (k) { return byPerson[k]; });
  const sh = shifts_(); const slots = {};
  residentOpen_().forEach(function (s) { const k = s.date + '|' + s.shift; (slots[k] = slots[k] || []).push(s.row); });
  const demand = {}; people.forEach(function (p) { p.want.forEach(function (k) { demand[k] = (demand[k] || 0) + 1; }); });
  const dayN = function (k) { return Math.round(parseISO_(k.split('|')[0]).getTime() / 864e5); };
  const options = function (p) {
    return p.want.filter(function (k) {
      if (!slots[k] || !slots[k].length || p.got.indexOf(k) >= 0) return false;
      return !p.got.some(function (g) { return g.split('|')[0] === k.split('|')[0]; });
    });
  };
  while (true) {
    const live = people.filter(function (p) { return p.got.length < p.max && options(p).length; });
    if (!live.length) break;
    live.sort(function (a, b) { return a.got.length - b.got.length || options(a).length - options(b).length; });
    const p = live[0];
    const best = options(p).map(function (k) {
      const gap = p.got.length ? Math.min.apply(null, p.got.map(function (g) { return Math.abs(dayN(g) - dayN(k)); })) : 999;
      return { k: k, gap: gap, d: demand[k] || 0 };
    }).sort(function (a, b) { return b.gap - a.gap || a.d - b.d || (a.k < b.k ? -1 : 1); })[0];
    const row = slots[best.k].shift();
    sh.getRange(row + 1, C.STATUS + 1, 1, 3).setValues([['ASSIGNED', p.name, p.email]]);
    p.got.push(best.k);
    addResident_(p.name, p.email);
  }
  const ss = master_(); const tab = ('Report — Residents ' + RES_ROUND).slice(0, 90);
  const old = ss.getSheetByName(tab); if (old) ss.deleteSheet(old);
  const rep = ss.insertSheet(tab);
  const out = [['Resident', 'Email', 'Given', 'Max wanted', 'Shifts ticked', 'Shifts']];
  people.forEach(function (p) {
    out.push([p.name, p.email, p.got.length, p.max, p.want.length,
      p.got.sort().map(function (k) { const s = k.split('|'); return resLabel_(s[0], s[1]); }).join('; ')]);
  });
  const left = Object.keys(slots).filter(function (k) { return slots[k].length; }).sort()
    .map(function (k) { const s = k.split('|'); return resLabel_(s[0], s[1]) + (slots[k].length > 1 ? ' ×' + slots[k].length : ''); });
  out.push(['', '', '', '', '', '']); out.push(['Still open', '', left.length, '', '', left.join('; ')]);
  rep.getRange(1, 1, out.length, 6).setValues(out); rep.getRange(1, 1, 1, 6).setFontWeight('bold');
  try { FormApp.openById(props.getProperty('RES_FORM_ID')).setAcceptingResponses(false); } catch (e) {}
  Logger.log('residents assigned; report tab ' + tab);
}

function updateResidentFormDeadline() {
  const f = FormApp.openById(PropertiesService.getScriptProperties().getProperty('RES_FORM_ID'));
  const d = f.getDescription().replace(/DEADLINE: [^\n]*\./, 'DEADLINE: ' + RES_DEADLINE_TEXT + '.');
  f.setDescription(d);
  Logger.log(d);
}

function applyResidentAssignments() {
  const A = [["Sophie Gregoire-Mitha", "gregoi20@myumanitoba.ca", "2027-01-10", "Day"], ["Sophie Gregoire-Mitha", "gregoi20@myumanitoba.ca", "2027-01-23", "Day"], ["Sophie Gregoire-Mitha", "gregoi20@myumanitoba.ca", "2027-02-20", "Day"], ["Will Siemens", "siemensw@myumanitoba.ca", "2027-01-09", "Day"], ["Will Siemens", "siemensw@myumanitoba.ca", "2027-01-17", "Day"], ["Will Siemens", "siemensw@myumanitoba.ca", "2027-01-24", "Day"], ["Will Siemens", "siemensw@myumanitoba.ca", "2027-02-14", "Day"], ["Delanee Hawkins", "hawkin19@myumanitoba.ca", "2027-01-10", "Day"], ["Delanee Hawkins", "hawkin19@myumanitoba.ca", "2027-01-31", "Day"], ["Delanee Hawkins", "hawkin19@myumanitoba.ca", "2027-02-13", "Day"], ["Delanee Hawkins", "hawkin19@myumanitoba.ca", "2027-02-21", "Day"], ["Jules Perez", "perezj@myumanitoba.ca", "2027-01-16", "Day"], ["Jules Perez", "perezj@myumanitoba.ca", "2027-02-06", "Day"], ["Jules Perez", "perezj@myumanitoba.ca", "2027-02-20", "Day"], ["Pietro Cianflone", "cianflop@myumanitoba.ca", "2027-01-16", "Day"], ["Pietro Cianflone", "cianflop@myumanitoba.ca", "2027-01-30", "Day"], ["Pietro Cianflone", "cianflop@myumanitoba.ca", "2027-02-13", "Day"], ["Caitlin Wachal", "cwachal4@wrha.mb.ca", "2027-01-10", "Evening"], ["Caitlin Wachal", "cwachal4@wrha.mb.ca", "2027-02-07", "Day"], ["Caitlin Wachal", "cwachal4@wrha.mb.ca", "2027-02-21", "Day"]];
  const sh = shifts_(); const data = rows_(sh); const used = {}; const miss = [];
  A.forEach(function (a) {
    for (let i = 1; i < data.length; i++) {
      const r = data[i];
      if (used[i] || r[C.ROUND] !== RES_ROUND || r[C.STATUS] !== 'OPEN' || String(r[C.DATE]) !== a[2] || r[C.SHIFT] !== a[3]) continue;
      sh.getRange(i + 1, C.STATUS + 1, 1, 3).setValues([['ASSIGNED', a[0], a[1]]]);
      used[i] = 1; addResident_(a[0], a[1]); return;
    }
    miss.push(a.join(' '));
  });
  const ss = master_(); const tab = 'Report — Residents ' + RES_ROUND;
  const old = ss.getSheetByName(tab); if (old) ss.deleteSheet(old);
  const rep = ss.insertSheet(tab); const by = {};
  A.forEach(function (a) { (by[a[0]] = by[a[0]] || []).push(resLabel_(a[2], a[3])); });
  const out = [['Resident', 'Given', 'Shifts']];
  Object.keys(by).forEach(function (n) { out.push([n, by[n].length, by[n].join('; ')]); });
  rep.getRange(1, 1, out.length, 3).setValues(out); rep.getRange(1, 1, 1, 3).setFontWeight('bold');
  try { FormApp.openById(PropertiesService.getScriptProperties().getProperty('RES_FORM_ID')).setAcceptingResponses(false); } catch (e) {}
  Logger.log('assigned ' + (A.length - miss.length) + ' of ' + A.length + (miss.length ? '; NOT FOUND: ' + miss.join(', ') : ''));
}

function openJanFebNow() {
  const w = master_().getSheetByName('Windows'); const v = w.getDataRange().getValues(); let n = 0;
  for (let i = 1; i < v.length; i++) if (v[i][0] === 'Jan–Feb 2027' && String(v[i][3]).trim().toLowerCase() === 'none') { w.getRange(i + 1, 4).setValue('Both'); n++; }
  Logger.log('windows changed: ' + n + ' | open now: ' + JSON.stringify(windowsNow_()));
}
