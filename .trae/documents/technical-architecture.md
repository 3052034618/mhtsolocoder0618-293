## 1. 架构设计

```mermaid
graph TB
    subgraph Frontend["前端层"]
        A["React + Vite + TailwindCSS"]
        B["React Router - 页面路由"]
        C["Zustand - 状态管理"]
        D["Recharts - 数据图表"]
    end
    subgraph Backend["后端层"]
        E["Express.js - API服务"]
        F["Nodemailer - 邮件发送"]
        G["UUID - 专属链接生成"]
    end
    subgraph Data["数据层"]
        H["SQLite - 关系型数据库"]
        I["Better-sqlite3 - 驱动"]
    end
    A --> B
    A --> C
    A --> D
    A --> E
    E --> F
    E --> G
    E --> H
    H --> I
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite
- **初始化工具**：Vite
- **后端**：Express@4
- **数据库**：SQLite（Better-sqlite3），轻量部署，无需外部数据库服务
- **邮件**：Nodemailer（支持SMTP配置）
- **状态管理**：Zustand
- **图表**：Recharts
- **路由**：React Router v6
- **图标**：Lucide React
- **字体**：Noto Sans SC + JetBrains Mono（Google Fonts）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 仪表盘概览页 |
| `/inquiries` | 询价单列表页 |
| `/inquiries/new` | 新建询价单页 |
| `/inquiries/:id` | 询价详情页 |
| `/inquiries/:id/compare` | 报价对比页 |
| `/orders` | 采购订单列表页 |
| `/orders/:id` | 订单详情页 |
| `/history` | 历史报价库页 |
| `/analytics` | 供应商分析页 |
| `/quote/:token` | 供应商报价填写页（无需登录） |

## 4. API定义

### 4.1 询价管理

```typescript
// 创建询价单
POST /api/inquiries
Body: {
  title: string
  deadline: string
  items: Array<{ name: string; spec: string; quantity: number; unit: string }>
  supplierIds: string[]
}
Response: { id: string }

// 获取询价单列表
GET /api/inquiries?status=draft|sent|quoting|completed&page=1&pageSize=20
Response: { data: Inquiry[], total: number }

// 获取询价单详情
GET /api/inquiries/:id
Response: Inquiry & { suppliers: Supplier[], quotes: Quote[] }

// 发送询价邮件
POST /api/inquiries/:id/send
Response: { sentCount: number }

// 更新询价单
PUT /api/inquiries/:id
Body: Partial<Inquiry>
```

### 4.2 供应商报价

```typescript
// 获取询价信息（供应商专属链接）
GET /api/quote/:token
Response: { inquiry: Inquiry, supplier: Supplier }

// 提交报价
POST /api/quote/:token
Body: {
  items: Array<{ inquiryItemId: string; unitPrice: number; leadTime: number; moq: number }>
  remarks: string
}
```

### 4.3 报价对比

```typescript
// 获取报价对比数据
GET /api/inquiries/:id/compare
Response: {
  items: Array<{
    inquiryItem: InquiryItem
    quotes: Array<{ supplierId: string; supplierName: string; unitPrice: number; leadTime: number; moq: number; isLowest: boolean }>
  }>
}
```

### 4.4 采购订单

```typescript
// 生成采购订单草稿
POST /api/inquiries/:id/generate-order
Body: {
  selections: Array<{ inquiryItemId: string; supplierId: string }>
}
Response: { orderId: string }

// 获取订单列表
GET /api/orders?status=draft|pending|approved|sent
Response: { data: Order[], total: number }

// 审批订单
PUT /api/orders/:id/approve
Body: { action: "approve" | "reject"; comment?: string }
```

### 4.5 历史报价与统计

```typescript
// 按物料查询历史报价
GET /api/history?keyword=xxx
Response: Array<{ inquiryItem: InquiryItem; quotes: Quote[]; inquiry: Inquiry }>

// 供应商统计
GET /api/analytics/suppliers
Response: Array<{
  supplierId: string; supplierName: string;
  quoteCount: number; winCount: number; winRate: number;
  avgDeviation: number
}>

// 供应商详情统计
GET /api/analytics/suppliers/:id
Response: {
  supplier: Supplier;
  quotes: Array<{ inquiry: Inquiry; item: InquiryItem; unitPrice: number; leadTime: number; isWin: boolean }>;
  priceTrend: Array<{ date: string; avgPrice: number; marketAvg: number }>;
}
```

### 4.6 供应商管理

```typescript
// 获取供应商列表
GET /api/suppliers
Response: Supplier[]

// 创建供应商
POST /api/suppliers
Body: { name: string; contact: string; email: string; phone: string; category: string }
Response: { id: string }
```

## 5. 服务端架构图

```mermaid
graph LR
    A["Controller层"] --> B["Service层"]
    B --> C["Repository层"]
    C --> D["SQLite数据库"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    Inquiry ||--o{ InquiryItem : contains
    Inquiry ||--o{ InquirySupplier : "sends to"
    InquirySupplier ||--o| Supplier : references
    Supplier ||--o{ Quote : submits
    InquiryItem ||--o{ QuoteItem : "quoted in"
    Quote ||--o{ QuoteItem : contains
    Quote }o--|| Inquiry : "belongs to"
    Quote }o--|| Supplier : "submitted by"
    Order ||--o{ OrderItem : contains
    OrderItem }o--|| Supplier : "awarded to"
    OrderItem }o--|| InquiryItem : "derived from"
    Order }o--|| Inquiry : "generated from"

    Inquiry {
        string id PK
        string title
        string status
        date deadline
        date createdAt
        date updatedAt
    }
    InquiryItem {
        string id PK
        string inquiryId FK
        string name
        string spec
        number quantity
        string unit
    }
    InquirySupplier {
        string id PK
        string inquiryId FK
        string supplierId FK
        string quoteToken
        boolean emailSent
        date sentAt
    }
    Supplier {
        string id PK
        string name
        string contact
        string email
        string phone
        string category
        date createdAt
    }
    Quote {
        string id PK
        string inquiryId FK
        string supplierId FK
        string remarks
        date submittedAt
    }
    QuoteItem {
        string id PK
        string quoteId FK
        string inquiryItemId FK
        number unitPrice
        number leadTime
        number moq
    }
    Order {
        string id PK
        string inquiryId FK
        string status
        string approvedBy
        date approvedAt
        date createdAt
    }
    OrderItem {
        string id PK
        string orderId FK
        string inquiryItemId FK
        string supplierId FK
        number unitPrice
        number quantity
        number totalPrice
        number leadTime
        number moq
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  category TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE inquiries (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  deadline TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE inquiry_items (
  id TEXT PRIMARY KEY,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  name TEXT NOT NULL,
  spec TEXT,
  quantity REAL NOT NULL,
  unit TEXT,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE inquiry_suppliers (
  id TEXT PRIMARY KEY,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  quote_token TEXT UNIQUE NOT NULL,
  email_sent INTEGER DEFAULT 0,
  sent_at TEXT
);

CREATE TABLE quotes (
  id TEXT PRIMARY KEY,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  remarks TEXT,
  submitted_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE quote_items (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL REFERENCES quotes(id),
  inquiry_item_id TEXT NOT NULL REFERENCES inquiry_items(id),
  unit_price REAL NOT NULL,
  lead_time INTEGER,
  moq INTEGER
);

CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id),
  status TEXT DEFAULT 'draft',
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  inquiry_item_id TEXT NOT NULL REFERENCES inquiry_items(id),
  supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  unit_price REAL NOT NULL,
  quantity REAL NOT NULL,
  total_price REAL NOT NULL,
  lead_time INTEGER,
  moq INTEGER
);

CREATE INDEX idx_inquiries_status ON inquiries(status);
CREATE INDEX idx_inquiry_items_inquiry ON inquiry_items(inquiry_id);
CREATE INDEX idx_inquiry_suppliers_inquiry ON inquiry_suppliers(inquiry_id);
CREATE INDEX idx_inquiry_suppliers_token ON inquiry_suppliers(quote_token);
CREATE INDEX idx_quotes_inquiry ON quotes(inquiry_id);
CREATE INDEX idx_quotes_supplier ON quotes(supplier_id);
CREATE INDEX idx_quote_items_quote ON quote_items(quote_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order ON order_items(order_id);
```
