/**
 * PA Step 2 (Jan–Feb 2027) — refresh shift options from the LIVE psychiatrist schedule.
 * PAs may only be offered evenings when a psychiatrist is scheduled, so every evening whose
 * psychiatrist Status is OPEN (Schedule tab of either psychiatrist claim sheet) is left out.
 * Re-run any time before the PA email goes out to pick up newly claimed psychiatrist shifts.
 * Added 2026-12-08.
 * 2026-12-08 (evening): Brittany Devaney removed from the name list (leave started early);
 * Jan 2 + Jan 3 days removed (already posted on the PA claim page); deadline set in the description.
 * Live copy: PAStep2Refresh.gs in the 'PVCS Psychiatrist Shift Claims - Jan-Apr 2027' Apps Script project.
 */
function refreshPAStep2FromPsychSchedule() {
  var FORM_ID = '1cHN2qAk45_F3_M5NeDiOnrMlzLzdeVYkdsQtdTHUa68';
  var PSYCH_SHEETS = ['1uEBiITeaXz70Dfz8Pl6CpR4k0pTmyjmwdh7u1SwhKo0',   // Nov 9 – Jan 3
                      '17BQkQ4i9ZM_h59QViGYeNZV7CC34wLHC9FZuIflliKQ'];  // Jan 4 – Apr 4
  var NAMES = ['Kylee Barnabe','Olivia Coneys','Jillian Desautels','Daniel Fillion',
               'Karin Love','Alana Ramnauth','Lindsey Shumila','Dana Skaritko','Jennifer Wilson'];
  var tz = 'America/Winnipeg';
  var open = {};
  PSYCH_SHEETS.forEach(function (id) {
    var v = SpreadsheetApp.openById(id).getSheetByName('Schedule').getDataRange().getValues();
    for (var i = 1; i < v.length; i++) {
      var d = v[i][0];
      var key = (d instanceof Date) ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : String(d).trim();
      if (String(v[i][1]).trim() === 'Evening' && String(v[i][3]).trim().toUpperCase() === 'OPEN') open[key] = true;
    }
  });
  var D = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], M = ['Jan','Feb','Mar'];
  var evenings = [], skipped = [];
  var d = new Date(2027, 0, 1), end = new Date(2027, 1, 28);
  while (d <= end) {
    var label = D[d.getDay()] + ' ' + M[d.getMonth()] + ' ' + d.getDate() + ' — Evening (1730–2230)';
    var key = Utilities.formatDate(d, tz, 'yyyy-MM-dd');
    if (open[key]) skipped.push(label); else evenings.push(label);
    d.setDate(d.getDate() + 1);
  }
  var days = [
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
  ];
  var shifts = evenings.concat(days);
  var form = FormApp.openById(FORM_ID), n = 0;
  form.getItems().forEach(function (it) {
    var t = it.getTitle();
    if (it.getType() === FormApp.ItemType.LIST && t.indexOf('choice shift') > -1) { it.asListItem().setChoiceValues(shifts); n++; }
    if (it.getType() === FormApp.ItemType.CHECKBOX && t.indexOf('Any other shifts') === 0) { it.asCheckboxItem().setChoiceValues(shifts); n++; }
    if (it.getType() === FormApp.ItemType.LIST && /name/i.test(t)) it.asListItem().setChoiceValues(NAMES);
  });
  form.setDescription(form.getDescription().replace(/DEADLINE: .*/, 'DEADLINE: 12:00 noon, Friday, December 11, 2026'));
  var out = 'Questions updated: ' + n + ' | evenings offered: ' + evenings.length + ' | days: ' + days.length +
            ' | evenings LEFT OUT (no psychiatrist): ' + (skipped.length ? skipped.join('; ') : 'none');
  Logger.log(out);
  return out;
}
