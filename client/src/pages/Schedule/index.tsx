import React, { useCallback, useEffect, useState } from 'react'
import { Card, Col, message, Modal, Row, Spin, Tabs } from 'antd'
import { Dayjs } from 'dayjs'
import { PersonalPlanBoard, Plan } from '@/types'
import { planService } from '@services/planService'
import PlanEditDrawer from '@components/plan/PlanEditDrawer'
import { useRefresh } from '@components/layout/RefreshContext'
import { CARD_BASE } from '@utils/constants'
import GanttBoard from './GanttBoard'
import CalendarView from './CalendarView'
import MilestonePanel from './MilestonePanel'
import './schedule.css'

const EMPTY_BOARD: PersonalPlanBoard = {
  items: [],
  stats: { total: 0, scheduled: 0, unscheduled: 0, completed: 0 },
}

const Schedule: React.FC = () => {
  const [board, setBoard] = useState<PersonalPlanBoard>(EMPTY_BOARD)
  const [loading, setLoading] = useState(true)
  const [activeView, setActiveView] = useState('gantt')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [defaultDate, setDefaultDate] = useState<Dayjs | undefined>()
  const { refreshKey } = useRefresh()

  const fetchBoard = useCallback(async () => {
    try {
      setBoard(await planService.getBoard())
    } catch (error) {
      console.error('Fetch schedule board error:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchBoard() }, [fetchBoard, refreshKey])

  const openCreate = (date?: Dayjs) => {
    setEditingPlan(null)
    setDefaultDate(date)
    setDrawerOpen(true)
  }

  const openEdit = (plan: Plan) => {
    setEditingPlan(plan)
    setDefaultDate(undefined)
    setDrawerOpen(true)
  }

  const savePlan = async (payload: Record<string, unknown>) => {
    if (editingPlan) {
      await planService.updatePlan(editingPlan.id, payload)
      message.success('事项已更新')
    } else {
      await planService.createPlan(payload)
      message.success('事项已添加')
    }
    setDrawerOpen(false)
    await fetchBoard()
  }

  const handleSubmit = async (payload: Record<string, unknown>) => {
    const title = String(payload.title || '').trim().toLocaleLowerCase('zh-CN')
    const duplicate = !editingPlan && board.items.some((item) =>
      item.status !== 'completed' && item.title.toLocaleLowerCase('zh-CN') === title,
    )
    if (duplicate) {
      Modal.confirm({
        title: '已存在同名未完成事项',
        content: '仍要添加这条事项吗？',
        okText: '仍然添加',
        cancelText: '取消',
        onOk: () => savePlan(payload),
      })
      return
    }
    await savePlan(payload)
  }

  const handleDelete = async (id: number) => {
    try {
      await planService.deletePlan(id)
      message.success('事项已删除')
      await fetchBoard()
    } catch (error) {
      console.error('Delete plan error:', error)
    }
  }

  const handleSchedule = async (id: number, startDate: string | null, endDate: string | null) => {
    await planService.updateSchedule(id, startDate, endDate)
    await fetchBoard()
  }

  const handleComplete = async (id: number, completed: boolean) => {
    try {
      await planService.setCompleted(id, completed)
      message.success(completed ? '事项已完成' : '已恢复为未完成')
      await fetchBoard()
    } catch (error) {
      console.error('Complete plan error:', error)
    }
  }

  const stats = [
    { label: '全部事项', value: board.stats.total, color: '#1F1F1F' },
    { label: '已排期', value: board.stats.scheduled, color: '#0064FF' },
    { label: '待排期', value: board.stats.unscheduled, color: '#FF6A00' },
    { label: '已完成', value: board.stats.completed, color: '#00B159' },
  ]

  return (
    <Spin spinning={loading}>
      <div className="schedule-page">
        <div className="schedule-page-heading">
          <h1>日程表</h1>
          <p>个人事项独立保存；先记录，再决定是否排期。</p>
        </div>
        <Row gutter={[16, 16]} className="schedule-stats">
          {stats.map((item) => (
            <Col xs={12} lg={6} key={item.label}>
              <Card style={CARD_BASE} bodyStyle={{ padding: '16px 20px' }}>
                <div className="schedule-stat-label">{item.label}</div>
                <strong className="font-number" style={{ color: item.color }}>{item.value}</strong>
              </Card>
            </Col>
          ))}
        </Row>
        <Tabs
          activeKey={activeView}
          onChange={setActiveView}
          items={[
            { key: 'gantt', label: '事项排期', children: (
              <GanttBoard
                items={board.items}
                onAdd={() => openCreate()}
                onEdit={openEdit}
                onSchedule={handleSchedule}
                onComplete={handleComplete}
              />
            ) },
            { key: 'calendar', label: '月历视图', children: (
              <CalendarView items={board.items} onAdd={openCreate} onEdit={openEdit} onDelete={handleDelete} />
            ) },
            { key: 'milestones', label: '里程碑进度', children: <MilestonePanel items={board.items} onEdit={openEdit} /> },
          ]}
        />
      </div>
      <PlanEditDrawer
        open={drawerOpen}
        mode="personal"
        plan={editingPlan}
        defaultDate={defaultDate}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSubmit}
      />
    </Spin>
  )
}

export default Schedule
