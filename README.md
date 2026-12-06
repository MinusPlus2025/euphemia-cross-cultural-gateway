# Euphemia 欧菲米亚 · 跨文化语境校准引擎

**知乎黑客松 S3 · 湾区共创季｜赛道三（AI × 出海 / 跨文化创新）参赛作品**

面向中国出海品牌与跨境团队的**跨文化发布前风控网关（Cross-Cultural Release Gateway）**，把「中文直觉 → 海外实际读法」的认知视差可视化、可溯源、可一键校准。

## 核心亮点

1. **双源认知视差 + 0 幻觉 URL 白名单审计**
   - 服务端使用 `Promise.allSettled` 并行调用知乎开放平台 `zhihu_search`（一线出海踩坑复盘）与 `global_search`（海外当地公开语境），单路设置 `6000ms` 硬超时。
   - 所有模型输出的证据链接必须通过本次真实检索池的 URL 白名单强校验，未命中/伪造链接自动拦截，响应体 `meta.audit` 如实输出 `latencyMs`、`searchMs`、`zhihuFetched`、`webFetched`、`verifiedUrls`、`hallucinationBlocked`。
2. **商业实景 Before/After 拉帘 + 发布风控门禁 + 当地买家第一视角**
   - 3 个预缓存实证案例均配有同机位商业实拍对比拉帘（日本红盒→黑金礼盒、马来西亚狗爪印→极简食盆、Kickstarter 棚拍→露营实景）及真实双源公开链接（`zhihuCount > 0 && webCount > 0`）。
   - 实时联动 **Release Gate 发布红绿灯（BLOCKED → READY TO SHIP）**、**出海合规分仪表环 + 六维风险雷达图**、**当地买家母语心理反应**以及**红删绿增审校 Diff（Track Changes）**。
3. **真实出海工作流闭环**
   - 支持中英双语界面切换（`中 / EN`）、同文案四市场横向预扫（日本 / 东南亚 / 欧美 / 中东）、`.txt / .md` 方案导入、一键导出可打印/另存 PDF 合规评审单、Markdown 团队修改清单、本地最近校准历史记录，以及**反哺知乎社区的复盘草稿与知识缺口提问草稿**。
4. **REST API + MCP Tool Schema**
   - 可直接作为企业服务端或 AI Agent 发布前的自动译审风控网关编排调用。

## 快速启动（零依赖，Node ≥ 20）

```bash
cd app
node server/index.js          # 默认监听 3000 端口
PORT=8787 node server/index.js
```

> 零第三方运行时依赖（仅使用 Node 标准库），开箱即跑；前后端支持同源运行，也支持静态前端托管于知乎 AI Works + 后端独立 HTTPS 部署（在 `public/config.js` 配置 `window.__EU_API_BASE__`）。

## 目录结构

```text
app/
├── server/
│   ├── index.js                入口：静态托管 + /api 路由 + 多域名 CORS
│   ├── config.js               环境变量读取、超时与脱敏指纹自检
│   ├── routes/
│   │   ├── health.js           GET /api/health、GET /api/probe
│   │   ├── data.js             GET /api/presets、GET /api/atlas
│   │   └── calibrate.js        POST /api/calibrate（并发检索→LLM→白名单审计→降级）
│   └── services/
│       ├── zhihuApi.js         知乎开放平台 HTTP 封装（zhihu_search / global_search / quota）
│       ├── queryPlanner.js     市场与品类检索规划 + 定价信号检测
│       ├── evidence.js         双源归并 + URL 白名单防幻觉强校验
│       ├── diagnose.js         OpenAI 兼容 LLM 诊断调用
│       ├── rules.js            通用规则库优雅降级（degraded_rules）
│       ├── rateLimit.js        IP 滑动窗口限流
│       └── cache.js            真 LRU + TTL 内存缓存
└── public/
    ├── index.html              暖纸编辑部主页面（中/英双语）
    ├── config.js               公开运行时配置（绝不含密钥）
    ├── visuals.js              实景拉帘 / 雷达仪表盘 / 发布门禁 / 真实世界地图 / PDF 评审单
    ├── app.js                  协同画布状态机、Diff 修订、历史记录、API/MCP 弹窗
    ├── styles.css              Monocle 暖纸编辑部设计系统
    ├── assets/scenes/          商业实拍 Before/After 组图 + 制图级世界地图
    └── data/                   预缓存双源实证案例、文化盲区图谱、兜底规则库
```

## 环境变量（严禁明文写入源码）

| 变量 | 必需 | 说明 |
|---|---|---|
| `PORT` | 否 | 服务端口，默认 `3000` |
| `ZHIHU_ACCESS_SECRET` | 实时双源必需 | 知乎开放平台 Bearer 凭证（仅服务端环境变量） |
| `LLM_BASE_URL` | 实时诊断必需 | OpenAI 兼容接口地址，如 `https://api.deepseek.com/v1` |
| `LLM_API_KEY` | 实时诊断必需 | LLM API 密钥（仅服务端环境变量） |
| `LLM_MODEL` | 实时诊断必需 | 如 `deepseek-chat` / `qwen-plus` / `gpt-4o-mini` |
| `CORS_ORIGINS` | 分离部署必需 | 允许跨域的前端域名，逗号分隔（如 AI Works 正式域名） |
| `SEARCH_LEG_TIMEOUT_MS` | 否 | 单路并发检索硬超时，默认 `6000` ms |
| `RATE_LIMIT_MAX` | 否 | 单 IP 每小时校准次数，默认 `40` |

## 优雅降级策略

| 异常场景 | `meta.mode` | 行为 |
|---|---|---|
| 双源正常 + LLM 正常 | `live` | 返回双源白名单强校验结果与完整 `meta.audit` |
| 单源超时/异常 | `live_partial` | 用可用源完成校准并如实标注 |
| 双源失败 / 未配凭证 | `degraded_rules` | 自动回退至通用规则库诊断，绝不伪造实时来源 |
| 检索成功但 LLM 异常 | `evidence_only` | 保留本次真实检索到的知乎/海外证据列表 |


## 可选知乎 OAuth 2.0 登录与 B2B 外贸渠道（v26）

- **免登完整体验 + 可选知乎登录**：评审与访客打开页面即可零门槛体验全部核心功能；顶栏同时提供可选的「知乎登录」入口（`/api/auth/zhihu/login` → `/api/auth/zhihu/callback` → `/api/auth/me` → `/api/auth/logout`），严格遵循知乎黑客松 OAuth 协议（优先读取 `authorization_code`、无损字符串解析 `int64 uid`、`App Key` 与 `access_token` 仅驻留服务端、浏览器仅持有 `HttpOnly` 会话 Cookie）。
- **B2B 外贸询盘与客商沟通通道**：新增 `b2b_inquiry` 投放渠道及日本/欧美/中东 B2B 商务礼仪与贸易欺诈/合规规则（共 16 条确定性出海合规规则）。

## 第三方素材与来源授权声明

1. **视觉与摄影素材**：`public/assets/scenes/` 下的 6 张商业实景对比图（`jp/my/ks-before/after.jpg`）及彩色世界地图（`world-map.jpg`）均为本项目团队原创 AI 生成素材，无第三方版权纠纷。
2. **界面图标与国旗**：全部功能图标与国家/地区旗帜均为手写内联矢量 SVG（遵循 MIT/ISC 开源风格），未引入未授权图库。
3. **证据与公开引用**：所有检索结果与预缓存实证案例中的知乎问答及海外公开网页均以超链接形式保留原始作者与来源 URL，供用户跳转原文核验，不篡改、不盗用原文版权。
