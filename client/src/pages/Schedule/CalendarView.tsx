import React, { useMemo, useState } from 'react'
import { Badge, Button, Calendar, Card, Empty, List, Popconfirm, Tag } from 'antd'
import { ClockCircleOutlined, DeleteOutlined, EditOutlined, FlagOutlined, PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { Plan } from '@/types'
import { CARD_BASE } from '@utils/constants'
import { getPriorityColor } from '@utils/planOptions'
import { hasValidSchedule } from './scheduleUtils'

interface CalendarViewProps {
  items: Plan[]
  onAdd: (date: Dayjs) => void
  onEdit: (plan: Plan) => void
  onDelete: (id: number) => Promise<void>
}

export function getStatusTag(status: string) {
  const map: Record<string, { color: string; text: string }> = {
    pending: { color: 'default', text: '待开始' },
    in_progress: { color: 'processing', text: '进行中' },
    completed: { color: 'success', text: '已完成' },
    delayed: { color: 'warning', text: '已延期' },
  }
  const value = map[status] || map.pending
  return <Tag color={value.color}>{value.text}</Tag>
}

const CalendarView: React.FC<CalendarViewProps> = ({ items, onAdd, onEdit, onDelete }) => {
  const [currentDate, setCurrentDate] = useState(dayjs())
  const scheduled = useMemo(() => items.filter(hasValidSchedule), [items])
  const monthPlans = useMemo(() => {
    const start = currentDate.startOf('month')
    const end = currentDate.endOf('month')
    return scheduled.filter((plan) => dayjs(plan.startDate).isBefore(end) && dayjs(plan.endDate).isAfter(start))
  }, [scheduled, currentDate])
  const top5 = useMemo(() => monthPlans
    .filter((plan) => plan.status !== 'completed')
    .sort((a, b) => a.priority - b.priority || dayjs(a.endDate).valueOf() - dayjs(b.endDate).valueOf())
    .slice(0, 5), [monthPlans])

  const getPlansForDate = (date: Dayjs) => monthPlans.filter((plan) => {
    const start = dayjs(plan.startDate)
    const inclusiveEnd = dayjs(plan.endDate).subtract(1, 'millisecond')
    return date.isSame(start, 'day') || date.isSame(inclusiveEnd, 'day')
  })

  return (
    <>
      <Card style={{ ...CARD_BASE, marginBottom: 24 }} bodyStyle={{ padding: '20px 24px' }}>
        <div className="schedule-section-title"><FlagOutlined /> 本月关键事项（Top 5）</div>
        {top5.length ? (
          <List
            dataSource={top5}
            renderItem={(plan) => (
              <List.Item actions={[
                <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(plan)} />,
                <Popconfirm title="确定删除？" onConfirm={() => onDelete(plan.id)}>
                  <Button type="text" danger icon={<DeleteOutlined />} />
                </Popconfirm>,
              ]}>
                <List.Item.Meta
                  title={<span><Tag color={getPriorityColor(plan.priority)}>P{plan.priority}</Tag> {plan.tagIcon} {plan.title} {getStatusTag(plan.status)}</span>}
                  description={`${dayjs(plan.startDate).format('MM-DD HH:mm')} ~ ${dayjs(plan.endDate).format('MM-DD HH:mm')}${plan.content ? ` · ${plan.content}` : ''}`}
                />
              </List.Item>
            )}
          />
        ) : <Empty description="本月暂无关键事项" />}
      </Card>

      <Card style={CARD_BASE} bodyStyle={{ padding: '20px 24px' }}>
        <div className="schedule-calendar-heading">
          <div className="schedule-section-title"><ClockCircleOutlined /> {currentDate.format('YYYY年M月')} 日历</div>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => onAdd(dayjs())}>新增计划</Button>
        </div>
        <Calendar
          value={currentDate}
          onChange={setCurrentDate}
          onSelect={onAdd}
          dateCellRender={(date) => {
            const plans = getPlansForDate(date)
            return (
              <ul className="schedule-calendar-cell">
                {plans.slice(0, 3).map((plan) => {
                  const isStart = date.isSame(dayjs(plan.startDate), 'day')
                  const inclusiveEnd = dayjs(plan.endDate).subtract(1, 'millisecond')
                  const crossDay = !dayjs(plan.startDate).isSame(inclusiveEnd, 'day')
                  return (
                    <li key={plan.id}>
                      <Badge color={getPriorityColor(plan.priority)} text={
                        <span>{plan.tagIcon} {plan.title}{crossDay && <Tag color={isStart ? 'blue' : 'default'}>{isStart ? '起' : '止'}</Tag>}</span>
                      } />
                    </li>
                  )
                })}
                {plans.length > 3 && <li className="schedule-calendar-more">+{plans.length - 3} 更多</li>}
              </ul>
            )
          }}
        />
      </Card>
    </>
  )
}

export default CalendarView
