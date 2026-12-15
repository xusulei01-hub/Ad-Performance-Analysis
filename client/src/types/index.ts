export type SensitiveMetricValue = number | '**'

export interface RawData {
  id?: number
  channel: string
  recordDate: string
  campaignId: string
  campaignName?: string | null
  impressions: number
  clicks: number
  cost: number
  downloads: number
  activations: number
  formalActivations: number
  leads: SensitiveMetricValue
  accounts: SensitiveMetricValue
  ctr: number
  createdAt?: string
  updatedAt?: string
}

export interface CampaignSummary {
  channel: string
  campaignId: string
  campaignName?: string | null
  impressions: number
  clicks: number
  cost: number
  downloads: number
  activations: number
  formalActivations: number
  leads: SensitiveMetricValue
  accounts: SensitiveMetricValue
  activationAccountRate: SensitiveMetricValue
  ctr: number
  cpa: number
  roi: number
  costChange?: number | null
}

export interface UploadResult {
  uploadId?: number
  filename: string
  totalRecords: number
  mediaRows: number
  convRows: number
  insertedCount: number
  updatedCount: number
  failedCount?: number
  unmatchedMediaCount: number
  unmatchedConvCount: number
  preview: RawData[]
}

export interface DateRange {
  startDate: string
  endDate: string
}

export interface DailyOverview {
  date: string
  cost: number
  activations: number
  accounts: SensitiveMetricValue
  formalActivations: number
  leads: SensitiveMetricValue
  ctr: number
  roi: number
  cpa: number
  costChange: number
  activationsChange: number
  accountsChange: SensitiveMetricValue
  roiChange: number
  cpaChange: number
  formalActivationsChange: number
  leadsChange: SensitiveMetricValue
  ctrChange: number
}

export interface OverviewChanges {
  costChange: number
  activationsChange: number
  accountsChange: SensitiveMetricValue
  roiChange: number
  cpaChange: number
  formalActivationsChange: number
  leadsChange: SensitiveMetricValue
  ctrChange: number
}

export interface DailyTrend {
  date: string
  cost: number
  activations: number
  accounts: SensitiveMetricValue
  formalActivations: number
  leads: SensitiveMetricValue
  impressions: number
  clicks: number
  downloads: number
  ctr: number
  roi: number
}

export interface WeeklyOverview extends OverviewChanges {
  startDate: string
  endDate: string
  cost: number
  activations: number
  accounts: SensitiveMetricValue
  formalActivations: number
  leads: SensitiveMetricValue
  impressions: number
  clicks: number
  downloads: number
  ctr: number
  roi: number
  cpa: number
  targetCost: number
  targetActivations: number
  targetAccounts: SensitiveMetricValue
  targetRoi: number
  dailyTrends: DailyTrend[]
}

export interface MonthlyOverview extends OverviewChanges {
  month: string
  cost: number
  activations: number
  accounts: SensitiveMetricValue
  formalActivations: number
  leads: SensitiveMetricValue
  impressions: number
  clicks: number
  downloads: number
  ctr: number
  roi: number
  cpa: number
  targetCost: number
  targetActivations: number
  targetAccounts: SensitiveMetricValue
  targetRoi: number
  dailyTrends: DailyTrend[]
}

export interface RankingItem {
  channel: string
  cost?: number
  roi?: number
  cpa?: number
  activations?: number
}

export interface RankingsData {
  costRanking: RankingItem[]
  performanceRanking: RankingItem[]
}

export interface ChannelBreakdownItem {
  channel: string
  cost: number
  activations: number
  accounts: SensitiveMetricValue
  formalActivations: number
  leads: SensitiveMetricValue
  impressions: number
  clicks: number
  downloads: number
  ctr: number
  roi: number
  cpa: number
}

export interface ChannelMetrics {
  channels: string[]
  dateRange: DateRange
  totalMetrics: {
    cost: number
    activations: number
    accounts: SensitiveMetricValue
    formalActivations: number
    leads: SensitiveMetricValue
    impressions: number
    clicks: number
    downloads: number
    ctr: number
    roi: number
  }
  campaignMetrics: {
    cost: Array<{ campaignId: string; campaignName: string | null; cost: number }>
    activations: Array<{ campaignId: string; campaignName: string | null; activations: number }>
    accounts: Array<{ campaignId: string; campaignName: string | null; accounts: SensitiveMetricValue }>
    roi: Array<{ campaignId: string; campaignName: string | null; roi: number }>
  }
  dailyTrends: DailyTrend[]
  channelBreakdown: ChannelBreakdownItem[]
}

export interface UploadLog {
  id: number
  filename: string
  recordCount: number
  insertedCount: number
  updatedCount: number
  failedCount: number
  errorDetails?: string
  uploadedBy?: string
  uploadedAt: string
  rolledBackAt?: string | null
  hasBackup?: boolean
  canRollback?: boolean
}

export interface UploadRowError {
  row: number
  reason: string
}

export interface ChannelMapping {
  id: number
  sourceName: string
  targetName: string
  createdAt: string
}

export interface MerchantData {
  id: number
  userId: string
  qsId: string
  channel: string
  leadDate: string
  accountDate: string | null
  merchantName?: string | null
  createdAt: string
  updatedAt: string
}

export interface MerchantUploadResult {
  filename: string
  totalRecords: number
  insertedCount: number
  updatedCount: number
}

export interface MerchantMapping {
  id: number
  qsId: string
  merchantName: string
  createdAt: string
}

export interface MerchantInfo {
  qsId: string
  merchantName: string
  count: number
}

export interface MerchantReportItem {
  qsId: string
  merchantName: string
  leads: number
  accounts: number
  cost: number
  accountRate: number
  accountCost: number
  avgConvertDays: number
}

export interface MerchantReport {
  dateRange: DateRange
  report: MerchantReportItem[]
}

export interface ChannelReportItem {
  channel: string
  leads: number
  accounts: number
  accountRate: number
  avgConvertDays: number
}

export interface ChannelReport {
  dateRange: DateRange
  report: ChannelReportItem[]
}

export interface DailyTrendItem {
  date: string
  leads: number
  accounts: number
  accountRate: number
}

export interface DailyTrend {
  dateRange: DateRange
  trend: DailyTrendItem[]
}

export interface ConvertDaysMerchantItem {
  qsId: string
  merchantName: string
  accounts: number
  sameDay: number
  days1to3: number
  days4to7: number
  over7: number
  avgConvertDays: number
}

export interface ConvertDaysSummary {
  accounts: number
  sameDay: number
  days1to3: number
  days4to7: number
  over7: number
  avgConvertDays: number
}

export interface ConvertDaysReport {
  dateRange: DateRange
  summary: ConvertDaysSummary
  merchants: ConvertDaysMerchantItem[]
}

export interface Milestone {
  id: number
  planId: number
  title: string
  dueDate: string
  completed: boolean
  sortOrder: number
}

export type PlanTaskType = 'personal' | 'channel'

export interface Plan {
  id: number
  taskType: PlanTaskType
  userId?: number | null
  channel?: string | null
  title: string
  content?: string | null
  listName: string
  dueDate?: string | null
  priority: number
  status: string
  startDate: string | null
  endDate: string | null
  progress: number
  tag?: string | null
  tagIcon?: string | null
  createdBy?: string | null
  completedBy?: string | null
  completedAt?: string | null
  createdAt: string
  updatedAt: string
  milestones: Milestone[]
}

export interface PersonalPlanBoard {
  items: Plan[]
  stats: { total: number; scheduled: number; unscheduled: number; completed: number }
}

export interface ChannelTaskBoard {
  items: Plan[]
  stats: { total: number; active: number; overdue: number; dueToday: number; completedThisWeek: number }
}

export interface Target {
  id: number
  periodType: string
  periodStart: string
  periodEnd: string
  targetCost: number
  targetActivations: number
  targetAccounts: number
  targetRoi: number
  createdAt: string
  updatedAt: string
}

export interface CurrentTarget {
  periodType: string
  configured: boolean
  targets: {
    targetCost: number
    targetActivations: number
    targetAccounts: number
    targetRoi: number
  }
}

export interface AiReport {
  id: number
  title: string
  type: 'dashboard' | 'channel' | 'merchant'
  analysis: string
  dataSnapshot?: string | null
  createdAt: string
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: string
  timestamp: string
}

// ===== 素材审核 =====
export type CreativeStatus = 'processing' | 'pending' | 'approved' | 'rejected'

export interface CreativeCampaignLink {
  channel: string
  campaignId: string
}

export interface Creative {
  id: number
  userId: number
  uploaderName?: string
  channel: string
  mediaType: 'image' | 'video'
  filename: string
  storedName: string
  fileSize: number
  mimeType: string
  title: string | null
  status: CreativeStatus
  reviewComment: string | null
  reviewedBy: string | null
  reviewedAt: string | null
  version: number
  createdAt: string
  updatedAt: string
  campaigns: CreativeCampaignLink[]
}

export interface CreativeListResult {
  total: number
  page: number
  pageSize: number
  records: Creative[]
}

export interface CreativeUploadResult {
  created: number
  videosProcessing: number
  zips: number
  zipExtracted: number
  rejected: { filename: string; reason: string }[]
}

export interface CreativePerformanceItem {
  channel: string
  campaignId: string
  cost: number
  impressions: number
  clicks: number
  downloads: number
  activations: number
  formalActivations: number
  leads: number
  accounts: number
  ctr: number
  cpa: number
  roi: number
}

export interface CreativePerformance {
  dateRange: DateRange
  campaigns: CreativePerformanceItem[]
  message?: string
}
