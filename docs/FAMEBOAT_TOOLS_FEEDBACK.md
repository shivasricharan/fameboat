# Feedback: data structure, setup, retention

Feedback is optional, dismissible, appears after a first successful calculation, and never gates results. Only Q1 is required. Nothing is sent until "Send feedback" is pressed.

## Questions (answers fixed lists, defined once in `toolkit/feedback/options.ts`)
Required: did this tool help you make a better decision (Yes / Partially / Not yet).
Optional: what brought you here; role; how often you make this decision; what you normally use (merged list: spreadsheet, another calculator, professional software, manual, intuition, advice, other); what you needed to do after the results; what would make it more useful (text, 1000 characters); future capability interest (ten ideas, labelled as not yet available); future-testing opt-in with optional email.

**Decision for review:** the spec's "How do you currently make this decision?" and the later "What would you normally use to make this decision?" overlap, so one question with the richer list is used.

## Storage (Google Sheet, via Apps Script)
- **Feedback tab** (safe to export): submitted time (IST), feedback ID, tool, tool version, useful?, role, decision frequency, what brought them, current method, next step, what would help, future interest, opted in?
- **Feedback Contacts tab**: time, feedback ID, email. Only for people who opted in. Keep it out of research exports. For stronger separation, move it to a different spreadsheet later.
- No email is sent for feedback.
- No referral tag, device data, session type or any usage data is collected.

## Setup (you)
1. Apps Script: replace `Code.gs` with the repo version; Project Settings > Script properties > add `FEEDBACK_SECRET` (long random string).
2. Run `setupFeedback()` once, then Deploy > Manage deployments > edit the existing deployment > New version (keeps the same URL).
3. Netlify > Site configuration > Environment variables: add `FEEDBACK_SECRET` (same value). `GOOGLE_SCRIPT_URL` already exists.
4. Redeploy. Submit one test feedback and check the Feedback tab.

## Retention and deletion
- Email addresses: delete when pilot testing ends or on request. `deleteOldFeedbackContacts(90)` removes entries older than 90 days; `deleteFeedbackContact('x@y.com')` removes one person. Both are run by you from the Apps Script editor (or a time-driven trigger you add).
- Feedback answers contain no contact details and may be kept.

## Limits
The rate limit is best-effort per server instance. The shared secret protects the sheet, not the public API route. Open text could contain confidential details despite the warning shown.
