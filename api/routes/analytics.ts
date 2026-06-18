import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne } from '../database.js'

const router = Router()

router.get('/suppliers', (_req: Request, res: Response) => {
  const suppliers = queryAll('SELECT * FROM suppliers ORDER BY created_at DESC') as any[]

  const result = suppliers.map(supplier => {
    const quoteCount = queryOne('SELECT COUNT(*) as cnt FROM quotes WHERE supplier_id = ?', [supplier.id]) as { cnt: number }

    const winCount = queryOne(`
      SELECT COUNT(DISTINCT o.inquiry_id) as cnt
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE oi.supplier_id = ?
    `, [supplier.id]) as { cnt: number }

    const winRate = quoteCount.cnt > 0 ? (winCount.cnt / quoteCount.cnt) * 100 : 0

    const quoteItems = queryAll(`
      SELECT qi.unit_price, qi.inquiry_item_id
      FROM quote_items qi
      JOIN quotes q ON qi.quote_id = q.id
      WHERE q.supplier_id = ?
    `, [supplier.id]) as any[]

    let totalDeviation = 0
    let deviationCount = 0

    for (const qi of quoteItems) {
      const lowestPrice = queryOne(`
        SELECT MIN(qi2.unit_price) as lowest
        FROM quote_items qi2
        JOIN quotes q2 ON qi2.quote_id = q2.id
        WHERE qi2.inquiry_item_id = ?
      `, [qi.inquiry_item_id]) as { lowest: number | null }

      if (lowestPrice.lowest !== null && lowestPrice.lowest > 0) {
        const deviation = ((qi.unit_price - lowestPrice.lowest) / lowestPrice.lowest) * 100
        totalDeviation += deviation
        deviationCount++
      }
    }

    const avgDeviation = deviationCount > 0 ? totalDeviation / deviationCount : 0

    return {
      ...supplier,
      quoteCount: quoteCount.cnt,
      winCount: winCount.cnt,
      winRate: Math.round(winRate * 100) / 100,
      avgDeviation: Math.round(avgDeviation * 100) / 100,
    }
  })

  res.json({ success: true, data: result })
})

router.get('/suppliers/:id', (req: Request, res: Response) => {
  const { id } = req.params

  const supplier = queryOne('SELECT * FROM suppliers WHERE id = ?', [id])
  if (!supplier) {
    res.status(404).json({ success: false, error: 'Supplier not found' })
    return
  }

  const quotes = queryAll(`
    SELECT q.*, i.title as inquiry_title
    FROM quotes q
    JOIN inquiries i ON q.inquiry_id = i.id
    WHERE q.supplier_id = ?
    ORDER BY q.submitted_at DESC
  `, [id]) as any[]

  const quoteHistory = quotes.map(quote => {
    const items = queryAll(`
      SELECT qi.*, ii.name as item_name
      FROM quote_items qi
      JOIN inquiry_items ii ON qi.inquiry_item_id = ii.id
      WHERE qi.quote_id = ?
    `, [quote.id])
    return { ...quote, items }
  })

  const priceTrend = queryAll(`
    SELECT ii.name as item_name, qi.unit_price, q.submitted_at
    FROM quote_items qi
    JOIN quotes q ON qi.quote_id = q.id
    JOIN inquiry_items ii ON qi.inquiry_item_id = ii.id
    WHERE q.supplier_id = ?
    ORDER BY q.submitted_at ASC
  `, [id]) as any[]

  const trendByItem: Record<string, any[]> = {}
  for (const pt of priceTrend) {
    if (!trendByItem[pt.item_name]) {
      trendByItem[pt.item_name] = []
    }
    trendByItem[pt.item_name].push({
      unitPrice: pt.unit_price,
      submittedAt: pt.submitted_at,
    })
  }

  res.json({
    success: true,
    data: {
      supplier,
      quoteHistory,
      priceTrend: Object.entries(trendByItem).map(([itemName, data]) => ({
        itemName,
        data,
      })),
    },
  })
})

export default router
