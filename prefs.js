import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const BUS_NAME = 'org.gnome.SettingsDaemon.Rfkill';
const OBJECT_PATH = '/org/gnome/SettingsDaemon/Rfkill';

export default class AirplaneModePreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        window.set_default_size(520, 320);
        const page = new Adw.PreferencesPage({
            title: '飞行模式',
            icon_name: 'airplane-mode-symbolic',
        });
        const group = new Adw.PreferencesGroup({
            title: '无线连接',
            description: '在这里控制系统飞行模式。右上角菜单中的按钮仍保持隐藏。',
        });
        const row = new Adw.SwitchRow({
            title: '飞行模式',
            subtitle: '正在读取系统状态…',
            sensitive: false,
        });
        window.add(page);
        page.add(group);
        group.add(row);

        const cancellable = new Gio.Cancellable();
        let proxy = null;
        let propertySignal = 0;
        let syncing = false;
        let pending = false;
        const read = name => proxy?.get_cached_property(name)?.deep_unpack();
        const sync = () => {
            syncing = true;
            row.active = Boolean(read('AirplaneMode') || read('HardwareAirplaneMode'));
            syncing = false;
            const hardware = Boolean(read('HardwareAirplaneMode'));
            row.sensitive = !pending && read('HasAirplaneMode') === true && !hardware;
            row.subtitle = hardware
                ? '硬件开关已启用飞行模式，请先关闭硬件开关。'
                : read('HasAirplaneMode') !== true
                    ? '系统没有可控制的无线设备。'
                    : '开启后将关闭 Wi-Fi、蓝牙等无线连接。';
        };

        row.connect('notify::active', () => {
            if (syncing || !proxy || pending || cancellable.is_cancelled())
                return;
            pending = true;
            row.sensitive = false;
            proxy.call('org.freedesktop.DBus.Properties.Set',
                new GLib.Variant('(ssv)', [BUS_NAME, 'AirplaneMode',
                    new GLib.Variant('b', row.active)]),
                Gio.DBusCallFlags.NONE, 10000, cancellable, (source, result) => {
                    let error = null;
                    try {
                        source.call_finish(result);
                    } catch (e) {
                        error = e;
                    }
                    if (cancellable.is_cancelled())
                        return;
                    pending = false;
                    sync();
                    if (error) {
                        row.subtitle = `无法更改飞行模式：${error.message}`;
                        window.add_toast(new Adw.Toast({title: '飞行模式设置失败'}));
                    }
                });
        });

        Gio.DBusProxy.new_for_bus(Gio.BusType.SESSION, Gio.DBusProxyFlags.NONE,
            null, BUS_NAME, OBJECT_PATH, BUS_NAME, cancellable, (_source, result) => {
                try {
                    proxy = Gio.DBusProxy.new_for_bus_finish(result);
                } catch (e) {
                    if (!cancellable.is_cancelled())
                        row.subtitle = `无法读取飞行模式：${e.message}`;
                    return;
                }
                if (cancellable.is_cancelled())
                    return;
                propertySignal = proxy.connect('g-properties-changed', sync);
                sync();
            });

        window.connect('close-request', () => {
            cancellable.cancel();
            if (proxy && propertySignal) {
                proxy.disconnect(propertySignal);
                propertySignal = 0;
            }
            return false;
        });
    }
}
