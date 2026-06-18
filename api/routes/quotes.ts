import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { queryAll, queryOne, runSql } from '../database.js'

const router = Router()

router.get('/:token', (req: Request, res: Response) => {
  const { token } = req.params

  const iss = queryOne(`
    SELECT iss.*, s.name as supplier_name
    FROM inquiry_suppliers iss
    JOIN suppliers s ON iss.supplier_id = s.id
    WHERE iss.quote_token = ?
  `, [token]) as any

  if (!iss) {
    res.status(404).json({ success: false, error: 'Invalid quote token' })
    return
  }

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [iss.inquiry_id]) as any
  const items = queryAll('SELECT * FROM inquiry_items WHERE inquiry_id = ? ORDER BY sort_order', [iss.inquiry_id])

  const existingQuote = queryOne(
    'SELECT * FROM quotes WHERE inquiry_id = ? AND supplier_id = ?',
    [iss.inquiry_id, iss.supplier_id]
  ) as any

  let quoteItems: any[] = []
  if (existingQuote) {
    quoteItems = queryAll('SELECT * FROM quote_items WHERE quote_id = ?', [existingQuote.id])
  }

  res.json({
    success: true,
    data: {
      inquiry: { title: inquiry.title, deadline: inquiry.deadline, status: inquiry.status },
      supplierName: iss.supplier_name,
      items,
      existingQuote: existingQuote ? { id: existingQuote.id, remarks: existingQuote.remarks, items: quoteItems } : null,
    },
  })
})

router.post('/:token', (req: Request, res: Response) => {
  const { token } = req.params
  const { items, remarks } = req.body

  const iss = queryOne(`
    SELECT iss.*, s.name as supplier_name
    FROM inquiry_suppliers iss
    JOIN suppliers s ON iss.supplier_id = s.id
    WHERE iss.quote_token = ?
  `, [token]) as any

  if (!iss) {
    res.status(404).json({ success: false, error: 'Invalid quote token' })
    return
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ success: false, error: 'items array is required' })
    return
  }

  const existingQuote = queryOne(
    'SELECT * FROM quotes WHERE inquiry_id = ? AND supplier_id = ?',
    [iss.inquiry_id, iss.supplier_id]
  ) as any

  if (existingQuote) {
    res.status(400).json({ success: false, error: 'Quote already submitted' })
    return
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  const quoteId = uuidv4()

  runSql(
    'INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [quoteId, iss.inquiry_id, iss.supplier_id, remarks || null, now]
  )

  for (const item of items) {
    runSql(
      'INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
      [uuidv4(), quoteId, item.inquiryItemId, item.unitPrice, item.leadTime || null, item.moq || null]
    )
  }

  const totalSuppliers = queryOne('SELECT COUNT(*) as cnt FROM inquiry_suppliers WHERE inquiry_id = ?', [iss.inquiry_id]) as { cnt: number }
  const quotedSuppliers = queryOne('SELECT COUNT(DISTINCT supplier_id) as cnt FROM quotes WHERE inquiry_id = ?', [iss.inquiry_id]) as { cnt: number }

  let newStatus = 'quoting'
  if (quotedSuppliers.cnt >= totalSuppliers.cnt) {
    newStatus = 'completed'
  }

  runSql('UPDATE inquiries SET status = ?, updated_at = ? WHERE id = ?', [newStatus, now, iss.inquiry_id])

  const quote = queryOne('SELECT * FROM quotes WHERE id = ?', [quoteId])
  res.status(201).json({ success: true, data: quote })
})

export default router
