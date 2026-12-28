# 参与贡献

感谢你愿意帮忙完善这个复习站！本项目是基于 **React + Vite** 的多文件工程（源码在 `src/`，入口为 `index.html` + `src/main.jsx`），不再是早期的单文件网页。

## 报告勘误（最欢迎）

发现知识点、例题解析、化学符号或排版错误时，请用「勘误报告」模板提 Issue：

- 写清出问题的位置（章节 / 小节 / 题号）
- 贴出原文与你认为正确的写法
- 如有依据，附教材页码或出处

页面打不开、按钮无反应等功能问题请用「Bug 报告」模板；想新增功能或内容请用「功能建议」模板。

## 本地开发

```bash
git clone https://github.com/pause0909/wujihuaxue.git
cd wujihuaxue
npm install
npm run dev   # 本地开发
npm run build # 提交前请确保构建通过
```

目录速览：`src/components/` 为界面组件，`src/data/` 为章节、习题与附录数据，`src/styles/` 为样式，`src/utils/` 为工具函数。公式使用 KaTeX + mhchem 排版，改公式时请注意化学式语法。

## 提交 Pull Request

1. Fork 本仓库并新建分支，在 `src/` 中修改对应内容（改数据优先改 `src/data/`，不要顺手重构无关代码）
2. 本地运行 `npm run dev` 验证页面正常、公式符号显示正确，并跑一遍 `npm run build`
3. 提交 PR，标题写清改了什么，例如：`勘误：第 6 章电极电势符号修正`

## 说明

- 内容为个人学习整理，以教材与任课教师讲授为准
- 大改动（新增章节、重构页面）建议先开 Issue 讨论
- 请勿改动部署配置（`.github/workflows/`、`vite.config.js` 的部署相关设置），如确有必要请先在 Issue 中说明
