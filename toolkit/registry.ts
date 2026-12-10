import { CAMPAIGN_TOOL_ID, CAMPAIGN_TOOL_VERSION } from './campaign/engine'
import { DISCOUNT_TOOL_ID, DISCOUNT_TOOL_VERSION } from './discount/engine'
import { MARKETING_TOOL_ID, MARKETING_TOOL_VERSION } from './marketing/engine'
import { MEDIA_TOOL_ID, MEDIA_TOOL_VERSION } from './media/engine'
import { PRICING_TOOL_ID, PRICING_TOOL_VERSION } from './pricing/types'

export type ToolCategory = 'marketing-media' | 'business-profitability'
export const CATEGORIES: { id: ToolCategory; name: string; blurb: string }[] = [
  { id: 'marketing-media', name: 'Marketing & Media Decisions', blurb: 'Plan spend, compare campaigns and weigh media proposals.' },
  { id: 'business-profitability', name: 'Business & Profitability Decisions', blurb: 'Price projects and test discounts against profit.' },
]
export type ToolIcon = 'target' | 'compare' | 'media' | 'pricing' | 'discount'
export interface ToolEntry {
  id: string; slug: string; name: string; decision: string; description: string; icon: ToolIcon; category: ToolCategory
  /** Only 'live' tools get a page and a link. Others are shown as in development, with no page. */
  status: 'live' | 'soon'; version?: string
}

export const TOOLS: ToolEntry[] = [
  { id: MARKETING_TOOL_ID, slug: 'marketing-investment-planner', name: 'Marketing Investment Planner', icon: 'target', category: 'marketing-media', status: 'live', version: MARKETING_TOOL_VERSION,
    decision: 'How much marketing investment might I need to reach a business goal?', description: 'Work backwards from a revenue target to customers, leads and spend.' },
  { id: CAMPAIGN_TOOL_ID, slug: 'campaign-performance-comparator', name: 'Campaign Performance Comparator', icon: 'compare', category: 'marketing-media', status: 'live', version: CAMPAIGN_TOOL_VERSION,
    decision: 'Which campaign is delivering better value against my objective?', description: 'Compare two or three campaigns on cost, conversion and contribution.' },
  { id: MEDIA_TOOL_ID, slug: 'media-plan-comparator', name: 'Media Plan Comparator', icon: 'media', category: 'marketing-media', status: 'live', version: MEDIA_TOOL_VERSION,
    decision: 'Which media proposal suits my campaign objective?', description: 'Compare reach, frequency and cost across traditional and digital proposals.' },
  { id: PRICING_TOOL_ID, slug: 'project-pricing-profitability-planner', name: 'Project Pricing & Profitability Planner', icon: 'pricing', category: 'business-profitability', status: 'live', version: PRICING_TOOL_VERSION,
    decision: 'What should I charge for this project to reach my desired profit?', description: 'Build a quotation from team hours and costs, then test what changes do to profit.' },
  { id: DISCOUNT_TOOL_ID, slug: 'discount-profit-simulator', name: 'Discount & Profit Simulator', icon: 'discount', category: 'business-profitability', status: 'live', version: DISCOUNT_TOOL_VERSION,
    decision: 'Can I afford this discount, and how much more must I sell?', description: 'See how a discount changes contribution and the volume needed to recover it.' },
]

export const toolPath = (slug: string) => `/tools/${slug}`
