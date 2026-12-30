<div align="center">

# 无机化学 · 复习实验室

**南京财经大学无机化学期末复习站（React + Vite）：十章知识点与概念卡、KaTeX 公式排版、自选刷题与错题复习，外加 Three.js 3D 分子实验室，打开即用。**

[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-2ea44f?style=flat-square&logo=github)](https://pause0909.github.io/wujihuaxue/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-交互式复习站-61DAFB?style=flat-square&logo=react&logoColor=black)](#技术栈)
[![Vite](https://img.shields.io/badge/Vite-构建工具-646CFF?style=flat-square&logo=vite&logoColor=white)](#快速开始)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20分子实验室-000000?style=flat-square&logo=threedotjs&logoColor=white)](#功能特性)
[![GitHub Pages 部署](https://github.com/pause0909/wujihuaxue/actions/workflows/deploy.yml/badge.svg)](https://github.com/pause0909/wujihuaxue/actions/workflows/deploy.yml)

</div>

## 在线链接

| 入口 | 链接 | 说明 |
| --- | --- | --- |
| 🌐 在线体验（主站） | <https://pause0909.github.io/wujihuaxue/> | GitHub Pages 部署，推送 `main` 后自动更新 |
| ☁️ 腾讯云备用 | <https://starlit-noel-d5gio0km718f7d5ed-1497923111.tcloudbaseapp.com/wuji-huaxue/> | 微信内可直接点开 |
| 🐙 源码仓库 | <https://github.com/pause0909/wujihuaxue> | 本仓库 |
| 📝 报告勘误 | [新建 Issue（勘误模板）](../../issues/new?template=errata.md) | 题目、解析或数据有误时请走这里 |

## 界面预览

<!-- TODO: 将真实界面截图放入 docs/screenshot.png 后，取消下一行注释；请勿使用示意图冒充真实截图。 -->
<!-- ![界面截图](docs/screenshot.png) -->

## 功能特性

- 🗂️ **章节总览与分层导航**：首页总览十章进度与考前安排，按章进入知识点、例题与习题
- 🃏 **知识点笔记与概念卡**：每章核心概念、公式与易错点整理成卡片式笔记，便于考前速览
- ✒️ **KaTeX + mhchem 公式排版**：数学公式与化学方程式专业排版，上下标、反应式清晰可读
- ✏️ **例题讲解**：典型计算题分步解析，配合公式速记
- 📝 **自选刷题**：自选章节与题量组卷练习，作答后锁定并即时反馈对错与解析
- 🔁 **错题本与今日复习**：错题自动收集，按间隔安排「今日复习」，针对性补弱
- 🧪 **3D 分子实验室（Three.js）**：H₂O、CO₂、CH₄、NH₃、BF₃、PCl₅、SF₆ 七个分子球棍模型，拖动旋转、滚轮 / 双指缩放，附键角、VSEPR 几何构型与杂化说明
- 🔎 **附录数据搜索**：附录常数与数据可快速检索速查
- 🧮 **悬浮科学计算器**：页面内悬浮科学计算器，刷题计算不用切应用
- 💾 **学习进度自动留存**：进度与记录保存在浏览器本地，关掉页面再打开可继续
- 🌙 **深色玻璃拟态界面（DawnUI）**：深色主题 + 玻璃拟态卡片，响应式布局，手机与微信内均可打开

## 章节目录

| 章 | 主题 | 内容要点 |
| --- | --- | --- |
| 第一章 | 气体、溶液与胶体 | 理想气体、溶液浓度、稀溶液依数性、胶体 |
| 第二章 | 化学热力学基础 | 焓变、熵变、吉布斯自由能、盖斯定律 |
| 第三章 | 化学反应速率与化学平衡 | 速率方程、活化能、平衡常数与移动 |
| 第四章 | 电离平衡 | 弱酸弱碱电离、缓冲溶液、盐类水解 |
| 第五章 | 沉淀溶解平衡 | 溶度积、沉淀生成与溶解、分步沉淀 |
| 第六章 | 氧化还原反应与电化学 | 原电池、电极电势、能斯特方程、电解 |
| 第七章 | 原子结构与元素周期律 | 核外电子排布、周期律、原子半径与电离能 |
| 第八章 | 分子结构与化学键 | 共价键、杂化轨道、VSEPR、分子间作用力 |
| 第九章 | 配位化合物 | 配合物命名、配位平衡、晶体场理论入门 |
| 第十章 | 元素化学 | 主族与过渡元素重要化合物性质 |

## 快速开始

环境要求：Node.js（建议使用当前 LTS 版本）与 npm。

```bash
git clone https://github.com/pause0909/wujihuaxue.git
cd wujihuaxue
npm install   # 安装依赖
npm run dev   # 本地开发（Vite 开发服务器）
npm run build # 生产构建，产物输出到 dist/
```

## 项目结构

```text
wujihuaxue/
├── .github/
│   ├── ISSUE_TEMPLATE/      # Issue 模板（勘误 / Bug / 功能建议）
│   └── workflows/deploy.yml # GitHub Actions 自动部署到 Pages
├── src/
│   ├── components/          # 界面组件（含 3D 分子实验室、计算器等）
│   ├── data/                # 章节、习题与附录数据
│   ├── styles/              # 样式
│   ├── utils/               # 工具函数
│   ├── App.jsx              # 应用入口组件
│   └── main.jsx             # 渲染入口
├── index.html
├── vite.config.js
├── package.json
├── CONTRIBUTING.md          # 贡献指南
└── LICENSE                  # MIT 许可证
```

## 技术栈

- **前端框架**：React + Vite
- **公式排版**：KaTeX + mhchem（化学方程式扩展）
- **3D 渲染**：Three.js（分子实验室球棍模型）
- **部署**：GitHub Actions + GitHub Pages（推送 `main` 自动构建部署，另有腾讯云备用镜像）

## 参与贡献

欢迎提交勘误、补充解析或改进界面。开始前请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)：内容类问题请用[勘误模板](../../issues/new?template=errata.md)新建 Issue，功能问题请用 Bug / 功能建议模板；提交代码前请确保 `npm run build` 通过。

## 许可证

本项目基于 [MIT License](LICENSE) 开源。

## 作者

**龚显贡（PAUSE）** · 南京财经大学

- GitHub：[@pause0909](https://github.com/pause0909)
- 姊妹站：[普通化学（第七版）前五章批注与习题精讲](https://github.com/pause0909/putonghuaxue)（[在线体验](https://pause0909.github.io/putonghuaxue/)）
