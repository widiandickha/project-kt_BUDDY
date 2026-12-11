/**
 * Penampung jawaban uji coba Stress Buddy di Google Sheets.
 * Tempel seluruh isi file ini di Extensions > Apps Script pada Google Sheet tujuan,
 * lalu Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Setiap kiriman menjadi satu baris; kolom baru otomatis ditambahkan di header.
 */
const SHEET_NAME = "jawaban";

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    data.diterima = new Date().toISOString();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    let header = sheet.getLastColumn() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
    const missing = Object.keys(data).filter((k) => header.indexOf(k) < 0);
    if (missing.length) {
      header = header.concat(missing);
      sheet.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
    sheet.appendRow(header.map((k) => (k in data ? data[k] : "")));
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput("Penampung jawaban Stress Buddy aktif.");
}
