import type { Metadata } from 'next'
import MediaComparator from '@/components/tools/media/MediaComparator'
import ToolPage from '@/components/tools/ToolPage'
import { computeMediaMetrics } from '@/toolkit/media/engine'
import { formatMoney, formatNumber } from '@/toolkit/shared/format'

const title = 'Media Plan Comparator'
const slug = 'media-plan-comparator'
const description = 'Compare up to three media proposals across television, print, radio, outdoor, digital, social, search and influencer on reach, frequency and cost. Honest about how channels differ. Free, no sign-up, private.'
export const metadata: Metadata = { title, description, alternates: { canonical: `/tools/${slug}` }, openGraph: { title: `${title} | Fameboat`, description, url: `/tools/${slug}` } }

const demo = computeMediaMetrics({ id: 'x', name: 'Example', channel: 'television', objective: '', totalCost: 100000, durationDays: null, audienceSize: 1000000, uniqueReach: 200000, impressions: 600000, ratingPoints: null, responses: null, placements: null, source: '', notes: '' })
const m = (v: number | null) => formatMoney(v, 'INR', 2)

export default function Page() {
  return (
    <ToolPage
      title={title} slug={slug} description={description}
      lead="Compare media proposals the way a planner would: by reach, frequency and cost, with the limits of each channel’s numbers made plain. Enter what each vendor has quoted and see which figures can fairly be compared and which cannot."
      formulas={[
        <><b>CPM</b> = total cost ÷ impressions × 1,000.</>,
        <><b>Cost per 1,000 people reached</b> = total cost ÷ unique reach × 1,000.</>,
        <><b>Average frequency</b> = impressions ÷ unique reach.</>,
        <><b>Reach</b> = unique reach ÷ target audience size × 100.</>,
        <><b>GRP</b> = reach % × average frequency, where the definitions are compatible.</>,
        <><b>Cost per rating point</b> = total cost ÷ rating points. <b>Cost per placement</b> = total cost ÷ placements. <b>Cost per response</b> = total cost ÷ clicks or responses.</>,
      ]}
      example={<>A proposal costing {formatMoney(100000, 'INR')} that reaches {formatNumber(200000)} of a {formatNumber(1000000)}-strong audience reaches {formatNumber(demo.reachPct, 'INR', 0)}% of it. With {formatNumber(600000)} impressions, each person is exposed {formatNumber(demo.frequency, 'INR', 0)} times on average, so the GRP is {formatNumber(demo.grp, 'INR', 0)}. CPM is {m(demo.cpm)} and reaching a thousand people costs {m(demo.costPerThousandReached)}. A cheaper CPM from a proposal that repeats the ad to the same people is not necessarily a better buy.</>}
      assumptions={[
        'All audience figures are estimates. Vendor-provided numbers are projections, not verified results.',
        'Reach is never added across proposals or channels. Without audience duplication data the combined reach cannot be known, and assuming no overlap would overstate it.',
        'Television ratings, outdoor impressions, digital impressions and influencer views are measured differently and are not equivalent. Cost-efficiency highlights appear only when every compared proposal uses the same channel.',
        'GRP and frequency are shown only where impressions and reach can sensibly be combined.',
        'A lower CPM does not make a channel the right choice. Reach, frequency, measurement quality, audience fit and your objective matter too. Amounts exclude GST.',
      ]}
    >
      <MediaComparator />
    </ToolPage>
  )
}
