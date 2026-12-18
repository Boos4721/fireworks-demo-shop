/**
 * PostgreSQL 商品库（node-postgres / pg）
 *
 * 连接参数优先读环境变量：
 *   DATABASE_URL=postgres://user:password@host:5432/dbname
 * 或分开配置：PGHOST / PGPORT / PGUSER / PGPASSWORD / PGDATABASE
 *
 * 表结构见 schema.sql；服务启动时 init() 会自动建表并写入初始商品。
 */
const { Pool } = require('pg');

const useSsl = process.env.PGSSL === 'true';
const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL, ssl: useSsl ? { rejectUnauthorized: false } : false }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD || 'postgres',
        database: process.env.PGDATABASE || 'fireworks_demo',
        ssl: useSsl ? { rejectUnauthorized: false } : false
      }
);

const SEED = {
  id: 'china-red-100',
  name: '中国红 · 100发组合烟花',
  sub: '精品烟花 · 喜庆之选｜节日 / 婚礼 / 开业 / 派对 / 家庭聚会',
  price: 268,
  originPrice: 328,
  stock: 128,
  sales: 2386,
  onShelf: true,
  packs: [
    { id: 'p1', name: '单箱装', qty: 1, price: 268, origin: 328, tag: '尝鲜价' },
    { id: 'p2', name: '2箱喜庆装', qty: 2, price: 516, origin: 656, tag: '省40元' },
    { id: 'p4', name: '4箱团购装', qty: 4, price: 996, origin: 1312, tag: '团购更省' }
  ],
  scenes: ['节日庆典', '婚礼庆典', '开业庆典', '生日派对', '家庭聚会', '团购批发']
};

function rowToProduct(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    sub: row.sub,
    price: Number(row.price),
    originPrice: Number(row.origin_price),
    stock: Number(row.stock),
    sales: Number(row.sales),
    onShelf: row.on_shelf,
    packs: row.packs,
    scenes: row.scenes
  };
}

/** 建表；初始商品不存在时写入种子数据 */
async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      sub          TEXT,
      price        NUMERIC NOT NULL,
      origin_price NUMERIC NOT NULL,
      stock        INTEGER NOT NULL,
      sales        INTEGER NOT NULL,
      on_shelf     BOOLEAN NOT NULL DEFAULT TRUE,
      packs        JSONB NOT NULL,
      scenes       JSONB NOT NULL,
      updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
  const exists = await pool.query('SELECT id FROM products WHERE id = $1', [SEED.id]);
  if (exists.rows.length === 0) {
    await pool.query(
      `INSERT INTO products (id, name, sub, price, origin_price, stock, sales, on_shelf, packs, scenes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        SEED.id, SEED.name, SEED.sub, SEED.price, SEED.originPrice,
        SEED.stock, SEED.sales, SEED.onShelf,
        JSON.stringify(SEED.packs), JSON.stringify(SEED.scenes)
      ]
    );
  }
}

async function listProducts() {
  const res = await pool.query('SELECT * FROM products ORDER BY id');
  return res.rows.map(rowToProduct);
}

async function getProduct(id) {
  const res = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  return rowToProduct(res.rows[0]);
}

/** 允许更新的字段：接口字段名 -> 数据库列名 */
const COLUMN_MAP = {
  name: 'name',
  sub: 'sub',
  price: 'price',
  originPrice: 'origin_price',
  stock: 'stock',
  sales: 'sales',
  onShelf: 'on_shelf',
  packs: 'packs',
  scenes: 'scenes'
};

async function updateProduct(id, patch) {
  const sets = [];
  const values = [];
  let n = 1;
  for (const [field, column] of Object.entries(COLUMN_MAP)) {
    if (patch[field] === undefined) continue;
    const value = (column === 'packs' || column === 'scenes') ? JSON.stringify(patch[field]) : patch[field];
    sets.push(`${column} = $${n++}`);
    values.push(value);
  }
  if (sets.length === 0) return getProduct(id);
  sets.push('updated_at = now()');
  values.push(id);
  const res = await pool.query(
    `UPDATE products SET ${sets.join(', ')} WHERE id = $${n} RETURNING *`,
    values
  );
  return rowToProduct(res.rows[0]);
}

async function close() {
  await pool.end();
}

module.exports = { init, pool, listProducts, getProduct, updateProduct, close };
