// Google Apps Script that stores enquiry modal (Download Brochure / plans) submissions
// in a Google Sheet. The Salesforce API still receives every lead; this is a copy.
// It runs inside Google, not in this project. Setup:
//
//   1. Create a sheet at https://sheets.new, then open Extensions > Apps Script.
//   2. Replace the editor contents with this file and save.
//   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
//   4. Copy the web app URL into SHEET_URL in lib/submitEnquiryToSheet.js.
//   5. Run npm run build and deploy the site.
//
// After changing this script: Deploy > Manage deployments > Edit > New version.
// The URL stays the same.

const SHEET_NAME = "Enquiries";
const HEADERS = [
  "Submitted At",
  "Name",
  "Mobile",
  "Email",
  "Price Range",
  "Consent",
  "UTM Source",
  "UTM Medium",
  "UTM Campaign",
  "UTM Term",
  "UTM Content",
  "GCLID",
  "Page URL",
];

// Request keys for the UTM / GCLID columns, in the same order as HEADERS.
const ATTRIBUTION_KEYS = ["utmSource", "utmMedium", "utmCampaign", "utmTerm", "utmContent", "gclid"];

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (error) {
    return respond(false, "Invalid request.");
  }

  // The endpoint is public, so the form's rules are enforced again here.
  const name = text(data.name, 100);
  const phone = text(data.phone, 10);
  const email = text(data.email, 254);
  const priceRange = text(data.priceRange, 60);
  const consent = data.consent === true;

  if (
    name.length < 2 ||
    !/^[6-9]\d{9}$/.test(phone) ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) ||
    !priceRange ||
    !consent
  ) {
    return respond(false, "Please check your details and try again.");
  }

  // Keeps simultaneous submissions from overwriting the same row.
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    getSheet().appendRow([
      new Date(),
      safe(name),
      phone,
      safe(email),
      safe(priceRange),
      "Yes",
      ...ATTRIBUTION_KEYS.map((key) => safe(text(data[key], 255))),
      safe(cleanPageUrl(data.pageUrl)),
    ]);
    return respond(true, "Saved.");
  } catch (error) {
    console.error(error);
    return respond(false, "Unable to submit your details. Please try again.");
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else if (sheet.getRange(1, HEADERS.length).getValue() !== HEADERS[HEADERS.length - 1]) {
    // Existing sheet from before the UTM columns: add the new headers to row 1.
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight("bold");
  }
  return sheet;
}

// The page the form was submitted from (full URL incl. utm_* / gclid). Anything that is
// not a public http(s) URL, such as localhost, is stored as an empty cell.
function cleanPageUrl(value) {
  const url = text(value, 2000);
  const match = url.match(/^https?:\/\/([^\/?#:]+)/i);
  if (!match) return "";
  const host = match[1].toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
  ) {
    return "";
  }
  return url;
}

function text(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

// Stops submitted text like =IMPORTXML(...) from running as a formula in the sheet.
// Price ranges such as ">₹2 Cr" are not affected (">" is not a formula prefix).
function safe(value) {
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function respond(success, message) {
  return ContentService.createTextOutput(JSON.stringify({ success, message })).setMimeType(
    ContentService.MimeType.JSON
  );
}
