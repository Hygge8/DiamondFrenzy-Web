# 抖音原生小游戏移植（测试版 0.1.2）

保留 `main` 网页产品。独立目录 `douyin/` 是抖音小游戏项目（不是 H5 WebView）；原版声明与授权范围保留，本版仅供非商业测试，不含内购、广告、账号登录、联网、第三方素材或真实货币奖励。

## 导入与运行
1. 在 [抖音开放平台](https://developer.open-douyin.com/) 登录开发者账号，创建普通小游戏或使用已取得的测试号。
2. 下载 [抖音开发者工具](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/dev-tools/developer-instrument-update-and-download)（官方当前 Windows/Mac 安装包）。导入现有项目；类型为「小游戏」，项目目录选择本仓库的 `douyin/`，AppID 选择你自己的小游戏/测试号。工程内故意不填假 AppID。测试号支持开发预览与调试，不支持正式上传；绑定预览手机账号前请确认是本人希望使用的抖音账号。
3. 编译，检查启动、六关选择、方向键短按/长按/取消、变更难度、挥锤、暂停/后台、存档、音效，并用侧边栏场景 021036 核验复访纪念章（非现金，仅本地保存）。未上线游戏的实际侧边栏往返需按平台侧边栏指南申请测试白名单，模拟 021036 场景不等于实测通过。真机扫码验证 Android 和 iOS，留意各宿主安全区、触摸坐标、离屏 Canvas、音频兼容性。
4. 测试无误且持有真实主体资质与 AppID 后，在开发者工具上传版本 0.1.2（若已有版本，遵循后台版本号要求），在后台版本管理核验测试版本，完成资质与备案、平台自审、审核，再由开发者发布。没有真实 AppID、资质、官方测试或审核通过记录时不能声称已上线。

## 官方 CLI 兼容性

正式上传编译器不支持本项目原有的部分 ES2020 语法。0.1.2 仅对抖音移植目录做语法降级，逻辑与原版保持一致；全文件通过 ES2019 语法检查及原生模拟测试。生成器会调用 `tools/lower-douyin-syntax.py`。官方 CLI 可预览及上传测试版本，需使用已获权限的开发者账号独立登录。真实 AppID 仅在本地配置，不提交账号或令牌。手机首次扫码测试若提示无权限，在控制台「开发设置 → 测试管理 → 调试设备」添加本人手机。

## 验收
```sh
npm ci --ignore-scripts
npm test -- --runInBand
node tests/douyin/native-smoke.cjs
DF_COMPACT=1 node tests/douyin/native-smoke.cjs
```
移植版使用原仓库六关、角色、规则、原创像素绘画和原合成碰撞音效参数。重新生成核心：`python3 tools/build-douyin-core.py`。原网页测试与原生模拟测试均独立运行。Node 模拟不替代真机；0.1.2 已经通过官方小游戏 CLI 2.1.2 编译并上传测试版本，真实宿主试玩和发布审核仍未验证。

## 资质与发布材料
- 已创建应用名称：钻石狂潮遗迹探险（最终名称及真实软著登记、备案仍需对应核实）。
- 简介草稿：在六个格子迷宫中挖土、推石、收集钻石，避开落石和巡逻的蛇，找到出口。
- 详细介绍草稿：这是一款像素风格的格子冒险解谜游戏。玩家扮演遗迹探险者，依次探索遗迹通道、地牢、冰洞和熔岩矿井。点击屏幕方向键可逐格移动，长按可连续移动；走进泥土地格即可挖开泥土，部分巨石可以横向推动。探险者需要避开落石与巡逻的蛇，收齐当前关卡的钻石后才能进入出口。拾取锤子后可敲开前方的泥土或巨石，后两关还需用钥匙开启闸门。游戏提供六个关卡和三档难度，可暂停、重开或选择关卡，通关记录保存在当前设备。
- 类型：休闲解谜/冒险（具体分类由后台可选项确认）。
- 本地存储仅记录难度、音效、最后关卡、成绩、复访纪念章；不收集用户信息、不联网，不提供现金奖品。
- 游戏资质、软著、授权、作品备案、ICP核准及防沉迷适用情况须由主体按官方要求如实提交，不填造手续。
- 现有 [免责声明](../DISCLAIMER.md) 非商业用途，本版不接广告、内购；如计划商业运营，应先核实著作权、作品名称、原创美术及授权范围，并按现行平台准入要求办理，不直接使用参考作品的素材。

官方文档：
- [开发指南](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/dev-guide/bytedance-mini-game)
- [必接能力](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/essential-skills)
- [侧边栏复访](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/Introduction-for-tech)
- [资质规范](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/credential-norms-for-mini-game)
- [备案申报](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/game-filing-application-works)
- [版本提审](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/examineguide)
