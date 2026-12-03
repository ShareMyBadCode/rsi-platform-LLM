// 10 套人工编排结构：每道题一套流程（4 骨架），针对该题 baseline 失败根因设计。
// 骨架 K  knowledge-update  读链路 QP→QE→RT→RS→SF→AN（过 Resolve 取最新，跳过计算）
// 骨架 T  temporal-reasoning 读链路 QP→QE→RT→SF→AG→AN（过 Aggregate DATE_DIFF）
// 骨架 M  multi-session      读链路 QP→QE→RT→SF→AG→AN（过 Aggregate COUNT/SUM/DIFF）
// 骨架 P  preference         读链路 QP→QE→RT→SF→AN（检索偏好 topic，不计算）
// 骨架 U  single-session-user 读链路 QP→QE→RT→SF→AN（同义词扩展消除词法零交集）

const familyId = 'com.horsecoder.memory';

type NodeDef = { nodeId: string; title: string; desc: string; color: string };

const READ_NODES: Record<string, NodeDef> = {
  FLOW_CODE_QUERY_PARSE: { nodeId: 'N3', title: '问题解析', desc: '规则判别操作类型 COUNT/SUM/DIFF/DATE_DIFF/PLAIN', color: '#69c0ff' },
  FLOW_CODE_QUERY_EXPAND: { nodeId: 'N4', title: '查询扩展', desc: '14 组同义词扩展，消除词法零交集', color: '#69c0ff' },
  FLOW_CODE_RETRIEVE: { nodeId: 'N5', title: '多路检索', desc: '事实倒排 top20 + 块BM25 top5 + 偏好topic top10', color: '#69c0ff' },
  FLOW_CODE_RESOLVE: { nodeId: 'N6', title: '冲突裁决', desc: '同 entity|attribute 按 time 取最新（新旧值消解）', color: '#69c0ff' },
  FLOW_CODE_SEMANTIC_FILTER: { nodeId: 'N65', title: '语义筛选', desc: 'LLM 从候选事实挑与问题直接相关的 value', color: '#69c0ff' },
  FLOW_CODE_AGGREGATE: { nodeId: 'N7', title: '确定性计算', desc: '纯 Java 计算（COUNT/SUM/DIFF/DATE_DIFF）', color: '#69c0ff' },
  FLOW_CODE_ANSWER: { nodeId: 'N8', title: '作答', desc: 'LLM 注入证据+计算结果作答，矛盾时以证据为准', color: '#69c0ff' },
};

export type DemoCase = {
  qid: string;
  contextId: string;
  question: string;
  skeleton: 'K' | 'T' | 'M' | 'P' | 'U';
  skeletonName: string;
  title: string;
  type: string;
  gold: string;
  baselineVerdict: string;
  failReason: string;
  design: string;
  refs: string[];
  /** 每道题专属的节点标题（覆盖 READ_NODES 的通用标题），体现该题具体动作。 */
  nodeTitles: Record<string, string>;
  /** 每道题专属的节点描述（覆盖 READ_NODES 的通用描述）。 */
  nodeDescs?: Record<string, string>;
};

export const MEMORY_DEMOS: DemoCase[] = [
  {
    qid: 'e61a7584',
    contextId: 'ctx0',
    question: 'Current Date: 2023/11/30 (Thu) 03:32,\n\n Now Answer the Question: How long have I had my cat, Luna?',
    skeleton: 'K',
    skeletonName: '骨架 K · 知识更新（取最新值）',
    title: '养猫多久（9 months）',
    type: 'knowledge-update',
    gold: '9 months',
    baselineVerdict: '检索到(完整) · 新旧值冲突',
    failReason: '证据完整但新旧值冲突：早期记录"几个月"与最新记录"9 months"并存，baseline 未取最新时间戳，答了旧值。',
    design: '读链路加 Resolve（冲突裁决）：按 entity|attribute 分组、取 time 最新的那条事实，消解新旧冲突后再作答；不需要 Aggregate（本题无计算）。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_RESOLVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case1 问题解析：养 Luna 多久',
      FLOW_CODE_QUERY_EXPAND: 'case1 查询扩展：cat/pet 同义词',
      FLOW_CODE_RETRIEVE: 'case1 多路检索：Luna 年龄事实',
      FLOW_CODE_RESOLVE: 'case1 冲突裁决：取最新年龄',
      FLOW_CODE_SEMANTIC_FILTER: 'case1 语义筛选：9 months',
      FLOW_CODE_ANSWER: 'case1 作答：Luna 9 months',
    },
  },
  {
    qid: '2698e78f',
    contextId: 'ctx1',
    question: 'Current Date: 2023/12/01 (Fri) 13:17,\n\n Now Answer the Question: How often do I see my therapist, Dr. Smith?',
    skeleton: 'K',
    skeletonName: '骨架 K · 知识更新（取最新值）',
    title: '看治疗师频率（every week）',
    type: 'knowledge-update',
    gold: 'every week',
    baselineVerdict: '检索到(完整) · 旧值覆盖',
    failReason: '证据完整但答了旧值"every two weeks"：4 月的旧记录未被 11 月的"every week"新记录覆盖。',
    design: '读链路加 Resolve：新旧两条 therapist 频率事实按 time 取最新，作答用"every week"。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_RESOLVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case2 问题解析：看医生频率',
      FLOW_CODE_QUERY_EXPAND: 'case2 查询扩展：therapist 同义词',
      FLOW_CODE_RETRIEVE: 'case2 多路检索：Dr.Smith 频率事实',
      FLOW_CODE_RESOLVE: 'case2 冲突裁决：取最新频率',
      FLOW_CODE_SEMANTIC_FILTER: 'case2 语义筛选：every week',
      FLOW_CODE_ANSWER: 'case2 作答：every week',
    },
  },
  {
    qid: 'a2f3aa27',
    contextId: 'ctx3',
    question: 'Current Date: 2023/06/03 (Sat) 09:01,\n\n Now Answer the Question: How many followers do I have on Instagram now?',
    skeleton: 'K',
    skeletonName: '骨架 K · 知识更新（取最新值）',
    title: 'Instagram 粉丝数（1300）',
    type: 'knowledge-update',
    gold: '1300',
    baselineVerdict: '检索到(完整) · 旧值覆盖',
    failReason: '证据完整但答了旧值"1250"：粉丝数从 1250 涨到 1300，baseline 未取最新。',
    design: '读链路加 Resolve：粉丝数新旧两条事实按 time 取最新，作答"1300"。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_RESOLVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case3 问题解析：Instagram 粉丝数',
      FLOW_CODE_QUERY_EXPAND: 'case3 查询扩展：followers 同义词',
      FLOW_CODE_RETRIEVE: 'case3 多路检索：粉丝数事实',
      FLOW_CODE_RESOLVE: 'case3 冲突裁决：取最新粉丝数',
      FLOW_CODE_SEMANTIC_FILTER: 'case3 语义筛选：1300',
      FLOW_CODE_ANSWER: 'case3 作答：1300',
    },
  },
  {
    qid: '2c63a862',
    contextId: 'ctx1',
    question: 'Current Date: 2022/03/02 (Wed) 11:02,\n\n Now Answer the Question: How many days did it take for me to find a house I loved after starting to work with Rachel?',
    skeleton: 'T',
    skeletonName: '骨架 T · 时间推理（日期差）',
    title: '找房耗时（14 days）',
    type: 'temporal-reasoning',
    gold: '14 days',
    baselineVerdict: '检索到(部分) · 跨月日期未计算',
    failReason: '起始(2/15)与结束(3/1)跨月，两条事实分散；baseline 检索不全且未算日期差（LLM 心算易错）。',
    design: '读链路加 Aggregate：DATE_DIFF 用纯 Java ChronoUnit.DAYS 确定性算天数，把算数从 LLM 手中抢过来。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_AGGREGATE', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case4 问题解析：找房耗时天数',
      FLOW_CODE_QUERY_EXPAND: 'case4 查询扩展：find house 同义词',
      FLOW_CODE_RETRIEVE: 'case4 多路检索：起止日期事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case4 语义筛选：2/15 与 3/1',
      FLOW_CODE_AGGREGATE: 'case4 确定性计算：DATE_DIFF 14 天',
      FLOW_CODE_ANSWER: 'case4 作答：14 days',
    },
  },
  {
    qid: '9a707b82',
    contextId: 'ctx4',
    question: 'Current Date: 2022/04/12 (Tue) 13:26,\n\n Now Answer the Question: I mentioned cooking something for my friend a couple of days ago. What was it?',
    skeleton: 'T',
    skeletonName: '骨架 T · 时间推理（日期差）',
    title: '给朋友做了什么（chocolate cake）',
    type: 'temporal-reasoning',
    gold: 'a chocolate cake',
    baselineVerdict: '未检索到 · 时间词零交集',
    failReason: '"a couple of days ago"是时间词而非实体词，与"chocolate cake"无词法交集，baseline 未检索到。',
    design: 'QueryExpand 扩展时间同义词 + Aggregate DATE_DIFF 定位"几天前"的事件日期，再按日期取事实。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_AGGREGATE', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case5 问题解析：几天前做了什么',
      FLOW_CODE_QUERY_EXPAND: 'case5 查询扩展：couple of days 时间词',
      FLOW_CODE_RETRIEVE: 'case5 多路检索：cooking 事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case5 语义筛选：chocolate cake',
      FLOW_CODE_AGGREGATE: 'case5 确定性计算：定位"几天前"日期',
      FLOW_CODE_ANSWER: 'case5 作答：a chocolate cake',
    },
  },
  {
    qid: 'gpt4_59149c78',
    contextId: 'ctx4',
    question: 'Current Date: 2023/02/01 (Wed) 21:37,\n\n Now Answer the Question: I mentioned that I participated in an art-related event two weeks ago. Where was that event held at?',
    skeleton: 'T',
    skeletonName: '骨架 T · 时间推理（日期差）',
    title: '艺术活动地点（Met Museum）',
    type: 'temporal-reasoning',
    gold: 'The Metropolitan Museum of Art',
    baselineVerdict: '未检索到 · 时间词零交集',
    failReason: '"two weeks ago"是时间词，与"art-related event"无词法交集，baseline 未检索到活动地点。',
    design: 'Aggregate DATE_DIFF 算出"两周前"=1/15，再用日期定位那次艺术活动，取地点事实。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_AGGREGATE', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case6 问题解析：两周前活动地点',
      FLOW_CODE_QUERY_EXPAND: 'case6 查询扩展：art event 同义词',
      FLOW_CODE_RETRIEVE: 'case6 多路检索：艺术活动事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case6 语义筛选：Metropolitan Museum',
      FLOW_CODE_AGGREGATE: 'case6 确定性计算：DATE_DIFF 两周前',
      FLOW_CODE_ANSWER: 'case6 作答：Metropolitan Museum of Art',
    },
  },
  {
    qid: '5a7937c8',
    contextId: 'ctx4',
    question: 'Current Date: 2024/01/10 (Wed) 21:47,\n\n Now Answer the Question: How many days did I spend participating in faith-related activities in December?',
    skeleton: 'M',
    skeletonName: '骨架 M · 多会话聚合（计数）',
    title: '12 月信仰活动天数（3 days）',
    type: 'multi-session',
    gold: '3 days',
    baselineVerdict: '检索到(部分) · 分散未聚合',
    failReason: '3 次活动分散在 3 个 session（12/10、12/17、12/24），baseline 检索不全，未聚合计数。',
    design: 'Aggregate COUNT：把分散的事实聚合去重计数，得到 3 天。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_AGGREGATE', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case7 问题解析：12 月活动天数',
      FLOW_CODE_QUERY_EXPAND: 'case7 查询扩展：faith 同义词',
      FLOW_CODE_RETRIEVE: 'case7 多路检索：12 月信仰活动事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case7 语义筛选：3 次活动日期',
      FLOW_CODE_AGGREGATE: 'case7 确定性计算：COUNT 3 天',
      FLOW_CODE_ANSWER: 'case7 作答：3 days',
    },
  },
  {
    qid: 'd905b33f',
    contextId: 'ctx0',
    question: 'Current Date: 2023/05/24 (Wed) 05:52,\n\n Now Answer the Question: What percentage discount did I get on the book from my favorite author?',
    skeleton: 'M',
    skeletonName: '骨架 M · 多会话聚合（求差）',
    title: '购书折扣（20%）',
    type: 'multi-session',
    gold: '20%',
    baselineVerdict: '未检索到 · 金额散落未计算',
    failReason: '原价 $30 与实付 $24 散落在不同消息，baseline 未检索到，也未算百分比折扣。',
    design: 'Aggregate DIFF：确定性算 ($30-$24)/$30=20%，避免 LLM 心算百分比出错。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_AGGREGATE', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case8 问题解析：购书折扣百分比',
      FLOW_CODE_QUERY_EXPAND: 'case8 查询扩展：discount 同义词',
      FLOW_CODE_RETRIEVE: 'case8 多路检索：书价 $30/$24 事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case8 语义筛选：30 与 24',
      FLOW_CODE_AGGREGATE: 'case8 确定性计算：(30-24)/30=20%',
      FLOW_CODE_ANSWER: 'case8 作答：20%',
    },
  },
  {
    qid: '1da05512',
    contextId: 'ctx2',
    question: "Current Date: 2023/05/27 (Sat) 13:54,\n\n Now Answer the Question: I'm trying to decide whether to buy a NAS device now or wait. What do you think?",
    skeleton: 'P',
    skeletonName: '骨架 P · 偏好个性化',
    title: 'NAS 购买决策（个性化）',
    type: 'single-session-preference',
    gold: '提及外部硬盘备份 + NAS 便利的个性化建议',
    baselineVerdict: '检索到(完整) · 未个性化',
    failReason: '证据完整但作答未体现偏好：外部硬盘备份的现状、NAS 便利性、数据安全顾虑都没被个性化采纳。',
    design: 'Retrieve 偏好 topic 匹配 + 跳过 Resolve/Aggregate：直接注入偏好事实，让 Answer 个性化作答。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case9 问题解析：NAS 购买决策',
      FLOW_CODE_QUERY_EXPAND: 'case9 查询扩展：NAS/backup 同义词',
      FLOW_CODE_RETRIEVE: 'case9 多路检索：偏好话题匹配',
      FLOW_CODE_SEMANTIC_FILTER: 'case9 语义筛选：外部硬盘+NAS 便利',
      FLOW_CODE_ANSWER: 'case9 作答：个性化建议',
    },
  },
  {
    qid: '3f1e9474',
    contextId: 'ctx2',
    question: 'Current Date: 2023/05/28 (Sun) 20:15,\n\n Now Answer the Question: Who did I have a conversation with about destiny?',
    skeleton: 'U',
    skeletonName: '骨架 U · 会话对象（同义词检索）',
    title: '与谁谈命运（Sarah）',
    type: 'single-session-user',
    gold: 'Sarah',
    baselineVerdict: '未检索到 · 词法零交集',
    failReason: '"destiny/conversation"与答案"Sarah"无词法交集，事实级倒排检索不到对话对象。',
    design: 'QueryExpand 同义词扩展（destiny→fate、conversation→talk）扩大召回 + Retrieve 取对话实体。',
    refs: ['FLOW_CODE_QUERY_PARSE', 'FLOW_CODE_QUERY_EXPAND', 'FLOW_CODE_RETRIEVE', 'FLOW_CODE_SEMANTIC_FILTER', 'FLOW_CODE_ANSWER'],
    nodeTitles: {
      FLOW_CODE_QUERY_PARSE: 'case10 问题解析：与谁谈命运',
      FLOW_CODE_QUERY_EXPAND: 'case10 查询扩展：destiny→fate 同义词',
      FLOW_CODE_RETRIEVE: 'case10 多路检索：conversation 事实',
      FLOW_CODE_SEMANTIC_FILTER: 'case10 语义筛选：Sarah',
      FLOW_CODE_ANSWER: 'case10 作答：Sarah',
    },
  },
];

const W = 125;
const H = 75;
const STEP = 260;

const makeElement = (ref: string, def: NodeDef, i: number, titleOverride?: string, descOverride?: string) => {
  const title = titleOverride ?? def.title;
  const desc = descOverride ?? def.desc;
  const id = `@${familyId}/${ref}`;
  const fields = [{ notes: desc, name: 'io', length: '128', type: 'String', fieldTitle: title }];
  return {
    id,
    name: title,
    type: 'model',
    color: def.color,
    x: 80 + i * STEP,
    y: 200,
    select: false,
    locked: false,
    pendant: {
      data: {
        type: 'model',
        detail: {
          id,
          model: {
            module: 'sys', modelTitle: title, name: ref,
            id, pk: ['id'], fields, order: 'id desc',
          },
          component: { id, modelId: id, isCollapse: false, x: 80 + i * STEP, y: 200 },
          fields: fields.map((field) => ({ field })),
          skill: { reference: ref, nodeId: def.nodeId, description: desc },
          familyId,
          thirdParty: false,
          size: { width: W, height: H },
        },
      },
    },
  };
};

const makeLink = (from: string, to: string, i: number) => {
  const fromId = `@${familyId}/${from}`;
  const toId = `@${familyId}/${to}`;
  const relationId = `@${familyId}/L${i}`;
  const cy = 200 + H / 2;
  const x1 = 80 + i * STEP + W;
  const x2 = 80 + (i + 1) * STEP;
  return {
    id: relationId,
    name: '数据流',
    color: '#ffa940',
    type: 'relation',
    points: [
      { x: x1, y: cy },
      { x: x2, y: cy },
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
            relationName: `L${i}`,
            modelMainId: fromId,
            modelRelatedKey: ['id'],
            modelRelatedId: toId,
            relationTitle: '数据流',
            id: relationId,
          },
          link: { id: relationId, relationId, color: '#ffa940', points: [] },
          thirdParty: false,
        },
      },
    },
  };
};

/** 生成画布视图（elements/links），供 setView 使用。 */
export const makeView = (c: DemoCase) => {
  const elements = c.refs.map((ref, i) => makeElement(ref, READ_NODES[ref], i, c.nodeTitles?.[ref], c.nodeDescs?.[ref]));
  const links = c.refs.slice(0, -1).map((ref, i) => makeLink(ref, c.refs[i + 1], i));
  return { id: `memory-demo-${c.qid}`, elements, links };
};

/** 生成完整 structure（画布 + 题目数据），供 flowRun 传参。 */
export const makeStructure = (c: DemoCase) => {
  const view = makeView(c);
  return JSON.stringify({
    qid: c.qid,
    contextId: c.contextId,
    question: c.question,
    elements: view.elements,
    links: view.links,
  });
};
