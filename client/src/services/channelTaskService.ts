import { request } from './api/client'
import { ChannelTaskBoard, Plan } from '@/types'

export const channelTaskService = {
  async getBoard(): Promise<ChannelTaskBoard> {
    return request.get('/v1/channel-tasks')
  },

  async createTask(payload: Record<string, unknown>): Promise<Plan> {
    return request.post('/v1/channel-tasks', payload)
  },

  async updateTask(id: number, payload: Record<string, unknown>): Promise<Plan> {
    return request.put(`/v1/channel-tasks/${id}`, payload)
  },

  async setCompleted(id: number, completed: boolean): Promise<Plan> {
    return request.patch(`/v1/channel-tasks/${id}/complete`, { completed })
  },

  async setPriority(id: number, priority: number): Promise<Plan> {
    return request.patch(`/v1/channel-tasks/${id}/priority`, { priority })
  },

  async setDueDate(id: number, dueDate: string | null): Promise<Plan> {
    return request.patch(`/v1/channel-tasks/${id}/due-date`, { dueDate })
  },

  async deleteTask(id: number): Promise<void> {
    await request.delete(`/v1/channel-tasks/${id}`)
  },
}
