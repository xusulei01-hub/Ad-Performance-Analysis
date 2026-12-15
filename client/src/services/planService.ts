import { request } from './api/client'
import { Plan, PersonalPlanBoard } from '@/types'

export const planService = {
  async getPlans(month?: string): Promise<Plan[]> {
    return request.get('/v1/plans', { params: { month } })
  },

  async getBoard(): Promise<PersonalPlanBoard> {
    return request.get('/v1/plans/board')
  },

  async getTop5Plans(month?: string): Promise<Plan[]> {
    return request.get('/v1/plans/top5', { params: { month } })
  },

  async createPlan(plan: Record<string, unknown>): Promise<Plan> {
    return request.post('/v1/plans', plan)
  },

  async updatePlan(id: number, plan: Record<string, unknown>): Promise<Plan> {
    return request.put(`/v1/plans/${id}`, plan)
  },

  async updateSchedule(id: number, startDate: string | null, endDate: string | null): Promise<Plan> {
    return request.patch(`/v1/plans/${id}/schedule`, { startDate, endDate })
  },

  async setCompleted(id: number, completed: boolean): Promise<Plan> {
    return request.patch(`/v1/plans/${id}/complete`, { completed })
  },

  async deletePlan(id: number): Promise<void> {
    await request.delete(`/v1/plans/${id}`)
  },
}
