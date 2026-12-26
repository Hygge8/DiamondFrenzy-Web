# Diamond Frenzy Web 协作说明

## 项目定位

这是一个使用 HTML5 Canvas、CSS 和原生 JavaScript 编写的复古网格冒险解谜网页游戏。项目参考公开玩法思路独立实现，不包含原版游戏的 JAR、源码、地图、图片、音频或角色素材。

## 目录约定

- index.html 负责页面结构、菜单、游戏画布、触屏控制和结算对话框
- css/ 负责首页、游戏界面和响应式布局
- js/main.js 负责页面事件、场景切换、进度存档和界面同步
- js/engine/ 负责游戏循环、输入、资源、音频和场景管理
- js/systems/LevelManager.js 负责网格地图、移动、钻石、巨石、敌人、钥匙、闸门和计时
- js/systems/TileArt.js 负责原创像素风地块和实体绘制
- js/entities/ 负责玩家、敌人、钻石和道具实体
- tests/ 负责 Jest 与 jsdom 测试
- .github/workflows/pages.yml 负责测试并发布 GitHub Pages

## 本地验证

修改 JavaScript 后至少运行：

    npm test -- --runInBand

修改浏览器入口后还应使用本地 HTTP 服务打开页面，验证主菜单、开始游戏、关卡选择、暂停、重开和移动端按钮。不要直接双击 index.html。

Docker 验证：

    docker compose config --quiet
    docker compose up -d --build
    docker compose ps

## 实现约定

- 保持场景、引擎、系统、实体之间的职责边界
- 新增关卡时保持已有关卡下标稳定，补充逐格通关测试
- 输入处理要同时覆盖键盘短按、长按、触屏和暂停状态
- 存档只保存于浏览器 localStorage，不在仓库中写入用户数据
- 新增绘制内容优先放入 TileArt.js，不把素材依赖写成远程运行时请求
- 游戏内提示和新增注释使用中文
- 不提交密钥、构建缓存、node_modules、测试截图临时文件或原版受版权保护的资源
- 修改部署文件后检查 GitHub Pages 工作流和 Docker 镜像都能构建

## 提交前清单

- 测试通过
- 浏览器控制台没有错误
- README、免责声明和变更日志与功能同步
- git diff --check 通过
- 需要时补充测试和截图
