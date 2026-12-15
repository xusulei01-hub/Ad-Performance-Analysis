import { ensureScheduleSeed } from '../services/scheduleSeedService'
import { prisma } from '../lib/prisma'

ensureScheduleSeed()
  .then((result) => console.log(result.seeded ? `已初始化 ${result.count} 项日程/渠道待办` : '初始事项已导入过，跳过'))
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
