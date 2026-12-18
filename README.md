# 烟花电商演示 Demo（前台 + 管理端后端 + PostgreSQL + Nginx + GitHub Pages）

## 目录结构
```
烟花demo全栈/
├── server.js                     # 后端：Node.js 原生 http，REST 接口
├── db.js                         # PostgreSQL 数据访问层（pg 驱动连接池）
├── schema.sql                    # 商品表建表语句
├── .env.example                  # 数据库连接环境变量示例
├── package.json / package-lock.json
├── .github/workflows/pages.yml   # GitHub Pages 静态前台部署工作流
├── deploy/
│   └── nginx-fireworks-demo.conf # Nginx 反向代理配置
└── public/
    ├── index.html                # 前台页面 + 商家后台（HTML + 内联 CSS + JS）
    └── assets/                   # 图片、预览视频（未纳入仓库，见本目录 README）
```

## 一、准备 PostgreSQL
1. 建数据库（库名可自定义，与环境变量保持一致）：
   ```sql
   CREATE DATABASE fireworks_demo;
   ```
2. 执行建表脚本（后端启动时也会自动 `CREATE TABLE IF NOT EXISTS`，手动执行 `schema.sql` 可选）：
   ```bash
   psql -d fireworks_demo -f schema.sql
   ```

## 二、配置后端连接
复制环境变量示例并填写：
```bash
cp .env.example .env
```
```
DATABASE_URL=postgres://用户名:密码@127.0.0.1:5432/fireworks_demo
# 或使用 PGHOST / PGPORT / PGUSER / PGPASSWORD / PGDATABASE 分开配置
```

## 三、启动后端（真实部署）
```bash
npm install        # 安装 pg 驱动
npm start          # 等价 node server.js，默认 http://localhost:3000
```
启动时自动建表；初始商品不存在时写入种子数据。

### 接口
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/products` | 商品列表 |
| GET | `/api/products/:id` | 单个商品详情 |
| PUT | `/api/products/:id` | 更新价格、库存、上下架、套餐、场景等 |

## 四、Nginx 反向代理
配置文件：`deploy/nginx-fireworks-demo.conf`
1. 复制到 `/etc/nginx/conf.d/`（Debian/Ubuntu 也可放 `sites-available` 后软链到 `sites-enabled`）。
2. 修改 `server_name` 为实际域名或 IP。
3. 校验并重载：
   ```bash
   nginx -t
   systemctl reload nginx
   ```

## 五、GitHub Pages（仅静态前台演示）
**重要限制：GitHub Pages 是纯静态托管，不能运行 Node.js 后端，也不能连接 PostgreSQL。**

- `.github/workflows/pages.yml` 在推送到 `main` 后，把 `public/` 目录作为静态站点发布。
- Pages 上的前台走内置模拟数据：商品可浏览，但后台改价、库存、上下架不会写入数据库，刷新后还原。
- 完整的商品管理和持久化需要把 `server.js` + PostgreSQL 部署到服务器（本机、云主机或容器平台），Nginx 配置见上一节。

首次启用：仓库 **Settings → Pages → Source** 选择 **GitHub Actions**；工作流跑完后在 Pages 页面查看站点地址。私有仓库使用 Pages 的权限取决于当前 GitHub 套餐；如站点无法发布，可将仓库改为公开。

## 前端说明
- 商家后台在页面内「我的 → 商家演示后台」，改价、库存、上下架通过 `PUT /api/products/:id` 写入 PostgreSQL（仅在后端部署环境生效）。
- 页面启动先请求 `/api/products`；后端或数据库未连接时，沿用页面内联演示数据，不会白屏。
- 已移除原平台外壳：监控埋点、评论 iframe、运行时脚本，以及右下角「豆包 AI 生成」水印。

## 部署提示
- 生产环境建议用进程管理器（pm2 / systemd）常驻 Node 进程。
- 数据库账号最小权限应用到 `fireworks_demo` 库；`.env` 不要提交到代码仓库。
- 订单、购物车目前保存在前端浏览器；如需持久化到 PG，可再加订单表和对应接口。

## 合规提示
烟花爆竹属易燃易爆危险物品，购买、运输、燃放须遵守当地法规；本页面仅为演示原型，不产生真实交易。
