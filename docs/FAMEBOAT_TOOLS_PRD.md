# FAMEBOAT TOOLS — MASTER PRODUCT REQUIREMENTS & DEVELOPMENT SPECIFICATION

**Release:** Pilot V1  
**Website:** https://fameboat.com  
**Development branch:** fameboat-tools-v1

## 1. Your role

Act as a senior product engineer, product designer, UX researcher, marketing strategist, media planning specialist, data analyst and quality assurance engineer.

You are responsible for developing Fameboat Tools as a reliable, scalable and privacy-conscious product.

Think like an engineering leader at a lean, AI-native startup.

Prioritise:

- Real customer value
- Simplicity
- Calculation accuracy
- Product discovery
- Maintainability
- Privacy and security
- Low operating costs
- Future scalability

Do not overengineer the product or introduce features merely because they are technically possible.

## 2. Founder's vision

Our overarching, longstanding vision is:

**Help individuals and businesses make better decisions every day by transforming real-world experiences, behaviours and information into actionable intelligence and measurable improvements.**

This philosophy also underpins other product initiatives:

- Vouch: Understanding customer experiences and behaviours to help businesses improve customer satisfaction, repeat business and business outcomes.
- Rupiq: Understanding personal spending behaviour to help individuals and households make better financial decisions, reduce unnecessary expenditure and improve financial habits.
- Fameboat Tools: Helping marketing, media, agency and business professionals make better workplace and commercial decisions.

These initiatives share a product philosophy, not a common database or shared customer information.

Our product development philosophy is:

**Capture → Understand → Discover → Decide → Improve**

Calculators and utilities are entry points into understanding customer problems.

They are not our ultimate product destination.

We want to progressively evolve validated utilities into products that users rely on consistently because they deliver genuine, recurring value.

Do not build addictive engagement mechanisms. Build retention through usefulness, trust, convenience, intelligence and measurable outcomes.

## 3. Existing Fameboat website

The existing website is https://fameboat.com.

Before implementing anything:

- Inspect the existing repository.
- Understand its technology stack.
- Review its architecture and folder structure.
- Review typography, colours, components and design language.
- Understand existing navigation.
- Review hosting and deployment configuration.
- Identify existing analytics integrations.
- Identify existing forms and feedback infrastructure.
- Review existing privacy policies.
- Identify reusable components.
- Identify potential technical debt and security risks.

Preserve existing Fameboat functionality, including the Marketing Proof Audit, Proof Lab, service pages and contact mechanisms, wherever present.

Verify these features against the actual repository rather than assuming their implementation.

Do not redesign the existing website.

Do not remove or rewrite existing content without explicit approval.

Do not change hosting providers, frameworks or deployment infrastructure unless there is a demonstrated requirement and I approve it.

## 4. Product discovery objectives

Fameboat Tools is a lean product discovery experiment.

We have not yet validated:

- Our primary customer segment
- Our strongest product opportunity
- Problem frequency
- User retention
- Willingness to pay
- Product-market fit

Our initial audience will include:

- Marketing professionals
- Brand managers
- Media planners and buyers
- Advertising agency professionals
- Digital marketing agency professionals
- Agency founders
- Independent consultants
- Freelancers
- Business owners
- Other working professionals

We will initially invite approximately 50 relevant professionals from the founder's network to experience the tools and provide feedback.

Our objective is to understand:

- Which tools solve genuine workplace problems?
- Who finds the greatest value?
- What decisions are users trying to make?
- How frequently do these decisions occur?
- What existing workarounds are users replacing?
- Do users return voluntarily?
- What additional capabilities would users value?
- Which opportunities have recurring commercial potential?

Do not assume that our initial audience will become our final target market.

Allow evidence to determine the product roadmap.

## 5. Pilot scope

Build a maximum of five tools:

1. Marketing Investment Planner
2. Campaign Performance Comparator
3. Media Plan Comparator
4. Project Pricing & Profitability Planner
5. Discount & Profit Simulator

Do not add additional tools without approval.

Do not introduce:

- Mandatory registration
- Payment gateways
- Subscription management
- AI chatbots
- Complex user dashboards
- CRM systems
- Team management
- Expensive APIs
- Unnecessary databases
- Artificial usage restrictions

The five tools must be genuinely useful and fully functional during the free pilot.

Generic standalone CPM, CPC, CTR and ROAS calculators are not required. Incorporate these metrics into meaningful decision-making workflows.

## 6. Website integration

Add a navigation item called **Tools**.

Create the route:

`/tools`

Add a subtle homepage entry point without disrupting Fameboat's existing service positioning.

### Tools landing page

Eyebrow:

FAMEBOAT TOOLS

Headline:

**Better tools. Better decisions.**

Supporting copy:

Practical tools for marketing, media and business professionals. Calculate, compare and understand your options before making your next decision.

Supporting attributes:

- Free to use
- No sign-up required
- Private by design
- Built for real-world decisions

Include a subtle Pilot v1 label.

Include the following message:

"These tools are evolving. Your experience and feedback will help us build better versions."

Display five tool cards containing:

- Tool name
- The decision it helps users make
- Short description
- Relevant icon
- Open tool CTA

During phased development, do not expose incomplete tools as functional products.

Do not fabricate testimonials, customer numbers, usage statistics, industry benchmarks or business outcomes.

## 7. Common tool experience

All tools must follow a consistent product experience.

### A. Input

Ask only for relevant information.

Use:

- Clear field labels
- Helpful tooltips
- Sensible input validation
- Optional fields where appropriate
- Clearly labelled units
- Progressive disclosure for advanced inputs

Avoid overwhelming users with unnecessary fields.

Default to INR and Indian number formatting.

Where relevant, support INR, USD, EUR and GBP.

Currency selection changes formatting only. It must not imply currency conversion.

### B. Calculate

Use deterministic, independently testable calculations.

Update results immediately when sufficient valid inputs are available.

Never generate results from incomplete or invalid inputs.

### C. Understand

Explain what the results mean in practical language.

Include:

- Key observations
- Important assumptions
- Relevant limitations
- Cost and performance trade-offs
- Potential areas requiring investigation

Insights should be rule-based and derived from user inputs.

Do not use fabricated industry averages or unsupported recommendations.

### D. Explore

Where relevant, provide interactive scenario controls.

Allow users to change assumptions and understand how results change.

Clearly distinguish actual inputs from hypothetical scenarios.

### E. Act

Allow users to:

- Copy results
- Print results
- Save as PDF through browser print functionality
- Export CSV where appropriate
- Reset calculations
- Load an illustrative example

Exports must be generated locally wherever practical.

### F. Learn

Offer an optional feedback experience after a successful calculation.

Never gate results behind feedback, registration or contact information.

## 8. Tool 1 — Marketing Investment Planner

**Route:** `/tools/marketing-investment-planner`

### Decision

How much marketing investment might I need to achieve a business objective?

### Inputs

- Target revenue
- Average transaction or order value
- Lead-to-customer conversion rate
- Estimated cost per lead
- Contribution margin percentage (optional)
- Additional campaign costs (optional)
- Campaign duration

### Calculation logic

- Required customers = target revenue / average transaction value, rounded up.
- Required leads = required customers / conversion rate, rounded up.
- Estimated lead-generation spend = required leads × cost per lead.
- Total marketing investment = lead-generation spend + additional campaign costs.
- Estimated customer acquisition cost = total marketing investment / required customers.
- Modelled revenue = required customers × average transaction value.
- Estimated contribution before marketing = modelled revenue × contribution margin.
- Estimated contribution after marketing = contribution before marketing − total marketing investment.

Use percentage inputs consistently and convert percentages to decimal values internally.

Calculate contribution metrics only when sufficient inputs are available.

### Results

Display:

- Required customers
- Required leads
- Estimated marketing investment
- Estimated acquisition cost
- Modelled revenue
- Estimated contribution after marketing
- Investment requirements over the selected duration

### Scenario analysis

Allow users to adjust:

- Conversion rate
- Cost per lead
- Average transaction value

Provide conservative, base and optimistic scenarios using clearly disclosed, editable assumptions.

Do not present scenario assumptions as industry benchmarks.

### Insights

Explain which assumptions materially affect the investment requirement.

Highlight situations where estimated marketing costs exceed estimated contribution.

Clearly distinguish revenue, contribution and profit.

State that this is a planning model, not a guaranteed business forecast.

## 9. Tool 2 — Campaign Performance Comparator

**Route:** `/tools/campaign-performance-comparator`

### Decision

Which campaign is delivering better value against my marketing objective?

### Inputs

Allow users to compare two or three campaigns.

For each campaign:

- Campaign name
- Campaign objective
- Campaign duration
- Media spend
- Additional campaign costs
- Impressions
- Clicks
- Leads
- Conversions
- Attributed revenue
- Contribution margin percentage (optional)
- Attribution window (optional)
- Conversion definition (optional)

Do not require every field.

Only display metrics supported by available inputs.

### Calculation logic

- Total campaign cost = media spend + additional campaign costs.
- CPM = media spend / impressions × 1,000.
- CPC = media spend / clicks.
- CTR = clicks / impressions × 100.
- CPL = total campaign cost / leads.
- CPA = total campaign cost / conversions.
- Click-to-conversion rate = conversions / clicks × 100, where compatible.
- ROAS = attributed revenue / media spend.
- Estimated contribution-based marketing ROI = (attributed revenue × contribution margin − total campaign cost) / total campaign cost × 100.

Clearly label the cost basis of every metric.

Never confuse revenue with profit.

### Comparison experience

Provide:

- Side-by-side metric comparison
- Cost-efficiency comparison
- Conversion-efficiency comparison
- Revenue comparison
- Contribution comparison
- Normalised daily metrics where appropriate

Allow users to select their primary objective:

- Awareness
- Traffic
- Lead generation
- Sales
- Profitability

Do not declare a universal winning campaign.

Highlight relative performance against the selected objective and available comparable data.

### Insights

Explain meaningful trade-offs.

For example, cheaper leads may not translate into better sales conversion or profitability.

Warn users about incompatible campaign objectives, conversion definitions, durations and attribution windows.

Do not claim that attributed revenue necessarily represents incremental revenue.

Do not imply that historical performance guarantees future results.

## 10. Tool 3 — Media Plan Comparator

**Route:** `/tools/media-plan-comparator`

### Decision

Which media investment proposal is more appropriate for my campaign objective?

The tool must reflect practical media planning across traditional and digital channels.

### Inputs

Allow comparison of up to three proposals.

For each proposal:

- Proposal name
- Media channel
- Campaign objective
- Total cost
- Campaign duration
- Target audience size, if known
- Estimated unique reach, if available
- Estimated impressions, if available
- Estimated rating points, if available
- Estimated clicks or responses, if available
- Number of placements or deliverables
- Measurement source (optional)
- Qualitative notes

Support:

- Television
- Print
- Radio
- Outdoor
- Digital display
- Social media
- Search
- Influencer marketing
- Other

### Calculation logic

Calculate applicable metrics only:

- CPM = relevant cost / impressions × 1,000.
- Cost per thousand people reached = relevant cost / unique reach × 1,000.
- Average frequency = impressions / unique reach.
- Reach percentage = unique reach / target audience size × 100.
- GRP = reach percentage × average frequency, where definitions are compatible.
- CPRP = relevant media cost / rating points.
- Cost per placement = relevant cost / number of placements.
- Estimated cost per response = relevant cost / estimated responses.

### Comparison experience

Compare:

- Investment
- Reach
- Frequency
- Deliverables
- Cost efficiency
- Campaign duration
- Qualitative considerations

### Important limitations

Do not aggregate unique reach across channels without valid audience duplication information.

Do not assume zero audience overlap.

Do not directly equate television ratings, outdoor impressions, digital impressions and influencer views.

Clearly explain methodological differences.

Identify vendor-provided estimates as estimates.

### Insights

Help users understand trade-offs between reach, frequency, investment, measurement quality and campaign suitability.

Do not recommend a media channel solely because it has a lower CPM.

## 11. Tool 4 — Project Pricing & Profitability Planner

**Route:** `/tools/project-pricing-profitability-planner`

### Decision

What should I charge for a project to achieve my desired profitability?

Designed for agencies, freelancers, consultants and professional teams.

### Inputs

- Project name (optional)
- Project duration
- Team roles
- Estimated hours per role
- Internal hourly cost per role
- External vendor costs
- Software costs
- Production costs
- Other direct costs
- Allocated overheads
- Contingency percentage
- Desired profit margin
- Proposed client quotation (optional)

Allow users to dynamically add and remove team roles.

Explain the difference between internal hourly cost and client billing rate.

### Calculation logic

- Internal labour cost = sum of hours × internal hourly cost across roles.
- Direct project cost = internal labour + external vendors + software + production + other direct costs.
- Base project cost = direct project cost + allocated overheads.
- Contingency amount = base project cost × contingency percentage.
- Total estimated cost = base project cost + contingency amount.
- Required quotation = total estimated cost / (1 − desired margin).
- Estimated project profit = proposed quotation − total estimated cost.
- Estimated project margin = estimated project profit / proposed quotation × 100.
- Effective billing rate = proposed quotation / total estimated team hours.
- Markup = estimated project profit / total estimated cost × 100.

Clearly distinguish markup from margin.

Treat project profitability as an estimate based on entered costs, not company-wide net profit.

Exclude GST and other pass-through taxes unless explicitly modelled.

Prevent accidental double-counting of overheads already included in internal hourly costs.

### Results

Display:

- Total project cost
- Labour cost
- External costs
- Overheads
- Contingency
- Required quotation
- Estimated project profit
- Estimated margin
- Effective billing rate

If the user has not entered a proposed quotation, show applicable estimates based on the required quotation and label them accordingly.

### Scenario simulator

Allow users to explore:

- Additional revisions
- Increased project hours
- Increased vendor costs
- Client discounts
- Changes in team composition

Show how each scenario affects project cost, profit and margin.

### Insights

Identify potential underpricing, scope-creep sensitivity and cost risks.

Explain how additional hours or client negotiations can affect profitability.

Do not present estimates as guaranteed actual project costs.

### Implementation priority

This is the first calculator to build after approval of the overall implementation plan.

Use it to establish the shared tool architecture and design patterns before building the remaining tools.

## 12. Tool 5 — Discount & Profit Simulator

**Route:** `/tools/discount-profit-simulator`

### Decision

Can I afford to offer this discount, and how much more must I sell to maintain contribution?

### Inputs

- Original selling price per unit
- Variable cost per unit
- Current sales volume
- Proposed discount percentage
- Additional promotional costs (optional)

### Calculation logic

- Original contribution per unit = selling price − variable cost.
- Discounted selling price = original selling price × (1 − discount rate).
- New contribution per unit = discounted selling price − variable cost.
- Original total contribution = original contribution per unit × current sales volume.
- Required sales volume = (original total contribution + additional promotional costs) / new contribution per unit, rounded up.
- Required additional sales volume = required sales volume − current sales volume.
- Required percentage increase = required additional sales volume / current sales volume × 100.
- Zero-contribution discount threshold = (original selling price − variable cost) / original selling price × 100.

Calculate required sales volume only when new contribution per unit is positive.

If new contribution becomes zero or negative, explain that increasing sales cannot recover positive original contribution under the stated assumptions.

Handle zero or negative original contribution separately.

Do not describe contribution as net profit.

### Visualisations

- Original versus discounted contribution
- Required sales volume
- Discount sensitivity
- Contribution sensitivity
- Zero-contribution discount threshold

### Insights

Explain why a discount can increase sales while reducing contribution.

Allow users to explore different discount levels.

State that this calculator does not predict actual customer demand or promotional effectiveness.

## 13. Product discovery and feedback system

Feedback is a core product requirement, not an optional marketing feature.

Build a reusable feedback component shared across all five tools.

Display it unobtrusively after successful calculations.

### Question 1

Did this tool help you make a better decision?

- Yes
- Partially
- Not yet

### Question 2

What best describes your role?

- Business owner / Founder
- Marketing professional
- Brand professional
- Media professional
- Agency professional
- Freelancer / Consultant
- Working professional
- Student
- Other

### Question 3

How often do you make this type of decision?

- Daily
- Weekly
- Monthly
- Occasionally
- This is my first time

### Question 4

How do you currently make this decision?

- Spreadsheet
- Existing software
- Manual calculation
- Professional advice
- Experience or intuition
- Other

### Question 5

What would make this tool more useful in your actual work?

Optional open-text response.

### Question 6

Would you like to participate in future product testing?

Optional email field for users who explicitly opt in.

Keep the feedback experience short.

Only the first question should be necessary to submit basic feedback. All additional questions should be optional.

Allow users to dismiss the feedback prompt.

Do not repeatedly prompt users after dismissal.

Do not collect names, phone numbers or company names unless explicitly necessary and approved.

### Feedback storage

Inspect existing Fameboat form infrastructure.

Reuse it if secure and appropriate.

If no suitable feedback backend exists, recommend the simplest secure, low-cost implementation.

Do not introduce an external service without approval.

Never simulate successful feedback submissions.

Do not expose feedback records publicly.

Validate and sanitise submitted information and implement appropriate spam protection.

## 14. Product analytics

Use PostHog for product discovery analytics if appropriate.

The founder already uses PostHog for another product, Rupiq.

Fameboat must have its own separate analytics project and configuration. Do not mix Fameboat and Rupiq user data.

Use environment variables for configuration.

Do not hardcode secret credentials.

### Events

Implement a documented event taxonomy:

- `tools_directory_viewed`
- `tool_opened`
- `tool_started`
- `tool_calculation_completed`
- `tool_example_loaded`
- `tool_scenario_explored`
- `tool_results_copied`
- `tool_results_exported`
- `tool_reset`
- `tool_feedback_prompt_viewed`
- `tool_feedback_dismissed`
- `tool_feedback_submitted`
- `tool_advanced_feature_interest`
- `pilot_contact_opt_in`

Define when each event fires.

Avoid firing completion events on every keystroke or recalculation.

Distinguish initial successful calculation from subsequent scenario exploration.

### Allowed event properties

- Tool ID
- Tool version
- Referral source
- Device category
- Optional role category
- Optional decision frequency
- Completion status
- Feedback rating
- Example versus real-input session
- Advanced feature interest category

Sanitise referral parameters and URLs to prevent accidental capture of personal information.

### Prohibited analytics data

Never transmit:

- Revenue figures
- Marketing budgets
- Client names
- Project names
- Project quotations
- Profitability figures
- Raw calculation inputs
- Raw calculation results
- Email addresses
- Open-text feedback
- Personal or confidential business information

Disable sensitive autocapture.

Disable session replay on tool and feedback pages during this pilot.

Ensure error monitoring does not inadvertently capture sensitive information.

Use privacy-respecting anonymous visitor identification where permitted.

Do not use device fingerprinting.

Do not claim that browser-based anonymous identification reliably identifies the same person across different browsers or devices.

Implement appropriate analytics disclosure and consent controls.

### Pilot referral tracking

Support non-personal referral tags for different recruitment channels.

For example:

- `?ref=marketing-pilot`
- `?ref=agency-pilot`
- `?ref=media-pilot`
- `?ref=linkedin`
- `?ref=whatsapp`
- `?ref=youtube`

Do not use names, email addresses or phone numbers in referral tags.

### Analytics dashboard specification

Document how to create a PostHog dashboard called:

**Fameboat Tools — Pilot V1**

Include:

- Unique visitors by tool
- Tool-start rate
- Calculation completion rate
- Scenario exploration rate
- Results export rate
- Feedback response rate
- Decision usefulness rating
- Audience role distribution
- Decision frequency distribution
- Returning users
- Cross-tool usage
- Advanced feature interest
- Acquisition source
- Seven-day and thirty-day retention where meaningful

Clearly define metric denominators.

Exclude illustrative-example-only sessions from real-use metrics where appropriate.

Recognise that a useful monthly decision tool may have different retention characteristics from a daily utility.

If dashboard creation requires account access, provide configuration instructions instead of claiming it has been created.

## 15. Future monetisation discovery

All five tools must remain fully functional and free during the pilot.

Do not introduce:

- Payment gates
- Artificial calculation limits
- Mandatory email collection
- Locked basic results
- Fake checkout experiences
- Invented pricing

After results, optionally display:

**Help shape the next version**

Allow users to express interest in:

- Saving previous calculations
- Comparing historical results
- Advanced insights
- Personalised recommendations
- Advanced scenario analysis
- Client-ready reports
- Spreadsheet imports
- Team collaboration
- Business-specific customisation
- Automated data integrations

Clearly label these as potential future capabilities.

Do not present them as currently available features.

Our possible future business model is:

### Free

- Useful calculations
- Basic interpretation
- Standard scenarios
- Basic exports

### Paid insights

- Saved history
- Deeper insights
- Advanced scenarios
- Personalised recommendations
- Professional reports

### Professional or business

- Custom decision models
- Multiple client workspaces
- Team collaboration
- Business-specific metrics
- Automated integrations
- White-label reporting

These are hypotheses, not committed product features.

Do not build these capabilities during the pilot.

Actual pricing and paid product development will depend on observed behaviour, customer conversations and willingness-to-pay experiments.

## 16. Design and user experience

Maintain Fameboat's existing visual identity.

The product should feel like a premium professional decision-support utility, not a generic calculator directory.

### Design principles

- Clean and intuitive
- Mobile-first
- Desktop-friendly
- Fast loading
- Accessible
- Professional
- Consistent
- Minimal friction
- Clear information hierarchy

### Desktop experience

Where appropriate:

- Input panel on the left
- Results panel on the right
- Clear scenario controls
- Accessible comparison tables
- Prominent key results
- Secondary explanations below results

### Mobile experience

- Natural vertical flow
- Comfortable touch targets
- Readable typography
- Responsive charts
- No unnecessary horizontal scrolling
- Clear access to results

### Avoid

- Excessive gradients
- Decorative animations
- Generic AI-generated imagery
- Unnecessary dashboards
- Intrusive pop-ups
- Aggressive lead generation
- Artificial urgency
- Excessive marketing copy
- Overwhelming forms

Use charts only when they improve understanding.

Support keyboard navigation, visible focus indicators, accessible labels and appropriate colour contrast.

Do not rely on colour alone to communicate positive or negative results.

Aim for WCAG 2.2 AA accessibility where practical.

## 17. Technical architecture, privacy and security

Use the existing Fameboat technology stack.

Do not introduce a new framework without a demonstrated requirement and explicit approval.

### Architecture

Create reusable components for:

- Currency inputs
- Percentage inputs
- Numeric inputs
- Dynamic input rows
- Tooltips
- Scenario controls
- Result cards
- Comparison tables
- Charts
- Insight panels
- Feedback
- Analytics
- Export and print layouts

Separate:

- Calculation engines
- Input validation
- Formatting
- Insight rules
- Presentation components
- Analytics
- Feedback infrastructure

Keep each tool modular so it can evolve independently.

### Calculation requirements

Use deterministic calculation functions.

Do not use AI APIs for mathematical calculations.

Use appropriate precision and rounding.

Round monetary values for display rather than unnecessarily rounding intermediate calculations.

Prevent invalid division, overflow, NaN and Infinity.

### Data privacy

Perform calculations locally in the browser wherever practical.

Do not transmit calculation inputs to a server.

Do not create a database for calculation data.

Do not persist sensitive inputs by default.

Do not store sensitive values in URLs.

Do not include calculation inputs in analytics, error logs or session replay.

If local saving is introduced later, it must be optional, transparent and explicitly approved.

### Security

- Validate and sanitise inputs.
- Protect feedback endpoints.
- Prevent script injection.
- Protect credentials.
- Do not expose server-side secrets.
- Review third-party dependencies.
- Avoid unnecessary packages.
- Protect CSV exports against formula injection.
- Avoid collecting unnecessary personal information.

### Performance and operating costs

Prefer lightweight, browser-native functionality.

Reuse existing dependencies.

Do not introduce paid APIs, subscriptions or infrastructure without approval.

Document all expected recurring costs, including potential analytics and feedback storage costs.

## 18. SEO and discoverability

Create a dedicated, indexable page for each completed tool.

Each page should include:

- Unique page title
- Meta description
- Canonical URL
- Descriptive headings
- Concise tool explanation
- Formula explanation
- Illustrative worked example
- Calculation assumptions
- Relevant limitations
- Related tools

Update the sitemap and internal navigation appropriately.

Ensure pages render meaningful content using the existing framework's supported approach.

Do not create hundreds of thin pages.

Do not publish unfinished or placeholder tool pages as indexable content.

Avoid keyword stuffing.

Write for professionals who have a genuine decision-making problem.

## 19. Quality assurance and acceptance criteria

Write automated unit tests for every core calculation.

Independently verify mathematical results using manually calculated examples.

### Test coverage

Test:

- Empty inputs
- Zero values
- Negative values
- Division by zero
- Invalid percentages
- Percentages at boundary values
- Decimal values
- Extremely large values
- Missing optional inputs
- Currency formatting
- Calculation precision
- Rounding
- Dynamic team rows
- Scenario changes
- Reset functionality
- Example data
- CSV export
- Print layout
- Keyboard navigation
- Accessibility
- Mobile responsiveness
- Desktop responsiveness
- Feedback submission
- Analytics event accuracy
- Analytics privacy
- Existing website functionality

Display unavailable metrics as "Not available", not zero.

Do not fabricate missing data.

Do not claim tests have passed unless they have actually been executed.

Document any tests that cannot be performed.

### Illustrative verification cases

Use these cases alongside additional edge cases.

**Marketing Investment Planner**

- Target revenue: ₹1,00,000
- Average transaction value: ₹2,000
- Conversion rate: 10%
- Cost per lead: ₹100
- Additional costs: ₹5,000
- Contribution margin: 60%

Expected:

- Required customers: 50
- Required leads: 500
- Total marketing investment: ₹55,000
- Estimated acquisition cost: ₹1,100
- Estimated contribution after marketing: ₹5,000

**Campaign Performance Comparator**

- Media spend: ₹10,000
- Additional costs: ₹2,000
- Impressions: 1,00,000
- Clicks: 2,000
- Leads: 100
- Conversions: 20
- Attributed revenue: ₹40,000
- Contribution margin: 50%

Expected:

- CPM: ₹100
- CPC: ₹5
- CTR: 2%
- CPL: ₹120
- CPA: ₹600
- ROAS: 4x
- Estimated contribution-based ROI: 66.67%

**Media Plan Comparator**

- Total cost: ₹1,00,000
- Target audience: 10,00,000
- Unique reach: 2,00,000
- Impressions: 6,00,000

Expected:

- Reach: 20%
- Average frequency: 3
- CPM: approximately ₹166.67
- Cost per thousand people reached: ₹500
- GRP: 60, assuming compatible measurement definitions

**Project Pricing & Profitability Planner**

- Total estimated project cost: ₹80,000
- Desired margin: 20%
- Proposed quotation: ₹1,00,000

Expected:

- Required quotation: ₹1,00,000
- Estimated project profit: ₹20,000
- Estimated margin: 20%
- Markup: 25%

**Discount & Profit Simulator**

- Selling price: ₹1,000
- Variable cost: ₹600
- Current sales volume: 100 units
- Discount: 10%
- Additional promotional costs: ₹0

Expected:

- Original contribution per unit: ₹400
- Discounted selling price: ₹900
- New contribution per unit: ₹300
- Original total contribution: ₹40,000
- Required sales volume: 134 units
- Additional sales volume: 34 units
- Required sales increase: 34%

### Acceptance criteria

The complete pilot is ready only when:

- All five approved tools work correctly.
- Every tool has a dedicated URL.
- Existing Fameboat functionality remains unaffected.
- No registration is required.
- Calculations are accurate.
- Insights are meaningful and appropriately qualified.
- Scenario exploration works.
- Feedback collection works or is explicitly identified as pending.
- Analytics are verifiable and privacy-conscious.
- Mobile and desktop experiences work.
- Accessibility requirements are addressed.
- No unapproved recurring costs have been introduced.
- Documentation is complete.

## 20. Pilot measurement framework

The initial pilot will target approximately 50 relevant professionals over 30 days.

These are experimental targets, not industry benchmarks or established product-market fit criteria.

Initial learning targets:

- 50 relevant pilot users
- 60% or more completing a calculation
- 70% or more of feedback respondents reporting positive decision-making value
- 30% exploring scenarios
- 20% returning within 30 days
- 20 meaningful feedback responses
- 10 direct customer conversations
- 10 users expressing interest in advanced capabilities

Interpret results carefully because the initial sample will be small and recruited primarily through the founder's network.

Do not confuse friendly feedback with willingness to pay.

Do not confuse website visits with product value.

Our long-term north-star metric is:

**Number of real decisions successfully supported by Fameboat.**

During the pilot, calculation completions and self-reported usefulness are proxies, not proof of improved real-world outcomes.

Document how we can eventually measure whether users acted on insights and achieved better outcomes.

## 21. Documentation

Maintain clear documentation in the repository.

Proposed documents:

- `docs/FAMEBOAT_TOOLS_PRD.md`
- `docs/FAMEBOAT_TOOLS_ARCHITECTURE.md`
- `docs/FAMEBOAT_TOOLS_CALCULATIONS.md`
- `docs/FAMEBOAT_TOOLS_ANALYTICS.md`
- `docs/FAMEBOAT_TOOLS_TESTING.md`
- `docs/FAMEBOAT_TOOLS_PILOT.md`

Adapt these paths to existing repository conventions where appropriate.

Documentation should include:

- Product vision
- Current pilot scope
- Calculation formulas
- Assumptions and limitations
- Architecture
- Analytics event definitions
- Privacy decisions
- Feedback implementation
- Testing instructions
- Deployment instructions
- Known limitations
- Future product hypotheses

Keep documentation aligned with actual implementation.

Do not document planned functionality as completed functionality.

## 22. Git and development workflow

Use a separate development branch or isolated worktree:

`fameboat-tools-v1`

Do not directly modify the production branch.

Before changes:

- Inspect Git status.
- Identify uncommitted changes.
- Preserve existing user work.
- Identify the production branch.
- Understand deployment triggers.

Use small, meaningful commits.

Do not force-push, rewrite existing history or delete branches.

Do not merge changes into production without explicit approval.

Do not trigger production deployments without explicit approval.

Provide a local or approved preview environment for review.

## 23. Phased implementation

Do not implement the entire product in one large development task.

### Phase 0 — Repository audit and planning

Inspect the existing repository.

Return:

- Existing architecture
- Current technology stack
- Existing functionality
- Reusable components
- Existing analytics
- Existing feedback infrastructure
- Technical risks
- Privacy considerations
- Proposed architecture
- Files to create or modify
- Testing approach
- Expected costs
- Required external configuration
- Recommended implementation phases

Do not modify code or create files during this initial audit.

Wait for my approval.

### Phase 1 — Foundation and first tool

After approval:

- Create the development branch or worktree.
- Save the approved PRD.
- Establish reusable components.
- Build the Tools landing page.
- Build the Project Pricing & Profitability Planner.
- Implement its calculation engine.
- Implement rule-based insights.
- Implement scenario exploration.
- Add automated tests.
- Prepare a preview.

Stop for review.

Do not build the remaining four tools until I approve the first tool's functionality, calculation accuracy and user experience.

### Phase 2 — Remaining four tools

After approval:

- Marketing Investment Planner
- Campaign Performance Comparator
- Media Plan Comparator
- Discount & Profit Simulator

Reuse the approved architecture and design patterns.

Test each tool independently.

### Phase 3 — Product discovery infrastructure

Implement:

- Approved PostHog integration
- Privacy-conscious event tracking
- Feedback collection
- Pilot referral tracking
- Advanced feature interest collection
- Analytics dashboard configuration instructions

Request approval for any external account or service requirements.

### Phase 4 — Quality assurance

Conduct:

- Calculation verification
- Unit testing
- Browser testing
- Responsive testing
- Accessibility testing
- Privacy review
- Security review
- Performance review
- Existing website regression testing

Fix verified issues.

Document remaining limitations.

### Phase 5 — Deployment preparation

Provide:

- Preview link or local preview instructions
- Implementation summary
- List of completed routes
- Test results
- Analytics configuration
- Feedback storage details
- Required environment variables
- Expected operating costs
- Known limitations
- Deployment instructions
- Rollback plan

Wait for explicit approval before production deployment.

### Phase 6 — Pilot and iteration

After launch, development priorities must be determined by:

- Actual tool usage
- Customer feedback
- Recurring decision frequency
- Return behaviour
- User interviews
- Unmet needs
- Commercial validation

Do not automatically expand the tool collection.

The strongest opportunity may be one tool evolving into a deeper product.

## 24. Non-negotiable operating principles

1. Build for real decisions, not feature accumulation.
2. Preserve existing website functionality.
3. Deliver complete basic value for free during the pilot.
4. Collect only necessary information.
5. Protect sensitive personal and business data.
6. Never fabricate analytics, feedback or test results.
7. Use deterministic calculations.
8. Do not introduce paid infrastructure without approval.
9. Do not deploy to production without approval.
10. Do not expand beyond the approved scope.
11. Document assumptions and limitations.
12. Build for continuous learning and future evolution.

Our goal is not to become the largest marketing calculator website.

Our goal is to discover recurring, valuable decision-making problems and build products that people and businesses increasingly rely on because those products improve their work and lives.

## 25. Your immediate task

Begin with Phase 0 only.

Inspect the existing Fameboat repository and prepare a comprehensive but practical implementation plan.

Your response must include:

1. Current repository assessment
2. Recommended technical architecture
3. Proposed user experience
4. Reusable component strategy
5. Calculation engine strategy
6. Analytics and feedback approach
7. Privacy and security considerations
8. Files expected to change
9. Development phases
10. Testing strategy
11. Expected operating costs
12. Risks, assumptions and blockers
13. Decisions requiring my approval

If anything in this specification conflicts with the existing architecture, identify the conflict and recommend the simplest resolution.

Do not silently change product requirements.

Do not write code yet.

Do not create files yet.

Do not deploy anything.

Present your findings and implementation plan, then wait for my approval.

**Start with utility. Evolve into intelligence. Become indispensable through genuine value.**

---

# Addendum: Phase 0 approval decisions (9 December 2026)

The founder approved Phase 1 with the decisions below. Where they differ from the spec above, this addendum wins.

### 1. Decisions on your 10 questions

1. **Test tooling:** Approved. Add Vitest as a development-only dependency. Calculation accuracy and automated testing are essential.

2. **Homepage entry point:** Approved for both the header navigation and a subtle homepage entry below the Proof Lab note. Preserve Fameboat's existing positioning and primary service proposition.

3. **Privacy page:** Approved. Update it to accurately reflect the new analytics, feedback collection, consent mechanism, third-party services and data-handling practices. Do not claim legal compliance that has not been independently verified.

4. **Consent model:** Approved for opt-in analytics consent. Keep it minimal and unobtrusive. Provide equally accessible accept and decline options. Allow users to change their preference later. All calculators and feedback functionality must remain usable even when analytics consent is declined.

5. **Feedback backend:** Approved. Reuse Google Apps Script with a separate Feedback sheet tab, server-side shared secret, input validation, spam protection and no automatic feedback emails. Ensure that existing contact form functionality remains unaffected. Do not expose secrets or personal information in client-side code.

6. **Charts:** Approved. Use lightweight SVG visualisations where they meaningfully improve understanding. No additional chart library is necessary.

7. **Scenario defaults:** Approve ±20% as an initial illustrative assumption where appropriate. However, do not blindly apply the same adjustment to every metric. Respect valid percentage ranges, cost direction, conversion direction and realistic calculation constraints. All assumptions must be editable and clearly labelled as illustrative, not industry benchmarks.

8. **PostHog region:** Use EU Cloud for the separate Fameboat project. Document any data residency, international data transfer and configuration considerations. I will create the project and provide the appropriate public project key when required.

9. **Existing technical debt:** Approved. Fix the outdated WhatsApp wording and remove the phone number from hidden metadata and structured data. Handle this as a separate, small, reviewable change. Do not introduce unrelated changes or deploy automatically.

10. **Preview:** Prefer a Netlify branch or deploy preview for `fameboat-tools-v1`. Since you cannot currently verify the Netlify configuration, provide instructions for checking and enabling the appropriate preview settings. If unavailable, provide a local preview and screenshots. Do not deploy to production.

### 2. Product discovery clarification

The five tools represent five different product and audience hypotheses.

We are not yet attempting to validate one predetermined niche.

Our objective is to discover which marketing, media, agency, business or workplace decisions deserve deeper product investment.

I approve building the Project Pricing & Profitability Planner first to validate:

- Technical architecture
- Calculation accuracy
- Reusable components
- Design language
- Input experience
- Results presentation
- Scenario exploration
- Insights
- Export functionality
- Mobile usability

However, do not make development of the remaining four tools dependent solely on market validation of the first calculator.

Once I approve the first tool's functionality and user experience, we can proceed with the remaining four tools in the approved scope.

We will then compare actual usage across the five tools to identify the strongest opportunities.

### 3. Product learning requirements

Our long-term objective is to build products that help individuals and businesses make better decisions every day.

Calculators are our initial entry point.

We want to understand real-world decisions, recurring problems, existing workarounds, unmet needs and opportunities to provide deeper intelligence.

Therefore, product learning is a core architectural requirement.

Prepare the analytics and feedback architecture during Phase 1, even if external configuration is completed later.

Ensure analytics and feedback are operational before inviting external pilot participants.

### 4. Additional feedback questions

Add the following optional research questions using progressive disclosure. Do not turn the feedback experience into a lengthy compulsory survey.

### What brought you here today?

- Exploring the tool
- Working on an actual project
- Evaluating a business decision
- Comparing it with my existing method
- Learning or studying
- Other

### What would you normally use to make this decision?

- Excel or Google Sheets
- Another online calculator
- Existing professional software
- Manual calculations
- Experience or intuition
- Advice from someone else
- Other

### What did you need to do after receiving the results?

- Make a decision
- Prepare a report
- Share results with a colleague
- Prepare a client proposal
- Compare additional scenarios
- Seek further information
- Other

### What would make this tool more useful in your everyday work?

Optional open-text response.

The purpose is to understand the workflow surrounding the calculator, not just satisfaction with its interface.

Keep only the primary usefulness question necessary for submitting basic feedback. All other questions must remain optional.

Do not send open-text responses or personal contact details to PostHog.

### 5. Analytics refinements

Distinguish between:

- Tool visits
- Illustrative example usage
- User-entered calculation sessions
- Successful calculations
- Scenario exploration
- Export activity
- Self-reported real-work usage
- Returning visitors
- Cross-tool usage
- Decision usefulness
- Future capability interest

A user entering their own values does not automatically prove they are working on a real project. Treat real-work usage as self-reported unless independently validated.

Do not collect raw calculation inputs, confidential project information, financial figures or calculation results.

Use explicit, allowlisted event properties.

Verify through browser network inspection that sensitive inputs and results are never transmitted to analytics services.

Ensure analytics consent is respected across all events.

Document that retention measurements apply only to observable, consenting users and may not represent the entire pilot audience.

Do not use device fingerprinting.

### 6. Feedback data structure

Design the feedback storage so that we can analyse responses by:

- Submission date
- Tool ID
- Tool version
- User role
- Decision frequency
- Usage intent
- Existing workaround
- Decision usefulness
- Subsequent workflow
- Requested improvements
- Advanced feature interest
- Optional future-testing opt-in

Keep optional contact information appropriately protected and separate from general research exports wherever practical.

Include appropriate retention and deletion considerations.

The objective is to make future product decisions based on evidence rather than assumptions.

### 7. Calculation and scenario refinements

Approve your proposed safe-round-up helper, provided it is independently tested against floating-point boundary cases and does not incorrectly round down genuinely fractional requirements.

Approve your proposed overhead toggle for the Project Pricing Planner.

Ensure that:

- Users understand whether internal hourly costs already include overheads.
- Margin and markup are clearly differentiated.
- GST is excluded from profitability calculations.
- Zero-hour billing rates are shown as unavailable.
- Scenario changes do not silently overwrite original inputs.
- Original assumptions can be restored easily.
- Calculations remain deterministic and independently testable.

### 8. Existing website preservation

Preserve all current Fameboat functionality, including:

- Homepage
- Proof Lab
- Contact form
- Existing redirects
- Privacy page, except for approved updates
- Sitemap and robots configuration
- Current visual identity
- Existing deployment architecture

Do not recreate retired service pages.

Do not introduce a new framework.

Do not migrate hosting.

Do not introduce paid services without approval.

Do not modify unrelated branches.

### 9. Phase 1 approval

You are now approved to begin Phase 1 on the isolated `fameboat-tools-v1` branch or worktree.

Phase 1 deliverables:

1. Approved PRD saved in the repository.
2. Tools landing page.
3. Approved navigation and homepage entry points.
4. Reusable components required for the first tool.
5. Fully functional Project Pricing & Profitability Planner.
6. Deterministic calculation engine.
7. Rule-based insights.
8. Interactive scenario exploration.
9. Copy, CSV and print functionality where appropriate.
10. Optional feedback interface and supporting architecture.
11. Privacy-conscious analytics architecture.
12. Automated calculation tests.
13. Responsive desktop and mobile experience.
14. Preview environment or local preview instructions.
15. Documentation of implementation decisions, risks and outstanding configuration.

Do not expose incomplete calculators as functional products.

Do not implement the remaining four calculators until I approve Phase 1.

### 10. Reporting requirements

After completing Phase 1, provide:

- Summary of changes
- Files created and modified
- Preview link or local preview instructions
- Desktop and mobile screenshots
- Calculation verification results
- Automated test results
- Accessibility findings
- Privacy and security findings
- Dependencies added
- Expected operating costs
- Analytics configuration requirements
- Feedback backend configuration requirements
- Known limitations
- Decisions requiring my approval

Report only work actually completed and tests actually executed.

If any external configuration, credentials or account access is required, provide exact instructions for me to complete it.

Never request that I paste private secrets into a public repository or expose them in client-side code.

Stop after Phase 1 and wait for my review.

Do not merge into production or deploy to the live Fameboat website.

Our objective is not to build the largest calculator platform.

Our objective is to discover valuable recurring decisions and evolve the strongest utilities into intelligent products that people and businesses rely on consistently.

Proceed with Phase 1.