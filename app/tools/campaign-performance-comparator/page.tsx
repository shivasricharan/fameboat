import type { Metadata } from 'next'
import CampaignComparator from '@/components/tools/campaign/CampaignComparator'
import ToolPage from '@/components/tools/ToolPage'
import { EXAMPLE_CAMPAIGNS, evaluateCampaigns } from '@/toolkit/campaign/engine'
import { formatMoney } from '@/toolkit/shared/format'

const title = 'Campaign Performance Comparator'
const slug = 'campaign-performance-comparator'
const description = 'Compare two or three marketing campaigns on cost, conversion, revenue and contribution against your objective. See trade-offs and comparability warnings. Free, no sign-up, private.'
export const metadata: Metadata = { title, description, alternates: { canonical: `/tools/${slug}` }, openGraph: { title: `${title} | Fameboat`, description, url: `/tools/${slug}` } }

const o = evaluateCampaigns(EXAMPLE_CAMPAIGNS)
const a = o.status === 'ok' ? o.result.campaigns[0].metrics : null
const m = (v: number | null) => formatMoney(v, 'INR', 2)

export default function Page() {
  return (
    <ToolPage
      title={title} slug={slug} description={description}
      lead="Put two or three campaigns side by side and see which is delivering better value against what you are trying to achieve. Enter what you have; the tool works out only the metrics your figures support, and warns you when the campaigns are not truly comparable."
      formulas={[
        <><b>Total campaign cost</b> = media spend + additional campaign costs.</>,
        <><b>CPM</b> = media spend ÷ impressions × 1,000. <b>CPC</b> = media spend ÷ clicks. <b>CTR</b> = clicks ÷ impressions × 100.</>,
        <><b>CPL</b> = total campaign cost ÷ leads. <b>CPA</b> = total campaign cost ÷ conversions.</>,
        <><b>Click-to-conversion rate</b> = conversions ÷ clicks × 100, left out if conversions exceed clicks.</>,
        <><b>ROAS</b> = attributed revenue ÷ media spend.</>,
        <><b>Contribution-based ROI</b> = (attributed revenue × contribution margin − total campaign cost) ÷ total campaign cost × 100.</>,
        <><b>Per-day figures</b> = totals ÷ duration in days, shown only when you give a duration.</>,
      ]}
      example={a ? <>A search campaign with {m(10000)} of media spend and {m(2000)} of other costs cost {m(a.totalCost)} in total. It produced 100 leads and 20 conversions, so each lead cost {m(a.cpl)} and each conversion {m(a.cpa)}. Its {m(40000)} of attributed revenue is {a.roas}x the media spend, and at a 50% margin it returns about 66.67% on total cost. Set against a second campaign with cheaper leads but fewer sales per lead, the tool shows why the cheapest lead is not always the cheapest customer.</> : null}
      assumptions={[
        'The tool does not declare an overall winner. It highlights relative position on the metrics that matter for the objective you choose.',
        'Attributed revenue is the revenue credited to a campaign. It is not necessarily extra revenue and it is not profit.',
        'Campaigns with different objectives, durations, attribution windows or conversion definitions are not strictly comparable. The tool warns you when it can see this.',
        'Each metric states its cost basis: media spend for CPM, CPC and ROAS; total cost for CPL, CPA and ROI.',
        'Historical performance does not guarantee future results. Amounts exclude GST.',
      ]}
    >
      <CampaignComparator />
    </ToolPage>
  )
}
