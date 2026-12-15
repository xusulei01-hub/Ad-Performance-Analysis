import { prisma } from '../lib/prisma'

const SEED_KEY = 'schedule.initialReminderSeed.v1'

const INITIAL_ITEMS: { title: string; dueDate: string | null; channel?: string }[] = [
  { title: 'mapi 对接', dueDate: null },
  { title: '苹果 ccp 素材', dueDate: '2026-07-21T15:00:00+08:00', channel: 'apple' },
  { title: 'aigc多模态物料产出——喂素材和效果', dueDate: '2026-07-21T15:00:00+08:00' },
  { title: '小红书kos认证跟进', dueDate: null, channel: 'rednote' },
  { title: 'opc考试', dueDate: null },
  { title: '年底对账', dueDate: null },
  { title: '荣耀投放授权书更新', dueDate: '2026-12-15T00:00:00+08:00', channel: 'rongyao' },
  { title: '小米打款', dueDate: '2026-12-15T00:00:00+08:00', channel: 'mi' },
  { title: '竞品的消耗快照变化', dueDate: '2026-12-15T00:00:00+08:00' },
  { title: '付费打款记录', dueDate: '2026-12-15T00:00:00+08:00' },
  { title: '年报优化竞品数据', dueDate: '2026-12-15T00:00:00+08:00' },
  { title: '快手 deeplink 需求提报', dueDate: '2026-12-15T00:00:00+08:00', channel: 'kwai' },
]

/** 一次性初始化：已有标记或用户删空后都不会再次导入。 */
export async function ensureScheduleSeed() {
  return prisma.$transaction(async (tx) => {
    const marker = await tx.systemSetting.findUnique({ where: { key: SEED_KEY } })
    if (marker) return { seeded: false, count: 0 }

    const admin = await tx.user.findFirst({ where: { role: 'admin' }, orderBy: { id: 'asc' } })
    if (!admin) throw new Error('日程初始化失败：尚未创建管理员账号')

    await tx.plan.createMany({
      data: INITIAL_ITEMS.map((item) => ({
        taskType: item.channel ? 'channel' : 'personal',
        userId: item.channel ? null : admin.id,
        channel: item.channel || null,
        title: item.title,
        content: null,
        listName: item.channel ? '渠道待办' : '提醒事项',
        dueDate: item.dueDate ? new Date(item.dueDate) : null,
        priority: 3,
        status: 'pending',
        progress: 0,
        createdBy: admin.username,
      })),
    })
    await tx.systemSetting.create({
      data: { key: SEED_KEY, value: JSON.stringify({ count: INITIAL_ITEMS.length, seededAt: new Date().toISOString() }) },
    })
    return { seeded: true, count: INITIAL_ITEMS.length }
  })
}
