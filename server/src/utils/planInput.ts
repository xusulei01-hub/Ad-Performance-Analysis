const PLAN_STATUSES = ['pending', 'in_progress', 'completed', 'delayed']

export function badPlanRequest(message: string): never {
  throw Object.assign(new Error(message), { status: 400 })
}

export function parseOptionalDate(value: unknown, label: string): Date | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) badPlanRequest(`${label}格式无效`)
  return date
}

export function validateSchedule(startDate?: Date | null, endDate?: Date | null) {
  if (startDate === undefined && endDate === undefined) return
  if ((startDate == null) !== (endDate == null)) {
    badPlanRequest('开始与结束时间需同时设置或同时留空')
  }
  if (!startDate || !endDate) return
  if (endDate.getTime() <= startDate.getTime()) {
    badPlanRequest('结束时间必须晚于开始时间')
  }
  for (const [label, date] of [['开始时间', startDate], ['结束时间', endDate]] as const) {
    if (date.getUTCSeconds() !== 0 || date.getUTCMilliseconds() !== 0 || date.getUTCMinutes() % 15 !== 0) {
      badPlanRequest(`${label}需按 15 分钟步进设置`)
    }
  }
}

export function buildPlanData(body: any, isCreate: boolean) {
  const data: any = {}
  const title = body.title === undefined ? undefined : String(body.title).trim()
  if (isCreate && !title) badPlanRequest('事项名称为必填项')
  if (title !== undefined) {
    if (!title) badPlanRequest('事项名称不能为空')
    if (title.length > 200) badPlanRequest('事项名称不能超过 200 字')
    data.title = title
  }

  if (body.content !== undefined || isCreate) {
    const content = body.content ? String(body.content).trim() : null
    if (content && content.length > 2000) badPlanRequest('备注不能超过 2000 字')
    data.content = content
  }
  if (body.listName !== undefined || isCreate) {
    const listName = String(body.listName || '手动添加').trim() || '手动添加'
    if (listName.length > 80) badPlanRequest('所属列表不能超过 80 字')
    data.listName = listName
  }
  if (body.priority !== undefined || isCreate) {
    const priority = isCreate && body.priority === undefined ? 3 : Number(body.priority)
    if (!Number.isInteger(priority) || priority < 1 || priority > 5) badPlanRequest('优先级必须是 1-5 的整数')
    data.priority = priority
  }
  if (body.status !== undefined || isCreate) {
    const status = body.status || 'pending'
    if (!PLAN_STATUSES.includes(status)) badPlanRequest('事项状态无效')
    data.status = status
  }
  if (body.progress !== undefined || isCreate) {
    const progress = body.progress === undefined ? 0 : Number(body.progress)
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) badPlanRequest('完成进度必须在 0-100 之间')
    data.progress = Math.round(progress)
  }
  if (body.tag !== undefined || isCreate) data.tag = body.tag ? String(body.tag).trim() : null
  if (body.tagIcon !== undefined || isCreate) data.tagIcon = body.tagIcon ? String(body.tagIcon).trim() : null

  const dueDate = parseOptionalDate(body.dueDate, '截止时间')
  if (dueDate !== undefined || isCreate) data.dueDate = dueDate ?? null
  const startDate = parseOptionalDate(body.startDate, '开始时间')
  const endDate = parseOptionalDate(body.endDate, '结束时间')
  validateSchedule(startDate ?? undefined, endDate ?? undefined)
  if (startDate !== undefined || isCreate) data.startDate = startDate ?? null
  if (endDate !== undefined || isCreate) data.endDate = endDate ?? null
  return data
}

export function normalizeMilestones(input: unknown) {
  if (!Array.isArray(input)) return []
  return input
    .filter((item) => String(item?.title || '').trim())
    .map((item, index) => {
      const dueDate = parseOptionalDate(item.dueDate, '里程碑截止日期')
      if (!dueDate) badPlanRequest('里程碑截止日期为必填项')
      return {
        title: String(item.title).trim(),
        dueDate,
        completed: !!item.completed,
        sortOrder: index,
      }
    })
}

export function completionData(plan: { progress: number }, completed: boolean, username: string) {
  return {
    status: completed ? 'completed' : plan.progress > 0 ? 'in_progress' : 'pending',
    completedAt: completed ? new Date() : null,
    completedBy: completed ? username : null,
  }
}
