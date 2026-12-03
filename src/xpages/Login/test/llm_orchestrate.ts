/**
 * LLM 自动编排演示：点击运行后由大模型现场生成编排流程，
 * 画布同步切换成「该题由大模型设计出来的结构」。
 */
import { memoryOrchestrate } from '@/src/flows/com.horsecoder.common.whuTalent.flowTesting.core/Run';
import { MEMORY_DEMOS } from './memory_demos';

export const LLM_DEMOS = MEMORY_DEMOS.map((c) => ({
  qid: c.qid,
  contextId: c.contextId,
  question: c.question,
  gold: c.gold,
  title: c.title,
  type: c.type,
}));

export type LlmDemo = (typeof LLM_DEMOS)[number];

interface GptNode {
  id?: string;
  title?: string;
  type?: string;
  reference?: string;
  params?: { name?: string; notnull?: boolean }[];
  results?: { name?: string }[];
}

interface GptFlow {
  id?: string;
  name?: string;
  title?: string;
  nodes?: GptNode[];
}

const W = 135;
const H = 80;
const STEP = 275;

const isEvent = (n: GptNode) =>
  n.type === 'event' ||
  // 兜底：引用 FLOW_CODE_ 开头的同样是代码节点
  (!String(n.reference ?? '').startsWith('@') && String(n.reference ?? '').length > 0);

/** 把大模型生成的 flow 转成画布视图 */
export const makeOrchestrateView = (flow: GptFlow, qid: string) => {
  const nodes = flow.nodes ?? [];
  const elements = nodes.map((n, i) => {
    const event = isEvent(n);
    const params = n.params ?? [];
    const results = n.results ?? [];
    return {
      id: String(n.id ?? `N${i + 1}`),
      name: String(n.title ?? n.id ?? `N${i + 1}`),
      type: 'model',
      color: event ? '#5cdbd3' : '#69c0ff',
      x: 70 + i * STEP,
      y: 200,
      size: { width: W, height: H },
      pendant: {
        data: {
          type: 'model',
          detail: {
            model: 'memory-llm',
            component: event ? 'event' : 'flow',
            familyId: 'com.horsecoder.memory',
            size: { width: W, height: H },
            fields: [
              {
                label: String(n.title ?? n.id ?? ''),
                name: String(n.id ?? ''),
                type: 'text',
                value: `${event ? '代码节点' : '流程节点'} ${n.reference ?? ''}`,
                editable: false,
              },
            ],
            skill: {
              reference: String(n.reference ?? ''),
              nodeId: String(n.id ?? ''),
              description: `入参 ${params.map((p) => p.name).join('/') || '-'}；出参 ${
                results.map((r) => r.name).join('/') || '-'
              }`,
            },
          },
        },
      },
    };
  });

  const links = elements.slice(0, -1).map((el, i) => ({
    id: `link-${i}`,
    name: `${el.name} → ${elements[i + 1].name}`,
    type: 'relation',
    x: 0,
    y: 0,
    points: [
      { x: el.x + W, y: el.y + H / 2 },
      { x: elements[i + 1].x, y: elements[i + 1].y + H / 2 },
    ],
    fromElementId: el.id,
    toElementId: elements[i + 1].id,
  }));

  return { id: `llm-${qid}-${Date.now()}`, elements, links };
};

export interface OrchestrateOutcome {
  answer: string;
  flow: GptFlow | null;
  skeletons: string[];
  seconds: number;
}

/** 调后端 LLM 自动编排 */
export const runOrchestrate = async (c: {
  contextId: string;
  question: string;
  qid?: string;
}): Promise<OrchestrateOutcome> => {
  const t0 = Date.now();
  const res = await memoryOrchestrate({ contextId: c.contextId, question: c.question });
  const raw = res?.data?.value?.orchestrate_result;
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const flow = parsed?.gpt_flow ? (typeof parsed.gpt_flow === 'string' ? JSON.parse(parsed.gpt_flow) : parsed.gpt_flow) : null;
  return {
    answer: String(parsed?.answer ?? ''),
    flow,
    skeletons: parsed?.skeletons ?? [],
    seconds: Math.round((Date.now() - t0) / 100) / 10,
  };
};
