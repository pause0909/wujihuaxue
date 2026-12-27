<div align="center">

# 无机化学 · 复习实验室

**南京财经大学无机化学期末复习站（Vite + React 工程）：五章知识点、学习进度与考前安排，外加 Three.js 3D 分子实验室，打开即用。**

[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-2ea44f?style=flat-square&logo=github)](https://pause0909.github.io/wujihuaxue/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)
[![React](https://img.shields.io/badge/React-交互式复习站-61DAFB?style=flat-square&logo=react&logoColor=black)](#技术栈)
[![Vite](https://img.shields.io/badge/Vite-构建工具-646CFF?style=flat-square&logo=vite&logoColor=white)](#快速开始)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20分子实验室-000000?style=flat-square&logo=threedotjs&logoColor=white)](#功能特性)
[![GitHub Pages 部署](https://github.com/pause0909/wujihuaxue/actions/workflows/deploy.yml/badge.svg)](https://github.com/pause0909/wujihuaxue/actions/workflows/deploy.yml)

[在线体验](https://pause0909.github.io/wujihuaxue/) · [腾讯云备用（微信可直接点开）](https://starlit-noel-d5gio0km718f7d5ed-1497923111.tcloudbaseapp.com/wuji-huaxue/) · [报告勘误](../../issues/new?template=errata.md)

</div>

---

## 界面预览

<!-- TODO: 将真实界面截图放入 docs/screenshot.png 后，取消下一行注释。 -->
<!-- ![界面截图](docs/screenshot.png) -->

> 📸 界面截图待补充：截图文件尚未入库，此处为占位；可先通过上方「在线体验」查看实际界面。

## 功能特性

- ✨ **启动动画**：打开站点时的入场动画，营造沉浸式复习氛围
- 🎬 **概念动画演示**：抽象化学概念以动画分步演示，帮助理解原理与过程
- 🧠 **FSRS 记忆系统**：基于 FSRS 间隔重复算法安排复习节奏，按遗忘曲线推送到期内容
- 📚 **五章知识点复习**：按《普通化学》第七版前五章体系整理的知识点讲解与公式速记
- 🧪 **3D 分子实验室（Three.js）**：H₂O、CO₂、CH₄、NH₃、BF₃、PCl₅、SF₆ 七个分子球棍模型，拖动旋转、滚轮/双指缩放，附键角、VSEPR 几何构型与杂化说明
- 🔎 **附录数据搜索**：书末附录常数与数据可快速检索速查
- 🧮 **悬浮科学计算器**：页面内悬浮科学计算器，刷题计算不用切应用
- 📈 **自动留存学习进度与考前安排**：复习进度自动保存于浏览器 localStorage，刷新或下次打开可继续，支持备份导出/导入，配合考前复习计划推进
- 📱 **移动端友好**：响应式布局，手机、电脑、微信内均可打开

## 章节目录

| 章 | 标题 | 内容提要 |
| --- | --- | --- |
| 第 1 章 | 热化学 | 能量变化与热化学 |
| 第 2 章 | 化学反应的基本原理 | 反应方向、平衡和速率 |
| 第 3 章 | 水溶液化学 | 稀溶液、酸碱与沉淀平衡 |
| 第 4 章 | 电化学与金属腐蚀 | 电极、电池、电解及腐蚀 |
| 第 5 章 | 物质结构基础 | 原子、分子、晶体与粒子间作用 |

## 快速开始

### 在线体验

| 入口 | 链接 | 说明 |
| --- | --- | --- |
| GitHub Pages | https://pause0909.github.io/wujihuaxue/ | 主站 |
| 腾讯云 | https://starlit-noel-d5gio0km718f7d5ed-1497923111.tcloudbaseapp.com/wuji-huaxue/ | 备用，微信内可直接点开 |

### 本地运行

本项目是 Vite + React 工程，本地运行需先安装依赖：

```bash
git clone https://github.com/pause0909/wujihuaxue.git
cd wujihuaxue
npm install
npm run dev
```

然后打开终端提示的本地地址（默认 http://localhost:5173/ ）。

构建生产版本：

```bash
npm run build
```

构建产物输出到 `dist/`，推送到 `main` 分支后由 GitHub Actions 自动部署到 GitHub Pages。

## 项目结构

```text
wujihuaxue/
├── .github/
│   ├── ISSUE_TEMPLATE/errata.md   # 勘误 Issue 模板
│   └── workflows/deploy.yml       # GitHub Pages 部署工作流
├── src/
│   ├── components/                # 通用组件（3D 分子、计算器等）
│   ├── data/                      # 章节与附录数据
│   ├── utils/                     # 工具函数（留存、搜索、备份等）
│   ├── App.jsx                    # 应用入口组件
│   ├── index.css                  # 全局样式
│   └── main.jsx                   # 渲染入口
├── CONTRIBUTING.md                # 参与贡献指南
├── LICENSE                        # MIT 许可证
├── README.md
├── index.html                     # Vite 入口页面
├── package.json
└── vite.config.js                 # Vite 配置
```

## 技术栈

- **React**：组件化构建交互式复习界面
- **Vite**：本地开发服务器与生产构建
- **Three.js**：3D 分子实验室球棍模型渲染
- **GitHub Actions + GitHub Pages**：推送后自动构建并部署上线

## 参与贡献

发现讲解错误、符号问题或有更好的整理方式，欢迎提 [Issue](../../issues/new?template=errata.md) 勘误或直接发 Pull Request，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

本项目采用 [MIT](LICENSE) 许可证。

## 作者

**龚显贡（PAUSE）· 南京财经大学**

本站由龚显贡（PAUSE）亲手制作。内容为个人学习整理，仅供复习参考，请以教材与任课教师讲授为准。
