# 方案与复用记录

2026 年 12 月 30 日核对。目标是按已有课程的顺序学习，可以离线做题、对照原页，也能在平板上继续学习。

## 使用的基础

沿用本机 Kstat v0.2.1 的阅读框架、四种学习方式、分步公式、学习记录、离线缓存和 iPad 容器。公式速查、逐题定位、跨次续学和自测状态参考本机 Kstat v0.3.0 的实现。两本教材的前端包、浏览器数据库、缓存、备份标识与应用标识分别维护。遗传学的目录、页码映射、专题、练习、图示及各节模型独立编写。本项目与 [Kstat](https://github.com/kinkuaien/Kstat) 由同一账户维护。最初按个人使用开发，本版经项目所有者指定在同一账户公开。Kstat 未声明通用的开放许可，公开可见不代表授予其他项目再许可。

运行时依赖由 npm 锁文件固定。构建脚本根据实际打入应用的模块收集许可证，写入站点的 `licenses.txt`，单文件与平板应用可在「来源与许可」中查看。源课件、思维导图及复习 PDF 的权利归原作者。查看课件原图时限于个人学习。

## 候选比较

检索包括中英文 GitHub 项目、公开的 X 学习案例、项目 Releases 和维护信息。X 的公开检索仅取得零散案例摘要，未取得可以直接复用的课程实现。下列外部候选都没有移植代码，也未作为运行时依赖。维护时间为调研时可见的仓库状态。

| 项目 | 实际核对范围 | 适配判断 |
| --- | --- | --- |
| [soplinger/punnett](https://github.com/soplinger/punnett) | 查看 Python 实现，文件对象 d014257e26c3d692be0b9651c594cbc9aa2e72c0。2026 年 10 月有更新，未识别到可复用许可 | 精确分数适合核对配子组合。教材还需要母本、父本、条件筛选和模拟抽样的联动，采用本机 TypeScript 实现 |
| [AlirezaShamsi/genelab](https://github.com/AlirezaShamsi/genelab) | 项目说明、许可和 v1.0.0 发布信息。MIT，Python 3.12 与 PySide 桌面环境 | 单机工具的分发方式与平板、单文件浏览器的要求相差较大 |
| [Concord Consortium GeniBlocks](https://github.com/concord-consortium/geniblocks) | 核对包清单、问题与更新。MIT，React 15、Redux 3，最后可见推送在 2024 年 | 有专门的遗传学教学组件，迁移老依赖和课程模型的成本较高 |
| [Teympodi/html-quiz-tool](https://github.com/Teympodi/html-quiz-tool) | 核对单文件入口与本地测验流程，提交 97aba0e3b6eb87337c26cedbcb2efdeafab7d164，MIT | 借鉴独立自测的使用方式。本教材统一使用随堂题的评分和备份，按学习范围抽题 |
| [mcquiz](https://github.com/iambalaji-k/mcquiz) 与 [Formulary](https://github.com/leodr/formulary) | 只比较检索到的项目定位 | 本机 Kstat 已有公式浏览、章节筛选和题目索引，可直接沿用 |

## K02 换数与图解

沿用 Kstat v0.3.0 的讲解、例题分步与返回方式。另用中英文在 GitHub 检索遗传学、互动演示、遗传题生成和 Punnett 方格。以下仅说明实际查阅范围，未安装、运行或引入其代码。

- [vosslab/biology-problems](https://github.com/vosslab/biology-problems) 的说明展示了 Python 题库和教学平台输出。Kgene 需要在本地 HTML 和 iPad 上以同一种子恢复题目，用现有 TypeScript 判分与备份更直接。
- [SAC-Science/SBI3U-Genetics](https://github.com/SAC-Science/SBI3U-Genetics) 的说明展示了四个互动示例。教材已有 118 个演示，复用原模型的预设能让两幅图和学生接手操作时的数据一致。
- [smmariquit/punnett-square](https://github.com/smmariquit/punnett-square) 仅查看仓库检索摘要。未取得说明文件，未确认可复用许可。
- 对照观察复用已锁定的 React Activity，暂时隐藏原操作区时保留它的状态。分步图与变式复算图共用表格、比例带、条带、树状图和路径等组件，不另引入图表服务或远程题库。新增数据与交互在本机进行类型、单元和浏览器验证。

## K03 分步练习

用中英文在 GitHub 检索分步判题、填空输入和数学题渲染。查看了 [Khan Academy Perseus](https://github.com/Khan/perseus) 和 [MathLive](https://github.com/arnog/mathlive) 的仓库说明与 MIT 许可标记，并检索到 [Assisted-Learning-System](https://github.com/szc2012/Assisted-Learning-System) 的练习说明。前两项分别侧重题目编辑与渲染、数学输入，后一项的摘要展示了数学出题与作答。这次未安装或引入其代码，未评估具体版本的运行效果。

现有题目在同一处生成已知量、示意图与解答。直接复用输入解析、图表和进度文件，只补中间问题和相应的图表行号，能按旧版随机数据在本地恢复。本轮没有新增第三方依赖或在线服务。

## 运行与验收

本机实测覆盖从本地文件直接打开、静态站点离线缓存、个人原页导入、WebKit 与 Chrome。设备与原生容器的逐版测试范围见[验证记录](verification.md)。核心操作无需外部账号、付费接口或在线题库。换设备靠用户导出的 JSON 文件合并记录。浏览器清理站点数据、切换路径或更改端口可能改变可读到的记录。

工程实现参考 [React 效果与清理](https://react.dev/reference/react/useEffect)、[Playwright 设备仿真](https://playwright.dev/docs/emulation)、[LibreOffice PDF 导出参数](https://help.libreoffice.org/latest/en-US/text/shared/guide/pdf_params.html) 和 [PyMuPDF 页面图像](https://pymupdf.readthedocs.io/en/latest/classes/page/images.html)。保存记录时考虑了 [IndexedDB 事务](https://developer.mozilla.org/zh-CN/docs/Web/API/IDBTransaction) 在关页时可能中断，以及 [localStorage](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/localStorage) 在本地文件模式下的浏览器差异。


## 跨次续学

比较过 [use-form-persist](https://github.com/SahilNalavade/use-form-persist) 的表单保存和 [cbt-quiz-app](https://github.com/mtaufikromdony/cbt-quiz-app) 的离线测验，这两项只检索了项目说明。本机 Kstat v0.3.0 已有对应的题目记录和进度校验，能复用同一套 iPad 和浏览器存储。保留遗传学原有的专题、术语及随机重练，按章、节、题目定位数据。同一节内保留上次操作演示的界面状态，参见 [React Activity](https://react.dev/reference/react/Activity)。

## Kgene v0.3.0 的翻卡、阅读与数据复算

GitHub 上检索过 [Caliche Cards](https://github.com/CalicheOrozco/caliche-cards)、[Recall](https://github.com/Madlezz/Recall) 的复习思路和 [PDF.js](https://github.com/mozilla/pdf.js) 的浏览器阅读方案。以上是候选检索，未引入它们的实现或依赖，也未按本项目场景实测这些候选。现有 Kstat 和本项目的本机读档能直接保存学习位置。翻卡按本地自然日安排间隔，直接以课程术语键合并，免去另建题库和账号。

浏览器用 [URL.createObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static) 引用用户选取的 PDF，解除时撤销地址。文件页锚点有阅读器差异，因此同时列出纸面和文件页码。iPad 采用 [UIDocumentPickerViewController](https://developer.apple.com/documentation/uikit/uidocumentpickerviewcontroller) 与 [PDFView](https://developer.apple.com/documentation/pdfkit/pdfview)，将索引中的物理页转成 [PDFDocument.page(at:)](https://developer.apple.com/documentation/pdfkit/pdfdocument/page(at:)) 需要的下标。没有引入另一个 PDF 渲染器、远程接口或额外付费服务。

第 14 章复用已有的 Columns、Seg 和 Range，补充跨世代统一纵轴与按原表频数计算的函数。重算使用未舍入数据。讲解与练习互跳复用原有题目键、段落定位和主题切换，无需另建课程副本。
## K04 专题与逐章核对

2026 年 12 月 31 日先对照 [Kstat](https://github.com/kinkuaien/Kstat) v0.4.0 和 Kgene v0.5.0 的搜索、逐步解释、题图、备份与离线方式。按中英文检索遗传学互动教学、群体遗传模拟、连锁作图和练习生成。下表前两项只查看说明、文件目录与许可信息，未执行候选程序。

| 候选 | 核对与判断 |
| --- | --- |
| [vosslab/biology-problems](https://github.com/vosslab/biology-problems) | Python 题库和外部题目格式。项目区分 CC BY 4.0 与 LGPL 3.0 等适用内容。现有教材需要条件、当前图、分步解法和离线记录同步，未引入题库或代码。 |
| [Population Genetics Simulator](https://github.com/itsomg134/Population-Genetics-Simulator) | MIT，浏览器模型可独立使用，调研时能看到 2026 年 1 月的记录。已有的漂变模型与记录格式可继续沿用，新题扩展平衡拟合、近交路径与代际分母。 |
| [GeneMix](https://github.com/P1caro/GeneMix) | 仅核对仓库定位，未确认通用复用许可，未移植内容。 |
| [R/qtl2](https://github.com/rqtl/qtl2/blob/main/R/map_functions.R) | 阅读 GPL-3 项目的作图函数，核对 Haldane 往返尺度。核查时文件对象为 `95a537b67f061e5041764948a56ffad90923c26a`。按公式自行计算并用泊松奇数项复核，没有复制实现或加入 R 环境。 |

沿用 TypeScript 的题图、输入解析、数据抽取和备份接口，新增专题注册、课堂与书页核对提示及条件变更图。通过同一模型生成演示、例题和换数题，考点与题目编号分别保持稳定。资料识别和核页在本机完成。公开版无额外服务、第三方题库、收费接口或资料上传步骤。

## K05 第 18 章

2027-01-01 用中英文在 GitHub 检索遗传学互动教材、家系连锁可视化、四格表与 OR、RR 教学。在 Kstat 和本项目已有的对照、分步图、讲解锚点和变式框架上试做课程例题。下列外部候选只核对公开说明、目录和仓库元数据，未安装或引入外部源码、题库与图像。

- [GeneticsWorkbench](https://github.com/sky-66-sky/GeneticsWorkbench) 介绍 Windows x64 工作台。检索时可见 1 次发布，未识别到开源许可证，未见开放的问题与合并请求。难以直接嵌入离线网页与 iPad。
- [pedigreejs](https://github.com/CCGE-BOADICEA/pedigreejs) 提供通用家系编辑，采用 GPL-3.0。课堂例图需要的是两个固定家系联动、同型计数和按键点读，直接复用现有的比较面板和按钮即可完成。
- [epilab](https://github.com/jdc724/epilab) 有统计教学界面，程序使用 MIT 许可，内容另有条款。检索时未见正式发行或开放的问题与合并请求。现有专题组件支持把同一四格表带到推演、换数和读档，采用它并补上根据入组方式切换分母的交互。

新增模型使用现有 React、TypeScript 与 KaTeX，不增加付费服务、网络请求或运行依赖。用 `npm run test:chapter18` 复测五节，全部条件组合和数值边界由 `npm test` 检查。

## K06 正文图解、推演与练习

2027 年 1 月 1 日以中英文检索 GitHub 的遗传学互动教材、孟德尔棋盘格和群体遗传模拟，对照各仓库说明、技术栈、许可与发布情况。以下项目仅作设计比较，未运行或引入其代码、图片或数据。

- [Genetics](https://github.com/dmccreary/genetics) 用 MkDocs 等工具组织教材，MicroSims 适合按小问题拆分内容。README 标明 CC BY-NC-SA 4.0。它的文档结构与本项目的单文件、进度和打包方式不同。
- [Genetics Observatory](https://github.com/Meiosis7/genetics-observatory) 采用 TypeScript 和 Vite，[孟德尔实验](https://github.com/wjim116/mendel-experiment) 采用 JavaScript，均标注 MIT。此处还需要跨章节的课件索引、同一组数的分步判分和旧题种子兼容。
- [Population Genetics Simulations](https://github.com/Huarui-zhou/population-genetics-simulations) 为 Python 项目。检索时未确认可再分发许可，公开单文件也不依赖 Python。

选择沿用 [Kstat](https://github.com/kinkuaien/Kstat) 的观察、推演、练习顺序和本项目第 18 章的段内图解。复用本地的条件控件、题图、KaTeX、判分和恢复机制。补充按讲解段落寻址的图表、题目关系和临时对照。验证使用本项目的 React、Playwright、WebKit 及本机打包工具，无新增运行依赖、外部请求或进度迁移服务。
