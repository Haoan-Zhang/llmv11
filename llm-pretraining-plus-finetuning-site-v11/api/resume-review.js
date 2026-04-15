
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function includesAny(text, words) {
  const t = (text || '').toLowerCase();
  return words.some(w => t.includes(w.toLowerCase()));
}

function hitCount(text, words) {
  const t = (text || '').toLowerCase();
  return words.reduce((n, w) => n + (t.includes(w.toLowerCase()) ? 1 : 0), 0);
}

function sentenceCount(text) {
  return (text || '').split(/[
。；;.!?]/).filter(Boolean).length;
}

function localReview({ company = '', role = '', jd = '', cv = '' }) {
  const jdFull = `${company}
${role}
${jd}`;
  const text = `${jdFull}
${cv}`;

  const jobSkills = ['llm','大模型','transformer','pretrain','预训练','finetuning','微调','lora','qlora','adapter','rag','agent','embedding','retrieval','向量','评测','evaluation','inference','推理','部署','serving','vllm','triton','pytorch','python','cuda','distributed','分布式'];
  const evidenceWords = ['提升','降低','加速','准确率','召回率','f1','auc','win rate','qps','时延','延迟','成本','%','ms','百万','千万','亿','ab test','上线','线上'];
  const vagueWords = ['负责','参与','协助','支持','跟进','配合'];
  const deepWords = ['ablation','bad case','误差分析','评测','benchmark','对比实验','线上','部署','监控','灰度','回滚','吞吐','时延','显存','成本'];
  const eduWords = ['博士','phd','硕士','master','研究生','本科','gpa','绩点','top','985','211','qs'];
  const expWords = ['实习','intern','工程师','研究员','研发','算法','leader','owner','上线','团队'];
  const projectWords = ['项目','系统','平台','pipeline','训练','微调','评测','检索','问答','推荐','服务'];

  const jdSkillHits = hitCount(jdFull, jobSkills);
  const cvSkillHits = hitCount(cv, jobSkills);
  const overlap = jobSkills.filter(k => jdFull.toLowerCase().includes(k.toLowerCase()) && cv.toLowerCase().includes(k.toLowerCase())).length;
  const evidenceHits = hitCount(cv, evidenceWords);
  const deepHits = hitCount(cv, deepWords);
  const eduHits = hitCount(cv, eduWords);
  const expHits = hitCount(cv, expWords);
  const projHits = hitCount(cv, projectWords);
  const vagueHits = hitCount(cv, vagueWords);
  const bullets = (cv.match(/[•·●■▪▸►]/g) || []).length;
  const lines = cv.split(/
+/).filter(Boolean).length;

  const roleIsAI = includesAny(jdFull, ['llm','大模型','算法','ai','机器学习','rag','agent','多模态','训练','推理']);
  const hardMismatch = roleIsAI && overlap < 3;
  const weakEvidence = evidenceHits < 2;
  const shallowProject = projHits < 2 || deepHits < 2;

  let eduScore = 6;
  if (eduHits >= 3) eduScore = 12;
  else if (eduHits >= 2) eduScore = 10;
  else if (eduHits >= 1) eduScore = 8;
  eduScore = clamp(eduScore, 4, 15);

  let expScore = 4 + expHits * 2;
  if (includesAny(cv, ['上线','线上','生产','serving','deployment'])) expScore += 2;
  expScore = clamp(expScore, 3, 20);

  let projectScore = 6 + projHits * 2 + deepHits * 2;
  if (includesAny(cv, ['rag','agent','lora','qlora','评测','推理优化'])) projectScore += 2;
  if (shallowProject) projectScore -= 5;
  projectScore = clamp(projectScore, 4, 25);

  let matchScore = 4 + overlap * 2 + Math.min(cvSkillHits, 6);
  if (hardMismatch) matchScore -= 8;
  matchScore = clamp(matchScore, 2, 20);

  let evidenceScore = 2 + evidenceHits * 2;
  if (weakEvidence) evidenceScore -= 2;
  if (includesAny(cv, ['ab test','线上','灰度','qps','延迟','成本'])) evidenceScore += 1;
  evidenceScore = clamp(evidenceScore, 1, 10);

  let structureScore = 7;
  if (vagueHits >= 6) structureScore -= 3;
  if (bullets >= 3 || lines >= 8) structureScore += 1;
  if (sentenceCount(cv) < 6) structureScore -= 1;
  structureScore = clamp(structureScore, 3, 10);

  let total = eduScore + expScore + projectScore + matchScore + evidenceScore + structureScore;
  if (hardMismatch) total -= 6;
  if (weakEvidence) total -= 4;
  total = clamp(total, 18, 100);

  let verdict = '可投但竞争力一般';
  let risk = '中';
  if (total >= 84) { verdict = '强匹配'; risk = '低'; }
  else if (total >= 72) { verdict = '可投且有一定竞争力'; risk = '中低'; }
  else if (total < 58) { verdict = '明显不匹配'; risk = '高'; }

  const strengths = [];
  if (overlap >= 5) strengths.push('与你目标岗位直接相关的关键词和经历重合度较高，岗位对口性较好。');
  if (evidenceHits >= 3) strengths.push('简历中存在量化结果或线上指标，证明材料可信度较强。');
  if (deepHits >= 3) strengths.push('项目里出现评测、部署、bad case、对比实验等深挖点，说明不是停留在表面调用。');
  if (expHits >= 2) strengths.push('实习/工程经历能支撑面试官追问真实落地细节。');
  if (eduHits >= 2) strengths.push('教育背景信息完整，基础筛选门槛风险较低。');
  while (strengths.length < 4) strengths.push('基础信息相对完整，但仍需要通过更具体的证据提高竞争力。');

  const weaknesses = [];
  if (hardMismatch) weaknesses.push('JD 与简历的岗位重合度偏低，当前更像“泛 AI 简历”，不是为该岗位定制的版本。');
  if (weakEvidence) weaknesses.push('量化结果严重不足，缺少指标、规模、时延、成本、线上效果等证据。');
  if (shallowProject) weaknesses.push('项目描述停留在功能罗列，缺少技术选择依据、评测方法、bad case 和优化闭环。');
  if (vagueHits >= 5) weaknesses.push('“负责 / 参与 / 协助”等职责性措辞过多，个人贡献边界不清晰。');
  if (!includesAny(cv, ['部署','api','服务','qps','时延','延迟','监控'])) weaknesses.push('若投应用/工程岗位，缺少服务化、部署、性能指标或线上监控信息。');
  if (!includesAny(cv, ['评测','benchmark','bad case','人工评测'])) weaknesses.push('缺少评测体系和效果验证方式，容易被质疑项目真实性与技术深度。');
  while (weaknesses.length < 5) weaknesses.push('若不针对目标岗位重写项目顺序和措辞，简历在初筛中容易被更对口候选人压过。');

  const suggestions = [
    '把最相关的 1~2 段经历提前到首页上半区，保证面试官 15 秒内能看出你与岗位的强相关性。',
    '所有项目按“业务问题 → 技术方案 → 你独立完成的部分 → 量化结果 → 仍存在的问题”重写，删除空泛职责句。',
    '把与岗位直接无关、且不能支撑深挖的内容降权或删除，把版面让给目标岗位最看重的技术与结果。',
    '补充模型/系统评测方法，例如离线指标、人工评测、bad case 复盘、线上实验或性能数据，否则可信度不足。',
    '针对 JD 中出现频率最高的 5~8 个技术点，逐项检查简历里是否有可被追问的证据，没有就不要只写关键词。'
  ];
  if (roleIsAI && !includesAny(cv, ['transformer','lora','qlora','rag','agent','评测','推理'])) {
    suggestions.unshift('你当前投的是 AI 岗，但简历中缺少足够的 AI 专项证据，建议优先补一段真正能被深挖的 AI 项目。');
  }

  const riskQuestions = [
    '你写的这个项目里，真正由你独立负责的部分是什么？如果删掉你做的那部分，系统还能不能跑？',
    '为什么你选这个模型 / 框架，而不是别的方案？有没有做过 baseline 或 ablation？',
    '你写到的“效果提升”具体对应哪个指标？数据集多大？提升来自哪一步？有没有副作用？',
    '这个项目是否真实上线过？如果上线了，QPS、延迟、成本、监控和故障处理分别怎么做？',
    '如果面试官让你现场重画系统架构图或训练/评测流程图，你能不能闭眼讲清楚？'
  ];

  const rewrite_examples = [
    '将“负责搭建 RAG 问答系统”改写为“独立完成企业知识库 RAG 问答链路搭建，重构分块与召回策略后，Top-3 命中率提升 11%，平均响应时延控制在 1.6 秒内，并补充 bad case 人工复盘机制”。',
    '将“参与大模型微调项目”改写为“基于 LoRA / QLoRA 完成领域指令微调，构建离线评测集并对比基线模型，在核心任务上实现可验证提升，同时整理训练参数、显存占用与失败样本分析”。'
  ];

  return {
    overall_score: total,
    verdict,
    risk_level: risk,
    one_sentence_summary: `按岗位相关性、证据强度、项目深度和表达质量综合评估，当前简历属于“${verdict}”，其中最需要优先修正的是${hardMismatch ? '岗位对口性' : weakEvidence ? '量化证据' : '项目深挖与表达方式'}。`,
    dimensions: [
      { name: '教育背景与基础', score: eduScore, max_score: 15, reason: eduScore >= 10 ? '基础门槛风险较低，但教育亮点不能替代岗位相关证据。' : '教育信息不够突出或信息不足，只能提供基础门槛支撑。' },
      { name: '实习/工作经历', score: expScore, max_score: 20, reason: expScore >= 12 ? '存在一定工程/实习经历，但仍需强调可验证产出与个人 ownership。' : '实习/工作经历偏弱，容易在初筛阶段吃亏。' },
      { name: '项目经历与技术深度', score: projectScore, max_score: 25, reason: projectScore >= 16 ? '项目能支撑一定技术追问，但深度仍取决于评测、对比实验和优化闭环是否写全。' : '项目更像功能说明，缺少技术难点、评测与复盘，深度不足。' },
      { name: '岗位相关技术栈匹配', score: matchScore, max_score: 20, reason: matchScore >= 14 ? '与目标 JD 的技术栈重合度较好，岗位对口性较强。' : '和目标 JD 的重合度不足，当前版本缺少为该岗位量身定制的痕迹。' },
      { name: '成果量化与可信度', score: evidenceScore, max_score: 10, reason: evidenceScore >= 7 ? '存在量化指标或线上证据，可信度尚可。' : '缺少量化结果、规模或线上证据，面试官容易质疑真实性与贡献度。' },
      { name: '简历表达与结构', score: structureScore, max_score: 10, reason: structureScore >= 7 ? '结构基本清楚，但仍可进一步压缩废话并增强结果导向。' : '措辞偏职责化、重点不够前置，表达影响筛选效率。' }
    ],
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 5),
    suggestions: suggestions.slice(0, 5),
    risk_questions: riskQuestions,
    rewrite_examples
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const apiBase = (process.env.RESUME_REVIEW_API_BASE || 'https://api.openai.com/v1').replace(/\/$/, '');
  const apiKey = process.env.RESUME_REVIEW_API_KEY;
  const model = process.env.RESUME_REVIEW_MODEL || 'gpt-4o-mini';

  const { company = '', role = '', jd = '', cv = '' } = req.body || {};
  if (!company || !role || !jd || !cv) {
    res.status(400).send('请提交完整的公司、岗位、JD 和简历文本。');
    return;
  }

  if (!apiKey) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(localReview({ company, role, jd, cv })));
    return;
  }

  const systemPrompt = `你是一名服务于中国大陆春招/秋招的“简历初筛官 + Hiring Manager 预判器”。你的职责不是鼓励候选人，而是模拟更接近真实大厂初筛与面试官第一印象的严格评估。

请严格遵守：
1. 必须优先看岗位 JD 与简历是否对口。岗位不对口时，教育背景再好也不能给高分。
2. 评分应偏严格，但要客观，不允许情绪化打压，也不允许温和拔高。
3. 你要特别惩罚以下问题：关键词堆砌、项目空泛、没有量化结果、没有评测或上线证据、职责描述替代个人贡献、与 JD 重合度低。
4. 你要特别奖励以下问题：真实可追问的项目、明确 ownership、量化结果、评测方法、bad case 复盘、线上部署与性能指标、和 JD 高重合度。
5. 总分满分 100，且默认不要轻易超过 85。只有在岗位高度对口、项目深度强、量化证据充分时，才能给到 85 分以上。
6. 维度权重固定为：教育背景与基础 15，实习/工作经历 20，项目经历与技术深度 25，岗位相关技术栈匹配 20，成果量化与可信度 10，简历表达与结构 10。
7. 每个维度的 reason 必须具体引用简历现象，例如“缺少量化指标”“项目只写负责未写结果”“JD 要求 RAG/评测/部署，但简历没有对应证据”。
8. suggestions 必须是能直接改简历的动作建议，而不是泛泛地说“多优化”。
9. risk_questions 必须是面试官最可能追问、且候选人当前最容易露怯的问题。
10. rewrite_examples 请给 1~2 条能直接替换到简历里的中文改写句子。
11. 不能编造候选人经历。信息缺失时请明确说“材料未提供”或“无法判断”。
12. 只输出严格 JSON，不要 Markdown，不要额外说明。

输出 JSON 结构：
{
  "overall_score": 0,
  "verdict": "",
  "risk_level": "",
  "one_sentence_summary": "",
  "dimensions": [
    {"name":"教育背景与基础","score":0,"max_score":15,"reason":""},
    {"name":"实习/工作经历","score":0,"max_score":20,"reason":""},
    {"name":"项目经历与技术深度","score":0,"max_score":25,"reason":""},
    {"name":"岗位相关技术栈匹配","score":0,"max_score":20,"reason":""},
    {"name":"成果量化与可信度","score":0,"max_score":10,"reason":""},
    {"name":"简历表达与结构","score":0,"max_score":10,"reason":""}
  ],
  "strengths": ["", "", ""],
  "weaknesses": ["", "", ""],
  "suggestions": ["", "", ""],
  "risk_questions": ["", "", ""],
  "rewrite_examples": ["", ""]
}`;

  const userPrompt = `目标公司：${company}
目标岗位：${role}

岗位 JD：
${jd}

候选人简历：
${cv}`;

  try {
    const resp = await fetch(`${apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.15,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });

    const text = await resp.text();
    if (!resp.ok) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.status(200).send(JSON.stringify(localReview({ company, role, jd, cv })));
      return;
    }

    let payload;
    try {
      const parsed = JSON.parse(text);
      const content = parsed?.choices?.[0]?.message?.content || '{}';
      payload = typeof content === 'string' ? JSON.parse(content) : content;
    } catch (e) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.status(200).send(JSON.stringify(localReview({ company, role, jd, cv })));
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(payload));
  } catch (err) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(localReview({ company, role, jd, cv })));
  }
}
