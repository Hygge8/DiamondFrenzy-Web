# 钻石狂潮：原生小游戏与抖音小站

原项目：DiamondFrenzy-Web。所有版本遵循仓库的 LICENSE 和 DISCLAIMER。非商业学习原型，非官方 Gameloft 产品，不使用原作素材；不要为本候选版本启用付费、广告、现金奖励或商业推广。

## 目录区别

- `index.html`、`js/`、`css/`：现有网页版本。保持不变。
- `douyin/`：原生抖音小游戏 Canvas 入口 `game.js`，配置 `project.config.json`。原有六关与原生控制、设置、设备本地存档等。使用原生开发工具导入，0.1.2 仅为此前上传的测试版本，不代表应用已通过审核和公开发布。
- `doubridge/`：抖音小站 H5 Canvas 入口 `index.html`，使用官方 SDK 的生命周期、Ready、安全区和 Feed／详情页两个独立场景。与原生版独立，禁止把一方 ZIP 用于另一方。六关地图、核心网格规则、像素画代码来自本项目已测试的原生移植分支，转用点按方向控制与本地预制 MP3 音效；本候选版同一实例内保留进度，未实现原生侧边栏活动及跨次持久化。
- `tests/doubridge/logic-routes.mjs`：对小站候选版本的纯逻辑六关通关回归测试。
- 原始封面素材来自本仓库，投稿封面草案见 [diamond-doubridge-cover.jpg](diamond-doubridge-cover.jpg)。

## 小站候选版本

CLI 1.3.1 / SDK 3.0.0 正式版。原网页首次检查发现运行时音频生成和缺少 Feed Ready 两项错误；候选版已改用预制音频、官方 Ready 和双场景，对应问题已修复。

```bash
node tests/doubridge/logic-routes.mjs
douyin-interact-bridge-cli check doubridge --json
douyin-interact-bridge-cli pack doubridge --json
```

2026-12-30 的核验：原版六条完整解谜路径纯逻辑回归全部通过；官方静态校验 0 错误，5 条宿主对象跨函数传递兼容性提示；Node VM 模拟宿主启动通过，未驱动真实触控。候选包 256149 字节，SHA256 `8c2f0dd08e475286e93bfbc99ee033aede3c31f6901da7392922697581eb4890`（本次打包证据；以后构建可能变化）。

**验收阻塞**：当前执行电脑中的官方 Chrome 无头自检未能启动（`Target.createTarget: EOF`）。小站候选包尚未完成双 DPR 真实触控、Feed/详情往返、独立详情冷启动、真机验收及投稿。原版移动端基准画面尚待同环境核验。不能将静态检查或逻辑回归称为已通过真机测试、已上传或已发布。换至正常浏览器环境后，通过官方 CLI 自检，解决所有未覆盖项，再上传及由作者确认发布。无需在仓库中保存任何账号令牌、设备标识或个人资料。
