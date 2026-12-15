export const PRIORITY_OPTIONS = [
  { label: 'P1 - 最高', value: 1, color: '#FF2436' },
  { label: 'P2 - 高', value: 2, color: '#FF661A' },
  { label: 'P3 - 中', value: 3, color: '#FF9500' },
  { label: 'P4 - 低', value: 4, color: '#3366FF' },
  { label: 'P5 - 最低', value: 5, color: '#858585' },
]

export const STATUS_OPTIONS = [
  { label: '待开始', value: 'pending' },
  { label: '进行中', value: 'in_progress' },
  { label: '已完成', value: 'completed' },
  { label: '已延期', value: 'delayed' },
]

export const TAG_ICON_OPTIONS = [
  { label: '📌 工作', value: '📌' },
  { label: '🏠 个人', value: '🏠' },
  { label: '🚨 紧急', value: '🚨' },
  { label: '📚 学习', value: '📚' },
  { label: '💡 创意', value: '💡' },
  { label: '🤝 会议', value: '🤝' },
]

export function getPriorityColor(priority: number) {
  return PRIORITY_OPTIONS.find((item) => item.value === priority)?.color || '#858585'
}
