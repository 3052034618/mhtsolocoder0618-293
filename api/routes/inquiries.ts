import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { queryAll, queryOne, runSql } from '../database.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1
  const pageSize = parseInt(req.query.pageSize as string) || 10
  const status = req.query.status as string

  let whereClause = ''
  const params: any[] = []
  if (status) {
    whereClause = 'WHERE i.status = ?'
    params.push(status)
  }

  const total = queryOne(`SELECT COUNT(*) as cnt FROM inquiries i ${whereClause}`, params) as { cnt: number }

  const offset = (page - 1) * pageSize
  const inquiries = queryAll(`
    SELECT i.*,
      (SELECT COUNT(*) FROM inquiry_items WHERE inquiry_id = i.id) as item_count,
      (SELECT COUNT(*) FROM quotes WHERE inquiry_id = i.id) as quote_count
    FROM inquiries i
    ${whereClause}
    ORDER BY i.created_at DESC
    LIMIT ? OFFSET ?
  `, [...params, pageSize, offset])

  res.json({
    success: true,
    data: {
      list: inquiries,
      pagination: { page, pageSize, total: total.cnt, totalPages: Math.ceil(total.cnt / pageSize) },
    },
  })
})

router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [id])
  if (!inquiry) {
    res.status(404).json({ success: false, error: 'Inquiry not found' })
    return
  }

  const items = queryAll('SELECT * FROM inquiry_items WHERE inquiry_id = ? ORDER BY sort_order', [id])

  const suppliers = queryAll(`
    SELECT iss.*, s.name as supplier_name, s.contact, s.email,
      (SELECT COUNT(*) FROM quotes WHERE inquiry_id = iss.inquiry_id AND supplier_id = iss.supplier_id) as has_quoted
    FROM inquiry_suppliers iss
    JOIN suppliers s ON iss.supplier_id = s.id
    WHERE iss.inquiry_id = ?
  `, [id])

  const quotes = queryAll(`
    SELECT q.*, s.name as supplier_name
    FROM quotes q
    JOIN suppliers s ON q.supplier_id = s.id
    WHERE q.inquiry_id = ?
    ORDER BY q.submitted_at DESC
  `, [id])

  const quoteItemsMap: Record<string, any[]> = {}
  for (const q of quotes) {
    const qObj = q as any
    quoteItemsMap[qObj.id] = queryAll('SELECT * FROM quote_items WHERE quote_id = ?', [qObj.id])
  }

  res.json({
    success: true,
    data: {
      inquiry,
      items,
      suppliers,
      quotes: quotes.map((q: any) => ({ ...q, items: quoteItemsMap[q.id] || [] })),
    },
  })
})

router.post('/', (req: Request, res: Response) => {
  const { title, deadline, items, supplierIds } = req.body
  if (!title) {
    res.status(400).json({ success: false, error: 'title is required' })
    return
  }

  const inquiryId = uuidv4()
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)

  runSql(
    'INSERT INTO inquiries (id, title, status, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [inquiryId, title, 'draft', deadline || null, now, now]
  )

  if (items && Array.isArray(items)) {
    for (let index = 0; index < items.length; index++) {
      const item = items[index]
      runSql(
        'INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [uuidv4(), inquiryId, item.name, item.spec || null, item.quantity, item.unit || null, index]
      )
    }
  }

  if (supplierIds && Array.isArray(supplierIds)) {
    for (const supplierId of supplierIds) {
      runSql(
        'INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, 0, NULL)',
        [uuidv4(), inquiryId, supplierId, uuidv4()]
      )
    }
  }

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [inquiryId])
  res.status(201).json({ success: true, data: inquiry })
})

router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [id]) as any
  if (!inquiry) {
    res.status(404).json({ success: false, error: 'Inquiry not found' })
    return
  }
  if (inquiry.status !== 'draft') {
    res.status(400).json({ success: false, error: 'Only draft inquiries can be updated' })
    return
  }

  const { title, deadline, items, supplierIds } = req.body
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)

  if (title) {
    runSql(
      'UPDATE inquiries SET title = ?, deadline = ?, updated_at = ? WHERE id = ?',
      [title, deadline !== undefined ? deadline : inquiry.deadline, now, id]
    )
  }

  if (items && Array.isArray(items)) {
    runSql('DELETE FROM inquiry_items WHERE inquiry_id = ?', [id])
    for (let index = 0; index < items.length; index++) {
      const item = items[index]
      runSql(
        'INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [uuidv4(), id, item.name, item.spec || null, item.quantity, item.unit || null, index]
      )
    }
  }

  if (supplierIds && Array.isArray(supplierIds)) {
    runSql('DELETE FROM inquiry_suppliers WHERE inquiry_id = ?', [id])
    for (const supplierId of supplierIds) {
      runSql(
        'INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, 0, NULL)',
        [uuidv4(), id, supplierId, uuidv4()]
      )
    }
  }

  const updated = queryOne('SELECT * FROM inquiries WHERE id = ?', [id])
  res.json({ success: true, data: updated })
})

router.post('/:id/send', (req: Request, res: Response) => {
  const { id } = req.params

  const inquiry = queryOne('SELECT * FROM inquiries WHERE id = ?', [id]) as any
  if (!inquiry) {
    res.status(404).json({ success: false, error: 'Inquiry not found' })
    return
  }

  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
  runSql('UPDATE inquiries SET status = ?, updated_at = ? WHERE id = ?', ['sent', now, id])

  const suppliers = queryAll(`
    SELECT iss.quote_token, iss.supplier_id, s.name as supplier_name, s.email
    FROM inquiry_suppliers iss
    JOIN suppliers s ON iss.supplier_id = s.id
    WHERE iss.inquiry_id = ?
  `, [id]) as any[]

  let sentCount = 0
  for (const s of suppliers) {
    runSql(
      'UPDATE inquiry_suppliers SET email_sent = 1, sent_at = ? WHERE inquiry_id = ? AND supplier_id = ?',
      [now, id, s.supplier_id]
    )
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5176'
    const quoteUrl = `${frontendUrl}/quote/${s.quote_token}`
    console.log(`[Email Simulation] Sending quote invitation to ${s.supplier_name} (${s.email}) - URL: ${quoteUrl}`)
    sentCount++
  }

  res.json({ success: true, data: { sentCount } })
})

export default router
