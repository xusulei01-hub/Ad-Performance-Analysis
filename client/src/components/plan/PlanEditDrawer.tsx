import React, { useEffect, useState } from 'react'
import { Button, Col, DatePicker, Drawer, Form, Input, Row, Select, Slider } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import dayjs, { Dayjs } from 'dayjs'
import { Plan } from '@/types'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, TAG_ICON_OPTIONS } from '@utils/planOptions'

const { RangePicker } = DatePicker
const { TextArea } = Input

interface PlanEditDrawerProps {
  open: boolean
  mode: 'personal' | 'channel'
  plan: Plan | null
  defaultDate?: Dayjs
  defaultChannel?: string
  channels?: string[]
  onClose: () => void
  onSubmit: (payload: Record<string, unknown>) => Promise<void>
}

const PlanEditDrawer: React.FC<PlanEditDrawerProps> = ({
  open, mode, plan, defaultDate, defaultChannel, channels = [], onClose, onSubmit,
}) => {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [milestones, setMilestones] = useState<{ title: string; dueDate: string; completed: boolean }[]>([])
  const isChannel = mode === 'channel'

  useEffect(() => {
    if (!open) return
    form.resetFields()
    form.setFieldsValue({
      title: plan?.title || '',
      channel: plan?.channel || defaultChannel,
      listName: plan?.listName || (isChannel ? '渠道待办' : '手动添加'),
      content: plan?.content || '',
      dueDate: plan?.dueDate ? dayjs(plan.dueDate) : null,
      priority: plan?.priority || 3,
      status: plan?.status || 'pending',
      schedule: plan?.startDate && plan?.endDate
        ? [dayjs(plan.startDate), dayjs(plan.endDate)]
        : !plan && !isChannel && defaultDate
          ? [defaultDate.startOf('day'), defaultDate.add(1, 'day').startOf('day')]
          : null,
      progress: plan?.progress || 0,
      tagIcon: plan?.tagIcon || undefined,
    })
    setProgress(plan?.progress || 0)
    setMilestones(plan?.milestones.map((item) => ({
      title: item.title,
      dueDate: item.dueDate,
      completed: item.completed,
    })) || [])
  }, [open, plan, defaultDate, defaultChannel, isChannel, form])

  const submit = async () => {
    try {
      const values = await form.validateFields()
      const schedule = values.schedule as [Dayjs, Dayjs] | null | undefined
      if (schedule) {
        const [start, end] = schedule
        if (!start || !end) {
          form.setFields([{ name: 'schedule', errors: ['请同时选择开始和结束时间'] }])
          return
        }
        if (!end.isAfter(start)) {
          form.setFields([{ name: 'schedule', errors: ['结束时间必须晚于开始时间'] }])
          return
        }
        if ([start, end].some((date) => date.minute() % 15 !== 0 || date.second() !== 0)) {
          form.setFields([{ name: 'schedule', errors: ['开始和结束时间需按 15 分钟步进设置'] }])
          return
        }
      }
      const payload: Record<string, unknown> = {
        title: values.title.trim(),
        content: values.content?.trim() || null,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
        priority: values.priority,
        status: values.status,
        tagIcon: values.tagIcon || null,
      }
      if (isChannel) {
        payload.channel = values.channel
      } else {
        payload.listName = values.listName?.trim() || '手动添加'
        payload.startDate = schedule ? schedule[0].toISOString() : null
        payload.endDate = schedule ? schedule[1].toISOString() : null
        payload.progress = values.progress
        payload.tag = plan?.tag || null
        payload.milestones = milestones.filter((item) => item.title.trim())
      }
      setSubmitting(true)
      await onSubmit(payload)
    } catch (error: any) {
      if (!error?.errorFields) console.error('Submit plan error:', error)
    } finally {
      setSubmitting(false)
    }
  }

  const updateMilestone = (index: number, field: string, value: unknown) => {
    const next = [...milestones]
    ;(next[index] as any)[field] = value
    setMilestones(next)
  }

  return (
    <Drawer
      title={plan ? '编辑事项' : isChannel ? '新增渠道待办' : '新增个人事项'}
      open={open}
      onClose={onClose}
      width={640}
      destroyOnClose
      extra={<Button type="primary" loading={submitting} onClick={submit}>保存</Button>}
    >
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        initialValues={{ priority: plan?.priority || 3, status: plan?.status || 'pending', progress: plan?.progress || 0 }}
      >
        {isChannel && (
          <Form.Item name="channel" label="所属渠道" rules={[{ required: true, message: '请选择渠道' }]}>
            <Select
              showSearch
              placeholder="选择渠道"
              options={channels.map((channel) => ({ label: channel, value: channel }))}
            />
          </Form.Item>
        )}
        <Row gutter={16}>
          <Col xs={24} sm={isChannel ? 24 : 16}>
            <Form.Item name="title" label="事项名称" rules={[{ required: true, message: '请输入事项名称' }, { max: 200 }]}>
              <Input placeholder="输入待办事项" maxLength={200} />
            </Form.Item>
          </Col>
          {!isChannel && (
            <Col xs={24} sm={8}>
              <Form.Item name="tagIcon" label="标签图标">
                <Select allowClear placeholder="选择标签" options={TAG_ICON_OPTIONS} />
              </Form.Item>
            </Col>
          )}
        </Row>
        {!isChannel && (
          <Form.Item name="listName" label="所属列表" rules={[{ max: 80 }]}>
            <Input placeholder="手动添加" maxLength={80} />
          </Form.Item>
        )}
        <Form.Item name="content" label="备注" rules={[{ max: 2000 }]}>
          <TextArea rows={3} maxLength={2000} placeholder="补充背景、对接人或处理说明" />
        </Form.Item>
        <Row gutter={16}>
          <Col xs={24} sm={12}>
            <Form.Item name="dueDate" label="截止时间（可选）">
              <DatePicker showTime={{ format: 'HH:mm', minuteStep: 15 }} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={6}>
            <Form.Item name="priority" label="优先级" rules={[{ required: true }]}>
              <Select options={PRIORITY_OPTIONS.map((item) => ({ label: item.label, value: item.value }))} />
            </Form.Item>
          </Col>
          <Col xs={12} sm={6}>
            <Form.Item name="status" label="状态" rules={[{ required: true }]}>
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Col>
        </Row>
        {!isChannel && (
          <>
            <Form.Item name="schedule" label="甘特排期（可留空，待排期）">
              <RangePicker
                showTime={{ format: 'HH:mm', minuteStep: 15 }}
                style={{ width: '100%' }}
                allowClear
              />
            </Form.Item>
            <Form.Item name="progress" label={`完成进度：${progress}%`}>
              <Slider min={0} max={100} step={5} onChange={setProgress} />
            </Form.Item>
            <div style={{ marginBottom: 12, fontWeight: 600 }}>里程碑</div>
            {milestones.map((milestone, index) => (
              <Row gutter={[8, 8]} key={index} style={{ marginBottom: 8 }}>
                <Col span={12}>
                  <Input
                    placeholder="里程碑名称"
                    value={milestone.title}
                    onChange={(event) => updateMilestone(index, 'title', event.target.value)}
                  />
                </Col>
                <Col span={8}>
                  <DatePicker
                    style={{ width: '100%' }}
                    value={milestone.dueDate ? dayjs(milestone.dueDate) : null}
                    onChange={(date) => updateMilestone(index, 'dueDate', date ? date.format('YYYY-MM-DD') : '')}
                  />
                </Col>
                <Col span={4}>
                  <Button danger size="small" onClick={() => setMilestones(milestones.filter((_, i) => i !== index))}>删除</Button>
                </Col>
              </Row>
            ))}
            <Button
              type="dashed"
              block
              icon={<PlusOutlined />}
              onClick={() => setMilestones([...milestones, { title: '', dueDate: dayjs().format('YYYY-MM-DD'), completed: false }])}
            >
              添加里程碑
            </Button>
          </>
        )}
      </Form>
    </Drawer>
  )
}

export default PlanEditDrawer
