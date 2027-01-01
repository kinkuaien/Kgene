# 课程编写约定

本教材沿用 Kstat 的学习流程。章节号、物理页码以本次 18 份投屏课件为准。原始资料保持只读，教材数据位于 `course/CNN.json`，NN 是两位章号。每章是单元对象数组，按课件页连续分节，单元编号由数组顺序生成。单元的字段如下。

```ts
type Lesson = {
  title: string, start:number, end:number, // 简短具体，尽量在 14 字以内，起止页均含，物理页 1 开始
  goal:string, // 具体问题，有吸引力的一句话，不要笼统地说掌握或理解
  intro:string, // 小情境或观察任务，约 45 至 90 字，别假定界面有什么控件
  terms:[string,string,string][], // 2 至 4 个重要术语 [中文,英文或通用缩写,简短精确定义]，可供翻卡复习
  blocks:{title:string,pages:number[],body:string,formula?:string[],symbols?:string}[],
  worked:{question:string,steps:string[],answer:string,source?:number[]}, // source 仅当改编本节课件具体原题时标页码
  trap:string, // 易错点，说明为什么、如何修正
  takeaway:string, // 一句话回顾，可独立阅读
  questions: ( {kind:"choice",prompt:string,options:string[],correct:number,feedback:string[]} |
     {kind:"number",prompt:string,answer:number,tolerance:number,unit:string,explanation:string} )[],
  explore:{title:string,task:string, groups:[string,string][], items:[string,number,string][]}
}
```

* 讲解对照 .local/study/CNN.txt 逐页提取内容及 .local/study/CNN.md 思维导图（若有），使用自己的语言解释，不摘录个人信息。选用正确的术语，对不确定、易错的内容独立查证。讲清前提、机制、证据和边界，给直观例子，让初学者不需要查原页就能学懂。每节 3–5 段递进讲解，一段约 90–160 中文字。pages 按实际相关页列物理页码数组，须在本单元内，尽量覆盖实质内容页，可跳过无关页和封面，不能用空泛描述硬贴页码。公式仅在 formula 数组内以合法 KaTeX 字符串书写，说明符号。其他文字为纯文本，直接用 ×、χ²、∶、→、F₁、Aa 等 Unicode。避免 Markdown 及 HTML。中文自然有教学感，不写宣传文案，不用分号，不用冒号引出解释。
* 每节一个有具体数据或观察结果的完整例题，至少三步推演，每一步都有理由，独立可解，优先精编课堂有代表性的题目。每节 3 道独立练习，辨析、迁移、计算兼顾。选择题 3–4 选项，正确位置轮换，correct 从 0 开始，每个选项对应一条具体的纠错理由。数值题尽量多用，须有独立答案推导，标明单位，合理容差，百分数要求写明填百分号前数值。避免多解、单纯记页码题和辨认口号题。不要让例题和练习重复。
* explore 是每节独有的证据归类活动，配合其他专用互动演示。题目用词短，task 明确归类规则，groups 为 2–4 组 [组名,判断线索]，items 为至少 4 个可归类的独立具体观察或例子 [观察,组索引（从0起）,具体推理反馈]，顺序打乱，全部组都要用到。与 terms、选择题区分，不要照抄定义或用题干直接泄露标签。
* 教材范围是本科遗传学概念、历史证据与课堂数据的数学推断。涉及医学仅用于教学，不提供个人诊疗，避免绝对化。生物分子等知识只给概念、证据和现象，不涉及实验操作方案、参数、生物改造步骤、优化设计、工具化真实序列分析、敏感数据。教材、导图、讲义信息不向外部服务发送。
* 首单元 start=1，各节连续且不重叠，末单元 end 为本章课件物理页总数。调整单元顺序前考虑学习记录的兼容性。旧记录以章、节及题目顺序定位。发布后若重新排序，需提供迁移映射。

## 变更后的核对

1. 在 `labs/` 内维护模型和图示，按单元号在注册表中绑定。一个单元对应一个独立演示。切换题设时清除仅适用于上一情形的选择。
2. 变更单元或页码后执行 `npm run map`，核对 `planning/course-map.json`、专题路径和原页范围。题目更改时同步维护独立计算测试。
3. 执行 `npm test` 和构建，再走一次从搜索到答题、原页、复习和备份的学习路径。核对窄屏下的按钮、图中文字与公式局部滚动。
4. 课件原图仅由本机个人版打包流程读取。源码和静态站点不放入原文档、课堂联系人、学习记录、临时截图或本机绝对路径。

## 课本位置、考点和变式

- `course/readings.json` 以单元 ID 连接两条阅读线索和一个学习引导章节。记录书页、文件页、对应主题和一个阅读问题。只提供背景的章节标为 `background`。学习引导的 PDF 页按章节核对。变更版本时同时核对文件页数、字节数和抽样原页。
- `course/feedback.json` 用题目键连接讲解。字段 `block` 从 1 开始，读入 `app/practice.ts` 后才改成从 0 开始。数值题的 `hints` 每项含一组常见错误数值和相应提示。同题各组不能重叠，正确容差内不能触发错误提示。
- 两套演示共用同一个模型。用 `labs/compare.tsx` 的预设编号初始化对照参数，0 保留学员自己的参数。在 `labs/comparisons.ts` 对照两图的数值、单位、因果问题与解释。进入甲、乙组时必须能继续调整和重置。对照时预览中的内部控件应保留图形且不参与键盘焦点顺序。
- 原例按单元 ID 在 `app/frames-*.ts` 写题设图和逐步图。第 0 帧只给已知条件，每一步一帧，不能提前揭晓后面的结果。表格和条带的值以星号结尾表示本步重点。附图见 `app/insets.tsx`，更改数据时同时检查附图、行列选中态和替代说明。
- `app/bridge-*.ts` 写第一步判断和解释。若能换数，优先用 `practice` 关联既有题型，否则在同处编写原例的配套题。概念例题用 `app/conditions.ts` 另给两个有判别力的情境，避免只换名词或强行改成数字。
- `app/drills.ts` 统一注册题型。既有 `drill-segregation.ts` 与 `drill-mapping.ts` 使用原单元 ID。`variants-*.ts` 按单元和从零起算的随堂题号提供数值变式。`extension-*.ts` 补充其他推理方向。新增题型注意 `/qN`、`/example`、`/extension` 区分，不能覆盖已发行的键。
- 每题从传入的随机函数取数，给出单位、舍入要求、容差、提示和推理步骤。`figure` 只画给定量，`proof` 只在完整解答中显示，必须按这一次的数值计算。`pitfalls` 用输入框单位记录可能的错值与核对建议。多个错因恰好得到相同结果时避免武断归因。若未来需要改变已经发行的随机调用顺序或键名，保留兼容的重建路径或提供迁移。
- 用 `app/guide.ts` 的 `amount` 或 `decide` 在每道题提供一至两步 `guide`。每一步应能根据题目和前一步的推理独立完成，避开照抄已知数或提前给出终答。`rows` 是对应 `figure.items` 的从零起算的下标。`digits` 是中间量展示的小数位数，默认零位表示整数。题内保留完整精度。题干、提示、解释和单位必须与本次抽取的数值一致。新增步骤不再取随机数。已经发行的步骤位置和选项顺序是备份恢复的一部分，调整时检查记录兼容。
- 用独立算式检查答案、单位和常见错误。覆盖极值、空集、舍入边界、重复生成与备份还原。`npm run test:illustrations` 检查每个对照、每步题图、变式复算和随堂回跳。用 `node verification/illustrations.mjs --narrow` 单独检查 320 像素 WebKit。
- 每个术语用小节和原位置关联复习日程，练习及讲解锚点也按原位置定位。调整顺序须同步设计旧记录迁移，并用 `npm run test:study` 验证旧记录、讲解跳题与草稿。原表计算与课件不一致时保留原图，在 `app/source-notes.ts` 的 `annotations` 中写明数据和口径。书页按 `书目键:PDF物理页` 登记在 `readingNotes`。跨小节的课件例题可用 `companionExamples` 指向同题推演。

## 专题探究

每个专题使用 app/explore-kit.ts 的 numeric 或 reason 创建，写入对应章节的 app/explore-NN.ts，在 app/explorations.ts 登记。题目和条件按同一个模型联动。保留稳定的 CNN-Uxx/x-英文短名键，已发布的键、控件顺序和随机数据不随意改动。标题和引导任务尽量短，intro 讲清依据，boundary 指出适用边界。refs 的 slides 为本章课件物理页，zh、en、guide 为各书 PDF 物理页。课件只给背景时按关联标注，只有课本依据时可省略 slides。写出原理和自拟题，禁止放入原题扫描、文件路径、页内原文或个人信息。

axes 使用整数刻度 range 或选项 choose。任意合法的控件组合都应该有意义。保证数字、精度、单位、图和文字与本次数据相符。numeric 的 solve 同时供演示、例题和换数使用。题设用 variant-kit.ts 的图，复算用 frame-kit.ts 的图。guide 给出一至两处有用的中间判断，rows 指向题设图，完整解答至少三步，保留未舍入值用于判分。reason 包含随控件变化的证据、判断题、逐步解释和结论图。图形标注须适合窄屏。边界数据和同组条件下的计算由独立测试复核。

每次修改条件范围、题型或来源后先运行 `npm run coverage`，阅读 [逐章核对表](coverage.md) 的差异。核对表的按章说明集中在 `bin/coverage.mjs`。运行 `npm test` 验证页码、每组条件和注册表，再执行 `npm run build`、`npm run test:explorations` 与 `npm run test:illustrations` 复测。

## 知识讲解里的互动图解

先选读者会犹豫的一步，例如「看的是所有种子还是平滑种子」「交换一次会改变哪两行」。保留讲解原文，图放在该段落之后。第 1 至 17 章用 `labs/read-*.ts`、`read-formula-*.ts` 和 `read-detail.ts` 里的模型，第 18 章保留 `labs/application*` 下的专图。`labs/reading-index.ts` 汇总图题和位置。键的形式为 `C02-U03/2`，末位从 0 开始标记讲解段落，直达地址写成 `#/C02-U03/1/fig2`。调整段落顺序时同步复核图、考点、页码、公式和旧定位。

- 每幅图用一个具体问题作标题，用 `choose` 或 `range` 描述一至两个条件。`show` 只依赖当前条件，返回图、读数和解释。写出谁进入分母、轴的单位、零值和不可判定的情况。读者调一项后应能从图形和文字定位变化。可比较的图保持相同单位、图例与尺度。
- 先在 `labs/read-kit.ts` 和 `app/frame-kit.ts` 找到合适的图形。新增专图时，同时处理键盘、选中状态、读屏名称、最窄屏幕和大字号。正文公式保留 KaTeX 数学语义，在等式或并列关系间留出换行点。改变一道旧练习前先核对它的种子、题图、答案和草稿。
- 按解法选择 `app/figure-practice.ts` 中的题目。`/walk` 代表本节原例，专题键可进入推演及相应的计算练习，其余题型键仅打开练习。原例有同法变式时自动提供，避开已有链接。配题时优先选择有独立推理的同法应用，主证据不足的内容可用辨析题比较两个反例。练习按自己的题目参数和记录打开。
- `app/pause-*.ts` 里的 `after` 是已展示的原例步骤数。只用当前可见的信息设问，`compute` 给单位和保留位数，`predict` 给两个互斥选项。自查不记录分数，计算专题复用第一道 `guide`。新换数题用独立的算式或枚举作验证，尤其检查两种算法碰巧同值、临界舍入和条件改变时的分母。
- 改动后执行 `npm run coverage`、`npm test` 和 `npm run build`。运行 `npm run test:figures`、`npm run test:figure-links`、`npm run test:illustrations` 和 `npm run test:reading-record`。如改公式，再运行 `npm run test:sweep`。浏览器环境及旧版文件见[构建说明](../README.md)。
