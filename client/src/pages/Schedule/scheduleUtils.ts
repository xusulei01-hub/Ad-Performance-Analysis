import dayjs from 'dayjs'
import { Plan } from '@/types'

export type ScheduleFilter = 'active' | 'all' | 'unscheduled' | 'scheduled' | 'overdue' | 'today' | 'completed'

export function isCompleted(plan: Plan) {
  return plan.status === 'completed'
}

export function hasValidSchedule(plan: Plan) {
  if (!plan.startDate || !plan.endDate) return false
  const start = dayjs(plan.startDate)
  const end = dayjs(plan.endDate)
  return start.isValid() && end.isValid() && end.valueOf() > start.valueOf()
}

export function isOverdue(plan: Plan) {
  return Boolean(plan.dueDate && dayjs(plan.dueDate).isBefore(dayjs()) && !isCompleted(plan))
}

export function filterScheduleItems(items: Plan[], keyword: string, filter: ScheduleFilter) {
  const query = keyword.trim().toLocaleLowerCase('zh-CN')
  return items.filter((item) => {
    if (query && !`${item.title} ${item.listName} ${item.content || ''}`.toLocaleLowerCase('zh-CN').includes(query)) return false
    switch (filter) {
      case 'active': return !isCompleted(item)
      case 'unscheduled': return !hasValidSchedule(item)
      case 'scheduled': return hasValidSchedule(item)
      case 'overdue': return isOverdue(item)
      case 'today': return Boolean(item.dueDate && dayjs(item.dueDate).isSame(dayjs(), 'day'))
      case 'completed': return isCompleted(item)
      default: return true
    }
  }).sort((a, b) => {
    const completedDiff = Number(isCompleted(a)) - Number(isCompleted(b))
    if (completedDiff) return completedDiff
    if (!a.dueDate && !b.dueDate) return a.title.localeCompare(b.title, 'zh-CN')
    if (!a.dueDate) return 1
    if (!b.dueDate) return -1
    return dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf()
  })
}

export function formatScheduleDate(value?: string | null, includeTime = true) {
  if (!value) return '无截止时间'
  const date = dayjs(value)
  if (!date.isValid()) return '无截止时间'
  return date.format(includeTime ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD')
}

export function exportScheduleCsv(items: Plan[]) {
  const rows: string[][] = [[
    '事项', '所属列表', '截止时间', '排期开始时间', '排期结束时间', '优先级', '状态', '完成进度', '备注',
  ]]
  items.forEach((item) => {
    rows.push([
      item.title,
      item.listName,
      item.dueDate ? formatScheduleDate(item.dueDate) : '',
      item.startDate ? formatScheduleDate(item.startDate) : '',
      item.endDate ? formatScheduleDate(item.endDate) : '',
      `P${item.priority}`,
      isCompleted(item) ? '已完成' : '未完成',
      `${item.progress}%`,
      item.content || '',
    ])
  })
  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `事项排期-${dayjs().format('YYYY-MM-DD')}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
