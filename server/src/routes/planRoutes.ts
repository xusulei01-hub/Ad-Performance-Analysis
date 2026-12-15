import { Router } from 'express'
import dayjs from 'dayjs'
import { prisma } from '../lib/prisma'
import { badPlanRequest, buildPlanData, completionData, normalizeMilestones } from '../utils/planInput'

const router = Router()
const milestoneInclude = { milestones: { orderBy: { sortOrder: 'asc' as const } } }

function personalWhere(req: any) {
  return { taskType: 'personal', userId: req.user!.id }
}

async function findPersonalPlan(req: any, id: number) {
  const plan = await prisma.plan.findFirst({ where: { id, ...personalWhere(req) } })
  if (!plan) throw Object.assign(new Error('事项不存在'), { status: 404 })
  return plan
}

// GET /api/v1/plans/board — 当前用户的全部个人事项与全量统计
router.get('/board', async (req, res, next) => {
  try {
    const items = await prisma.plan.findMany({
      where: personalWhere(req),
      include: milestoneInclude,
      orderBy: [{ status: 'asc' }, { priority: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    })
    const completed = items.filter((item) => item.status === 'completed').length
    const scheduled = items.filter((item) => item.startDate && item.endDate).length
    res.json({
      success: true,
      data: {
        items,
        stats: { total: items.length, scheduled, unscheduled: items.length - scheduled, completed },
      },
    })
  } catch (err) {
    next(err)
  }
})

// GET /api/v1/plans?month=YYYY-MM — 月历继续只返回当月有排期的个人计划
router.get('/', async (req, res, next) => {
  try {
    const month = req.query.month ? String(req.query.month) : dayjs().format('YYYY-MM')
    const start = dayjs(month).startOf('month').toDate()
    const end = dayjs(month).endOf('month').toDate()

    const plans = await prisma.plan.findMany({
      where: {
        ...personalWhere(req),
        OR: [
          { startDate: { gte: start, lte: end } },
          { endDate: { gte: start, lte: end } },
          { AND: [{ startDate: { lte: start } }, { endDate: { gte: end } }] },
        ],
      },
      include: milestoneInclude,
      orderBy: [{ priority: 'asc' }, { startDate: 'asc' }],
    })

    res.json({ success: true, data: plans })
  } catch (err) {
    next(err)
  }
})

// GET /api/v1/plans/top5
router.get('/top5', async (req, res, next) => {
  try {
    const month = req.query.month ? String(req.query.month) : dayjs().format('YYYY-MM')
    const start = dayjs(month).startOf('month').toDate()
    const end = dayjs(month).endOf('month').toDate()

    const plans = await prisma.plan.findMany({
      where: {
        ...personalWhere(req),
        status: { not: 'completed' },
        OR: [
          { startDate: { gte: start, lte: end } },
          { endDate: { gte: start, lte: end } },
          { AND: [{ startDate: { lte: start } }, { endDate: { gte: end } }] },
        ],
      },
      include: milestoneInclude,
      orderBy: [{ priority: 'asc' }, { endDate: 'asc' }],
      take: 5,
    })

    res.json({ success: true, data: plans })
  } catch (err) {
    next(err)
  }
})

// POST /api/v1/plans — 只强制名称，允许先创建待排期事项
router.post('/', async (req, res, next) => {
  try {
    const data = buildPlanData(req.body, true)
    const plan = await prisma.plan.create({
      data: {
        ...data,
        taskType: 'personal',
        userId: req.user!.id,
        createdBy: req.user!.username,
        milestones: { create: normalizeMilestones(req.body.milestones) },
      },
      include: milestoneInclude,
    })
    res.json({ success: true, data: plan })
  } catch (err) {
    next(err)
  }
})

// PUT /api/v1/plans/:id — 完整编辑与里程碑重建在同一事务内
router.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findPersonalPlan(req, id)
    const data = buildPlanData(req.body, false)
    const milestones = normalizeMilestones(req.body.milestones)
    const plan = await prisma.$transaction(async (tx) => {
      await tx.milestone.deleteMany({ where: { planId: id } })
      return tx.plan.update({
        where: { id },
        data: { ...data, milestones: { create: milestones } },
        include: milestoneInclude,
      })
    })
    res.json({ success: true, data: plan })
  } catch (err) {
    next(err)
  }
})

// PATCH /api/v1/plans/:id/schedule — 甘特拖拽、缩放和清除排期
router.patch('/:id/schedule', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findPersonalPlan(req, id)
    if (req.body.startDate === undefined || req.body.endDate === undefined) {
      badPlanRequest('排期接口需要同时提供 startDate 和 endDate（可为 null）')
    }
    const data = buildPlanData({ startDate: req.body.startDate, endDate: req.body.endDate }, false)
    const plan = await prisma.plan.update({ where: { id }, data, include: milestoneInclude })
    res.json({ success: true, data: plan })
  } catch (err) {
    next(err)
  }
})

// PATCH /api/v1/plans/:id/complete
router.patch('/:id/complete', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (typeof req.body.completed !== 'boolean') badPlanRequest('completed 必须是布尔值')
    const existing = await findPersonalPlan(req, id)
    const plan = await prisma.plan.update({
      where: { id },
      data: completionData(existing, req.body.completed, req.user!.username),
      include: milestoneInclude,
    })
    res.json({ success: true, data: plan })
  } catch (err) {
    next(err)
  }
})

// DELETE /api/v1/plans/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    await findPersonalPlan(req, id)
    await prisma.plan.delete({ where: { id } })
    res.json({ success: true })
  } catch (err) {
    next(err)
  }
})

export default router
