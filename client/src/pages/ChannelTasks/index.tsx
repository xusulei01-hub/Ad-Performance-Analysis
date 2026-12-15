import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button, Card, Checkbox, Col, DatePicker, Empty, Input, Popconfirm, Row, Select, Space, Spin, Tag, message,
} from 'antd'
import {
  CheckCircleOutlined, ClockCircleOutlined, DeleteOutlined, DownOutlined, PlusOutlined,
  RightOutlined, SearchOutlined,
} from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { ChannelTaskBoard, Plan } from '@/types'
import { channelTaskService } from '@services/channelTaskService'
import { dataManageService } from '@services/dataManageService'
import PlanEditDrawer from '@components/plan/PlanEditDrawer'
import { useRefresh } from '@components/layout/RefreshContext'
import { CARD_BASE } from '@utils/constants'
import { getPriorityColor, PRIORITY_OPTIONS } from '@utils/planOptions'
import './index.css'

type StatusFilter = 'active' | 'completed' | 'all'
type DueFilter = 'all' | 'overdue' | 'today' | 'week' | 'none'

const EMPTY_BOARD: ChannelTaskBoard = {
  items: [],
  stats: { total: 0, active: 0, overdue: 0, dueToday: 0, completedThisWeek: 0 },
}

function getDueState(task: Plan) {
  if (!task.dueDate) return { text: '无截止时间', color: 'default' }
  const due = dayjs(task.dueDate)
  if (task.status === 'completed') return { text: `截止 ${due.format('MM-DD HH:mm')}`, color: 'default' }
  if (due.isBefore(dayjs())) return { text: `已逾期 · ${due.format('MM-DD HH:mm')}`, color: 'error' }
  if (due.isSame(dayjs(), 'day')) return { text: `今天到期 · ${due.format('HH:mm')}`, color: 'warning' }
  const days = due.startOf('day').diff(dayjs().startOf('day'), 'day')
  return { text: `剩余 ${days} 天 · ${due.format('MM-DD HH:mm')}`, color: days <= 3 ? 'processing' : 'default' }
}

const ChannelTasks: React.FC = () => {
  const [board, setBoard] = useState<ChannelTaskBoard>(EMPTY_BOARD)
  const [channels, setChannels] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<StatusFilter>('active')
  const [channelFilter, setChannelFilter] = useState<string[]>([])
  const [priority, setPriority] = useState<number>(0)
  const [dueFilter, setDueFilter] = useState<DueFilter>('all')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Plan | null>(null)
  const [defaultChannel, setDefaultChannel] = useState<string | undefined>()
  const { refreshKey } = useRefresh()

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [taskBoard, channelList] = await Promise.all([
        channelTaskService.getBoard(),
        dataManageService.getChannels(),
      ])
      setBoard(taskBoard)
      setChannels(channelList)
    } catch (error) {
      console.error('Fetch channel tasks error:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData, refreshKey])

  const allChannels = useMemo(() => Array.from(new Set([
    ...channels,
    ...board.items.map((item) => item.channel || '').filter(Boolean),
  ])).sort((a, b) => a.localeCompare(b)), [channels, board.items])

  const filteredItems = useMemo(() => {
    const query = keyword.trim().toLocaleLowerCase('zh-CN')
    const now = dayjs()
    return board.items.filter((item) => {
      if (query && !`${item.title} ${item.content || ''} ${item.channel}`.toLocaleLowerCase('zh-CN').includes(query)) return false
      if (status === 'active' && item.status === 'completed') return false
      if (status === 'completed' && item.status !== 'completed') return false
      if (channelFilter.length && !channelFilter.includes(item.channel || '')) return false
      if (priority && item.priority !== priority) return false
      if (dueFilter === 'none' && item.dueDate) return false
      if (dueFilter === 'overdue' && !(item.dueDate && dayjs(item.dueDate).isBefore(now) && item.status !== 'completed')) return false
      if (dueFilter === 'today' && !(item.dueDate && dayjs(item.dueDate).isSame(now, 'day'))) return false
      if (dueFilter === 'week' && !(item.dueDate && !dayjs(item.dueDate).isBefore(now) && dayjs(item.dueDate).isBefore(now.add(7, 'day')))) return false
      return true
    }).sort((a, b) => {
      const completedDiff = Number(a.status === 'completed') - Number(b.status === 'completed')
      if (completedDiff) return completedDiff
      const overdueDiff = Number(Boolean(b.dueDate && dayjs(b.dueDate).isBefore(now))) - Number(Boolean(a.dueDate && dayjs(a.dueDate).isBefore(now)))
      if (overdueDiff) return overdueDiff
      const priorityDiff = a.priority - b.priority
      if (priorityDiff) return priorityDiff
      if (!a.dueDate && !b.dueDate) return a.title.localeCompare(b.title, 'zh-CN')
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf()
    })
  }, [board.items, keyword, status, channelFilter, priority, dueFilter])

  const grouped = useMemo(() => allChannels.map((channel) => ({
    channel,
    items: filteredItems.filter((item) => item.channel === channel),
  })).filter((group) => {
    const hasFilters = Boolean(keyword || channelFilter.length || priority || dueFilter !== 'all' || status !== 'active')
    return !hasFilters || group.items.length > 0
  }), [allChannels, filteredItems, keyword, channelFilter, priority, dueFilter, status])

  const openCreate = (channel?: string) => {
    setEditingTask(null)
    setDefaultChannel(channel)
    setDrawerOpen(true)
  }

  const handleSubmit = async (payload: Record<string, unknown>) => {
    if (editingTask) {
      await channelTaskService.updateTask(editingTask.id, payload)
      message.success('渠道待办已更新')
    } else {
      await channelTaskService.createTask(payload)
      message.success('渠道待办已添加')
    }
    setDrawerOpen(false)
    fetchData()
  }

  const quickUpdate = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action()
      message.success(success)
      fetchData()
    } catch (error) {
      console.error('Update channel task error:', error)
    }
  }

  const stats = [
    { label: '未完成事项', value: board.stats.active, color: '#0064FF' },
    { label: '已逾期', value: board.stats.overdue, color: '#FF4A00' },
    { label: '今天到期', value: board.stats.dueToday, color: '#FF6A00' },
    { label: '本周已完成', value: board.stats.completedThisWeek, color: '#00B159' },
  ]

  return (
    <Spin spinning={loading}>
      <div className="channel-tasks-page">
        <div className="channel-tasks-heading">
          <div>
            <h1>渠道待办</h1>
            <p>按渠道集中管理打款、授权、素材、认证和需求提报等核心工作。</p>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>新增待办</Button>
        </div>

        <Row gutter={[16, 16]} className="channel-task-stats">
          {stats.map((item) => (
            <Col xs={12} lg={6} key={item.label}>
              <Card style={CARD_BASE} bodyStyle={{ padding: '16px 20px' }}>
                <div className="channel-stat-label">{item.label}</div>
                <strong className="font-number" style={{ color: item.color }}>{item.value}</strong>
              </Card>
            </Col>
          ))}
        </Row>

        <Card style={{ ...CARD_BASE, marginBottom: 20 }} bodyStyle={{ padding: 16 }}>
          <div className="channel-task-filters">
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="搜索事项或备注"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <Select
              mode="multiple"
              allowClear
              maxTagCount="responsive"
              placeholder="全部渠道"
              value={channelFilter}
              onChange={setChannelFilter}
              options={allChannels.map((channel) => ({ label: channel, value: channel }))}
            />
            <Select value={status} onChange={setStatus} options={[
              { label: '未完成', value: 'active' }, { label: '已完成', value: 'completed' }, { label: '全部状态', value: 'all' },
            ]} />
            <Select value={priority} onChange={setPriority} options={[
              { label: '全部优先级', value: 0 }, ...PRIORITY_OPTIONS.map((item) => ({ label: item.label, value: item.value })),
            ]} />
            <Select value={dueFilter} onChange={setDueFilter} options={[
              { label: '全部截止时间', value: 'all' }, { label: '已逾期', value: 'overdue' },
              { label: '今天到期', value: 'today' }, { label: '未来 7 天', value: 'week' }, { label: '无截止时间', value: 'none' },
            ]} />
          </div>
          <div className="channel-filter-footer">
            <span>显示 {filteredItems.length} 条事项 · {grouped.length} 个渠道</span>
            <Space>
              <Button type="link" size="small" onClick={() => setCollapsed(new Set())}>全部展开</Button>
              <Button type="link" size="small" onClick={() => setCollapsed(new Set(grouped.map((group) => group.channel)))}>全部收起</Button>
              <Button type="link" size="small" onClick={() => {
                setKeyword(''); setStatus('active'); setChannelFilter([]); setPriority(0); setDueFilter('all')
              }}>清空筛选</Button>
            </Space>
          </div>
        </Card>

        {grouped.length ? (
          <Row gutter={[20, 20]} align="top">
            {grouped.map((group) => {
              const active = group.items.filter((item) => item.status !== 'completed')
              const overdue = active.filter((item) => item.dueDate && dayjs(item.dueDate).isBefore(dayjs())).length
              const isCollapsed = collapsed.has(group.channel)
              return (
                <Col xs={24} xl={12} key={group.channel}>
                  <Card
                    className="channel-task-card"
                    style={CARD_BASE}
                    bodyStyle={{ padding: 0 }}
                    title={(
                      <div className="channel-card-title" onClick={() => {
                        const next = new Set(collapsed)
                        if (isCollapsed) next.delete(group.channel); else next.add(group.channel)
                        setCollapsed(next)
                      }}>
                        <Space>
                          {isCollapsed ? <RightOutlined /> : <DownOutlined />}
                          <span className="channel-name">{group.channel}</span>
                          <Tag color="blue">{active.length} 未完成</Tag>
                          {overdue > 0 && <Tag color="error">{overdue} 逾期</Tag>}
                        </Space>
                      </div>
                    )}
                    extra={<Button type="text" size="small" icon={<PlusOutlined />} onClick={() => openCreate(group.channel)}>添加</Button>}
                  >
                    {!isCollapsed && (
                      <div className="channel-task-list">
                        {group.items.length ? group.items.map((task) => {
                          const due = getDueState(task)
                          const completed = task.status === 'completed'
                          return (
                            <div className={`channel-task-item${completed ? ' is-completed' : ''}`} key={task.id}>
                              <Checkbox
                                checked={completed}
                                onChange={(event) => quickUpdate(
                                  () => channelTaskService.setCompleted(task.id, event.target.checked),
                                  event.target.checked ? '已完成' : '已恢复为未完成',
                                )}
                              />
                              <div className="channel-task-content">
                                <button className="channel-task-title" onClick={() => {
                                  setEditingTask(task); setDefaultChannel(task.channel || undefined); setDrawerOpen(true)
                                }}>{task.title}</button>
                                <div className="channel-task-meta">
                                  <Tag color={due.color as any} icon={<ClockCircleOutlined />}>{due.text}</Tag>
                                  {task.content && <span title={task.content}>{task.content}</span>}
                                </div>
                                <div className="channel-task-audit">
                                  {task.createdBy && `创建：${task.createdBy}`}
                                  {completed && task.completedBy && ` · 完成：${task.completedBy} ${task.completedAt ? dayjs(task.completedAt).format('MM-DD HH:mm') : ''}`}
                                </div>
                              </div>
                              <div className="channel-task-actions">
                                <Select
                                  size="small"
                                  value={task.priority}
                                  onChange={(value) => quickUpdate(() => channelTaskService.setPriority(task.id, value), '优先级已更新')}
                                  options={PRIORITY_OPTIONS.map((item) => ({
                                    value: item.value,
                                    label: <span style={{ color: getPriorityColor(item.value) }}>{item.label}</span>,
                                  }))}
                                />
                                <DatePicker
                                  size="small"
                                  showTime={{ format: 'HH:mm', minuteStep: 15 }}
                                  value={task.dueDate ? dayjs(task.dueDate) : null}
                                  onChange={(date: Dayjs | null) => quickUpdate(
                                    () => channelTaskService.setDueDate(task.id, date ? date.toISOString() : null),
                                    '截止时间已更新',
                                  )}
                                  placeholder="设置截止"
                                  allowClear
                                />
                                <Popconfirm title="确定删除该渠道待办？" onConfirm={() => quickUpdate(
                                  () => channelTaskService.deleteTask(task.id), '待办已删除',
                                )}>
                                  <Button type="text" danger size="small" icon={<DeleteOutlined />} />
                                </Popconfirm>
                              </div>
                            </div>
                          )
                        }) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前筛选下暂无事项" />}
                      </div>
                    )}
                  </Card>
                </Col>
              )
            })}
          </Row>
        ) : (
          <Card style={CARD_BASE}><Empty description="没有符合条件的渠道待办"><Button onClick={() => openCreate()}>新增待办</Button></Empty></Card>
        )}

        <div className="channel-tasks-note">
          <CheckCircleOutlined /> 完成记录会保留，可在“已完成”筛选中查看或恢复；此看板仅管理员可用。
        </div>
      </div>

      <PlanEditDrawer
        open={drawerOpen}
        mode="channel"
        plan={editingTask}
        defaultChannel={defaultChannel}
        channels={allChannels}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSubmit}
      />
    </Spin>
  )
}

export default ChannelTasks
