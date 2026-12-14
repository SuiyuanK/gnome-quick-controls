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
            description: '自动隐藏跟随系统。隐藏只移除按钮，右侧仍可切换功能。设备不可用时，固定的按钮可打开系统设置。'});
        page.add(group);
        const rows = {};
        const nonce = GLib.uuid_string_random();
        let updating = false;
        let session;
        const read = () => settings.get_value('rules').deepUnpack();
        for (const [id, [, title, icon]] of Object.entries(tiles)) {
            const row = new Adw.ActionRow({title, use_markup: false});
            row.add_prefix(new Gtk.Image({icon_name: icon}));
            const mode = Gtk.DropDown.new_from_strings(['自动隐藏', '一直隐藏', '一直显示']);
            mode.valign = Gtk.Align.CENTER;
            mode.tooltip_text = title + ' · 显示方式';
            const action = new Gtk.Button({valign: Gtk.Align.CENTER, sensitive: false,
                tooltip_text: '切换' + title, width_request: 84});
            row.add_suffix(mode);
            row.add_suffix(action);
            group.add(row);
            rows[id] = {row, mode, action};
            mode.connect('notify::selected', () => {
                if (!updating)
                    settings.set_value('rules', new GLib.Variant('a{si}',
                        {...read(), [id]: mode.selected}));
            });
            action.connect('clicked', () => {
                if (!session || !action.sensitive) return;
                settings.set_string('request', [session, id, rows[id].checked,
                    GLib.uuid_string_random()].join('/'));
            });
        }
        const refresh = () => {
            updating = true;
            const rules = read();
            const [token, data, reply] = JSON.parse(settings.get_string('state'));
            session = reply === nonce ? token : null;
            for (const [id, entry] of Object.entries(rows)) {
                const {row, mode, action} = entry;
                mode.selected = rules[id] ?? 0;
                const [available, checked, subtitle] = data?.[id] ?? [];
                entry.checked = checked;
                action.sensitive = Boolean(session && available);
                action.label = id === 'power' ? '切换' : checked ? '关闭' : '开启';
                if (!action.sensitive) action.label = '不可用';
                row.subtitle = !session ? '等待扩展启用' : !available ?
                    (id === 'wired' ? '未连接' : '当前不可用') :
                    subtitle || (checked ? '已开启' : '已关闭');
            }
            updating = false;
        };
        const ids = ['rules', 'state'].map(key => settings.connect('changed::' + key, refresh));
        window.connect('close-request', () => {
            ids.forEach(id => settings.disconnect(id));
            return false;
        });
        refresh();
        settings.set_string('request', nonce + '/ping');
    }
}
