# 开发说明

这份文档面向仓库维护者；用户文档见 [README.md](README.md)。

## 本地开发

用 `link:` 方式把当前目录挂进 DSH profile：

```sh
dsh plugin --profile desktop add ./dsh-nav-history
```

也可以手动编辑 `~/.dsh/profiles/desktop/package.json`：`dependencies` 增加 `"dsh-nav-history": "link:<你的本地插件目录>"`，`dsh.profile.bundles` 追加 `"dsh-nav-history"`，然后在该目录执行 `pnpm install` 并重启 DSH（Web 端刷新页面）。

```sh
npm run build   # 从 src/ 重新生成 client.js
npm test        # 校验 client.js 是最新的 + 运行历史 / 会话 / 插件装配 / 内缩 / 模型配置 / 构建各组测试
```

## 代码结构

```
src/
  constants.js  版本、键名、上下限
  locales.js    中英文案
  styles.js     底栏 / 配置卡 CSS
  utils.js      entryKey、位置读取、标题解析、偏好夹紧
  storage.js    localStorage 读写
  history.js    与 UI 无关的历史栈控制器（可单测）
  conversation.js  会话内「上一条 / 下一条用户消息」定位（激活原生 TurnNavigator 相邻 mark）
  shortcuts.js  通用快捷键组件：注册包装、鼠标侧键、本地键盘层与重复按键适配（DSH 注册表不接受 PageUp/PageDown 物理键，消息定位的 Ctrl+PgUp/PgDn 由这里提供）
  session-navigation.js  当前工作区内的上/下一个会话选择
  view.js       底栏、基础工具集与「导航历史」工具设置页的 React 组件工厂
  basic/        基础工具集：composer-focus（共享的输入框焦点服务）/ shortcuts（消息定位、工作区会话与聚焦命令）
  model-presets/    常用模型配置：constants / locales / styles / utils / engine（纯逻辑）/ storage / controller / shortcuts / view
  session-marks/    会话标记：constants / locales / styles / engine（纯逻辑）/ storage / controller / shortcuts / view
  toolset/      工具集：constants / locales / styles / storage / store（开关状态）/ routing（纯逻辑）/ settings（共用控件）/ context-keys（页面内固定按键与临时原生保护）/ shortcut-preferences（全局改键状态）/ shortcut-editor（共用录制界面）/ view（列表与工具页）
  apply.js      组装模块并注册进 DSH 上下文
scripts/build.mjs  零依赖打包：拼装为 window.__ModuleLoader__ 形式的 client.js
```

## 工具集约定

一个 bundle 只能有一张插件详情配置卡（配置槽按包名 keyed），所以卡内部做了列表 ⇄ 工具页两级。新增能力时，在自己的目录里导出三样东西——设置页组件（只画设置本身，不画标题）、`status()`（运行中 / 待配置 / 不可用）、以及摘要用的 `summaryVars()`——然后在 `src/apply.js` 的工具定义数组里登记一项：

```js
{
  id: 'my-tool',
  order: 30,
  Icon: createToolIcon(React, 'my-tool'),
  titleKey: 'tool.my.title',
  descKey: 'tool.my.desc',
  summaryKey: 'tool.my.summary',
  summaryVars: () => ({ count: 0 }),
  status: () => STATUS_RUNNING,
  subscribe: (listener) => myController.subscribe(listener),
  Settings: MySettings,
}
```

工具的开关状态由 `src/toolset/store.js` 统一存进 `dsh.nav-history.tools.v1`；界面侧的入口用 `createToolGate(React, Component, gate)` 包一层，快捷键等副作用用 `installGated(gate, install)` 安装/卸载。新工具的开关键默认是开启的（存储里没有该 id 即视为开启），所以升级不会把已有能力关掉。新文件记得加进 `scripts/build.mjs` 的模块清单。

## 上架元数据

放在 `locale/en.json` / `locale/zh.json` 的 `meta` 字段（`title`、`description`），不声明 `meta.detail`，让插件详情页直接展示带真实截图的 `README.md`；新增语言或截图资源时同步 `package.json` 的 `exports`、`files` 与 `screenshots.json`。`npm test` 里的 `package-manifest` 用例会校验这些文件、图标尺寸与 `engines.dsh` 声明。

`client.js` 是生成产物（不要手改）；DSH 客户端加载器只接受单个普通脚本，所以构建脚本把 `src/` 下的 ES 模块按依赖顺序内联进 loader factory，再交给 `createClientModule(React)`。

## 版本号

版本号固定为 `{A}.{B}.{C}` 三段，每一段都有固定含义，不是 semver：

| 段 | 含义 | 什么时候改 |
| --- | --- | --- |
| `A` | 大版本号 | 几乎整个插件重构时才 +1（例：工具集体系化改造、客户端加载方式重写） |
| `B` | **工具集数量** | 永远等于工具集卡片里登记的工具数；新增或移除工具时改成新的数量，同时把 `C` 归零 |
| `C` | 累加的小版本号 | 其余一切改动（新功能、修复、体验优化、文案、文档）都 +1 |

当前 bundle 登记 4 个工具（基础工具集 / 导航历史 / 常用模型配置 / 会话标记），所以现在这条线是 `1.4.x`：

- 只改功能、工具数仍是 4 → `1.4.1` → `1.4.2` → `1.4.3` …
- 新增第 5 个工具 → `1.5.0`（`B` 变成 5，`C` 归零）
- 移除一个工具 → `1.3.0`（`B` 是数量，所以数值**可能比上一版小**）
- 整体重构、工具数仍是 4 → `2.4.0`

发版前必须一起改：`package.json` 的 `version`、`src/constants.js` 的 `VERSION`、`tests/package-manifest.test.mjs` 的版本守卫、README「更新记录」的标题（`npm test` 会校验前两者一致，版本守卫会拦住忘记改的情况）。

> **历史例外：`1.5.0` 已发布并长期保留。** 那一版实际只有 4 个工具（误用了 minor 位），但版本已经公开且不可复用，因此把 `1.5.0` 当作当前 4 个工具的正式版本线：
> - 日常改动、修复 → `1.5.1`、`1.5.2` …（只有 `C` 位递增）
> - 新增第 5 个工具 → `1.6.0`（`B` 位取 6，避免与已发布的 `1.5.0` 撞号）
> - 任何情况下都保持版本号单调递增，并在「更新记录」里写清楚为什么跳位。

## 发布

发布走 GitHub Actions 的 **npm Trusted Publishing（OIDC）**，不需要 npm token：

1. 按上面的**版本号**规则改 `package.json` 与 `src/constants.js` 的版本号，同步版本守卫与 README「更新记录」；
2. `npm test` 通过后提交并推送 `main`；
3. 在 npm 包设置页 `<https://www.npmjs.com/package/dsh-nav-history/access>` 的 **Trusted Publisher** 中确认已配置 GitHub Actions：`AhaCrazy` / `dsh-nav-history` / `publish.yml`，并允许 **`npm publish`**；
4. 打并推送版本 tag（如 `v1.4.0`），`Publish` workflow 会运行测试并发布，生成 provenance；
5. 工作流最后会查询 registry 确认版本已公开。若提示 **Publish is staged**，说明 npm 把本次发布放进了 staged 区：维护者在 `npm login` 后执行 `npm stage approve dsh-nav-history@<版本>`（或在 npmjs.com 的包 staging 页面完成 2FA 批准），再重新运行 workflow；
6. 用 `npm view dsh-nav-history version` 验证。

Trusted Publisher 配置创建后必须在 2 天内完成首次发布；工作流文件是 `.github/workflows/publish.yml`。
