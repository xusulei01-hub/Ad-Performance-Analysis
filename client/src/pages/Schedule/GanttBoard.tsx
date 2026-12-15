import React, { useMemo, useState } from 'react'
import { Button, Checkbox, DatePicker, Empty, Input, message, Select, Space, Tag, Tooltip } from 'antd'
import { CalendarOutlined, ClearOutlined, DownloadOutlined, LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { Plan } from '@/types'
import { getPriorityColor } from '@utils/planOptions'
import {
  exportScheduleCsv, filterScheduleItems, formatScheduleDate, hasValidSchedule, isCompleted, isOverdue, ScheduleFilter,
} from './scheduleUtils'

const { RangePicker } = DatePicker
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const DAY_MS = 24 * 60 * 60 * 1000

interface GanttBoardProps {
  items: Plan[]
  onAdd: () => void
  onEdit: (plan: Plan) => void
  onSchedule: (id: number, startDate: string | null, endDate: string | null) => Promise<void>
  onComplete: (id: number, completed: boolean) => Promise<void>
}

interface DragPreview { id: number; start: number; end: number }

const GanttBoard: React.FC<GanttBoardProps> = ({ items, onAdd, onEdit, onSchedule, onComplete }) => {
  const [keyword, setKeyword] = useState('')
  const [filter, setFilter] = useState<ScheduleFilter>('active')
  const [rangeDays, setRangeDays] = useState(14)
  const [viewStart, setViewStart] = useState(dayjs().startOf('day'))
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const dayWidth = rangeDays === 30 ? 64 : rangeDays === 7 ? 96 : 72
  const timelineWidth = rangeDays * dayWidth
  const viewStartMs = viewStart.valueOf()
  const viewEndMs = viewStartMs + rangeDays * DAY_MS

  const visibleItems = useMemo(
    () => filterScheduleItems(items, keyword, filter),
    [items, keyword, filter],
  )

  const changeSchedule = async (id: number, startDate: string | null, endDate: string | null) => {
    setSavingId(id)
    try {
      await onSchedule(id, startDate, endDate)
      message.success(startDate ? '排期已保存' : '已清除排期')
    } catch (error) {
      console.error('Update schedule error:', error)
    } finally {
      setSavingId(null)
      setDragPreview(null)
    }
  }

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>, item: Plan) => {
    if (event.button !== 0 || !hasValidSchedule(item)) return
    event.preventDefault()
    const target = event.target as HTMLElement
    const mode = target.dataset.mode || 'move'
    const initialX = event.clientX
    const initialStart = dayjs(item.startDate).valueOf()
    const initialEnd = dayjs(item.endDate).valueOf()
    let latest = { start: initialStart, end: initialEnd }

    const onMove = (moveEvent: PointerEvent) => {
      const deltaMinutes = Math.round((((moveEvent.clientX - initialX) / dayWidth) * 24 * 60) / 15) * 15
      const delta = deltaMinutes * 60 * 1000
      if (mode === 'move') {
        latest = { start: initialStart + delta, end: initialEnd + delta }
      } else if (mode === 'start') {
        latest = { start: Math.min(initialStart + delta, initialEnd - 15 * 60 * 1000), end: initialEnd }
      } else {
        latest = { start: initialStart, end: Math.max(initialEnd + delta, initialStart + 15 * 60 * 1000) }
      }
      setDragPreview({ id: item.id, ...latest })
    }

    const onEnd = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      document.body.style.userSelect = ''
      changeSchedule(item.id, new Date(latest.start).toISOString(), new Date(latest.end).toISOString())
    }

    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd, { once: true })
    window.addEventListener('pointercancel', onEnd, { once: true })
  }

  const renderTimeline = (item: Plan) => {
    const preview = dragPreview?.id === item.id ? dragPreview : null
    const scheduled = hasValidSchedule(item) || Boolean(preview)
    const start = preview ? preview.start : dayjs(item.startDate).valueOf()
    const end = preview ? preview.end : dayjs(item.endDate).valueOf()
    const todayPosition = ((dayjs().startOf('day').valueOf() - viewStartMs) / DAY_MS) * dayWidth
    const todayLine = todayPosition >= 0 && todayPosition <= timelineWidth
      ? <i className="schedule-today-line" style={{ left: todayPosition }} aria-hidden="true" />
      : null
    let dueMarker = null
    if (item.dueDate) {
      const left = ((dayjs(item.dueDate).valueOf() - viewStartMs) / DAY_MS) * dayWidth
      if (left >= 0 && left <= timelineWidth) {
        dueMarker = <Tooltip title={`截止：${formatScheduleDate(item.dueDate)}`}><i className="schedule-due-marker" style={{ left }} /></Tooltip>
      }
    }
    if (!scheduled) {
      return <>{todayLine}<div className="schedule-unscheduled">选择排期后显示甘特条</div>{dueMarker}</>
    }
    if (end <= viewStartMs || start >= viewEndMs) {
      return <>{todayLine}<div className="schedule-outside">排期在当前视图之外</div>{dueMarker}</>
    }
    const visibleStart = Math.max(start, viewStartMs)
    const visibleEnd = Math.min(end, viewEndMs)
    const left = ((visibleStart - viewStartMs) / DAY_MS) * dayWidth
    const width = Math.max(18, ((visibleEnd - visibleStart) / DAY_MS) * dayWidth)
    return (
      <>
        {todayLine}
        <div
          className={`schedule-gantt-bar${preview ? ' is-dragging' : ''}`}
          style={{ left, width, backgroundColor: getPriorityColor(item.priority) }}
          onPointerDown={(event) => beginDrag(event, item)}
          title={`${item.title}：${dayjs(start).format('MM-DD HH:mm')} 至 ${dayjs(end).format('MM-DD HH:mm')}`}
          aria-label={`${item.title}排期，可拖动移动或调整时长`}
        >
          <span className="schedule-drag-handle start" data-mode="start" aria-hidden="true" />
          <span className="schedule-bar-label">{item.title}</span>
          <span className="schedule-drag-handle end" data-mode="end" aria-hidden="true" />
        </div>
        {dueMarker}
      </>
    )
  }

  return (
    <div className="schedule-board">
      <div className="schedule-toolbar">
        <Input
          allowClear
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="搜索事项、列表或备注"
          className="schedule-search"
        />
        <Select value={filter} onChange={setFilter} options={[
          { label: '未完成', value: 'active' }, { label: '全部状态', value: 'all' },
          { label: '待排期', value: 'unscheduled' }, { label: '已排期', value: 'scheduled' },
          { label: '已逾期', value: 'overdue' }, { label: '今天到期', value: 'today' },
          { label: '已完成', value: 'completed' },
        ]} />
        <Select value={rangeDays} onChange={setRangeDays} options={[
          { label: '7 天视图', value: 7 }, { label: '14 天视图', value: 14 }, { label: '30 天视图', value: 30 },
        ]} />
        <Button icon={<DownloadOutlined />} onClick={() => {
          exportScheduleCsv(visibleItems)
          message.success(`已导出 ${visibleItems.length} 项事项`)
        }}>导出 CSV</Button>
        <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>新增事项</Button>
      </div>

      <div className="schedule-board-card">
        <div className="schedule-board-topline">
          <div>
            <h2>我的清单</h2>
            <p>{viewStart.format('YYYY-MM-DD')} — {viewStart.add(rangeDays - 1, 'day').format('YYYY-MM-DD')} · 当前显示 {visibleItems.length} 项</p>
          </div>
          <Space>
            <Button aria-label="向前移动时间轴" icon={<LeftOutlined />} onClick={() => setViewStart(viewStart.subtract(rangeDays, 'day'))} />
            <Button onClick={() => setViewStart(dayjs().startOf('day'))}>回到今天</Button>
            <Button aria-label="向后移动时间轴" icon={<RightOutlined />} onClick={() => setViewStart(viewStart.add(rangeDays, 'day'))} />
          </Space>
        </div>
        <div className="schedule-legend">
          <span><i className="legend-bar" />已排期（颜色代表优先级）</span>
          <span><i className="legend-due" />截止时间</span>
          <span><i className="legend-today" />今天</span>
          <span className="legend-hint">拖动条形移动，拖动两端调整时长，15 分钟步进</span>
        </div>

        {visibleItems.length ? (
          <div className="schedule-gantt-scroll" tabIndex={0} aria-label="可横向滚动的事项时间轴">
            <div className="schedule-gantt-inner" style={{ '--timeline-width': `${timelineWidth}px`, '--day-width': `${dayWidth}px` } as React.CSSProperties}>
              <div className="schedule-gantt-header">
                <div className="schedule-header-task">事项 / 排期</div>
                <div className="schedule-timeline-header" style={{ gridTemplateColumns: `repeat(${rangeDays}, ${dayWidth}px)` }}>
                  {Array.from({ length: rangeDays }, (_, index) => {
                    const date = viewStart.add(index, 'day')
                    const isToday = date.isSame(dayjs(), 'day')
                    return (
                      <div className={`schedule-day-header${isToday ? ' is-today' : ''}`} key={date.toISOString()}>
                        <span>{WEEKDAYS[date.day()]}</span>
                        <strong>{date.format('M/D')}</strong>
                      </div>
                    )
                  })}
                </div>
              </div>
              {visibleItems.map((item) => {
                const completed = isCompleted(item)
                const overdue = isOverdue(item)
                const preview = dragPreview?.id === item.id ? dragPreview : null
                const scheduleValue = preview
                  ? [dayjs(preview.start), dayjs(preview.end)] as [Dayjs, Dayjs]
                  : hasValidSchedule(item) ? [dayjs(item.startDate), dayjs(item.endDate)] as [Dayjs, Dayjs] : null
                return (
                  <article className={`schedule-gantt-row${completed ? ' is-completed' : ''}`} key={item.id}>
                    <div className="schedule-task-cell">
                      <div className="schedule-task-top">
                        <Checkbox
                          checked={completed}
                          onChange={(event) => onComplete(item.id, event.target.checked)}
                          aria-label={`${completed ? '恢复' : '完成'}：${item.title}`}
                        />
                        <button className="schedule-task-title" onClick={() => onEdit(item)}>{item.title}</button>
                      </div>
                      <div className="schedule-task-meta">
                        <Tag>{item.listName}</Tag>
                        <Tag color={getPriorityColor(item.priority)}>P{item.priority}</Tag>
                        <span className={overdue ? 'is-overdue' : ''}>
                          {overdue ? '已逾期 · ' : ''}{formatScheduleDate(item.dueDate)}
                        </span>
                      </div>
                      {item.content && <p className="schedule-task-notes">{item.content}</p>}
                      <RangePicker
                        size="small"
                        showTime={{ format: 'HH:mm', minuteStep: 15 }}
                        value={scheduleValue}
                        disabled={savingId === item.id}
                        onChange={(dates) => {
                          if (!dates || !dates[0] || !dates[1]) {
                            changeSchedule(item.id, null, null)
                            return
                          }
                          if (!dates[1].isAfter(dates[0])) {
                            message.error('结束时间必须晚于开始时间')
                            return
                          }
                          if (dates.some((date) => date && (date.minute() % 15 !== 0 || date.second() !== 0))) {
                            message.error('排期需按 15 分钟步进设置')
                            return
                          }
                          changeSchedule(item.id, dates[0].toISOString(), dates[1].toISOString())
                        }}
                        className="schedule-range-picker"
                      />
                      {(item.startDate || item.endDate) && (
                        <Button
                          className="schedule-clear-button"
                          type="link"
                          size="small"
                          icon={<ClearOutlined />}
                          onClick={() => changeSchedule(item.id, null, null)}
                        >清除排期</Button>
                        )}
                    </div>
                    <div className="schedule-timeline-cell">{renderTimeline(item)}</div>
                  </article>
                )
              })}
            </div>
          </div>
        ) : (
          <Empty description="没有符合条件的事项" style={{ padding: '56px 0' }}>
            <Button icon={<CalendarOutlined />} onClick={() => { setKeyword(''); setFilter('active') }}>清空筛选</Button>
          </Empty>
        )}
      </div>
    </div>
  )
}

export default GanttBoard
