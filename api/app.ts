import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import supplierRoutes from './routes/suppliers.js'
import inquiryRoutes from './routes/inquiries.js'
import quoteRoutes from './routes/quotes.js'
import compareRoutes from './routes/compare.js'
import orderRoutes from './routes/orders.js'
import historyRoutes from './routes/history.js'
import analyticsRoutes from './routes/analytics.js'
import { initDb } from './database.js'

dotenv.config()

export async function createApp() {
  await initDb()

  const app: express.Application = express()

  app.use(cors())
  app.use(express.json({ limit: '10mb' }))
  app.use(express.urlencoded({ extended: true, limit: '10mb' }))

  app.use('/api/suppliers', supplierRoutes)
  app.use('/api/inquiries', inquiryRoutes)
  app.use('/api/quotes', quoteRoutes)
  app.use('/api/compare', compareRoutes)
  app.use('/api/orders', orderRoutes)
  app.use('/api/history', historyRoutes)
  app.use('/api/analytics', analyticsRoutes)

  app.use(
    '/api/health',
    (req: Request, res: Response, next: NextFunction): void => {
      res.status(200).json({
        success: true,
        message: 'ok',
      })
    },
  )

  app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
    res.status(500).json({
      success: false,
      error: 'Server internal error',
    })
  })

  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'API not found',
    })
  })

  return app
}
