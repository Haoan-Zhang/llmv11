# llm-pretraining-plus-finetuning-site-v10

静态站点 + Vercel API 版本。

## 目录
- `index.html`：主页面
- `assets/`：图片资源
- `api/resume-review.js`：简历评估接口
- `vercel.json`：Vercel 重写配置

## 说明
- 左侧“专属于你的简历评分专家”可以从任意章节点回去。
- 页面默认优先调用站点接口生成评分；若远程接口不可用，会自动回退到站内评估结果，避免前端直接报错。
- 公式保持代码渲染路线。
