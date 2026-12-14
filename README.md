# GNOME Quick Controls

做这个扩展的理由很简单，**我想让 GNOME 快捷设置里的按钮像下图一样，左右对称。**

<img src="docs/symmetry.png" width="480" alt="目标布局，第一行是有线和 Wi-Fi，第二行是蓝牙和电源模式，第三行是夜灯和暗色样式，第四行是请勿打扰和飞行模式">

拔掉网线，左上角的「有线」就会消失。后面的按钮依次往前挪，最后一行只剩一个。把「有线」设为「一直显示」，拔线后它就会留在原位，显示灰色的「未连接」。再次插上网线，原生按钮就会回来。

**本项目全部由 OpenAI Codex 完成，包括扩展代码、偏好设置界面、测试、文档和发布。用户提出需求、提供上面的目标布局截图并决定发布，没有手写代码。**

## 怎样保持对称

默认只固定「有线」，其余按钮跟随系统。在扩展偏好设置里，每个按钮都能单独选择显示方式。

| 显示方式 | 效果 |
| --- | --- |
| 自动 | 由 GNOME 根据设备和系统状态决定是否显示 |
| 一直隐藏 | 从面板移除按钮，保留实际功能 |
| 一直显示 | 原生按钮不可用时，在原位显示灰色按钮，点击可打开相关系统设置 |

支持图中的八个按钮，以及移动网络、蓝牙网络、VPN、键盘背光和自动旋转。要复现图中的布局，可以把图中八项设为「一直显示」，其余五项设为「一直隐藏」。扩展保留系统顺序，不管理第三方按钮。具体布局取决于 GNOME 创建了哪些按钮。

点击偏好设置右侧的「设置」会打开对应的 GNOME 系统设置页，不会直接切换功能。当前不可用的项目显示「不可用」。

列表会随显示方式和设备状态自动排序。「一直显示」和「一直隐藏」排在前面，「自动」居中，不可用的项目始终排在最后。同组顺序保持不变，快捷面板上的按钮不会跟着重排。

## 安装与升级

适用于 **GNOME Shell 51**，设置界面为简体中文。使用系统提供的 GJS、GTK 4 和 libadwaita。

从旧版本升级时，先备份对扩展源码的个人修改，再在下方安装命令的 `install` 后加上 `--force`，覆盖旧版文件。v2.1.0 及后续版本的「设置」会打开系统设置页，v2.0.0 的操作按钮会直接切换功能。

从 [Releases](https://github.com/SuiyuanK/gnome-quick-controls/releases) 下载新版安装包。如果用过旧版 Hide Airplane Mode，先执行 `gnome-extensions disable hide-airplane-mode@vv.local`，避免两个扩展同时管理飞行模式按钮。新版使用独立 UUID，旧版可以保留。

```sh
gnome-extensions install ./quick-controls@vv.local.shell-extension.zip
```

注销并重新登录后执行以下命令，或在「扩展」应用中启用 Quick Controls 并打开齿轮设置。

```sh
gnome-extensions enable quick-controls@vv.local
gnome-extensions prefs quick-controls@vv.local
```

想恢复系统布局，运行 `gnome-extensions disable quick-controls@vv.local`。旧版源码和安装包保留在 [v1.0.0](https://github.com/SuiyuanK/gnome-quick-controls/releases/tag/v1.0.0)。

## 按需加载

仅在「一直显示」的原生按钮消失时创建备用按钮，原生按钮恢复后随即释放。偏好设置关闭时停止同步按钮状态。全部设为「自动」时，不再监听单个按钮的属性变化。

## 验证范围

在 GNOME Shell 51.2 环境中检查了 JavaScript 语法、GSettings 模式和 GTK 偏好窗口加载，并模拟测试了 13 项按钮的隐藏、固定、设置页入口、动态排序和恢复。尚未在重新登录后的 Shell 中实测网线插拔或无线开关。上图是用户提供的布局参考。扩展使用 GNOME Shell 内部接口，跨版本可能需要适配。

## English

Keep GNOME Quick Settings symmetrical, even when Ethernet is unplugged. Each of 13 built-in tiles can follow GNOME, stay hidden, or stay visible. The Settings button opens the corresponding GNOME Settings panel. Preferences list pinned and hidden tiles first, automatic tiles next, and unavailable tiles last.

Implemented entirely by OpenAI Codex, including code, preferences, testing, documentation and release preparation. The user supplied the requirements and reference screenshot.

[MIT License](LICENSE)
