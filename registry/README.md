# SullyOS 注册表移植包

面向 [SullyOS 公开基线](https://github.com/qegj567-cloud/SullyOS/tree/79c3e22bb9d01a653dbf457b5ac6cc5d7a322e1b)，和 Desktop Web 分享包采用同一版本。安装后，桌面和 Dock 从 App 注册表取数据，外壳按运行时绑定加载组件，持久化沿用公开版的 IndexedDB 和备份格式。

## 包内容

- App 清单、加载入口、校验和选择器，覆盖基线的 38 个 App ID。各 App 的组件由目标工程提供。
- 公开桌面的日程、音乐、相框、日历、纪念日和四宫格小组件元数据与选择器。
- 按领域组织的持久化声明，覆盖 v71 中央数据库的 67 个表，以及全量备份里的公共配置、单例和自定义序列化字段。
- 领域 repository、v71 建表和历史升级、备份字段与数据路由。原有 DB 调用入口继续可用。
- integration.patch 把桌面、外壳、数据库和设置里的备份入口接到上述模块。原备份模式、恢复次序、媒体处理和独立数据源的序列化由对应的公开版实现处理。

## 本地接入

在单独的基线检出目录测试。先检查补丁，再把 src/ 中的文件按相对路径复制到目标工程根目录。

### PowerShell

    $mod = '分享包的绝对路径'
    git apply --check "$mod/integration.patch"
    Copy-Item -Path "$mod/src/*" -Destination . -Recurse -Force
    git apply "$mod/integration.patch"

### Bash

    mod='/absolute/path/to/registry'
    git apply --check "$mod/integration.patch"
    cp -R "$mod/src/." .
    git apply "$mod/integration.patch"

不同版本的模块路径、模式或 schema 可能变化。已有 Desktop Web 或其他二改的工程要先审阅同路径源码和补丁冲突。升级入口沿用数据库版本 71，已有 v71 库可直接打开。导入测试请使用单独的浏览器资料目录或测试库。

## 验证

安装基线锁文件中的依赖后，在目标工程根目录运行。

    pnpm vitest run utils/registryPort.test.ts utils/backupRoundtrip.test.ts utils/db.charGroups.test.ts utils/db.storyTheater.test.ts utils/backupCcParts.test.ts utils/preloadableLazy.test.ts --maxWorkers=1

测试覆盖 App 和 Dock 选择器、建表、旧库升级，以及已有备份的导出、导入和恢复。

## 上游对比和一键验包

从分享包目录运行。公开上游仓库需要有 README 所指的基线提交，依赖可以由另一个已安装依赖的工程提供。

    node tools.mjs diff "公开上游的本地 Git 仓库" --ref HEAD
    node tools.mjs verify "公开上游的本地 Git 仓库"

`diff` 默认对比上游本地 HEAD。它列出 AppID、中央数据库的建表和索引声明，以及 FullBackupData 字段的增删和改动。静态解析不了的建表或建索引调用会带文件和行号输出。独立数据库、表内记录和自定义恢复逻辑可以继续查源码。

`verify` 默认用分享包的公开基线，在临时目录检查并应用补丁，再用单 worker 跑上面这组测试。测试通过后会清理临时目录，失败时会打印保留下来的目录。两个命令都可以用 `--deps "已安装依赖的工程目录"` 指定依赖来源。一键验包需要 Git、tar 和已安装的 Vitest，验证指定版本时使用对应锁文件的依赖。

## 扫描漏登记

复制 src/ 并应用补丁后，在目标工程根目录运行。

    node scripts/audit-persistence-registration.mjs --root . --json persistence-audit.json

报告列出脚本能定位的未登记存储地址和行号。动态键、独立库或经包装的调用可能需要人工确认。脚本发现未登记或无法确认的项目时会返回非零状态，可先看报告中的 `unregisteredAddresses`。

## 许可证

采用 PolyForm Noncommercial License 1.0.0。分发时附上 [LICENSE](./LICENSE) 和其中的全部 Required Notice。
