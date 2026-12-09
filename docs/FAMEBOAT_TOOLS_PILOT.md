# Pilot: evidence, measurement and preview

Audience: about 50 professionals from the founder's network, 30 days. Learning comes only from what people choose to tell us. There is no analytics.

Evidence: feedback count (target 20 meaningful), share answering Yes or Partially (always reported with respondent count), roles, decision frequency, existing workarounds, requested improvements, future-capability interest, direct conversations (target 10), testing opt-ins.

Not measurable and not to be claimed: unique visitors, completion rates, scenario or export rates, funnels, retention, cross-tool usage. Respondents are self-selected and friendly; do not read interest as willingness to pay.

Questions to ask in conversations: what decision were you making, how often, what do you use today, what did you do with the result, what would you pay to have this done for you.

## Preview
Branch: `fameboat-tools-v1`. In Netlify: Site configuration > Build & deploy > Branches and deploy previews > enable Branch deploys for `fameboat-tools-v1` (or "All branches"). The preview URL is `fameboat-tools-v1--<site-name>.netlify.app`. Add `FEEDBACK_SECRET` for the preview context, or feedback shows an error there. Local: `npm ci && npm run dev`, open `/tools`.

## Phase 2 (all five tools)
Branch `fameboat-tools-v2` (includes everything in v1). The five tools are five separate hypotheses. Feedback records the tool id, so usefulness can be read per tool without any tracking. Treat a tool with very little feedback as untested, not as unwanted.
