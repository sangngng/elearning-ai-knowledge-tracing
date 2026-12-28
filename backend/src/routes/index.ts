import { Router } from 'express'
import { academicRouter } from './academic'
import { authRouter } from './auth'
import { quizRouter } from './quizzes'
import { materialsRouter } from './materials'
import { gradesRouter } from './grades'
import { dashboardRouter } from './dashboard'
import { sessionAdminRouter } from './sessions'
import { assistantRouter } from './assistant'
import { adminRouter } from './admin'

export const apiRouter = Router()

// Public routes first. academicRouter authenticates every request that reaches it, so it stays last.
apiRouter.use(authRouter)
apiRouter.use(quizRouter)
apiRouter.use(materialsRouter)
apiRouter.use(gradesRouter)
apiRouter.use(dashboardRouter)
apiRouter.use(sessionAdminRouter)
apiRouter.use(adminRouter)
apiRouter.use(assistantRouter)
apiRouter.use(academicRouter)
