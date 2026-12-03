import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'antd';
import styles from './index.module.css';
import type { LoginProps } from './types';

import VisualDiagram, { VisualToolbarConfig } from '@horsecoder/visual-core';


import {
  VisualCanvasConfig,
  VisualElementConfig,
  VisualLinkConfig,
} from '@horsecoder/visual-core';
import StandardModelEntityWrapper from '@/components/StandardModelEntity/wrapper';
import StandardModelLinkWrapper from '@/components/StandardModelLink/wrapper';
import { getView, refreshCanvasLocked, refreshElementLocked, setView } from './handler/handler/diagramHandler';

import { first_test } from './test/first_test';
import { user_favorites_test } from './test/user_favorites_test';
import { flowRun } from '@/src/flows/com.horsecoder.common.whuTalent.flowTesting.core/Run';
import { MEMORY_DEMOS, makeView, makeStructure } from './test/memory_demos';
import { LLM_DEMOS, makeOrchestrateView, runOrchestrate } from './test/llm_orchestrate';


/**
 * 组件布局: 登录
 */
const LoginPage: React.FC<LoginProps> = () => {



  // 内部数据: diagramRefInner(diagramRef)
  const diagramRef = useRef<any>(null);
  // 运行结果（10 道演示题的答案行）
  const [runRows, setRunRows] = useState<any[]>([]);
  const [runError, setRunError] = useState<string>('');
  const [running, setRunning] = useState<boolean>(false);
  // LLM 自动编排：每题的生成结构 + 答案
  const [llmRows, setLlmRows] = useState<any[]>([]);
  const [llmRunning, setLlmRunning] = useState<boolean>(false);
  // 自由提问：输入问题 → 现场编排 → 答案 + 结构
  const [askText, setAskText] = useState<string>('How long have I had my cat, Luna?');
  const [askCtx, setAskCtx] = useState<string>('ctx0');
  const [askOut, setAskOut] = useState<any>(null);
  const [askRunning, setAskRunning] = useState<boolean>(false);
  // 运行结果窗口：可拖动 + 可缩放（位置与尺寸）
  const [panelPos, setPanelPos] = useState<{ x: number; y: number }>({ x: 20, y: 70 });
  const [panelSize, setPanelSize] = useState<{ width: number; height: number }>({ width: 460, height: 520 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);
  // 内部数据: 工具栏配置(toolbarConfig)
  const toolbarConfig: VisualToolbarConfig = useMemo(() => [], []);

  useEffect(() => {
    if (diagramRef.current) {
      refreshCanvasLocked(diagramRef, false);
      setView(diagramRef, makeView(MEMORY_DEMOS[0]));
    };
  }, [])




  const elementConfig: VisualElementConfig = useMemo(
    () => ({
      components: {
        model: {
          component: StandardModelEntityWrapper,
          minSize: {
            width: 100,
            height: 55,
          },
        },
      },
    }),
    [],
  );

  const linkConfig: VisualLinkConfig = useMemo(
    () => ({
      components: {
        relation: {
          component: StandardModelLinkWrapper,
          hasArrow: true,
          showName: true,
        },
      },
    }),
    [],
  );

    const canvasConfig: VisualCanvasConfig = useMemo(
    () => ({
      toolbarConfig,
      elementConfig,
      linkConfig,
      globalConfig: {
        gridSize: 25,
      },
    }),
    [toolbarConfig, elementConfig, linkConfig],
  );

  // 结果窗口：标题栏拖拽移动
  const onPanelDragStart = (e: React.MouseEvent) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: panelPos.x, origY: panelPos.y };
    const move = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      setPanelPos({
        x: dragRef.current.origX + (ev.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (ev.clientY - dragRef.current.startY),
      });
    };
    const up = () => {
      dragRef.current = null;
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };

  // 结果窗口：右下角缩放（内容区 flex 自适应跟随）
  const onPanelResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startY: e.clientY, origW: panelSize.width, origH: panelSize.height };
    const move = (ev: MouseEvent) => {
      if (!resizeRef.current) return;
      setPanelSize({
        width: Math.max(300, resizeRef.current.origW + (ev.clientX - resizeRef.current.startX)),
        height: Math.max(240, resizeRef.current.origH + (ev.clientY - resizeRef.current.startY)),
      });
    };
    const up = () => {
      resizeRef.current = null;
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };


  return (
    <>
      <div
        className={styles.div}
      >
        <div style={{position:'absolute', left:20, top:16, width:430, background:'#fff', border:'1px solid #d9d9d9', borderRadius:8, padding:10, zIndex:12, boxShadow:'0 2px 10px rgba(0,0,0,0.08)'}}>
          <div style={{fontWeight:600, marginBottom:6, color:'#531dab'}}>向记忆提问（大模型现场编排）</div>
          <textarea
            value={askText}
            onChange={(e) => setAskText(e.target.value)}
            rows={2}
            placeholder="输入一个关于这段长期对话历史的问题，例如：How long have I had my cat, Luna?"
            style={{width:'100%', boxSizing:'border-box', border:'1px solid #d9d9d9', borderRadius:4, padding:6, fontSize:12, resize:'vertical'}}
          />
          <div style={{display:'flex', alignItems:'center', gap:8, marginTop:6}}>
            <select value={askCtx} onChange={(e) => setAskCtx(e.target.value)} style={{border:'1px solid #d9d9d9', borderRadius:4, padding:'3px 6px', fontSize:12}}>
              <option value="ctx0">ctx0</option>
              <option value="ctx1">ctx1</option>
              <option value="ctx2">ctx2</option>
              <option value="ctx3">ctx3</option>
              <option value="ctx4">ctx4</option>
            </select>
            <Button
              type="primary"
              size="small"
              loading={askRunning}
              onClick={async () => {
                setAskRunning(true);
                setAskOut(null);
                setRunError('');
                try {
                  const out = await runOrchestrate({ contextId: askCtx, question: askText });
                  if (out.flow) setView(diagramRef, makeOrchestrateView(out.flow, 'ask'));
                  setAskOut({
                    answer: out.answer,
                    seconds: out.seconds,
                    skeletons: (out.skeletons ?? []).map((s: string) => s.split('/').pop()).join(', '),
                    nodes: (out.flow?.nodes ?? []).map((n: any, i: number) => `${i + 1}. ${n.title ?? n.id}（${n.type === 'event' ? '代码节点' : '流程节点'} ${n.reference ?? ''}）`),
                  });
                } catch (e: any) {
                  setRunError('编排失败: ' + (e?.message ?? String(e)));
                }
                setAskRunning(false);
              }}
            >
              自动编排并回答
            </Button>
            {askRunning && <span style={{fontSize:12, color:'#999'}}>大模型正在设计流程…</span>}
          </div>
          {askOut && (
            <div style={{marginTop:8, fontSize:12, borderTop:'1px solid #f0f0f0', paddingTop:6}}>
              <div style={{color:'#531dab', fontWeight:600}}>生成的编排结构（{askOut.seconds}s）：</div>
              {(askOut.nodes ?? []).map((n: string, i: number) => (
                <div key={i} style={{color:'#722ed1'}}>{n}</div>
              ))}
              {askOut.skeletons && <div style={{color:'#8c8c8c'}}>参考骨架: {askOut.skeletons}</div>}
              <div style={{marginTop:4, color:'#1890ff', whiteSpace:'pre-wrap', wordBreak:'break-word'}}>回答: {askOut.answer || '(空)'}</div>
            </div>
          )}
        </div>
        <Button
          className={styles.divButton0}
          type="primary"
          loading={running}
          onClick={async ()=>{
            setRunning(true);
            setRunError('');
            setRunRows([]);
            const results: any[] = [];
            for (let i = 0; i < MEMORY_DEMOS.length; i++) {
              const c = MEMORY_DEMOS[i];
              setView(diagramRef, makeView(c));
              try {
                const r = await flowRun({ structure: makeStructure(c) });
                const value: any = (r as any)?.data?.value;
                const raw: string = value?.result ?? '';
                let answer: string = raw;
                try {
                  const parsed = JSON.parse(raw);
                  answer = parsed?.answer ?? raw;
                } catch {
                  // raw 不是 JSON，直接展示
                }
                results.push({
                  qid: c.qid,
                  skeleton: c.skeletonName,
                  title: c.title,
                  gold: c.gold,
                  question: c.question,
                  answer,
                });
              } catch (e: any) {
                results.push({
                  qid: c.qid,
                  skeleton: c.skeletonName,
                  title: c.title,
                  gold: c.gold,
                  question: c.question,
                  answer: '运行失败: ' + (e?.message ?? String(e)),
                });
              }
              setRunRows([...results]);
            }
            setRunning(false);
          }}
        >
          {running ? `运行中 (${runRows.length}/${MEMORY_DEMOS.length})` : `运行 10 套`}
        </Button>
        <Button
          style={{ marginLeft: 12 }}
          type="primary"
          danger
          loading={llmRunning}
          onClick={async () => {
            setLlmRunning(true);
            setRunError('');
            setLlmRows([]);
            const results: any[] = [];
            for (let i = 0; i < LLM_DEMOS.length; i++) {
              const c = LLM_DEMOS[i];
              try {
                const out = await runOrchestrate(c);
                if (out.flow) {
                  setView(diagramRef, makeOrchestrateView(out.flow, c.qid));
                }
                results.push({
                  qid: c.qid,
                  title: c.title,
                  gold: c.gold,
                  question: c.question,
                  answer: out.answer,
                  nodes: (out.flow?.nodes ?? []).map((n: any) => n.title ?? n.id).join(' → '),
                  skeletons: (out.skeletons ?? []).map((s: string) => s.split('/').pop()).join(', '),
                  seconds: out.seconds,
                });
              } catch (e: any) {
                results.push({
                  qid: c.qid,
                  title: c.title,
                  gold: c.gold,
                  question: c.question,
                  answer: '编排失败: ' + (e?.message ?? String(e)),
                });
              }
              setLlmRows([...results]);
            }
            setLlmRunning(false);
          }}
        >
          {llmRunning ? `LLM 编排中 (${llmRows.length}/${LLM_DEMOS.length})` : `LLM 自动编排 10 题`}
        </Button>
      </div>
      {runError && (
        <div style={{position:'absolute', top:70, left:20, right:20, maxHeight:'80%', overflow:'auto', background:'#fff', border:'1px solid #f5222d', borderRadius:8, padding:12, zIndex:10}}>
          <div style={{color:'#f5222d', fontWeight:600, marginBottom:8}}>运行失败</div>
          <pre style={{whiteSpace:'pre-wrap', wordBreak:'break-all', margin:0}}>{runError}</pre>
        </div>
      )}
      {runRows.length > 0 && (
        <div style={{position:'absolute', left:panelPos.x, top:panelPos.y, width:panelSize.width, height:panelSize.height, display:'flex', flexDirection:'column', background:'#fff', border:'1px solid #5cdbd3', borderRadius:8, zIndex:10, boxShadow:'0 4px 16px rgba(0,0,0,0.12)', overflow:'hidden'}}>
          <div style={{flexShrink:0, fontWeight:600, padding:'10px 14px', color:'#13c2c2', cursor:'move', userSelect:'none', background:'#f0fffe', borderBottom:'1px solid #e6fffb'}} onMouseDown={onPanelDragStart}>
            运行结果 · {runRows.length}/{MEMORY_DEMOS.length} 道演示题
            <span style={{float:'right', color:'#999', fontWeight:400, fontSize:12}}>拖动标题栏移动 · 拖动右下角缩放</span>
          </div>
          <div style={{flex:1, minHeight:0, overflow:'auto', padding:12}}>
            {runRows.map((row, i) => (
              <div key={i} style={{borderTop:'1px solid #eee', padding:'8px 0'}}>
                <div style={{fontWeight:600}}>{i + 1}. {row.title} <span style={{color:'#999', fontWeight:400, fontSize:12}}>({row.qid})</span></div>
                <div style={{color:'#8c8c8c', fontSize:12, margin:'2px 0'}}>{row.skeleton}</div>
                <div style={{color:'#666', fontSize:12, margin:'2px 0'}}>{String(row.question ?? '').split('\n').pop()}</div>
                <div style={{color:'#fa8c16', wordBreak:'break-word'}}>标准答案: {row.gold}</div>
                <div style={{color:'#1890ff', wordBreak:'break-word', whiteSpace:'pre-wrap'}}>运行答: {row.answer ?? '(未作答)'}</div>
              </div>
            ))}
          </div>
          <div style={{position:'absolute', right:0, bottom:0, width:20, height:20, cursor:'nwse-resize', zIndex:2}} onMouseDown={onPanelResizeStart}>
            <div style={{position:'absolute', right:4, bottom:4, width:0, height:0, borderStyle:'solid', borderWidth:'0 0 12px 12px', borderColor:'transparent transparent #5cdbd3 transparent'}} />
          </div>
        </div>
      )}
      {llmRows.length > 0 && (
        <div style={{position:'absolute', right:20, top:70, width:520, maxHeight:'calc(100% - 90px)', display:'flex', flexDirection:'column', background:'#fff', border:'1px solid #ff7a45', borderRadius:8, zIndex:11, boxShadow:'0 4px 16px rgba(0,0,0,0.14)', overflow:'hidden'}}>
          <div style={{flexShrink:0, fontWeight:600, padding:'10px 14px', color:'#d4380d', background:'#fff2e8', borderBottom:'1px solid #ffd8bf'}}>
            LLM 自动编排结果 · {llmRows.length}/{LLM_DEMOS.length} 题（画布展示大模型为该题生成的编排结构）
          </div>
          <div style={{flex:1, minHeight:0, overflow:'auto', padding:12}}>
            {llmRows.map((row, i) => (
              <div key={i} style={{borderTop:'1px solid #eee', padding:'8px 0'}}>
                <div style={{fontWeight:600}}>{i + 1}. {row.title} <span style={{color:'#999', fontWeight:400, fontSize:12}}>({row.qid} · {row.seconds ?? '-'}s)</span></div>
                <div style={{color:'#666', fontSize:12, margin:'2px 0'}}>{String(row.question ?? '').split('\n').pop()}</div>
                {row.nodes && <div style={{color:'#722ed1', fontSize:12, margin:'2px 0'}}>生成结构: {row.nodes}</div>}
                {row.skeletons && <div style={{color:'#8c8c8c', fontSize:12, margin:'2px 0'}}>参考骨架: {row.skeletons}</div>}
                <div style={{color:'#fa8c16', wordBreak:'break-word'}}>标准答案: {row.gold}</div>
                <div style={{color:'#1890ff', wordBreak:'break-word', whiteSpace:'pre-wrap'}}>运行答: {row.answer ?? '(未作答)'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <VisualDiagram
        // className={styles.divDiv0}
        ref={diagramRef}
        // {...props.actions.eventsDiv}
        canvasConfig={canvasConfig}
      />
    </>
  );
};

export default LoginPage;
