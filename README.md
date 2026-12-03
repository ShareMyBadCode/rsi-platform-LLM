# rsi-platform-LLM — 记忆编排可视化前端

配套后端：`rsi-spring-boot-LLM`（记忆结构 + LLM 自动编排）
配套引擎：`rsi-flow-LLM`（动态注册 `getFlows` / `addFlow`）

## 这个前端能看到什么

页面只有一块画布 + 三个入口，目的就是**让"编排过程"可见**：

| 入口 | 作用 | 画布展示 |
|---|---|---|
| 左上角「向记忆提问」输入框 | 自己敲一个问题、选一个记忆分区（ctx0~ctx4），点「自动编排并回答」 | 大模型**现场为该问题生成**的编排结构（节点 + 连线），面板里同时列出节点清单、参考骨架、耗时与答案 |
| 「运行 10 套」 | 用**人工设计**的 4 类骨架跑 10 道示范题 | 每切换一题，画布换成该题专属的人工编排结构（节点标题带题目语义，例如「冲突裁决：取最新年龄」） |
| 「LLM 自动编排 10 题」 | 同样 10 道题，但结构由大模型现场生成 | 每题运行前画布先换成**大模型生成的结构**，再执行并给出答案 |

三种模式都把「结构 → 执行 → 答案」串在同一个界面上：
**看到结构**（画布）、**看到这题为什么这么编排**（节点标题 / 入参出参）、**看到结果**（答案 + 标准答案对照）。

## 目录与关键文件

```
src/xpages/Login/index.tsx                    页面主入口（三个入口的交互 + 结果面板拖动/缩放）
src/xpages/Login/test/memory_demos.tsx         10 道题的人工编排视图（4 骨架 + 每题专属节点标题）
src/xpages/Login/test/llm_orchestrate.ts       LLM 自动编排：调后端 + 把生成的 flow 转成画布元素
src/flows/.../flowTesting.core/Run/index.ts    flowRun（FLOW_RUN）与 memoryOrchestrate（FLOW_MEMORY_ORCHESTRATE）
```

## 运行

后端先起（默认 39910，需带 LLM 配置，见后端仓库 README）：

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

说明：
- 前端请求后端用绝对地址 `http://localhost:39910/api/engine/flow`（后端已开 `@CrossOrigin("*")`）。
  早期版本走 Next.js rewrite 代理，但 dev 代理有 30s 超时，会把耗时较长的记忆流程变成 500，因此改为直连。
- 单题耗时：人工骨架约 10–40s；LLM 自动编排首次要先生成结构，约 60–180s（画布在生成完成后切换）。

## 交付物对应关系

- 10 道题的人工编排结构 + 每题修复前后对比：见 `rsi-data-analysis` 仓库中的分析文档
- 全量 300 题准确率、LLM 自动编排 vs 人工编排对照数字：见 `rsi-spring-boot-LLM/Readme.md`
