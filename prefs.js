import Gio from 'gi://Gio';
import GioUnix from "gi://GioUnix";
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import GLib from 'gi://GLib';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';
import {tiles} from './tiles.js';

export default class Preferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage({title: '快捷设置'});
        window.add(page);
        window.set_default_size(680, 740);
        const group = new Adw.PreferencesGroup({title: '快捷按钮',
            description: '“自动”跟随系统。隐藏只移除按钮，点击右侧的「设置」可打开对应的系统设置页，不会切换功能。设备不可用时，固定的按钮可打开系统设置。'});
        page.add(group);
        const list = new Gtk.ListBox({selection_mode: Gtk.SelectionMode.NONE, css_classes: ["boxed-list"]});
        group.add(list);
        const rows = {};
        const nonce = GLib.uuid_string_random();
        const request = nonce + '/ping/' + Gio.DBus.session.get_unique_name();
        let updating = false;
        let session;
        const read = () => settings.get_value('rules').deepUnpack();
        for (const [id, [, title, icon, panel]] of Object.entries(tiles)) {
            const row = new Adw.ActionRow({title, use_markup: false});
            row.add_prefix(new Gtk.Image({icon_name: icon}));
            const mode = Gtk.DropDown.new_from_strings(['自动', '一直隐藏', '一直显示']);
            mode.valign = Gtk.Align.CENTER;
            mode.tooltip_text = title + ' · 显示方式';
            const action = new Gtk.Button({valign: Gtk.Align.CENTER, sensitive: false,
                tooltip_text: '打开系统设置 · ' + title, width_request: 84});
            row.add_suffix(mode);
            row.add_suffix(action);
            list.append(row);
            rows[id] = {row, mode, action};
            mode.connect('notify::selected', () => {
                if (!updating)
                    settings.set_value('rules', new GLib.Variant('a{si}',
                        {...read(), [id]: mode.selected}));
            });
            action.connect('clicked', () => {
                if (!session || !action.sensitive) return;
                try {
                    const app = GioUnix.DesktopAppInfo.new(`gnome-${panel}-panel.desktop`);
                    const context = window.get_display().get_app_launch_context();
                    app.launch([], context);
                } catch (error) {
                    console.error(error);
                    window.add_toast(new Adw.Toast({title: "无法打开系统设置"}));
                }
            });
        }
        const entries = Object.values(rows);
        const ranks = new Map(entries.map(({row}, index) => [row, index]));
        list.set_sort_func((a, b) => ranks.get(a) - ranks.get(b));
        const refresh = () => {
            updating = true;
            const rules = read();
            const [token, data, reply] = JSON.parse(settings.get_string('state'));
            session = reply === nonce ? token : null;
            for (const [id, entry] of Object.entries(rows)) {
                const {row, mode, action} = entry;
                mode.selected = rules[id] ?? 0;
                const [available, checked, subtitle] = data?.[id] ?? [];
                action.sensitive = Boolean(session && available);
                action.label = action.sensitive ? '设置' : '不可用';
                row.subtitle = !session ? '等待扩展启用' : !available ?
                    (id === 'wired' ? '未连接' : '当前不可用') :
                    subtitle || (checked ? '已开启' : '已关闭');
            }
            let changed = false;
            entries.forEach(({row, mode, action}, index) => {
                const priority = !action.sensitive ? 2 : mode.selected === 0 ? 1 : 0;
                const rank = priority * entries.length + index;
                if (rank !== ranks.get(row)) {
                    ranks.set(row, rank);
                    changed = true;
                }
            });
            if (changed) list.invalidate_sort();
            updating = false;
        };
        const ids = ['rules', 'state'].map(key => settings.connect('changed::' + key, refresh));
        window.connect('close-request', () => {
            ids.forEach(id => settings.disconnect(id));
            if (settings.get_string('request') === request)
                settings.reset('request');
            return false;
        });
        refresh();
        settings.set_string('request', request);
    }
}
