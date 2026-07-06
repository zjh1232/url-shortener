# URL 短链接服务

[GitHub 仓库](https://github.com/zjh1232/url-shortener)

一个功能完整的 URL 短链接生成服务，支持自定义短码、访问统计、QR 码生成和链接有效期设置。

## 技术栈

- **后端**：Python FastAPI + SQLAlchemy (async) + SQLite/PostgreSQL
- **前端**：React 18 + Vite
- **部署**：Docker + Docker Compose

## 功能特性

- 长链接 → 短链接生成（base62 随机编码，碰撞自动重试）
- 自定义短码后缀
- 301 跳转到原链接
- 每次访问记录（时间、来源、浏览器、IP）
- 访问统计（总点击数 + 近7天每日数据）
- QR 码生成
- 链接有效期设置

## 快速开始

### 方式一：本地运行

```bash
# 1. 进入后端目录
cd backend

# 2. 安装依赖
pip install -r requirements.txt

# 3. 启动后端服务
uvicorn app.main:app --reload --port 8000

# 4. 新开终端，进入前端目录
cd frontend

# 5. 安装依赖
npm install

# 6. 启动前端开发服务器
npm run dev
```

### 方式二：Docker 部署

```bash
# 在项目根目录执行
docker-compose up --build
```

启动后访问：
- 前端页面：http://localhost:5173
- API 文档：http://localhost:8000/docs
- API 基础路径：http://localhost:8000

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /shorten | 创建短链接 |
| GET  | /{short_code} | 跳转到原链接 |
| GET  | /stats/{short_code} | 获取统计数据 |
| GET  | /qrcode/{short_code} | 生成 QR 码 |

### 创建短链接示例

```bash
curl -X POST http://localhost:8000/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/very/long/url"}'
```

响应：
```json
{
  "short_url": "http://localhost:8000/abc1234",
  "short_code": "abc1234",
  "original_url": "https://example.com/very/long/url",
  "created_at": "2024-01-01T00:00:00",
  "expires_at": null
}
```

## 项目亮点（面试用）

1. **短码生成策略**：使用 `secrets` 模块的密码学安全随机数 + base62 字母表，碰撞时自动重试并扩容
2. **异步架构**：全程 async/await，SQLAlchemy 异步 session，高并发场景性能好
3. **重定向策略**：使用 301（永久重定向）方便浏览器/CDN 缓存，如需统计每次点击可改为 302
4. **扩展预留**：代码结构支持快速添加 Redis 缓存、用户认证、自定义域名等功能

## 部署到生产

推荐使用 Render 或 Railway：
1. 将代码推送到 GitHub
2. 在 Render 创建新 Web Service，连接仓库
3. 设置环境变量：`BASE_URL`、`DATABASE_URL`
4. 部署后自动获得 HTTPS 域名

