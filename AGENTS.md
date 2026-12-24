# PoopSky 开发指南

PoopSky 2026 是 Minecraft 1.21.1 的 NeoForge 整合包（NeoForge 21.1.268，约 190 个模组）。整合包自己的玩法内容写在 KubeJS 脚本、资源和数据包里，任务用 FTB Quests，枪械用 TaCZ。没有编译步骤，改完进游戏重载验证。具体版本以 `mods/` 里实际的 jar 和本机的 `minecraftinstance.json` 为准。

## 项目入口

| 位置 | 用途 |
|---|---|
| `kubejs/startup_scripts/main.js` | 注册整合包自定义物品与方块（`kubejs:` 命名空间） |
| `kubejs/server_scripts/` | 配方、标签、事件。`recipe.js` 原版与模组配方改写，`create_machine.js` Create 构件线与机械配方，`poopsky.js` / `blockgen.js` 自定义配方类型，`tacz.js` 枪械配方与数据，`tags.js` 标签，`teleport.js` 维度传送 |
| `kubejs/client_scripts/main.js` | 客户端脚本，目前只有示例输出 |
| `kubejs/assets/kubejs/` | 贴图、模型、blockstates、`lang/zh_cn.json` |
| `kubejs/data/` | KubeJS 自带的数据包资源；目前只有 `gateways/gateways/basic/zombie.json`（传送门定义） |
| `kubejs/config/` | KubeJS 与 ProbeJS 配置 |
| `datapacks/poopsky-datapack/` | 全局数据包：`minecraft:sky_lands` 维度、维度类型、噪声设置与密度函数 |
| `config/ftbquests/quests/` | FTB 任务：`data.snbt`、`chapter_groups.snbt`、`chapters/*.snbt`、`reward_tables/*.snbt`、`lang/*.snbt` |
| `tacz/` | 只保留官方默认枪包 `tacz_default_gun/`（TaCZ 导出的默认包，本机文件不入库）及其导出状态 `.export-state.json`（不入库）；自建枪包与 `tacz_backup/` 已清理 |
| `shaderpacks/`、`resourcepacks/` | 第三方光影与资源包。`shaderpacks/` 是本机文件，不入库；`resourcepacks/` 的两个包受跟踪 |
| `config/`、`defaultconfigs/`、`configureddefaults/` | 各模组配置；`defaultconfigs/` 为空。`configureddefaults/` 是 ConfiguredDefaults 的默认模板目录，受跟踪：游戏启动时只把本机缺失的文件复制过去，不会覆盖已有文件 |
| `mods/` | 全部模组 jar，随仓库跟踪 |
| `.probe/`、`.vscode/`、`.github/agents/` | 本机工具产物（ProbeJS 类型声明、代码片段、Copilot 子代理），已被 `.gitignore` 忽略 |

关键模组版本：KubeJS `2101.7.2-build.381`、Create `6.0.10`、kubejs-create `2101.3.1-build.18`、kubejs-mekanism `2101.1.7-build.18`、TaCZ `1.2.0-hotfix2`、taczjs `1.5.0`、FTB Quests `2101.1.42`、EMI `1.1.24`、JEI `19.76.1.484`、ProbeJS `8.0.3`、AbyssLib `2.0.0`、poopsky `2.3.1`。参考 API 时按这些版本查。

## 注册与资源

- 新增物品在 `startup_scripts/main.js` 用 `StartupEvents.registry("item", (event) => { event.create("id"); })`；新增方块用 `StartupEvents.registry('block', ...)`，沿用现有链式写法。
- 注册 ID 用 `snake_case`。不加命名空间即落在 `kubejs:`，脚本和资源里引用写 `kubejs:<id>`。
- 方块沿用现有模式：`.displayName('英文名')`、`.soundType('stone')`、`.notSolid()`、`.hardness(0)`，打 `kubejs:create_machines` 与 `create:wrench_pickup` 标签，`.item(itm => itm.maxStackSize(99))`。
- 新物品要有 `kubejs/assets/kubejs/textures/item/<id>.png`；新方块要有 `assets/kubejs/blockstates/`、`models/block/` 和 `textures/block/` 下的资源。贴图目录里的 `example_block.png`、`rubber.png`、`cured_rubber.png`、`zinc_hand.png` 是未被任何脚本引用的残留，不要当成现成可用的注册。
- 中文名写在 `kubejs/assets/kubejs/lang/zh_cn.json`：物品 `item.kubejs.<id>`，方块 `block.kubejs.<id>`。代码里的 `displayName` 是英文。新增注册项时同步补翻译；目前 `transistor`、`capacitor`、`plastic`、`printed_circuit_board` 等还没有条目。沿用该文件现有排版，不要重排既有键。
- 目前只有安山、密封、压力、算力四种构件有完整装配线；`gravitation_mechanism` 和它的半成品只注册了物品和翻译，脚本里还没有配方。

## 配方与脚本

- 服务端脚本统一是 `ServerEvents.recipes((event) => { ... })`。原版配方用 `event.shaped` / `shapeless` / `smelting` / `stonecutting`，删除用 `event.remove({ id })` 或 `event.remove({ output })`。
- 覆盖既有模组配方时先 `event.remove`，再以原 id 写回（如 `industrialforegoing:iron_gear`、`hostilenetworks:framework`、`tacz:gun/deagle`）。整合包新增的配方 id 用 `kubejs:` 或 `poopsky:` 前缀，例如 `kubejs:sequenced_assembly_andesite_mechanism`、`poopsky:pink_slime_mixing`。
- Create 配方走 `event.recipes.create.*`，只在 `create_machine.js` 里用：`sequenced_assembly`（过渡物品是 `kubejs:incomplete_*_mechanism`，`loops(1)`）、`mixing().heated()`、`compacting`、`pressing`、`milling`、`mechanical_crafting`。
- 模组机器与自定义配方用 `event.custom({ type: ... })`：`poopsky:anal_pressing`、`poopsky:sieve`（`poopsky.js`），`cobblegengalore:blockgen`（`blockgen.js`），`industrialforegoing:fluid_extractor`、`gateways:gate_recipe`、`tacz:gun_smith_table_crafting`（`recipe.js` / `tacz.js`）。物品 id 和标签（`#c:plastics`、`#poopsky:poops`、`#minecraft:logs` 等）必须先在游戏里存在。
- `create_machine.js` 里的 `stonecutting(target, 构件)` 映射表是切石机配方：把机器或零件加进对应数组即可新增。`tags.js` 用 `ServerEvents.tags("item", ...)` 移除 `industrialforegoing:plastic` 并把 `kubejs:plastic` 加入 `c:plastics`；两者要一起改，否则用 `#c:plastics` 的配方会失效或串物品。
- 新增脚本的局部变量用 `let`（`recipe.js`、`create_machine.js` 的写法）。`tacz.js` 里现有的 `const` 保持原样，不要为统一风格重写。
- 缩进和引号各文件不统一：`startup_scripts/main.js`、`recipe.js`、`tacz.js` 是 4 空格，`create_machine.js` 是 2 空格，`teleport.js` 是 Tab。沿用所在文件的风格，只改相关行，不重排、不格式化无关代码。
- 除整文件被注释掉的 `main.js` 外，注释只在 `tacz.js`、`teleport.js`、`recipe.js` 少量出现，用中文说明约束或备忘，不逐行复述代码。
- `kubejs/server_scripts/main.js` 整个文件是注释掉的出生平台实验（`buildBedrockPlatform`、`PlayerEvents.loggedIn`），当前不生效，也不是任何功能依赖的入口。

## 传送逻辑

- `teleport.js` 用 `PlayerEvents.tick` 监听玩家，每 20 tick 处理一次（`event.server.getTickCount() % 20 !== 0` 直接返回）。改阈值或维度时保留节流，不要在 tick 里加重量级操作。
- 现有规则：主世界 `y < -68` → 下界 `y=256`（缓慢下落 30s）；主世界 `y > 380` → `minecraft:sky_lands` `y=-64`（飘浮 30s）；`sky_lands` `y < -68` → 主世界 `y=320`；下界 `y > 320` → 主世界 `y=-64`。水平坐标不变，保留朝向。
- 维度 key 是 `minecraft:overworld`、`minecraft:the_nether`、`minecraft:sky_lands`，其中 `sky_lands` 由 `datapacks/poopsky-datapack` 定义，两者必须一致。

## TaCZ

- 配方改 `tacz.js` 的 `ServerEvents.recipes`：`event.remove({ id: "tacz:gun/aa12" })` 删除；`event.custom({ type: "tacz:gun_smith_table_crafting", materials: [...], result: {...} }).id("tacz:gun/deagle")` 覆盖。`materials[].item` 可写 `{ item: "物品 id" }` 或 `{ tag: "标签 id" }`；`result.type` 为 `gun` 或 `ammo`。
- 枪械和配件数据用同一文件里的 `TaCZServerEvents.gunDataLoad` / `attachmentDataLoad`：`JSON.parse(event.getStdJson())` 改字段后 `event.setJson(JSON.stringify(json))` 写回。事件 id 形如 `tacz:p90_data`、`tacz:deagle_golden_data`、`tacz:muzzle_brake_cthulhu_data`。配件数据加载优先级比启动端同名事件高。
- 当前 `tacz.js` 里是一组示例式改动（苹果换 deagle、P90 弹匣 123、黄金 deagle 伤害 999、克苏鲁制退器后坐力 ×10），动数值前先确认哪些是要保留的。
- 枪包只保留官方默认包，本体在 `tacz/tacz_default_gun`：`gunpack.meta.json` 的命名空间是 `tacz`，`data/tacz/` 是配方与数据，`assets/tacz/` 是资源，`compat_1_21_1/` 是 1.21.1 的覆盖层。它在磁盘上、游戏照常加载，但已被 `.gitignore` 忽略，改动只留在本机。自建枪包 `空中厕所特供.zip`（`poop_armorer`）已移除，`kubejs/server_scripts/tacz.js` 只改官方 `tacz:` 配方和数据，不依赖自建包。改包内数据前先看脚本里是否已经用 `TaCZServerEvents` 改过同一 id，避免两处冲突；要长期保留的枪包改动写进 `kubejs/server_scripts/tacz.js`。

## 任务与数据包

- FTB 任务文件在 `config/ftbquests/quests/`。章节、奖励表的文件名是 16 位十六进制 ID，不要手改名或靠猜名字找任务，按内容搜索。任务文本在 `lang/zh_cn.snbt` 与 `lang/en_us.snbt`，两种语言同步修改，键与顺序保持一致。
- `datapacks/poopsky-datapack`：`data/minecraft/dimension/sky_lands.json` 是约 4.5 MB 的生成 JSON，不要整文件读入、不要手改；要调地形改 `data/minecraft/worldgen/noise_settings/sky_lands.json`、`nether.json` 和 `worldgen/density_function/overworld/` 下的文件；维度 ID 与 `dimension_type` 在 `dimension_type/sky_lands.json`。`pack.mcmeta` 的格式范围是 `[1, 99]`。
- 任务 `.snbt` 和维度 JSON 都是数据文件，改完用 `/reload`（数据包）或在游戏里重开任务界面核对。

## 配置与仓库状态

- `config/` 下绝大多数是模组自动生成的 TOML/JSON，随仓库跟踪；运行游戏会改写、删除或新增其中的文件（`-1.toml.bak`、`*-1.toml` 等都是运行时产物）。`*.bak` 备份和 `config/yes_steve_model/cache/` 已忽略，不要手工入库。不要把工作区里已有的改动当成自己的改动，也不要格式化或批量重排配置。
- 有两类文件每次启动都会变，但变化没有配置意义：`config/iris.properties`、`config/packetfixer.properties` 只重写 Java properties 的 `#Thu ...` 自动时间戳注释；`minecraftinstance.json` 是 CurseForge 实例元数据（含本机绝对路径），启动更新 `lastPlayed`。它们已被 `.gitignore` 忽略，不再跟踪，不要重新 `git add`。Iris 与 Packet Fixer 的有效默认值放在受跟踪的 `configureddefaults/config/` 模板里，模板不写时间戳注释；改这两项配置时改模板，本机文件由 ConfiguredDefaults 在缺失时复制（已有文件不会被覆盖）。以后若发现别的文件每次启动只改时间戳或运行记录，同样按“本机文件忽略、需要的默认值进模板”处理，不要提交时间戳噪音。
- `config/thaumaturge/aspect_index.json` 是 Thaumaturge 扫描当前实例的物品与配方后生成的索引缓存，可重建；移除模组后里面会残留旧命名空间。它已被忽略并按本机缓存处理，不要手改或提交，删掉后下次启动会重新生成。
- 以下内容只存在于本机磁盘，被 `.gitignore` 忽略、不随仓库分发：本机运行期文件（`options.txt`、`emi.json`、`command_history.txt`、`hec_cape.json`、`imgui.ini`、`patchouli_data.json`、`kubejs/config/web_server.json`、上述两个 `.properties`、`minecraftinstance.json`、`config/thaumaturge/aspect_index.json`）和第三方大体积资源（`shaderpacks/`、`tacz/tacz_default_gun/`、`tacz/.export-state.json`）。换机器或重新 clone 后由游戏、CurseForge、光影包、枪包重新生成或由模板补齐。`data/` 规则只匹配根目录，`datapacks/poopsky-datapack/data/` 与 `kubejs/data/` 照常入库。
- `mods/`（含 `mods/.connector/`）受跟踪，`minecraftinstance.json` 不再跟踪。无关任务里不要增删、升级模组或改加载器版本。
- 禁止 `git checkout -- .`、`git reset --hard`、`git clean` 这类整体操作，只暂存和提交明确改过的路径。
- 当前 `mods/` 里没有 ProjectE，但 `recipe.js` 还留着 `projecte:transmutation_table` 的配方改写，`kubejs/config/probe-settings.json` 的 `fullScanMods` 还列着 `kubejsprojecte`。以实际加载的 jar 为准，这类残留引用不代表模组可用。

## API 与查证

- 不要凭记忆写 KubeJS API、物品 id 或标签。本机装了 ProbeJS，`.probe/` 是从运行中的实例导出的类型声明，不入库，也不要手改。
- 查类型先看 `.probe/@side-only/startup|server|client/` 下的 `index.d.ts`、`bindings/`、`events/`：各端可用的全局对象和事件都在那里。需要 Java 类时看 `.probe/@package/`，类名带 `$` 前缀，不暴露给全局的类用 `Java.loadClass("...")` 或 `require('@package/...')` 取。
- `.probe/@special/` 是巨大的字面量联合类型，不要整目录读或全量搜索。可用的注册表对象、物品与标签从 `.probe/registry_objects.json` 查，或直接查运行中实例。
- `.probe/` 的重新导出和实时查询需要游戏实例在运行；ProbeJS 的扫描范围在 `kubejs/config/probe-settings.json` 的 `fullScanMods`。KubeJS 的通用配置在 `kubejs/config/common.json`（`hide_server_script_errors` 为 false）。
- `.github/agents/kubejs-explore.agent.md`、`kubejs-survey.agent.md`、`kubejs-planner.agent.md` 是给 Copilot 的三个 KubeJS 子代理（只读探索、调研、规划），里面的 ProbeJS 用法和类型索引说明同样适用于手工排查。

## 验证

没有构建命令，改完在游戏里验证：

| 方式 | 用途 |
|---|---|
| `/reload`（或 `/kubejs reload server_scripts`） | 重载服务端脚本与数据包：配方、标签、`data/`、任务 |
| `/kubejs reload client_scripts`（或 F3+T） | 重载客户端脚本与 `assets/` 资源包 |
| 重启游戏 | `startup_scripts/` 的注册改动和 `mods/` 变更；启动脚本热重载不可靠 |
| `logs/kubejs/startup.log`、`server.log`、`client.log`、`logs/latest.log` | 查看脚本报错；服务端脚本错误同时显示在聊天栏 |
| EMI / JEI 配方界面与游戏内实测 | 确认配方确实被移除或替换，传送、任务、枪械数值实际生效 |

每次改动至少确认对应日志没有新的 KubeJS 报错，并清理本次创建的临时文件。
