// One source of truth for feedback answers. The form, the API route and analytics all use these lists.
export interface Option { value: string; label: string }

export const USEFULNESS: Option[] = [
  { value: 'yes', label: 'Yes' }, { value: 'partially', label: 'Partially' }, { value: 'not_yet', label: 'Not yet' },
]
export const ROLES: Option[] = [
  { value: 'owner_founder', label: 'Business owner / Founder' }, { value: 'marketing', label: 'Marketing professional' },
  { value: 'brand', label: 'Brand professional' }, { value: 'media', label: 'Media professional' },
  { value: 'agency', label: 'Agency professional' }, { value: 'freelancer_consultant', label: 'Freelancer / Consultant' },
  { value: 'working_professional', label: 'Working professional' }, { value: 'student', label: 'Student' }, { value: 'other', label: 'Other' },
]
export const FREQUENCY: Option[] = [
  { value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' },
  { value: 'occasionally', label: 'Occasionally' }, { value: 'first_time', label: 'This is my first time' },
]
export const INTENT: Option[] = [
  { value: 'exploring', label: 'Exploring the tool' }, { value: 'real_project', label: 'Working on an actual project' },
  { value: 'business_decision', label: 'Evaluating a business decision' }, { value: 'compare_method', label: 'Comparing it with my existing method' },
  { value: 'learning', label: 'Learning or studying' }, { value: 'other', label: 'Other' },
]
export const WORKAROUND: Option[] = [
  { value: 'spreadsheet', label: 'Excel or Google Sheets' }, { value: 'online_calculator', label: 'Another online calculator' },
  { value: 'professional_software', label: 'Existing professional software' }, { value: 'manual', label: 'Manual calculations' },
  { value: 'experience', label: 'Experience or intuition' }, { value: 'advice', label: 'Advice from someone else' }, { value: 'other', label: 'Other' },
]
export const NEXT_STEP: Option[] = [
  { value: 'decide', label: 'Make a decision' }, { value: 'report', label: 'Prepare a report' },
  { value: 'share', label: 'Share results with a colleague' }, { value: 'proposal', label: 'Prepare a client proposal' },
  { value: 'compare_more', label: 'Compare additional scenarios' }, { value: 'research', label: 'Seek further information' }, { value: 'other', label: 'Other' },
]
// Potential future capabilities. Labelled as such in the interface; none exist yet.
export const INTERESTS: Option[] = [
  { value: 'save_calculations', label: 'Saving previous calculations' }, { value: 'compare_history', label: 'Comparing historical results' },
  { value: 'advanced_insights', label: 'Advanced insights' }, { value: 'recommendations', label: 'Personalised recommendations' },
  { value: 'advanced_scenarios', label: 'Advanced scenario analysis' }, { value: 'client_reports', label: 'Client-ready reports' },
  { value: 'spreadsheet_import', label: 'Spreadsheet imports' }, { value: 'team_collaboration', label: 'Team collaboration' },
  { value: 'customisation', label: 'Business-specific customisation' }, { value: 'integrations', label: 'Automated data integrations' },
]

export const REFERRAL_TAGS = ['marketing-pilot', 'agency-pilot', 'media-pilot', 'linkedin', 'whatsapp', 'youtube'] as const
export type ReferralTag = (typeof REFERRAL_TAGS)[number]
/** Returns a known tag, otherwise null. Anything else (names, emails, numbers) is discarded. */
export const cleanReferral = (v: unknown): ReferralTag | null =>
  typeof v === 'string' && (REFERRAL_TAGS as readonly string[]).includes(v.trim().toLowerCase()) ? (v.trim().toLowerCase() as ReferralTag) : null

export const values = (o: Option[]) => o.map((x) => x.value)
export const oneOf = (o: Option[], v: unknown): string | null => (typeof v === 'string' && values(o).includes(v) ? v : null)
