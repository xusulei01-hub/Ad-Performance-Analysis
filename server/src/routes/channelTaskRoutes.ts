import { Router } from 'express'
import dayjs from 'dayjs'
import { prisma } from '../lib/prisma'
import { requireAdmin } from '../middleware/authorize'
import { badPlanRequest, buildPlanData, completionData, normalizeMilestones, parseOptionalDate } from '../utils/planInput'

const router = Router()
const milestoneInclude = { milestones: { orderBy: { sortOrder: 'asc' as const } } }

// 渠道待办看板及其全部接口仅管理员可用
router.use(requireAdmin)

async function findChannelTask(id: number) {
  const task = await prisma.plan.findFirst({ where: { id, taskType: 'channel' } })
  if (!task) throw Object.assign(new Error('渠道待办不存在'), { status: 404 })
  return task
}

// GET /api/v1/channel-tasks — 全量列表，前端负责分组、搜索与筛选
router.get('/', async (_req, res, next) => {
  try {
    const items = await prisma.plan.findMany({
      where: { taskType: 'channel' },
      include: milestoneInclude,
      orderBy: [{ channel: 'asc' }, { priority: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    })
    const now = dayjs()
    const startOfWeek = now.subtract(now.day() === 0 ? 6 : now.day() - 1, 'day').startOf('day')
    const active = items.filter((item) => item.status !== 'completed')
    res.json({
      success: true,
      data: {
        items,
        stats: {
          total: items.length,
          active: active.length,
          overdue: active.filter((item) => item.dueDate && dayjs(item.dueDate).isBefore(now)).length,
          dueToday: active.filter((item) => item.dueDate && dayjs(item.dueDate).isSame(now, 'day')).length,
          completedThisWeek: items.filter((item) => item.completedAt && dayjs(item.completedAt).isAfter(startOfWeek)).length,
        },
      },
    })
  } catch (err) {
    next(err)
  }
})

// POST /api/v1/channel-tasks
router.post('/', async (req, res, next) => {
  try {
    const channel = String(req.body.channel || '').trim().toLowerCase()
    if (!channel) badPlanRequest('所属渠道为必填项')
    const task = await prisma.plan.create({
      data: {
        ...buildPlanData({ ...req.body, listName: req.body.listName || '渠道待办' }, true),
        taskType: 'channel',
        userId: null,
        channel,
        createdBy: req.user!.username,
        milestones: { create: normalizeMilestones(req.body.milestones) },
      },
      include: milestoneInclude,
    })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// PUT /api/v1/channel-tasks/:id
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findChannelTask(id)
    const channel = String(req.body.channel || '').trim().toLowerCase()
    if (!channel) badPlanRequest('所属渠道为必填项')
    const task = await prisma.$transaction(async (tx) => {
      await tx.milestone.deleteMany({ where: { planId: id } })
      return tx.plan.update({
        where: { id },
        data: {
          ...buildPlanData(req.body, false),
          channel,
          milestones: { create: normalizeMilestones(req.body.milestones) },
        },
        include: milestoneInclude,
      })
    })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// PATCH /api/v1/channel-tasks/:id/complete
router.patch('/:id/complete', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (typeof req.body.completed !== 'boolean') badPlanRequest('completed 必须是布尔值')
    const existing = await findChannelTask(id)
    const task = await prisma.plan.update({
      where: { id },
      data: completionData(existing, req.body.completed, req.user!.username),
      include: milestoneInclude,
    })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// PATCH /api/v1/channel-tasks/:id/priority
router.patch('/:id/priority', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findChannelTask(id)
    const task = await prisma.plan.update({
      where: { id },
      data: buildPlanData({ priority: req.body.priority }, false),
      include: milestoneInclude,
    })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// PATCH /api/v1/channel-tasks/:id/due-date
router.patch('/:id/due-date', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findChannelTask(id)
    if (req.body.dueDate === undefined) badPlanRequest('需要提供 dueDate（可为 null）')
    const task = await prisma.plan.update({
      where: { id },
      data: { dueDate: parseOptionalDate(req.body.dueDate, '截止时间') },
      include: milestoneInclude,
    })
    res.json({ success: true, data: task })
  } catch (err) {
    next(err)
  }
})

// DELETE /api/v1/channel-tasks/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findChannelTask(id)
    await prisma.plan.delete({ where: { id } })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
})

export default router
