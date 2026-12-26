# 项目结构

## 运行链路

浏览器加载 index.html 后，脚本按依赖顺序注册工具、引擎、实体、系统和场景。js/main.js 创建 GameEngine，并把页面按钮绑定到场景切换和 LevelManager 操作。

游戏循环由 GameEngine 驱动：

1. InputManager 读取键盘、触屏和鼠标状态
2. SceneManager 更新当前场景
3. LevelManager 在 game 场景中累计计时、处理移动、道具、巨石和敌人
4. TileArt 根据网格和实体绘制可视区域
5. main.js 同步生命、得分、钻石、钥匙、时间和提示

## 关卡模型

LevelManager 使用字符串网格描述关卡：

| 标记 | 含义 |
| --- | --- |
| # | 墙 |
| . | 泥土 |
| 空格 | 已挖开的通道 |
| P | 玩家起点 |
| D | 钻石 |
| R | 巨石 |
| S | 蛇 |
| H | 锤子 |
| K | 钥匙 |
| G | 闸门 |
| E | 出口 |

已有关卡下标必须保持稳定，因为浏览器存档使用关卡下标记录成绩和最近游玩关卡。新增关卡应追加到 _createSampleLevels() 末尾，并为完整路线添加集成测试。

## 视觉层

TileArt 是唯一的地图和实体绘制入口。它按世界选择色板，并负责墙、泥土、火炬、钻石、玩家、巨石、蛇、道具、闸门和出口的像素绘制。首页背景是独立的原创插画，不依赖原版游戏素材。

## 存档和隐私

成绩、最佳时间、最近关卡和难度设置只保存在玩家浏览器的 localStorage。仓库不接收玩家存档，也不需要 API 密钥。

## 验证和发布

本地验证：

    npm test -- --runInBand
    docker compose config --quiet
    docker compose up -d --build

GitHub Actions 会在 main 分支推送和 Pull Request 中运行测试。main 分支测试通过后，Pages 任务将 index.html、css、js 和 assets 发布到在线试玩地址。
