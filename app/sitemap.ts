import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/proof-lab', '/tools', '/tools/project-pricing-profitability-planner', '/tools/marketing-investment-planner', '/tools/campaign-performance-comparator', '/tools/media-plan-comparator', '/tools/discount-profit-simulator', '/privacy'].map((route) => ({ url: `https://fameboat.com${route}` }))
}
