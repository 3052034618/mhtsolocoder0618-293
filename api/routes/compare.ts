import { Router, type Request, type Response } from 'express'
import { queryAll, queryOne } from '../database.js'

const router = Router()

router.get('/:inquiryId', (req: Request, res: Response) => {
  const { inquiryId } = req.params

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [inquiryId])
  if (!inquiry) {
    res.status(404).json({ success: false, error: 'Inquiry not found' })
    return
  }

  const items = queryAll('SELECT * FROM inquiry_items WHERE inquiry_id = ? ORDER BY sort_order', [inquiryId]) as any[]

  const quotes = queryAll(`
    SELECT q.id as quote_id, q.supplier_id, s.name as supplier_name, q.remarks, q.submitted_at
    FROM quotes q
    JOIN suppliers s ON q.supplier_id = s.id
    WHERE q.inquiry_id = ?
    ORDER BY q.submitted_at DESC
  `, [inquiryId]) as any[]

  const allQuoteItems = queryAll(`
    SELECT qi.*, q.supplier_id
    FROM quote_items qi
    JOIN quotes q ON qi.quote_id = q.id
    WHERE q.inquiry_id = ?
  `, [inquiryId]) as any[]

  const comparison = items.map(item => {
    const itemQuotes = allQuoteItems
      .filter(qi => qi.inquiry_item_id === item.id)
      .map(qi => {
        const quoteInfo = quotes.find(q => q.supplier_id === qi.supplier_id)
        return {
          quoteId: qi.quote_id,
          supplierId: qi.supplier_id,
          supplierName: quoteInfo?.supplier_name || '',
          unitPrice: qi.unit_price,
          leadTime: qi.lead_time,
          moq: qi.moq,
        }
      })

    const prices = itemQuotes.map(q => q.unitPrice)
    const lowestPrice = prices.length > 0 ? Math.min(...prices) : null

    return {
      inquiryItem: item,
      quotes: itemQuotes.map(q => ({
        ...q,
        isLowest: lowestPrice !== null && q.unitPrice === lowestPrice,
      })),
    }
  })

  res.json({ success: true, data: { inquiry, comparison } })
})

export default router
