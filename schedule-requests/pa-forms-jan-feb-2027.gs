/**
 * PVCS / CRC — PA forms for January–February 2027 (same two-step process as Nov–Dec 2026)
 *
 * STEP 1 — Open Day-Shift Pickup (Lindsey, Alana, Brittany only)
 *   Tick every open day (fewer than two PAs working; Lindsey 8–4 counts as one).
 *   No ranking; each day assigned by random draw among those who ticked it.
 *   Base used: Brittany = PA-1 line, Alana = PA-2 line of the
 *   "Sept 2026–July 2027 PVCS Schedule Template", Lindsey 0800–1600 every
 *   weekday except Jan 1 (New Year's) and Feb 15 (Louis Riel Day). 17 open days.
 *
 * STEP 2 — Additional Shift Request (all 10 PAs)
 *   Name · overall max · max per pay period (5) · 1st–9th choice · "any other" checkboxes.
 *   Shift options now = every evening Jan 1 – Feb 28 (59). After Step 1 is assigned,
 *   put the days still at ONE PA into STEP2_DAY_SHIFTS and run refreshStep2Options().
 *   Assignment: seniority round-robin, honouring overall AND per-pay-period caps.
 *
 * Run buildPAJanFebForms() once (it is first in the file). Both forms get
 * Responder-input email + response editing. "Send responders a copy" = Always
 * must be set by hand in each form's Settings > Responses (no API).
 */
function buildPAJanFebForms() {
  var a = createJF_Step1_();
  var b = createJF_Step2_();
  var out = a.concat([''], b).join('\n');
  Logger.log(out);
  return out;
}

var JF_PA_NAMES = ['Kylee Barnabe','Olivia Coneys','Jillian Desautels','Brittany Devaney','Daniel Fillion',
                   'Karin Love','Alana Ramnauth','Lindsey Shumila','Dana Skaritko','Jennifer Wilson'];
var JF_PICKUP_NAMES = ['Lindsey Shumila','Alana Ramnauth','Brittany Devaney'];

var JF_OPEN_DAYS = [
  'Sat Jan 2 — Day (0800–1800)',  'Sun Jan 3 — Day (0800–1800)',  'Sun Jan 10 — Day (0800–1800)',
  'Sat Jan 16 — Day (0800–1800)', 'Sat Jan 23 — Day (0800–1800)', 'Sun Jan 24 — Day (0800–1800)',
  'Sat Jan 30 — Day (0800–1800)', 'Sun Jan 31 — Day (0800–1800)', 'Sat Feb 6 — Day (0800–1800)',
  'Sun Feb 7 — Day (0800–1800)',  'Sat Feb 13 — Day (0800–1800)', 'Sun Feb 14 — Day (0800–1800)',
  'Mon Feb 15 — Day (0800–1800)', 'Sat Feb 20 — Day (0800–1800)', 'Sun Feb 21 — Day (0800–1800)',
  'Sat Feb 27 — Day (0800–1800)', 'Sun Feb 28 — Day (0800–1800)'
]; // 17

var JF_PAY_PERIODS = [
  'January 1 – January 14, 2027',
  'January 15 – January 28, 2027',
  'January 29 – February 11, 2027',
  'February 12 – February 25, 2027',
  'February 26 – March 11, 2027'
];

// Fill after Step 1 is assigned (days still at one PA), then run refreshStep2Options().
var STEP2_DAY_SHIFTS = [
  'Sat Jan 2 — Day (0800–1800) — no PA scheduled',
  'Sun Jan 3 — Day (0800–1800) — no PA scheduled',
  'Sat Jan 9 — Day (0800–1800)',
  'Sun Jan 10 — Day (0800–1800) — no PA scheduled',
  'Tue Jan 12 — Day (0800–1800)',
  'Sat Jan 16 — Day (0800–1800) — no PA scheduled',
  'Sun Jan 17 — Day (0800–1800)',
  'Sat Jan 23 — Day (0800–1800)',
  'Sun Jan 24 — Day (0800–1800)',
  'Tue Jan 26 — Day (0800–1800)',
  'Sat Jan 30 — Day (0800–1800)',
  'Sun Jan 31 — Day (0800–1800)',
  'Tue Feb 2 — Day (0800–1800)',
  'Wed Feb 3 — Day (0800–1800)',
  'Sat Feb 6 — Day (0800–1800)',
  'Sun Feb 7 — Day (0800–1800)',
  'Fri Feb 12 — Day (0800–1800)',
  'Sat Feb 13 — Day (0800–1800) — no PA scheduled',
  'Sun Feb 14 — Day (0800–1800)',
  'Mon Feb 15 — Day (0800–1800)',
  'Sat Feb 20 — Day (0800–1800) — no PA scheduled',
  'Sun Feb 21 — Day (0800–1800) — no PA scheduled',
  'Sat Feb 27 — Day (0800–1800)',
  'Sun Feb 28 — Day (0800–1800) — no PA scheduled'
]; // 24 days (8 with no PA) — set 2026-12-05 after Step 1:
// only Alana responded (max 13) and was given all 13 days she ticked:
// Jan 11, 18, 19, 20, 27, 28; Feb 4, 5, 10, 11, 18, 19, 27 (Feb 27 still needs a second PA).

/* APPROVED SCHEDULE CHANGES — apply when assigning Step 1 and building STEP2_DAY_SHIFTS
 * (approved by Mike 2026-11-28, after the Step 1 open-day list/PDF went out on Nov 20):
 *  - Sat Jan 16: Alana Ramnauth VACATION. Day now has NO PA scheduled -> 2 PAs needed.
 *      Do not assign Alana. If Step 1 doesn't fill both slots, list the day in Step 2 as
 *      'Sat Jan 16 — Day (0800–1800) — no PA scheduled' (up to two people).
 *  - Sat Jan 30: Alana works 0800–1600 only (shorter shift). She still counts as one PA
 *      (like Lindsey 8–4); the second PA must work the full 0800–1800 so 1600–1800 is covered.
 *      Day stays open for 1 more PA; if unfilled in Step 1, list it in Step 2 as usual.
 */

function jfEvenings_() {
  var D = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], M = ['Jan','Feb','Mar'];
  var out = [], d = new Date(2027, 0, 1), end = new Date(2027, 1, 28);
  while (d <= end) {
    out.push(D[d.getDay()] + ' ' + M[d.getMonth()] + ' ' + d.getDate() + ' — Evening (1730–2230)');
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function jfSettings_(form) {
  try { form.setEmailCollectionType(FormApp.EmailCollectionType.RESPONDER_INPUT); }
  catch (e) { form.setCollectEmail(true); }
  form.setAllowResponseEdits(true);
  form.setLimitOneResponsePerUser(false);
  try { form.setPublished(true); } catch (e) {}
}

function jfNumber_(form, title, help) {
  return form.addTextItem().setTitle(title).setHelpText(help).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireNumberBetween(0, 40)
      .setHelpText('Enter a whole number (0 if you do not want any).').build());
}

function createJF_Step1_() {
  var form = FormApp.create('PVCS PA — Open Day-Shift Pickup — January and February 2027');
  form.setDescription(
    'For Lindsey, Alana and Brittany only. Tick every open day shift (0800–1800) ' +
    'you are willing to pick up — these are the days currently short a second PA. ' +
    'You do not need to rank them; just check every day you would take.\n\n' +
    'Each day is then assigned by random draw among everyone who ticked it.\n\n' +
    'DEADLINE: [SET BEFORE SENDING]\n\n' +
    'You will be emailed a copy of your answers with a link that lets you review ' +
    'and change them any time before the deadline.');
  jfSettings_(form);
  form.addListItem().setTitle('Your name').setChoiceValues(JF_PICKUP_NAMES).setRequired(true);
  jfNumber_(form, 'Maximum number of extra shifts you want this period',
    'Whole number across all of January–February 2027 (enter 0 if none).');
  form.addCheckboxItem().setTitle('Open days you are willing to pick up')
    .setHelpText('Tick the box beside every day you would take. Leave a day unticked if you do not want it.')
    .setChoiceValues(JF_OPEN_DAYS).setRequired(true);
  var ss = SpreadsheetApp.create('PA Open Day-Shift Pickup (Responses) — Jan-Feb 2027');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  try { form.setAcceptingResponses(true); } catch (e) {}
  return ['STEP 1 day pickup', 'Form ID: ' + form.getId(), 'Edit: ' + form.getEditUrl(),
          'Send link: ' + form.getPublishedUrl(), 'Responses: ' + ss.getUrl()];
}

function createJF_Step2_() {
  var form = FormApp.create('PA PVCS — Additional Shift Request Form — January and February 2027');
  form.setDescription(
    'Please submit your requests for additional shifts on the PVCS service for ' +
    'January 1 – February 28, 2027.\n\n' +
    'DEADLINE: [SET BEFORE SENDING]\n\n' +
    'Rank the shifts you would like in order of preference, and tick any other shifts ' +
    'you would be willing to work. Assignment follows the published process: requests ' +
    'are processed in seniority order, rotating one shift at a time, and no one is ' +
    'given more shifts than the maximums they state below.\n\n' +
    'You will be emailed a copy of your answers with a link that lets you review ' +
    'and change them any time before the deadline.');
  jfSettings_(form);
  form.setProgressBar(true);
  form.addListItem().setTitle('Your name').setChoiceValues(JF_PA_NAMES).setRequired(true);
  jfNumber_(form, 'Maximum number of extra shifts you want this period',
    'Across the whole period (January 1 – February 28, 2027).');
  for (var p = 0; p < JF_PAY_PERIODS.length; p++) {
    jfNumber_(form, 'Maximum extra shifts — pay period ' + JF_PAY_PERIODS[p],
      'Your cap for this pay period only. You will never be given more than this, ' +
      'even if your overall maximum is higher.');
  }
  var shifts = jfEvenings_().concat(STEP2_DAY_SHIFTS);
  var ranks = ['1st','2nd','3rd','4th','5th','6th','7th','8th','9th'];
  for (var r = 0; r < ranks.length; r++) {
    form.addListItem().setTitle(ranks[r] + ' choice shift').setChoiceValues(shifts).setRequired(false);
  }
  form.addCheckboxItem().setTitle('Any other shifts you would be willing to work')
    .setChoiceValues(shifts).setRequired(false);
  var ss = SpreadsheetApp.create('PA Additional Shift Requests (Responses) — Jan-Feb 2027');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  try { form.setAcceptingResponses(true); } catch (e) {}
  return ['STEP 2 additional shifts', 'Form ID: ' + form.getId(), 'Edit: ' + form.getEditUrl(),
          'Send link: ' + form.getPublishedUrl(), 'Responses: ' + ss.getUrl(),
          'Shift options: ' + shifts.length];
}

/** After Step 1: fill STEP2_DAY_SHIFTS + STEP2_FORM_ID, then run. Overwrites options. */
var STEP2_FORM_ID = '1cHN2qAk45_F3_M5NeDiOnrMlzLzdeVYkdsQtdTHUa68';
function refreshStep2Options() {
  var form = FormApp.openById(STEP2_FORM_ID);
  var shifts = jfEvenings_().concat(STEP2_DAY_SHIFTS);
  form.getItems().forEach(function (it) {
    var t = it.getTitle();
    if (it.getType() === FormApp.ItemType.LIST && t.indexOf('choice shift') > -1) it.asListItem().setChoiceValues(shifts);
    if (it.getType() === FormApp.ItemType.CHECKBOX && t.indexOf('Any other shifts') === 0) it.asCheckboxItem().setChoiceValues(shifts);
  });
  Logger.log('Options now ' + shifts.length);
}
/** 2026-11-19: Brittany Devaney on mat leave for the coming year — off the schedule.
 *  Step 1 → Lindsey + Alana only, 38 open days (8 with NO PA, flagged). Step 2 → 9 names. */
function updateJanFebForBrittanyLeave() {
  var S1 = '1YsArzYf4xEN9xlhJR4WNjH6q4-GPmNokWnpmuSJC_vY', S2 = '1cHN2qAk45_F3_M5NeDiOnrMlzLzdeVYkdsQtdTHUa68';
  var Z = ' — no PA scheduled';
  var days = ['Fri Jan 1','Sat Jan 2*','Sun Jan 3*','Mon Jan 4','Sat Jan 9','Sun Jan 10*','Mon Jan 11','Tue Jan 12',
    'Sat Jan 16','Sun Jan 17','Mon Jan 18','Tue Jan 19','Wed Jan 20','Sat Jan 23','Sun Jan 24','Tue Jan 26','Wed Jan 27',
    'Thu Jan 28','Sat Jan 30','Sun Jan 31','Tue Feb 2','Wed Feb 3','Thu Feb 4','Fri Feb 5','Sat Feb 6','Sun Feb 7',
    'Wed Feb 10','Thu Feb 11','Fri Feb 12','Sat Feb 13*','Sun Feb 14','Mon Feb 15','Thu Feb 18','Fri Feb 19',
    'Sat Feb 20*','Sun Feb 21*','Sat Feb 27*','Sun Feb 28*'].map(function (s) {
      var z = s.slice(-1) === '*'; return s.replace('*', '') + ' — Day (0800–1800)' + (z ? Z : '');
    });
  var f1 = FormApp.openById(S1);
  f1.setTitle('PVCS PA — Open Day-Shift Pickup — January and February 2027');
  f1.setDescription(
    'For Lindsey and Alana only. Tick every open day shift (0800–1800) you are willing to pick up — ' +
    'these are the days currently short a second PA. Days marked "no PA scheduled" have nobody on, ' +
    'so up to two people can be given that day. You do not need to rank them; just check every day you would take.\n\n' +
    'Each day is then assigned by random draw among everyone who ticked it.\n\n' +
    'DEADLINE: [SET BEFORE SENDING]\n\n' +
    'You will be emailed a copy of your answers with a link that lets you review ' +
    'and change them any time before the deadline.');
  f1.getItems().forEach(function (it) {
    if (it.getType() === FormApp.ItemType.LIST && it.getTitle() === 'Your name')
      it.asListItem().setChoiceValues(['Lindsey Shumila', 'Alana Ramnauth']);
    if (it.getType() === FormApp.ItemType.CHECKBOX && it.getTitle().indexOf('Open days') === 0)
      it.asCheckboxItem().setChoiceValues(days);
  });
  var f2 = FormApp.openById(S2);
  f2.getItems().forEach(function (it) {
    if (it.getType() === FormApp.ItemType.LIST && it.getTitle() === 'Your name')
      it.asListItem().setChoiceValues(['Kylee Barnabe','Olivia Coneys','Jillian Desautels','Daniel Fillion',
        'Karin Love','Alana Ramnauth','Lindsey Shumila','Dana Skaritko','Jennifer Wilson']);
  });
  var out = 'Step 1: ' + days.length + ' days, 2 names. Step 2: 9 names.';
  Logger.log(out); return out;
}
/** 2026-11-20: Brittany works Jan 1 + Jan 4 (wellness days), mat leave from Jan 20 2027.
 *  Step 1 → 36 days (Jan 1, Jan 4 removed), Brittany back on (days before Jan 20 only). Step 2 → 10 names. */
function updateJanFebBrittanyJan20() {
  var S1 = '1YsArzYf4xEN9xlhJR4WNjH6q4-GPmNokWnpmuSJC_vY', S2 = '1cHN2qAk45_F3_M5NeDiOnrMlzLzdeVYkdsQtdTHUa68';
  var Z = ' — no PA scheduled';
  var days = ['Sat Jan 2*','Sun Jan 3*','Sat Jan 9','Sun Jan 10*','Mon Jan 11','Tue Jan 12',
    'Sat Jan 16','Sun Jan 17','Mon Jan 18','Tue Jan 19','Wed Jan 20','Sat Jan 23','Sun Jan 24','Tue Jan 26','Wed Jan 27',
    'Thu Jan 28','Sat Jan 30','Sun Jan 31','Tue Feb 2','Wed Feb 3','Thu Feb 4','Fri Feb 5','Sat Feb 6','Sun Feb 7',
    'Wed Feb 10','Thu Feb 11','Fri Feb 12','Sat Feb 13*','Sun Feb 14','Mon Feb 15','Thu Feb 18','Fri Feb 19',
    'Sat Feb 20*','Sun Feb 21*','Sat Feb 27*','Sun Feb 28*'].map(function (s) {
      var z = s.slice(-1) === '*'; return s.replace('*', '') + ' — Day (0800–1800)' + (z ? Z : '');
    });
  var f1 = FormApp.openById(S1);
  f1.setDescription(
    'For Lindsey, Alana and Brittany only. Tick every open day shift (0800–1800) you are willing to pick up — ' +
    'these are the days currently short a second PA. Days marked "no PA scheduled" have nobody on, ' +
    'so up to two people can be given that day. You do not need to rank them; just check every day you would take.\n\n' +
    'Brittany: only days before your leave begins on January 20 will be assigned to you.\n\n' +
    'Each day is then assigned by random draw among everyone who ticked it.\n\n' +
    'DEADLINE: [SET BEFORE SENDING]\n\n' +
    'You will be emailed a copy of your answers with a link that lets you review ' +
    'and change them any time before the deadline.');
  f1.getItems().forEach(function (it) {
    if (it.getType() === FormApp.ItemType.LIST && it.getTitle() === 'Your name')
      it.asListItem().setChoiceValues(['Lindsey Shumila', 'Alana Ramnauth', 'Brittany Devaney']);
    if (it.getType() === FormApp.ItemType.CHECKBOX && it.getTitle().indexOf('Open days') === 0)
      it.asCheckboxItem().setChoiceValues(days);
  });
  var f2 = FormApp.openById(S2);
  f2.getItems().forEach(function (it) {
    if (it.getType() === FormApp.ItemType.LIST && it.getTitle() === 'Your name')
      it.asListItem().setChoiceValues(['Kylee Barnabe','Olivia Coneys','Jillian Desautels','Brittany Devaney','Daniel Fillion',
        'Karin Love','Alana Ramnauth','Lindsey Shumila','Dana Skaritko','Jennifer Wilson']);
  });
  var out = 'Step 1: ' + days.length + ' days, 3 names. Step 2: 10 names.';
  Logger.log(out); return out;
}
