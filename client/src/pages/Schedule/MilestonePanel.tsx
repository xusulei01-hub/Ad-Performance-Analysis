import React from 'react'
import { Button, Card, Col, Empty, Progress, Row, Tag, Timeline } from 'antd'
import { CheckCircleOutlined, ClockCircleOutlined, EditOutlined, ExclamationCircleOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { Plan } from '@/types'
import { CARD_BASE } from '@utils/constants'
import { getPriorityColor } from '@utils/planOptions'
import { getStatusTag } from './CalendarView'

interface MilestonePanelProps {
  items: Plan[]
  onEdit: (plan: Plan) => void
}

const MilestonePanel: React.FC<MilestonePanelProps> = ({ items, onEdit }) => (
  <Card style={CARD_BASE} bodyStyle={{ padding: '20px 24px' }}>
    <div className="schedule-section-title" style={{ marginBottom: 16 }}>
      <ExclamationCircleOutlined /> 所有计划里程碑进度
    </div>
    {items.length ? (
      <Row gutter={[20, 20]}>
        {items.map((plan) => (
          <Col xs={24} md={12} xl={8} key={plan.id}>
            <Card
              size="small"
              className="schedule-milestone-card"
              title={<span><Tag color={getPriorityColor(plan.priority)}>P{plan.priority}</Tag>{plan.tagIcon} {plan.title}</span>}
              extra={<Button type="text" size="small" icon={<EditOutlined />} onClick={() => onEdit(plan)} />}
            >
              <div style={{ marginBottom: 12 }}>{getStatusTag(plan.status)}</div>
              <Progress percent={plan.progress} size="small" status={plan.progress === 100 ? 'success' : 'active'} />
              {plan.milestones.length ? (
                <Timeline
                  mode="left"
                  items={plan.milestones.map((milestone) => ({
                    dot: milestone.completed
                      ? <CheckCircleOutlined style={{ color: 'var(--color-status-success)' }} />
                      : <ClockCircleOutlined style={{ color: 'var(--color-text-tertiary)' }} />,
                    label: dayjs(milestone.dueDate).format('MM-DD'),
                    children: <span className={milestone.completed ? 'is-milestone-completed' : ''}>{milestone.title}</span>,
                  }))}
                />
              ) : <div className="schedule-no-milestone">暂无里程碑</div>}
            </Card>
          </Col>
        ))}
      </Row>
    ) : <Empty description="暂无个人事项，请先在事项排期中添加" />}
  </Card>
)

export default MilestonePanel
