import request from '@/utils/axios';
import type { StandardPromise } from '@/utils/axios';

/**
 * 入参明细:
 * structure 结构
 */
export interface FlowRunParams {
  structure: string;
}

/**
 * 出参明细:
 * result 运行结果
 */
export interface FlowRunResults {
  result: string;
}

/**
 * 运行
 * @com.horsecoder.common.whuTalent.flowTesting.core/FLOW_RUN
 */
export const flowRun = async (params: FlowRunParams): StandardPromise<FlowRunResults> => {
  return request('http://localhost:39910/api/engine/flow', {
    method: 'POST',
    data: {
      flowId: '@com.horsecoder.common.whuTalent.flowTesting.core/FLOW_RUN',
      params: { ...params },
    },
  });
};


export const flowRunFacade = async (params: FlowRunParams): Promise<FlowRunResults> => {
  const { data: { value } } =  await flowRun(params);
  return value;
};

/**
 * LLM 自动编排入参:
 * contextId 记忆分区, question 用户问题
 */
export interface MemoryOrchestrateParams {
  contextId: string;
  question: string;
}

/**
 * LLM 自动编排出参:
 * orchestrate_result 字符串（含 answer / gpt_flow / skeletons / fewshot_chars）
 */
export interface MemoryOrchestrateResults {
  orchestrate_result: string;
}

/**
 * LLM 自动编排：由大模型现场生成记忆编排流程并执行
 * @cn.edu.whu/FLOW_MEMORY_ORCHESTRATE
 */
export const memoryOrchestrate = async (
  params: MemoryOrchestrateParams,
): StandardPromise<MemoryOrchestrateResults> => {
  return request('http://localhost:39910/api/engine/flow', {
    method: 'POST',
    data: {
      flowId: '@cn.edu.whu/FLOW_MEMORY_ORCHESTRATE',
      params: { ...params },
    },
  });
};