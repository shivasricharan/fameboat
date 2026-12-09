import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/proof-lab', '/tools', '/tools/project-pricing-profitability-planner', '/privacy'].map((route) => ({ url: `https://fameboat.com${route}` }))
}
