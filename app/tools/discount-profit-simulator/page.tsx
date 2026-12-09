import type { Metadata } from 'next'
import DiscountSimulator from '@/components/tools/discount/DiscountSimulator'
import ToolPage from '@/components/tools/ToolPage'
import { EXAMPLE_DISCOUNT, evaluateDiscount } from '@/toolkit/discount/engine'
import { formatMoney, formatNumber, formatPercent } from '@/toolkit/shared/format'

const title = 'Discount & Profit Simulator'
const slug = 'discount-profit-simulator'
const description = 'See how a discount changes the contribution you earn on each sale, and how many more units you must sell to make up for it. Free, no sign-up, private.'
export const metadata: Metadata = { title, description, alternates: { canonical: `/tools/${slug}` }, openGraph: { title: `${title} | Fameboat`, description, url: `/tools/${slug}` } }

const o = evaluateDiscount(EXAMPLE_DISCOUNT)
const d = o.status === 'ok' ? o.result : null
const m = (v: number | null) => formatMoney(v, 'INR')

export default function Page() {
  return (
    <ToolPage
      title={title} slug={slug} description={description}
      lead="Find out whether you can afford a discount. Enter your price, your variable cost and your sales, and see what each sale earns after the discount and how many more units you must sell just to earn the same as today."
      formulas={[
        <><b>Original contribution per unit</b> = selling price − variable cost.</>,
        <><b>Discounted price</b> = selling price × (1 − discount). <b>New contribution per unit</b> = discounted price − variable cost.</>,
        <><b>Original total contribution</b> = original contribution per unit × current sales volume.</>,
        <><b>Required sales volume</b> = (original total contribution + promotional costs) ÷ new contribution per unit, rounded up. Calculated only when the new contribution per unit is positive.</>,
        <><b>Additional volume</b> = required volume − current volume. <b>Required increase</b> = additional volume ÷ current volume × 100.</>,
        <><b>Zero-contribution discount</b> = (selling price − variable cost) ÷ selling price × 100.</>,
      ]}
      example={d ? <>A product sells for {m(1000)} with a variable cost of {m(600)}, so each unit earns {m(d.originalContributionPerUnit)}. At 100 units that is {m(d.originalTotalContribution)}. A 10% discount cuts the price to {m(d.discountedPrice)} and the contribution per unit to {m(d.newContributionPerUnit)}, so you need {formatNumber(d.requiredVolume)} units, {formatNumber(d.additionalVolume)} more, an increase of {formatPercent(d.increasePct, 0)} for a 10% price cut. At a {formatPercent(d.zeroContributionDiscountPct, 0)} discount each unit earns nothing, and no volume makes up for it.</> : null}
      assumptions={[
        'Contribution is price minus variable cost. It is not net profit: fixed costs still have to be paid from it.',
        'Variable cost per unit is assumed to stay the same as volume grows. If supply, delivery or support costs rise with volume, you will need more.',
        'The tool tells you what sales you would need. It does not predict customer demand or whether the promotion will work.',
        'If a discount leaves zero or negative contribution per unit, selling more cannot recover the original contribution, and the tool says so instead of showing a volume.',
        'If the product already earns nothing or loses money per unit, there is no positive contribution to protect. Amounts exclude GST.',
      ]}
    >
      <DiscountSimulator />
    </ToolPage>
  )
}
