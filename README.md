# 一钩见底 · Deepwater Hook

一款竖屏像素风海底寻宝小游戏。渔夫从船上放钩，你在海里左右拖动钩子，可以就近捞起沙丁鱼，也可以绕开鱼群去更深处找珍珠和沉船金匣。碰到第一个目标便自动收线，每次出海都能换一个落点。

## 本地试玩

1. 在 Cocos Dashboard 的「项目 → 导入」中选择本仓库根目录，使用 **Cocos Creator 3.8.8** 打开。
2. 在资源管理器中双击 `assets/scenes/Harbor.scene`，点击顶部 ▶ 预览。可以在预览工具栏选择竖屏设备。
3. 点「放钩」，然后按住海面以下区域左右拖动。桌面预览也支持空格放钩、左右方向键操控。勾到的东西送回船上后会结算，再点「放钩」开始下一轮。
4. 点「图鉴」查看已捕获的生物、宝物和数量。翻图鉴时暂停下潜，点「返回」继续。金币、最深收获和图鉴保存在当前设备。

## 工程入口

| 文件 | 内容 |
| --- | --- |
| `assets/scenes/Harbor.scene` | 首场景，含 Canvas、相机和 Harbor 组件 |
| `assets/scripts/Harbor.ts` | 触摸与键盘操作、图鉴界面、本地存档 |
| `assets/scripts/Dive.ts` | 放钩、下潜、碰撞、回收、深度计价和八个图鉴条目 |
| `assets/scripts/PixelSea.ts` | 海岸、渔船、鱼群和宝物的像素绘制 |

水层按深度和本轮种子生成，只计算可见范围。当前原型每 4 个世界像素计 1 米；收获价值等于条目基础价格加上捕获深度（整米）的两倍。

中层的银背鲭鱼（45–105 米）、蓝鳍鲣鱼（60–120 米）和金梭鱼（75–135 米）游速更快，接近它们时需要提前横移。

## 小游戏发布

在 Creator 打开「项目 → 构建发布」，选择「微信小游戏」或「抖音小游戏」，选中 Harbor 作为参与构建的首场景，选择竖屏并填入相应平台的小游戏 AppID。构建后，用对应的开发者工具导入生成的目录（默认在 `build/` 下），预览并真机调试。首次发布需在各平台创建小游戏。

[微信小游戏构建说明](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html) · [抖音小游戏构建说明](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-bytedance-mini-game.html)

道具与激励视频留到下一阶段。先确定断线条件、复活后恢复的深度和道具效果，再接入微信、抖音的激励视频广告位，完整观看后发放对应奖励。

## 推送到 GitHub 组织

在 GitHub 新建仓库，将 **Owner** 选为组织，仓库名可用 `deepwater-hook`，可见性按团队需要选择。新仓库保持为空，跳过 README、.gitignore 和 License。在本地项目目录运行以下命令，把 `YOUR-ORG` 换成组织的 GitHub 登录名。已有空仓库时，直接使用其地址。

```sh
git remote add origin https://github.com/YOUR-ORG/deepwater-hook.git
git push -u origin main
```

组织成员需要仓库写权限；使用 HTTPS 时按 Git 的提示完成 GitHub 身份验证。之后用 `git push` 即可同步提交。
