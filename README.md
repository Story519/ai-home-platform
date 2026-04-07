# AI 家装平台（Monorepo）

微信小程序（原生 + TypeScript）+ NestJS API + React 管理端（Vite + Ant Design）。

## 要求

- Node.js ≥ 20
- [pnpm](https://pnpm.io) 9.x（已全局安装时可略过：`npm i -g pnpm`）

## 常用命令

```bash
pnpm install          # 安装全部 workspace
pnpm dev:api          # API http://localhost:3000 ，前缀 /api/v1
pnpm dev:admin        # 管理端 http://localhost:5173 ，/api 代理到 3000
```

## 小程序

1. 打开 **微信开发者工具** → 导入项目 → 目录选 `apps/miniprogram`。
2. 将 `project.config.json` 里的 `appid` 改成你的小程序 AppID。
3. 本地联调：启动 `pnpm dev:api`，在开发者工具 **详情 → 本地设置** 勾选 **不校验合法域名**。
4. 首页按钮会请求 `GET {globalData.apiBase}/api/v1/health`（默认 `http://127.0.0.1:3000`）。

集成 **Vant Weapp** 时：在小程序目录执行 `pnpm add @vant/weapp` 并按官方文档在 `app.json` 中配置 `usingComponents`。

## 目录

| 路径 | 说明 |
|------|------|
| `apps/miniprogram` | 微信小程序 |
| `apps/api` | NestJS |
| `apps/admin` | React 管理端 |
| `packages/shared` | 共享类型与常量（待接入各端） |
| `docs/` | PRD 与技术说明 |

## 环境变量（API）

可复制 `.env.example` 为 `apps/api/.env`（若使用 `@nestjs/config` 后再读取；当前默认端口 3000）。
