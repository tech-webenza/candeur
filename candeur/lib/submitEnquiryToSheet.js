// Google Apps Script web app that stores enquiry modal submissions (see scripts/enquiry-sheet.gs).
// Paste the /exec URL of the enquiry deployment here (not the register or referral URL).
const SHEET_URL = "https://script.google.com/macros/s/AKfycbxonMEqQMxXsHMJpJMdivMl-aKunLcTkAmOU3RwSv5alMjIVe9UBLZY4WEckyeKQw-I/exec";

export async function submitEnquiryToSheet(data) {
  if (!SHEET_URL.startsWith("https://")) {
    console.warn("Enquiry sheet URL is not set in lib/submitEnquiryToSheet.js");
    return { success: false };
  }

  const response = await fetch(SHEET_URL, {
    method: "POST",
    headers: {
      // Apps Script can't answer a CORS preflight, which application/json would trigger.
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(data),
  });

  const result = await response.json();
  return { success: response.ok && result.success === true, message: result.message };
}
