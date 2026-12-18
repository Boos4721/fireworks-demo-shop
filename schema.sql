-- 烟花电商演示 Demo —— PostgreSQL 表结构
-- 数据库：fireworks_demo（先 CREATE DATABASE fireworks_demo; 再执行本脚本）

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
);

-- 初始商品由后端启动时自动写入；如需手动种子数据，可取消下面注释：
-- INSERT INTO products (id, name, sub, price, origin_price, stock, sales, on_shelf, packs, scenes)
-- VALUES (
--   'china-red-100',
--   '中国红 · 100发组合烟花',
--   '精品烟花 · 喜庆之选｜节日 / 婚礼 / 开业 / 派对 / 家庭聚会',
--   268, 328, 128, 2386, TRUE,
--   '[{"id":"p1","name":"单箱装","qty":1,"price":268,"origin":328,"tag":"尝鲜价"},
--     {"id":"p2","name":"2箱喜庆装","qty":2,"price":516,"origin":656,"tag":"省40元"},
--     {"id":"p4","name":"4箱团购装","qty":4,"price":996,"origin":1312,"tag":"团购更省"}]'::jsonb,
--   '["节日庆典","婚礼庆典","开业庆典","生日派对","家庭聚会","团购批发"]'::jsonb
-- )
-- ON CONFLICT (id) DO NOTHING;
