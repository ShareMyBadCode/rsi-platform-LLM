const familyId = 'com.horsecoder.memory';

// 9 个记忆编排节点（写链路 2 个 + 读链路 7 个）
// 写链路：FactExtract → MemoryWrite
// 读链路：QueryParse → QueryExpand → Retrieve → Resolve → SemanticFilter → Aggregate → Answer

type MemNode = {
  id: string;
  title: string;
  reference: string;
  desc: string;
  color: string;
  x: number;
  y: number;
};

const NODES: MemNode[] = [
  // —— 写链路 ——
  { id: 'N1', title: '事实与偏好抽取', reference: 'FLOW_CODE_FACT_EXTRACT', desc: 'LLM 按 5 条通用规范抽取事实/偏好', color: '#5cdbd3', x: 80, y: 80 },
  { id: 'N2', title: '写入记忆', reference: 'FLOW_CODE_MEMORY_WRITE', desc: '写入 MemoryStore 分区（事实/偏好/块+倒排+BM25）', color: '#5cdbd3', x: 340, y: 80 },
  // —— 读链路 ——
  { id: 'N3', title: '问题解析', reference: 'FLOW_CODE_QUERY_PARSE', desc: '规则判别操作类型 COUNT/SUM/DIFF/DATE_DIFF/PLAIN', color: '#69c0ff', x: 80, y: 280 },
  { id: 'N4', title: '查询扩展', reference: 'FLOW_CODE_QUERY_EXPAND', desc: '14 组同义词扩展，消除词法零交集', color: '#69c0ff', x: 340, y: 280 },
  { id: 'N5', title: '多路检索', reference: 'FLOW_CODE_RETRIEVE', desc: '事实倒排 top20 + 块BM25 top5 + 偏好topic top10', color: '#69c0ff', x: 600, y: 280 },
  { id: 'N6', title: '冲突裁决', reference: 'FLOW_CODE_RESOLVE', desc: '同 entity|attribute 按 time 取最新（新旧值消解）', color: '#69c0ff', x: 860, y: 280 },
  { id: 'N65', title: '语义筛选', reference: 'FLOW_CODE_SEMANTIC_FILTER', desc: 'LLM 从候选事实挑与问题直接相关的 value', color: '#69c0ff', x: 1120, y: 280 },
  { id: 'N7', title: '确定性计算', reference: 'FLOW_CODE_AGGREGATE', desc: '纯 Java 计算，把算数从 LLM 手中抢过来', color: '#69c0ff', x: 1380, y: 280 },
  { id: 'N8', title: '作答', reference: 'FLOW_CODE_ANSWER', desc: 'LLM 注入证据+计算结果作答，矛盾时以证据为准', color: '#69c0ff', x: 1640, y: 280 },
];

const W = 125; // 节点宽度
const H = 75;  // 节点高度

const makeElement = (n: MemNode) => {
  const id = `@${familyId}/${n.reference}`;
  const fields = [{ notes: n.desc, name: 'io', length: '128', type: 'String', fieldTitle: n.title }];
  return {
    id,
    name: n.title,
    type: 'model',
    color: n.color,
    x: n.x,
    y: n.y,
    select: false,
    locked: false,
    pendant: {
      data: {
        type: 'model',
        detail: {
          id,
          model: {
            module: 'sys', modelTitle: n.title, name: n.reference,
            id, pk: ['id'], fields, order: 'id desc',
          },
          component: { id, modelId: id, isCollapse: false, x: n.x, y: n.y },
          fields: fields.map((field) => ({ field })),
          // 执行元数据：对应后端 @Flow 节点的 reference
          skill: {
            reference: n.reference,
            nodeId: n.id,
            description: n.desc,
          },
          familyId,
          thirdParty: false,
          size: { width: W, height: H },
        },
      },
    },
  };
};

// 边：写链路 1 条 + 读链路 6 条
type MemLink = { from: string; to: string; title: string; y: number; x1: number; x2: number };
const LINKS: MemLink[] = [
  { from: 'N1', to: 'N2', title: '抽取结果', y: 80, x1: 205, x2: 340 },
  { from: 'N3', to: 'N4', title: '查询计划', y: 280, x1: 205, x2: 340 },
  { from: 'N4', to: 'N5', title: '扩展后计划', y: 280, x1: 465, x2: 600 },
  { from: 'N5', to: 'N6', title: '证据', y: 280, x1: 725, x2: 860 },
  { from: 'N6', to: 'N65', title: '去重证据', y: 280, x1: 985, x2: 1120 },
  { from: 'N65', to: 'N7', title: '筛选结果', y: 280, x1: 1245, x2: 1380 },
  { from: 'N7', to: 'N8', title: '计算结果', y: 280, x1: 1505, x2: 1640 },
];

const byRef = (nodeId: string) => NODES.find((n) => n.id === nodeId)!;

const makeLink = (l: MemLink) => {
  const from = byRef(l.from);
  const to = byRef(l.to);
  const fromId = `@${familyId}/${from.reference}`;
  const toId = `@${familyId}/${to.reference}`;
  const relationId = `@${familyId}/${l.from}_to_${l.to}`;
  const cy = l.y + H / 2;
  return {
    id: relationId,
    name: l.title,
    color: '#ffa940',
    type: 'relation',
    points: [
      { x: l.x1, y: cy },
      { x: l.x2, y: cy },
    ],
    fromElementId: fromId,
    toElementId: toId,
    pendant: {
      data: {
        type: 'relation',
        detail: {
          id: relationId,
          relation: {
            relationType: 'ONE2ONE',
            modelMainKey: ['id'],
            relationName: `${l.from}_to_${l.to}`,
            modelMainId: fromId,
            modelRelatedKey: ['id'],
            modelRelatedId: toId,
            relationTitle: l.title,
            id: relationId,
          },
          link: { id: relationId, relationId, color: '#ffa940', points: [] },
          thirdParty: false,
        },
      },
    },
  };
};

export const memory_demo = {
  id: 'horsecoder-memory',
  elements: NODES.map(makeElement),
  links: LINKS.map(makeLink),
};
