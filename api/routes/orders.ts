import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { queryAll, queryOne, runSql } from '../database.js'

const router = Router()

router.post('/', (req: Request, res: Response) => {
  const { inquiryId, selections } = req.body

  if (!inquiryId || !selections || !Array.isArray(selections)) {
    res.status(400).json({ success: false, error: 'inquiryId and selections array are required' })
    return
  }

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [inquiryId])
  if (!inquiry) {
    res.status(404).json({ success: false, error: 'Inquiry not found' })
    return
  }

  const orderId = uuidv4()
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)

  runSql(
    'INSERT INTO orders (id, inquiry_id, status, approved_by, approved_at, created_at) VALUES (?, ?, ?, NULL, NULL, ?)',
    [orderId, inquiryId, 'draft', now]
  )

  for (const sel of selections) {
    const quoteItem = queryOne(`
      SELECT qi.* FROM quote_items qi
      JOIN quotes q ON qi.quote_id = q.id
      WHERE q.inquiry_id = ? AND qi.inquiry_item_id = ? AND q.supplier_id = ?
    `, [inquiryId, sel.inquiryItemId, sel.supplierId]) as any

    if (!quoteItem) continue

    const inquiryItem = queryOne('SELECT * FROM inquiry_items WHERE id = ?', [sel.inquiryItemId]) as any
    if (!inquiryItem) continue

    const totalPrice = quoteItem.unit_price * inquiryItem.quantity
    runSql(
      'INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        uuidv4(), orderId, sel.inquiryItemId, sel.supplierId,
        quoteItem.unit_price, inquiryItem.quantity, totalPrice,
        quoteItem.lead_time, quoteItem.moq
      ]
    )
  }

  const order = queryOne('SELECT * FROM orders WHERE id = ?', [orderId])
  res.status(201).json({ success: true, data: order })
})

router.get('/', (req: Request, res: Response) => {
  const status = req.query.status as string

  let whereClause = ''
  const params: any[] = []
  if (status) {
    whereClause = 'WHERE o.status = ?'
    params.push(status)
  }

  const orders = queryAll(`
    SELECT o.*, i.title as inquiry_title
    FROM orders o
    JOIN inquiries i ON o.inquiry_id = i.id
    ${whereClause}
    ORDER BY o.created_at DESC
  `, params)

  res.json({ success: true, data: orders })
})

router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params

  const order = queryOne(`
    SELECT o.*, i.title as inquiry_title
    FROM orders o
    JOIN inquiries i ON o.inquiry_id = i.id
    WHERE o.id = ?
  `, [id])

  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found' })
    return
  }

  const items = queryAll(`
    SELECT oi.*, ii.name as item_name, ii.spec as item_spec, ii.unit as item_unit, s.name as supplier_name
    FROM order_items oi
    JOIN inquiry_items ii ON oi.inquiry_item_id = ii.id
    JOIN suppliers s ON oi.supplier_id = s.id
    WHERE oi.order_id = ?
  `, [id])

  res.json({ success: true, data: { order, items } })
})

router.put('/:id/approve', (req: Request, res: Response) => {
  const { id } = req.params
  const { action, comment } = req.body

  if (!action || !['approve', 'reject'].includes(action)) {
    res.status(400).json({ success: false, error: 'action must be approve or reject' })
    return
  }

  const order = queryOne('SELECT * FROM orders WHERE id = ?', [id]) as any
  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found' })
    return
  }

  if (order.status !== 'draft') {
    res.status(400).json({ success: false, error: 'Only draft orders can be approved' })
    return
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  if (action === 'approve') {
    runSql(
      'UPDATE orders SET status = ?, approved_by = ?, approved_at = ? WHERE id = ?',
      ['approved', comment || '审批人', now, id]
    )
  } else {
    runSql(
      'UPDATE orders SET status = ?, approved_by = NULL, approved_at = NULL WHERE id = ?',
      ['draft', id]
    )
  }

  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [id])
  res.json({ success: true, data: updated })
})

router.put('/:id/send', (req: Request, res: Response) => {
  const { id } = req.params

  const order = queryOne('SELECT * FROM orders WHERE id = ?', [id]) as any
  if (!order) {
    res.status(404).json({ success: false, error: 'Order not found' })
    return
  }

  if (order.status !== 'approved') {
    res.status(400).json({ success: false, error: 'Only approved orders can be sent' })
    return
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  runSql('UPDATE orders SET status = ?, sent_at = ? WHERE id = ?', ['sent', now, id])

  const updated = queryOne('SELECT * FROM orders WHERE id = ?', [id])
  res.json({ success: true, data: updated })
})

export default router
