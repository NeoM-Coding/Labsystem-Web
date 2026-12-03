# 提交前测试

在仓库根目录执行一次：

```zsh
git config --local core.hooksPath .githooks
```

每次提交都会通过交互式 Zsh 运行 `pnpm test`（Vitest 全量运行），测试成功才允许提交。测试失败、命令缺失或进程中断都会阻止提交。

Hook 测试当前工作区；提交前请确认暂存内容与测试内容一致。新克隆仓库需要重新执行安装命令。Git 本地 hook 可以被绕过；如需团队强制约束，应同时配置 CI 测试与分支保护。
