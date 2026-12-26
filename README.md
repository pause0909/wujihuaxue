<div align="center">

# 无机化学 · 复习实验室

**南京财经大学无机化学期末复习单文件网页：五章知识点、学习进度与考前安排，外加 Three.js 3D 分子实验室，打开即用。**

[![在线体验](https://img.shields.io/badge/在线体验-GitHub%20Pages-2ea44f?style=flat-square&logo=github)](https://pause0909.github.io/wujihuaxue/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)
[![HTML5](https://img.shields.io/badge/HTML5-单文件-E34F26?style=flat-square&logo=html5&logoColor=white)](#本地运行)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20分子实验室-000000?style=flat-square&logo=threedotjs&logoColor=white)](#功能特性)

[在线体验](https://pause0909.github.io/wujihuaxue/) · [腾讯云备用（微信可直接点开）](https://starlit-noel-d5gio0km718f7d5ed-1497923111.tcloudbaseapp.com/wuji-huaxue/) · [报告勘误](../../issues/new?template=errata.md)

</div>

---

## 在线体验

| 入口 | 链接 | 说明 |
| --- | --- | --- |
| GitHub Pages | https://pause0909.github.io/wujihuaxue/ | 主站 |
| 腾讯云 | https://starlit-noel-d5gio0km718f7d5ed-1497923111.tcloudbaseapp.com/wuji-huaxue/ | 备用，微信内可直接点开 |

## 功能特性

- 📚 **五章知识点复习**：按《普通化学》第七版前五章体系整理的知识点讲解与公式速记
- 📈 **学习进度与考前安排**：复习进度本地保存（localStorage），支持备份导出/导入，配合考前复习计划推进
- 🧪 **3D 分子实验室（Three.js）**：H₂O、CO₂、CH₄、NH₃、BF₃、PCl₅、SF₆ 七个分子球棍模型，拖动旋转、滚轮/双指缩放，附键角、VSEPR 几何构型与杂化说明
- 📱 **移动端友好**：响应式布局，手机、电脑、微信内均可打开
- 💾 **单文件离线可用**：样式与数据全部内嵌于 `index.html`，下载后离线也能复习（3D 分子实验室需联网加载 Three.js）

## 章节目录

| 章 | 标题 | 内容提要 |
| --- | --- | --- |
| 第 1 章 | 热化学 | 能量变化与热化学 |
| 第 2 章 | 化学反应的基本原理 | 反应方向、平衡和速率 |
| 第 3 章 | 水溶液化学 | 稀溶液、酸碱与沉淀平衡 |
| 第 4 章 | 电化学与金属腐蚀 | 电极、电池、电解及腐蚀 |
| 第 5 章 | 物质结构基础 | 原子、分子、晶体与粒子间作用 |

## 本地运行

无需安装任何依赖，直接用浏览器打开 `index.html` 即可；也可以起一个静态服务器：

```bash
npx serve .
# 或
python -m http.server 8000
```

然后打开终端提示的本地地址。

## 项目结构

```
wujihuaxue/
├── index.html                        # 全部页面、样式与数据（单文件，含 3D 分子实验室）
├── README.md                         # 本文件
├── CONTRIBUTING.md                   # 参与贡献指南
├── LICENSE                           # MIT 许可证
├── .gitignore
└── .github/
    └── ISSUE_TEMPLATE/
        └── errata.md                 # 勘误报告模板
```

## 参与贡献

发现知识点错误、符号问题或有补充建议，欢迎提 [Issue](../../issues/new?template=errata.md) 勘误或直接发 Pull Request，详见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

本项目采用 [MIT](LICENSE) 许可证。

## 作者

**PAUSE · 南京财经大学**

> 本站由 PAUSE 亲手制作。内容为个人学习整理，仅供复习参考，请以教材与任课教师讲授为准。
