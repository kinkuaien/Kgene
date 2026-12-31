# Kgene 协作约定

## 开发入口

1. 先读 [HANDOFF.md 的交接与任务](HANDOFF.md)。先核对 git status -sb、git diff 和 git diff --cached，区分已有改动与本人工作。
2. 对照最新授权认领任务，写清范围和验收条件。先查已有实现，再按需读[需求、架构与验收](CONTRIBUTING.md)。遇到冲突先核实，禁止覆盖他人工作。
3. 多人按文件分工，主负责人集成。在 [使用与构建](README.md) 核对环境，执行 `npm test`，按影响范围选跑 [验收命令](planning/verification.md)。
4. 里程碑、阻塞或切换会话前保存进度。每轮核验后更新受影响文档、决策与交接，列出未测项。

源码和轻量安装包可公开。按 [发行范围](CONTRIBUTING.md) 与 `bin/archive.py` 清单逐项核对。私有资料、个人版、临时截图和学习记录不进仓库。更新题型后运行 `npm run coverage` 同步[逐章核对表](planning/coverage.md)。
