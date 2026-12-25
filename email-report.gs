// Paste into script.google.com and change the address below.
const PARENT_EMAIL = 'parent@example.com';

function doPost(e) {
  const report = JSON.parse(e.postData.contents);
  MailApp.sendEmail(PARENT_EMAIL, String(report.subject).slice(0, 150), String(report.text).slice(0, 2000));
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
