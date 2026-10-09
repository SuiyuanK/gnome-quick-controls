# GNOME Hide Airplane Mode

隐藏 GNOME 右上角快速设置菜单中的“飞行模式”按钮，让双列按钮布局更对称、整齐。实际飞行模式仍可通过扩展的齿轮设置窗口控制。

**本项目完全由 OpenAI Codex（AI 编程助手）完成，包括扩展代码、设置窗口、验证与项目文档。用户提出需求、提供布局截图并决定发布；没有人工编写代码。**

## 为什么做这个扩展

在用户的菜单布局中，飞行模式按钮会让双列按钮数量不均衡。隐藏后，Wi-Fi / 蓝牙、电源模式 / 夜灯、暗色样式 / 请勿打扰可以成对排列。目标是菜单栏布局对称，而非禁用系统飞行模式。

最终布局取决于设备和其他扩展；本扩展仅移除飞行模式按钮，不重新排序其他按钮。

## 功能

- 隐藏快速设置中的飞行模式按钮，保留 Wi-Fi、蓝牙等原有功能。
- 在扩展设置窗口读取并控制系统实际飞行模式。
- 同步系统状态；硬件飞行模式开关开启时，显示说明并禁用软件开关。
- 停用扩展后恢复菜单按钮。

## 兼容与依赖

目前仅声明支持 **GNOME Shell 51**，已在 GNOME Shell 51.0 上验证。
使用系统提供的 GJS、GTK 4、libadwaita 和 GNOME Settings Daemon 的 `org.gnome.SettingsDaemon.Rfkill` 会话 D-Bus 接口；无需 Python/Node 运行环境，也不需要额外联网服务。
设置界面目前为简体中文。

## 安装

从 [Releases](https://github.com/SuiyuanK/gnome-hide-airplane-mode/releases) 下载 `hide-airplane-mode@vv.local.shell-extension.zip`，然后执行：

```sh
gnome-extensions install --force ./hide-airplane-mode@vv.local.shell-extension.zip
```

安装后注销并重新登录，然后在“扩展”应用中启用 **Hide Airplane Mode**，或执行：

```sh
gnome-extensions enable hide-airplane-mode@vv.local
```

已有同 UUID 扩展时，`--force` 会覆盖它，请先保存个人修改。更新后也应注销并重新登录。

## 使用

点击“扩展”应用中本扩展右侧的齿轮，即可打开实际飞行模式开关。也可以执行：

```sh
gnome-extensions prefs hide-airplane-mode@vv.local
```

开启实际飞行模式会关闭 Wi-Fi、蓝牙等无线连接。扩展列表中的启停开关只控制是否隐藏菜单按钮，**不控制实际飞行模式**。

恢复菜单按钮：

```sh
gnome-extensions disable hide-airplane-mode@vv.local
```

## 实现与验证

`extension.js` 从快速设置布局中移除 GNOME 自带的飞行模式按钮，并在停用时插回原位置。`prefs.js` 使用异步 D-Bus 调用读写实际飞行模式，并监听属性变化。

代码使用 GNOME Shell 的内部快速设置接口；未来 GNOME 大版本可能需要适配。
已验证 JavaScript 语法、扩展加载、隐藏效果及设置窗口读取真实系统状态。验证时保持实际飞行模式关闭；未通过切换真实无线连接测试写入操作。

## AI authorship / English summary

This project was implemented entirely by OpenAI Codex, including extension code, preferences UI, validation, and documentation. The user supplied the requirements and screenshot, and requested publication. No code was manually authored by the user.

The goal is a more symmetric two-column GNOME Quick Settings layout by hiding the Airplane Mode tile. System Airplane Mode remains controllable through the extension preferences. Only GNOME Shell 51 is currently supported, and the preferences UI is in Simplified Chinese.

## 许可证

MIT。见 [LICENSE](LICENSE)。
