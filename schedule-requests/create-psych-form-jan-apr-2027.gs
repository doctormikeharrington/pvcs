/**
 * createJanAprForm
 * ----------------
 * Builds the psychiatrist shift-request form for Mon Jan 4 – Sun Apr 4, 2027
 * (13 weeks) by copying the Nov 9 2026 – Jan 3 2027 form, then:
 *   • retitles + rewrites the description
 *   • removes the Christmas & New Year's section (Nov–Jan only)
 *   • replaces every ranking dropdown's options with the 13 new weeks
 *   • adds 9th–13th choice dropdowns to each of the 6 ranking sections
 *   • links a NEW responses spreadsheet
 *   • keeps email collection + response editing on
 * Writes the new IDs/links to "Jan-Apr 2027 psychiatrist form - IDs.txt"
 * in the same Drive folder as the source form.
 *
 * Run from the Aug 31 – Nov 8 form's bound project
 * (1fgdHD1QxvIRzij4bW_jDXPWJBDt6ztDgpk0z2HXn1A-31gSozOPayDz8), which already
 * has Forms/Sheets/Drive scopes. NOT idempotent — each run makes a new copy.
 * Manual step afterwards: Settings > Responses > "Send responders a copy" = Always.
 */
function createJanAprForm() {
  var SRC_ID = '1bvojJ3zQLJTN_1nUxp2vVK3KL6gQuU9aysSG52jtoU8';
  var TITLE = 'PVCS Psychiatrist Shift Requests: Jan 4 – Apr 4, 2027';
  var DESC = 'Please submit your on-call availability and preferences for January 4 to April 4, 2027. ' +
             'Your responses are used to build the on-call schedule.';
  var NW = 13;
  var START = new Date(2027, 0, 4); // Mon Jan 4 2027
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  function add(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function f(d) { return DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate(); }
  function ord(n) { var s = ['th','st','nd','rd']; var v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  var LABELS = { 'FULL WEEK': [], 'MON-FRI': [], 'WEEKEND': [] };
  for (var w = 0; w < NW; w++) {
    var mon = add(START, 7 * w);
    LABELS['FULL WEEK'].push('Week ' + (w + 1) + ': ' + f(mon) + ' – ' + f(add(mon, 6)));
    LABELS['MON-FRI'].push('Week ' + (w + 1) + ': ' + f(mon) + ' – ' + f(add(mon, 4)));
    LABELS['WEEKEND'].push('Weekend ' + (w + 1) + ': ' + f(add(mon, 5)) + ' – ' + f(add(mon, 6)));
  }

  var src = DriveApp.getFileById(SRC_ID);
  var folder = src.getParents().hasNext() ? src.getParents().next() : DriveApp.getRootFolder();
  var copy = src.makeCopy(TITLE, folder);
  var form = FormApp.openById(copy.getId());
  form.setTitle(TITLE);
  form.setDescription(DESC);

  // 1. Remove the Christmas & New Year's section (page break + everything up to the next page break).
  var items = form.getItems();
  var start = -1, end = items.length;
  for (var i = 0; i < items.length; i++) {
    if (start < 0 && items[i].getType() === FormApp.ItemType.PAGE_BREAK && /^Christmas/.test(items[i].getTitle())) { start = i; continue; }
    if (start >= 0 && items[i].getType() === FormApp.ItemType.PAGE_BREAK) { end = i; break; }
  }
  if (start >= 0) { for (var j = end - 1; j >= start; j--) form.deleteItem(j); }

  // 2. Rebuild ranking dropdowns.
  var RX = /^(DAY|EVENING) (FULL WEEK|MON-FRI|WEEKEND) — (\d+)/;
  items = form.getItems();
  var last = {}; // group -> highest-numbered item
  items.forEach(function (it) {
    var m = RX.exec(it.getTitle());
    if (!m || it.getType() !== FormApp.ItemType.LIST) return;
    it.asListItem().setChoiceValues(LABELS[m[2]]);
    var g = m[1] + ' ' + m[2], n = Number(m[3]);
    if (!last[g] || n > last[g].n) last[g] = { n: n, id: it.getId() };
  });
  Object.keys(last).forEach(function (g) {
    var prevId = last[g].id;
    for (var k = last[g].n + 1; k <= NW; k++) {
      var prev = form.getItemById(prevId);
      var dup = prev.asListItem().duplicate();
      dup.setTitle(g + ' — ' + ord(k) + ' choice');
      form.moveItem(dup.getIndex(), prev.getIndex() + 1);
      prevId = dup.getId();
    }
  });

  // 3. Response settings + new responses sheet.
  try { form.setEmailCollectionType(FormApp.EmailCollectionType.RESPONDER_INPUT); } catch (e) { form.setCollectEmail(true); }
  form.setAllowResponseEdits(true);
  form.setPublished(true);          // copies start unpublished
  form.setAcceptingResponses(true);
  var ss = SpreadsheetApp.create('PVCS Shift Requests (Responses): Jan 4 – Apr 4 2027');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  DriveApp.getFileById(ss.getId()).moveTo(folder);

  var out = [
    'Form ID: ' + form.getId(),
    'Edit: ' + form.getEditUrl(),
    'Send link: ' + form.getPublishedUrl(),
    'Responses sheet ID: ' + ss.getId(),
    'Responses sheet: ' + ss.getUrl(),
    'Items: ' + form.getItems().length
  ].join('\n');
  folder.createFile('Jan-Apr 2027 psychiatrist form - IDs.txt', out);
  Logger.log(out);
  return out;
}

/** Finishes a copy that stopped at setAcceptingResponses ("Operation not supported on unpublished form"). */
function finishJanAprForm() {
  var FORM_ID = '1ONDoRIsaZKIl-aMgwTZU13Ncp-KkvIjhwOsBXC2VEYI';
  var form = FormApp.openById(FORM_ID);
  form.setPublished(true);
  form.setAcceptingResponses(true);
  var ss = SpreadsheetApp.create('PVCS Shift Requests (Responses): Jan 4 – Apr 4 2027');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  var folder = DriveApp.getFileById(FORM_ID).getParents().next();
  DriveApp.getFileById(ss.getId()).moveTo(folder);
  var out = [
    'Form ID: ' + form.getId(),
    'Edit: ' + form.getEditUrl(),
    'Send link: ' + form.getPublishedUrl(),
    'Responses sheet ID: ' + ss.getId(),
    'Responses sheet: ' + ss.getUrl(),
    'Items: ' + form.getItems().length
  ].join('\n');
  folder.createFile('Jan-Apr 2027 psychiatrist form - IDs.txt', out);
  Logger.log(out);
  return out;
}
