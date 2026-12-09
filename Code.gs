/**
 * Fameboat — Google Apps Script Web App
 *
 * SETUP INSTRUCTIONS:
 * 1. Go to script.google.com and create a new project
 * 2. Paste this entire file into the editor
 * 3. Run setup() once to create the sheet headers
 * 4. Click Deploy > New deployment > Web App
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the deployment URL
 * 6. Add it to Netlify env vars as GOOGLE_SCRIPT_URL
 */

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = ss.getSheetByName('Leads')
  if (!sheet) sheet = ss.insertSheet('Leads')

  sheet.getRange(1, 1, 1, 7).setValues([[
    'Timestamp', 'Name', 'Phone', 'Email', 'Business', 'Service Interested', 'Message'
  ]])

  sheet.getRange(1, 1, 1, 7)
    .setBackground('#FF5C38')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')

  sheet.setColumnWidths(1, 7, 180)
  sheet.setFrozenRows(1)

  SpreadsheetApp.getUi().alert('Fameboat Leads sheet is ready!')
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents)

    // Fameboat Tools feedback goes to its own tabs and sends no email.
    // Contact-form requests carry no "type" and follow the original path below, unchanged.
    if (data.type === 'feedback') return handleFeedback(data)

    const ss = SpreadsheetApp.getActiveSpreadsheet()
    let sheet = ss.getSheetByName('Leads')
    if (!sheet) sheet = ss.insertSheet('Leads')

    sheet.appendRow([
      new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
      data.name    || '',
      data.phone   || '',
      data.email   || '',
      data.business || '',
      data.service || '',
      data.message || '',
    ])

    // The lead is already saved. An email problem must not report it as lost.
    try {
      sendNotificationEmail(data)
    } catch (mailError) {
      console.error('Lead saved, but the notification email failed: ' + mailError.message)
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON)
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON)
  }
}

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'Fameboat leads script is running.' }))
    .setMimeType(ContentService.MimeType.JSON)
}

function sendNotificationEmail(data) {
  const ownerEmail = Session.getEffectiveUser().getEmail()
  const subject = `🚀 New Lead: ${data.name} — ${data.service || 'General Enquiry'}`
  const body = `
New lead from fameboat.com

Name:     ${data.name}
Phone:    ${data.phone}
Email:    ${data.email || 'Not provided'}
Business: ${data.business || 'Not provided'}
Service:  ${data.service || 'Not specified'}

Message:
${data.message || 'No message provided'}

---
Open your leads sheet to view all enquiries.
  `.trim()

  MailApp.sendEmail(ownerEmail, subject, body)
}

// Run once from the editor to grant permission and confirm that email arrives.
function testEmail() {
  sendNotificationEmail({ name: 'Test lead', email: 'test@example.com', message: 'Email check' })
}


// ───────────────────────── Fameboat Tools feedback ─────────────────────────
// Two tabs, so research exports never include contact details:
//   "Feedback"          anonymous answers (safe to export and analyse)
//   "Feedback Contacts" email addresses of people who opted in to future testing
// One-time setup: Project Settings > Script properties > add FEEDBACK_SECRET (a long random string).
// Use the same value in Netlify as FEEDBACK_SECRET. Then run setupFeedback() once.

const FEEDBACK_HEADERS = ['Submitted (IST)', 'Feedback ID', 'Tool', 'Tool version', 'Useful?', 'Role', 'Decision frequency', 'What brought them', 'Current method', 'Next step', 'What would help', 'Future capability interest', 'Referral tag', 'Session type', 'Opted in to testing']
const CONTACT_HEADERS = ['Submitted (IST)', 'Feedback ID', 'Email']

function setupFeedback() {
  const ss = SpreadsheetApp.getActiveSpreadsheet()
  ensureSheet(ss, 'Feedback', FEEDBACK_HEADERS)
  ensureSheet(ss, 'Feedback Contacts', CONTACT_HEADERS)
  SpreadsheetApp.getUi().alert('Feedback tabs are ready. Remember to set the FEEDBACK_SECRET script property.')
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name)
  if (!sheet) sheet = ss.insertSheet(name)
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold')
    sheet.setFrozenRows(1)
  }
  return sheet
}

function handleFeedback(data) {
  const expected = PropertiesService.getScriptProperties().getProperty('FEEDBACK_SECRET')
  if (!expected || !data.secret || !constantTimeEquals(String(data.secret), expected)) {
    return json({ success: false, error: 'Not authorised' })
  }
  const id = String(data.feedbackId || '')
  if (!id) return json({ success: false, error: 'Missing id' })

  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  try {
    const cache = CacheService.getScriptCache()
    if (cache.get('fb_' + id)) return json({ success: true }) // retry of a saved submission
    const ss = SpreadsheetApp.getActiveSpreadsheet()
    const when = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
    ensureSheet(ss, 'Feedback', FEEDBACK_HEADERS).appendRow([
      when, id, data.tool || '', data.toolVersion || '', data.usefulness || '', data.role || '', data.frequency || '',
      data.intent || '', data.workaround || '', data.nextStep || '', data.improvement || '', data.interests || '',
      data.referral || '', data.sessionType || '', data.futureTesting ? 'yes' : 'no',
    ])
    if (data.futureTesting && data.email) ensureSheet(ss, 'Feedback Contacts', CONTACT_HEADERS).appendRow([when, id, data.email])
    cache.put('fb_' + id, '1', 21600)
    return json({ success: true })
  } catch (err) {
    return json({ success: false, error: err.message })
  } finally {
    lock.releaseLock()
  }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}

function constantTimeEquals(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

// Retention: run from the editor, or add a monthly time-driven trigger.
// Removes opted-in email addresses older than the given number of days (default 90). Feedback answers are kept.
function deleteOldFeedbackContacts(days) {
  const keepDays = days || 90
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Feedback Contacts')
  if (!sheet || sheet.getLastRow() < 2) return 0
  const cutoff = Date.now() - keepDays * 86400000
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues()
  // Dates are stored as en-IN text (dd/mm/yyyy, hh:mm:ss). Parse them back.
  let removed = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    const m = String(rows[i][0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
    if (m && new Date(+m[3], +m[2] - 1, +m[1]).getTime() < cutoff) { sheet.deleteRow(i + 2); removed++ }
  }
  return removed
}

// Deletion request: run deleteFeedbackContact('person@example.com') from the editor.
function deleteFeedbackContact(email) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Feedback Contacts')
  if (!sheet || sheet.getLastRow() < 2) return 0
  const rows = sheet.getRange(2, 3, sheet.getLastRow() - 1, 1).getValues()
  let removed = 0
  for (let i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][0]).toLowerCase() === String(email).toLowerCase()) { sheet.deleteRow(i + 2); removed++ }
  }
  return removed
}
