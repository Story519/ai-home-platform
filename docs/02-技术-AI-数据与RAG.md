# 商品主数据、RAG、生图流水线与 3DGS POC

> 对应规划待办：`catalog-model`、`design-pipeline`、`rag-asset-pipeline`、`3dgs-poc`

---

## 1. 商品主数据（宜家子集起步）

### 1.1 实体关系（逻辑）

- **Brand**（可选）：宜家固定一条或扩展多品牌。  
- **Category**：树形（客厅/沙发…）。  
- **SKU**：最小售卖/展示单元。  
- **SKUVariant**：颜色/布料规格（若有）。  
- **Certificate**：环保证明等，多对多挂 SKU。  
- **MediaAsset**：主图、白底图、可选视频。  
- **PriceSnapshot**：标价与时间，支持历史追溯（用于估价）。

### 1.2 SKU 核心字段（清单与检索）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 内部主键 |
| source | enum | `ikea` / `self` / … |
| external_id | string | 宜家货号等 |
| name | string | 展示名 |
| category_id | FK | 类目 |
| description | text | 短描述，供 RAG 切片 |
| dimensions_mm | json | 长宽厚 |
| weight_kg | decimal | 物流与安装估算 |
| color / material_tags | string[] | 筛选 |
| price_current_cents | int | 当前参考价 |
| currency | string | CNY |
| product_url | string | 官网跳转 |
| main_image_urls | string[] | |
| certificate_ids | UUID[] | |
| is_active | bool | 下架开关 |
| embedding_text_fingerprint | string | 文本变更后重算向量 |
| updated_at | timestamptz | |

### 1.3 证书（环保与安全）

| 字段 | 说明 |
|------|------|
| id, sku_id, standard_code, issuer, cert_no, issue_date, expiry_date | |
| document_url | 存证 |
| verification_status | `pending` / `verified` / `rejected` |
| verified_by, verified_at | 人工或第三方 API |

### 1.4 向量检索元数据

- **向量库**：SKU 的 `name + description + category_path + tags` 拼接为 **chunk**，附 `sku_id` 元数据。  
- **图片向量**（可选 Phase 2）：主图 embedding，支持以图搜图。  
- **刷新策略**：商品表变更 → 异步队列重算 embedding。

---

## 2. RAG：数据源与接口

### 2.1 数据源（可增量）

| 来源 | 内容 | 切片单位 |
|------|------|----------|
| SKU 表 | 描述、尺寸、材质 | 每 SKU 1 条或多字段 |
| 证书 | 标准摘要 | 每证 1 条 |
| 风格素材库 | 参考图说明、风格标签 | 按图/段落 |
| 评测内容（若有） | 结构化摘要 | 按主题 |
| 安装说明 | FAQ | 按 Q&A |

### 2.2 检索与生成链路

```mermaid
sequenceDiagram
  participant U as User
  participant API as AppAPI
  participant RAG as RAGService
  participant V as VectorDB
  participant G as ImageGenAPI

  U->>API: 自然语言需求+房间图
  API->>RAG: 查询扩展
  RAG->>V: hybrid检索
  V-->>RAG: topK chunks+sku_id
  RAG-->>API: 结构化上下文+引用表
  API->>G: prompt+参考图策略
  G-->>API: 效果图
  API-->>U: 图+引用SKU建议
```

### 2.3 硬规则

- 所有进入 prompt 的片段必须带 **可追溯 source_id**（日志与调试）。  
- **幻觉兜底**：生成清单时 SKU 必须存在于库中 **且 is_active**。

---

## 3. 设计风格生成流水线（字节 / Google 最新 API）

### 3.1 原则

- **不自托管 SD+ControlNet** 作为主路径；采用 **商业生图 API**（字节火山/豆包系、Google 侧如团队指定的 nano 等）。  
- **多 provider 路由**：主失败 → 备；按 **成本/延迟/合规** 配置。

### 3.2 任务类型

| task_type | 输入 | 输出 |
|-----------|------|------|
| style_explore | 房间图 + 文本风格 + RAG 摘要 | 多套效果图 |
| style_refine | 选定图 + 修改指令 | 单套迭代 |
| furnish_place | 效果图 + 选定 SKU 白底图（Phase 2+） | 合成/重绘 |

### 3.3 结构约束策略（无 ControlNet 时）

- **参考图**：用户实景 + 线稿/平面图（若有）作为 **image-to-image / 参考一致性**（依供应商 API 能力选参）。  
- **强系统提示词**：房间类型、保留结构、门窗位置等 **负面提示** 减少乱改结构。  
- **后验校验**（可选）：简单 **结构相似度** 低于阈值则自动重试或换模型。

### 3.4 异步与版本

- 所有生成 **job 表**：`id, user_id, status, provider, params_json, result_urls, cost_estimate, created_at`。  
- **版本**：同一项目多版本效果图，支持回滚展示。

### 3.5 成本

- 记录 **每次调用 token/张数/单价**，汇总到 **用户维度与日维度**，对接 **免费额度** 限流。

---

## 4. 3D 高斯泼溅 POC（评估用）

### 4.1 目标

验证：「**多角度家具照片 → 可网页环绕预览的 3DGS 资产**」是否值得进 **v3.0+**。

### 4.2 POC 范围

- **SKU 数量**：**5–10 个** 高单价款（沙发/床）。  
- **输入**：每 SKU **20–40 张** 环绕照（或供应商提供）。  
- **输出**：可在 H5/小程序 **轻量查看器**（或外链）播放；与 **SKU id** 绑定。

### 4.3 评估维度

| 维度 | 通过线（示例） |
|------|----------------|
| 视觉还原 | 业务方主观打分 ≥X |
| 移动端性能 | 中档机 FPS 可接受 |
| 成本/件 | 拍摄+算力+存储 **≤Y 元** |
| 与效果图合成管线 | 是否需 **独立工作流** |

### 4.4 自研 vs 第三方

- **第三方扫描服务**：质量稳、单价高，适合首发形象款。  
- **自研流水线**：需 **重建工程师 + 算力**；仅当 SKU 量大且标准化拍摄后考虑。

**结论出口**：POC 报告一页纸：**Go / No-Go / 延后条件**。

---

*文档版本：v1*
