import initSqlJs from 'sql.js'
import { v4 as uuidv4 } from 'uuid'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let db: any = null

export interface QueryResult {
  changes: number
  lastInsertRowid: number
}

export function getDb() {
  if (db) return db
  throw new Error('Database not initialized. Call initDb() first.')
}

export async function initDb() {
  if (db) return db

  const SQL = await initSqlJs()

  const dataDir = path.resolve(__dirname, '..', 'data')
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  const dbPath = path.join(dataDir, 'procurement.db')
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath)
    db = new SQL.Database(fileBuffer)
  } else {
    db = new SQL.Database()
  }

  db.run('PRAGMA foreign_keys = ON')

  const origRun = db.run.bind(db)
  const origExec = db.exec.bind(db)

  db._saveTimer = setInterval(() => {
    saveDb()
  }, 5000)

  initTables()
  seedData()

  return db
}

export function saveDb() {
  if (!db) return
  try {
    const data = db.export()
    const buffer = Buffer.from(data)
    const dataDir = path.resolve(__dirname, '..', 'data')
    const dbPath = path.join(dataDir, 'procurement.db')
    fs.writeFileSync(dbPath, buffer)
  } catch (e) {
    console.error('Failed to save database:', e)
  }
}

export function queryAll(sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const results: any[] = []
  while (stmt.step()) {
    results.push(stmt.getAsObject())
  }
  stmt.free()
  return results
}

export function queryOne(sql: string, params: any[] = []): any | undefined {
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  let result: any = undefined
  if (stmt.step()) {
    result = stmt.getAsObject()
  }
  stmt.free()
  return result
}

export function runSql(sql: string, params: any[] = []): QueryResult {
  db.run(sql, params)
  saveDb()
  return { changes: db.getRowsModified(), lastInsertRowid: 0 }
}

export function execSql(sql: string) {
  db.exec(sql)
  saveDb()
}

function initTables() {
  execSql(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, contact TEXT NOT NULL,
      email TEXT NOT NULL, phone TEXT, category TEXT, created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT DEFAULT 'draft',
      deadline TEXT, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS inquiry_items (
      id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
      name TEXT NOT NULL, spec TEXT, quantity REAL NOT NULL, unit TEXT, sort_order INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS inquiry_suppliers (
      id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
      supplier_id TEXT NOT NULL REFERENCES suppliers(id), quote_token TEXT UNIQUE NOT NULL,
      email_sent INTEGER DEFAULT 0, sent_at TEXT
    );
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
      supplier_id TEXT NOT NULL REFERENCES suppliers(id), remarks TEXT, submitted_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS quote_items (
      id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES quotes(id),
      inquiry_item_id TEXT NOT NULL REFERENCES inquiry_items(id),
      unit_price REAL NOT NULL, lead_time INTEGER, moq INTEGER
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
      status TEXT DEFAULT 'draft', approved_by TEXT, approved_at TEXT, sent_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
      inquiry_item_id TEXT NOT NULL REFERENCES inquiry_items(id),
      supplier_id TEXT NOT NULL REFERENCES suppliers(id),
      unit_price REAL NOT NULL, quantity REAL NOT NULL, total_price REAL NOT NULL,
      lead_time INTEGER, moq INTEGER
    );
  `)

  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status)',
    'CREATE INDEX IF NOT EXISTS idx_inquiry_items_inquiry ON inquiry_items(inquiry_id)',
    'CREATE INDEX IF NOT EXISTS idx_inquiry_suppliers_inquiry ON inquiry_suppliers(inquiry_id)',
    'CREATE INDEX IF NOT EXISTS idx_inquiry_suppliers_token ON inquiry_suppliers(quote_token)',
    'CREATE INDEX IF NOT EXISTS idx_quotes_inquiry ON quotes(inquiry_id)',
    'CREATE INDEX IF NOT EXISTS idx_quotes_supplier ON quotes(supplier_id)',
    'CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON quote_items(quote_id)',
    'CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)',
    'CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)',
  ]
  for (const idx of indexes) {
    db.run(idx)
  }

  try {
    db.run('ALTER TABLE orders ADD COLUMN sent_at TEXT')
  } catch (e) {
    // column already exists, ignore
  }

  saveDb()
}

function seedData() {
  const count = queryOne('SELECT COUNT(*) as cnt FROM suppliers')
  if (count && count.cnt > 0) return

  const suppliers = [
    { id: uuidv4(), name: '上海宝钢不锈钢有限公司', contact: '张伟', email: 'zhangwei@baosteel.cn', phone: '021-56781234', category: '金属材料' },
    { id: uuidv4(), name: '深圳华强电子科技股份公司', contact: '李明', email: 'liming@huaqiang.cn', phone: '0755-82345678', category: '电子元件' },
    { id: uuidv4(), name: '东莞鑫达精密模具厂', contact: '王强', email: 'wangqiang@xinda.cn', phone: '0769-22334455', category: '模具配件' },
    { id: uuidv4(), name: '苏州恒信电气有限公司', contact: '陈静', email: 'chenjing@hengxin.cn', phone: '0512-67889900', category: '电气设备' },
    { id: uuidv4(), name: '天津长城电缆集团', contact: '赵磊', email: 'zhaolei@changcheng.cn', phone: '022-58997766', category: '线缆材料' },
    { id: uuidv4(), name: '宁波海天塑机配件公司', contact: '刘洋', email: 'liuyang@haitian.cn', phone: '0574-55667788', category: '机械配件' },
    { id: uuidv4(), name: '广州南方轴承制造有限公司', contact: '黄丽', email: 'huangli@nanfang.cn', phone: '020-33445566', category: '轴承零件' },
    { id: uuidv4(), name: '杭州西湖化工有限公司', contact: '周杰', email: 'zhoujie@xihu-chem.cn', phone: '0571-88776655', category: '化工原料' },
  ]
  for (const s of suppliers) {
    runSql('INSERT INTO suppliers (id, name, contact, email, phone, category) VALUES (?, ?, ?, ?, ?, ?)',
      [s.id, s.name, s.contact, s.email, s.phone, s.category])
  }

  const [s1, s2, s3, s4, s5, s6, s7, s8] = suppliers

  const iq1Id = uuidv4()
  const iq1Item1 = uuidv4()
  const iq1Item2 = uuidv4()
  const iq1Item3 = uuidv4()
  runSql('INSERT INTO inquiries (id, title, status, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [iq1Id, '2025年Q3不锈钢板材采购', 'completed', '2025-07-15T23:59:59', '2025-06-01T09:00:00', '2025-06-10T14:30:00'])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq1Item1, iq1Id, '304不锈钢板', '2mm×1220×2440 2B面', 500, '张', 0])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq1Item2, iq1Id, '316L不锈钢板', '3mm×1220×2440 2B面', 200, '张', 1])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq1Item3, iq1Id, '201不锈钢卷板', '1.0mm×1220 NO.1', 1000, 'kg', 2])

  const iq1s1Token = uuidv4()
  const iq1s2Token = uuidv4()
  const iq1s3Token = uuidv4()
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq1Id, s1.id, iq1s1Token, 1, '2025-06-02T10:00:00'])
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq1Id, s3.id, iq1s2Token, 1, '2025-06-02T10:00:00'])
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq1Id, s6.id, iq1s3Token, 1, '2025-06-02T10:00:00'])

  const iq2Id = uuidv4()
  const iq2Item1 = uuidv4()
  const iq2Item2 = uuidv4()
  const iq2Item3 = uuidv4()
  const iq2Item4 = uuidv4()
  runSql('INSERT INTO inquiries (id, title, status, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [iq2Id, '电子元器件批量采购项目', 'quoting', '2025-08-01T23:59:59', '2025-06-10T10:00:00', '2025-06-15T16:00:00'])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq2Item1, iq2Id, 'STM32F103C8T6微控制器', 'LQFP-48 工业级', 5000, '个', 0])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq2Item2, iq2Id, '0805贴片电阻10KΩ', '1%精度 1/8W', 100000, '个', 1])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq2Item3, iq2Id, '电解电容470μF/25V', '105℃ 10×20mm', 20000, '个', 2])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq2Item4, iq2Id, 'LED发光二极管白色', '0603 150mcd', 50000, '个', 3])

  const iq2s1Token = uuidv4()
  const iq2s2Token = uuidv4()
  const iq2s4Token = uuidv4()
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq2Id, s2.id, iq2s1Token, 1, '2025-06-11T09:00:00'])
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq2Id, s8.id, iq2s2Token, 1, '2025-06-11T09:00:00'])
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq2Id, s4.id, iq2s4Token, 0, null])

  const iq3Id = uuidv4()
  const iq3Item1 = uuidv4()
  const iq3Item2 = uuidv4()
  runSql('INSERT INTO inquiries (id, title, status, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [iq3Id, '车间电气改造线缆采购', 'sent', '2025-07-20T23:59:59', '2025-06-15T08:30:00', '2025-06-18T11:00:00'])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq3Item1, iq3Id, 'YJV电力电缆3×70+1×35', '0.6/1kV 铜芯', 2000, '米', 0])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq3Item2, iq3Id, 'RVV控制电缆4×2.5', '450/750V 铜芯', 5000, '米', 1])

  const iq3s1Token = uuidv4()
  const iq3s2Token = uuidv4()
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq3Id, s5.id, iq3s1Token, 1, '2025-06-16T10:00:00'])
  runSql('INSERT INTO inquiry_suppliers (id, inquiry_id, supplier_id, quote_token, email_sent, sent_at) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), iq3Id, s4.id, iq3s2Token, 1, '2025-06-16T10:00:00'])

  const iq4Id = uuidv4()
  const iq4Item1 = uuidv4()
  runSql('INSERT INTO inquiries (id, title, status, deadline, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [iq4Id, '轴承及密封件常规采购', 'draft', '2025-09-01T23:59:59', '2025-06-18T10:00:00', '2025-06-18T10:00:00'])
  runSql('INSERT INTO inquiry_items (id, inquiry_id, name, spec, quantity, unit, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [iq4Item1, iq4Id, 'SKF6208-2RS深沟球轴承', '40×80×18mm 双面密封', 500, '个', 0])

  const q1Id = uuidv4()
  runSql('INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [q1Id, iq1Id, s1.id, '含税含运费，交货期7个工作日', '2025-06-05T14:00:00'])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q1Id, iq1Item1, 185.00, 7, 50])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q1Id, iq1Item2, 320.00, 7, 20])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q1Id, iq1Item3, 16.50, 10, 100])

  const q2Id = uuidv4()
  runSql('INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [q2Id, iq1Id, s3.id, '量大可再优惠，欢迎长期合作', '2025-06-06T09:30:00'])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q2Id, iq1Item1, 178.00, 5, 30])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q2Id, iq1Item2, 305.00, 5, 10])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q2Id, iq1Item3, 17.20, 7, 50])

  const q3Id = uuidv4()
  runSql('INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [q3Id, iq1Id, s6.id, '最小起订量见明细，支持分批交货', '2025-06-07T16:20:00'])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q3Id, iq1Item1, 192.00, 10, 100])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q3Id, iq1Item2, 335.00, 10, 50])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q3Id, iq1Item3, 15.80, 12, 200])

  const q4Id = uuidv4()
  runSql('INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [q4Id, iq2Id, s2.id, '原装正品，可提供质检报告', '2025-06-13T11:00:00'])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q4Id, iq2Item1, 8.50, 14, 100])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q4Id, iq2Item2, 0.008, 7, 10000])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q4Id, iq2Item3, 0.45, 10, 5000])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q4Id, iq2Item4, 0.06, 7, 5000])

  const q5Id = uuidv4()
  runSql('INSERT INTO quotes (id, inquiry_id, supplier_id, remarks, submitted_at) VALUES (?, ?, ?, ?, ?)',
    [q5Id, iq2Id, s8.id, '国产替代方案，性价比优', '2025-06-14T15:30:00'])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q5Id, iq2Item1, 6.80, 21, 500])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q5Id, iq2Item2, 0.006, 10, 20000])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q5Id, iq2Item3, 0.38, 14, 3000])
  runSql('INSERT INTO quote_items (id, quote_id, inquiry_item_id, unit_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?)',
    [uuidv4(), q5Id, iq2Item4, 0.045, 10, 10000])

  const o1Id = uuidv4()
  runSql('INSERT INTO orders (id, inquiry_id, status, approved_by, approved_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [o1Id, iq1Id, 'approved', '采购总监王总', '2025-06-12T10:00:00', '2025-06-11T09:00:00'])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o1Id, iq1Item1, s3.id, 178.00, 500, 89000.00, 5, 30])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o1Id, iq1Item2, s3.id, 305.00, 200, 61000.00, 5, 10])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o1Id, iq1Item3, s6.id, 15.80, 1000, 15800.00, 12, 200])

  const o2Id = uuidv4()
  runSql('INSERT INTO orders (id, inquiry_id, status, approved_by, approved_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [o2Id, iq2Id, 'draft', null, null, '2025-06-16T14:00:00'])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o2Id, iq2Item1, s2.id, 8.50, 5000, 42500.00, 14, 100])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o2Id, iq2Item2, s8.id, 0.006, 100000, 600.00, 10, 20000])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o2Id, iq2Item3, s8.id, 0.38, 20000, 7600.00, 14, 3000])
  runSql('INSERT INTO order_items (id, order_id, inquiry_item_id, supplier_id, unit_price, quantity, total_price, lead_time, moq) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuidv4(), o2Id, iq2Item4, s8.id, 0.045, 50000, 2250.00, 10, 10000])
}
