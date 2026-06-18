import { Router, type Request, type Response } from 'express'
import { queryAll } from '../database.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const keyword = req.query.keyword as string

  if (!keyword) {
    res.json({ success: true, data: [] })
    return
  }

  const items = queryAll(`
    SELECT ii.*, i.id as inquiry_id, i.title as inquiry_title, i.status as inquiry_status, i.deadline
    FROM inquiry_items ii
    JOIN inquiries i ON ii.inquiry_id = i.id
    WHERE ii.name LIKE ?
    ORDER BY i.created_at DESC
  `, [`%${keyword}%`]) as any[]

  const grouped: Record<string, any> = {}
  for (const item of items) {
    if (!grouped[item.inquiry_id]) {
      grouped[item.inquiry_id] = {
        inquiryId: item.inquiry_id,
        inquiryTitle: item.inquiry_title,
        inquiryStatus: item.inquiry_status,
        deadline: item.deadline,
        items: [],
      }
    }
    grouped[item.inquiry_id].items.push({
      id: item.id,
      name: item.name,
      spec: item.spec,
      quantity: item.quantity,
      unit: item.unit,
    })
  }

  const results = Object.values(grouped) as any[]

  for (const result of results) {
    const quotes = queryAll(`
      SELECT q.*, s.name as supplier_name
      FROM quotes q
      JOIN suppliers s ON q.supplier_id = s.id
      WHERE q.inquiry_id = ?
    `, [result.inquiryId]) as any[]

    for (const quote of quotes) {
      const quoteItems = queryAll('SELECT * FROM quote_items WHERE quote_id = ?', [quote.id]) as any[]
      quote.items = quoteItems
    }
    result.quotes = quotes
  }

  res.json({ success: true, data: results })
})

export default router
