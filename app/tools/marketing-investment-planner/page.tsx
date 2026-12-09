import type { Metadata } from 'next'
import MarketingPlanner from '@/components/tools/marketing/MarketingPlanner'
import ToolPage from '@/components/tools/ToolPage'
import { EXAMPLE_MARKETING, evaluateMarketing } from '@/toolkit/marketing/engine'
import { formatMoney, formatNumber } from '@/toolkit/shared/format'

const title = 'Marketing Investment Planner'
const slug = 'marketing-investment-planner'
const description = 'Work backwards from a revenue target to the customers, leads and marketing spend you may need. Test conversion, cost per lead and order value. Free, no sign-up, private.'
export const metadata: Metadata = { title, description, alternates: { canonical: `/tools/${slug}` }, openGraph: { title: `${title} | Fameboat`, description, url: `/tools/${slug}` } }

// The worked example uses the same engine as the calculator, so the page cannot drift from the maths.
const o = evaluateMarketing(EXAMPLE_MARKETING)
const demo = o.status === 'ok' ? o : null
const m = (v: number | null) => formatMoney(v, 'INR')

export default function Page() {
  return (
    <ToolPage
      title={title} slug={slug} description={description}
      lead="Work out how much marketing you might need to reach a revenue goal. Start from your target and see the customers, leads and spend it implies, what each customer costs to win, and what happens if your assumptions turn out wrong."
      formulas={[
        <><b>Required customers</b> = target revenue ÷ average order value, rounded up.</>,
        <><b>Required leads</b> = required customers ÷ conversion rate, rounded up.</>,
        <><b>Lead-generation spend</b> = required leads × cost per lead.</>,
        <><b>Total marketing investment</b> = lead-generation spend + additional campaign costs.</>,
        <><b>Acquisition cost per customer</b> = total investment ÷ required customers.</>,
        <><b>Modelled revenue</b> = required customers × average order value.</>,
        <><b>Contribution after marketing</b> = modelled revenue × contribution margin − total investment (only when you enter a margin).</>,
      ]}
      example={demo ? <>To earn {m(100000)} from customers who spend {m(2000)} each you need {formatNumber(demo.result.customers)} customers. At a 10% conversion rate that means {formatNumber(demo.result.leads)} leads. At {m(100)} a lead plus {m(5000)} of other costs, the investment is {m(demo.result.totalInvestment)}, or {m(demo.result.cac)} per customer. With a 60% contribution margin the {m(demo.result.contributionBefore)} of contribution leaves {m(demo.result.contributionAfter)} after marketing. That is thin: a small fall in conversion would wipe it out, which is why the tool shows which assumption matters most.</> : null}
      assumptions={[
        'This is a planning model, not a forecast. It shows what you would need to believe for a goal to be reachable.',
        'Revenue, contribution and profit are different things. Contribution is revenue minus the direct cost of delivering it, and it is not net profit.',
        'Customers and leads are rounded up to whole numbers, so modelled revenue can be slightly above your target.',
        'Spend is spread evenly over the duration. Real campaigns rarely spend evenly.',
        'The conservative and optimistic starting values are illustrative, not industry benchmarks. You can change every one of them.',
        'Repeat purchases, referrals and brand effects are not modelled. Amounts exclude GST.',
      ]}
    >
      <MarketingPlanner />
    </ToolPage>
  )
}
