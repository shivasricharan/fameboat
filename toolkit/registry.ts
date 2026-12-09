import { PRICING_TOOL_ID, PRICING_TOOL_VERSION } from './pricing/types'

export type ToolIcon = 'target' | 'compare' | 'media' | 'pricing' | 'discount'
export interface ToolEntry {
  id: string; slug: string; name: string; decision: string; description: string; icon: ToolIcon
  /** Only 'live' tools get a page and a link. Others are shown as in development, with no page. */
  status: 'live' | 'soon'; version?: string
}

export const TOOLS: ToolEntry[] = [
  { id: 'marketing-investment-planner', slug: 'marketing-investment-planner', name: 'Marketing Investment Planner', icon: 'target', status: 'soon',
    decision: 'How much marketing investment might I need to reach a business goal?', description: 'Work backwards from a revenue target to customers, leads and spend.' },
  { id: 'campaign-performance-comparator', slug: 'campaign-performance-comparator', name: 'Campaign Performance Comparator', icon: 'compare', status: 'soon',
    decision: 'Which campaign is delivering better value against my objective?', description: 'Compare two or three campaigns on cost, conversion and contribution.' },
  { id: 'media-plan-comparator', slug: 'media-plan-comparator', name: 'Media Plan Comparator', icon: 'media', status: 'soon',
    decision: 'Which media proposal suits my campaign objective?', description: 'Compare reach, frequency and cost across traditional and digital proposals.' },
  { id: PRICING_TOOL_ID, slug: 'project-pricing-profitability-planner', name: 'Project Pricing & Profitability Planner', icon: 'pricing', status: 'live', version: PRICING_TOOL_VERSION,
    decision: 'What should I charge for this project to reach my desired profit?', description: 'Build a quotation from team hours and costs, then test what changes do to profit.' },
  { id: 'discount-profit-simulator', slug: 'discount-profit-simulator', name: 'Discount & Profit Simulator', icon: 'discount', status: 'soon',
    decision: 'Can I afford this discount, and how much more must I sell?', description: 'See how a discount changes contribution and the volume needed to recover it.' },
]

export const toolPath = (slug: string) => `/tools/${slug}`
