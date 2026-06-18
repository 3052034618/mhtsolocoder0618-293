import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { queryAll, queryOne, runSql } from '../database.js'

const router = Router()

router.get('/', (_req: Request, res: Response) => {
  const suppliers = queryAll('SELECT * FROM suppliers ORDER BY created_at DESC')
  res.json({ success: true, data: suppliers })
})

router.post('/', (req: Request, res: Response) => {
  const { name, contact, email, phone, category } = req.body
  if (!name || !contact || !email) {
    res.status(400).json({ success: false, error: 'name, contact, email are required' })
    return
  }
  const id = uuidv4()
  runSql(
    'INSERT INTO suppliers (id, name, contact, email, phone, category) VALUES (?, ?, ?, ?, ?, ?)',
    [id, name, contact, email, phone || null, category || null]
  )
  const supplier = queryOne('SELECT * FROM suppliers WHERE id = ?', [id])
  res.status(201).json({ success: true, data: supplier })
})

router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM suppliers WHERE id = ?', [id]) as any
  if (!existing) {
    res.status(404).json({ success: false, error: 'Supplier not found' })
    return
  }
  const { name, contact, email, phone, category } = req.body
  runSql(
    'UPDATE suppliers SET name = ?, contact = ?, email = ?, phone = ?, category = ? WHERE id = ?',
    [
      name || existing.name,
      contact || existing.contact,
      email || existing.email,
      phone !== undefined ? phone : existing.phone,
      category !== undefined ? category : existing.category,
      id
    ]
  )
  const updated = queryOne('SELECT * FROM suppliers WHERE id = ?', [id])
  res.json({ success: true, data: updated })
})

router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const existing = queryOne('SELECT * FROM suppliers WHERE id = ?', [id])
  if (!existing) {
    res.status(404).json({ success: false, error: 'Supplier not found' })
    return
  }
  runSql('DELETE FROM suppliers WHERE id = ?', [id])
  res.json({ success: true, message: 'Supplier deleted' })
})

export default router
