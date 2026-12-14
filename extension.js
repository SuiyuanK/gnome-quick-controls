import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Util from 'resource:///org/gnome/shell/misc/util.js';
import {QuickToggle} from 'resource:///org/gnome/shell/ui/quickSettings.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import {tiles} from './tiles.js';

export default class QuickControls extends Extension {
    enable() {
        this.settings = this.getSettings();
        this.entries = new Map();
        this.panel = Main.panel.statusArea.quickSettings;
        this.grid = this.panel.menu._grid;
        this.session = GLib.uuid_string_random();
        this.rulesId = this.settings.connect('changed::rules', () => this.applyRules());
        this.requestId = this.settings.connect('changed::request', () => this.action());
        this.addId = this.grid.connect('child-added', () => this.schedule());
        this.scan();
    }

    schedule() {
        if (this.pending) return;
        this.pending = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this.pending = 0;
            this.scan();
            return GLib.SOURCE_REMOVE;
        });
    }

    scan() {
        for (const [id, [key, title, iconName, panel]] of Object.entries(tiles)) {
            if (this.entries.has(id)) continue;
            const item = this.panel._network?.[key] ??
                this.panel[key]?.quickSettingsItems?.[0];
            if (!item || item.get_parent() !== this.grid) continue;
            // Leave the native actor's visibility and all its bindings untouched.
            const slot = new QuickToggle({title, iconName, visible: false,
                subtitle: id === 'wired' ? '未连接' : '不可用'});
            slot.connect('clicked', () => {
                this.panel.menu.close();
                Util.spawn(['gnome-control-center', panel]);
            });
            this.entries.set(id, {item, slot});
            this.grid.insert_child_below(slot, item);
            item.connectObject('notify::visible', () => this.applyRules(),
                'notify::checked', () => this.publish(),
                'notify::reactive', () => this.publish(),
                'notify::subtitle', () => this.publish(), slot);
        }
        this.applyRules();
    }

    applyRules() {
        const rules = this.settings.get_value('rules').deepUnpack();
        for (const [id, entry] of this.entries) {
            const {item, slot} = entry;
            const mode = rules[id] ?? 0;
            slot.visible = mode === 2 && !item.visible;
            if (mode === 1 && item.get_parent() === this.grid) {
                item.menu?.close();
                this.grid.remove_child(item);
                entry.detached = true;
            } else if (mode !== 1 && entry.detached) {
                this.restore(entry);
            }
        }
        this.publish();
    }

    restore(entry) {
        if (entry.detached && !entry.item.get_parent())
            this.grid.insert_child_above(entry.item, entry.slot);
        entry.detached = false;
    }

    publish() {
        const data = {};
        for (const [id, {item}] of this.entries)
            data[id] = [item.visible && item.reactive, item.checked, item.subtitle];
        const state = JSON.stringify([this.session, data, this.ping]);
        if (this.settings.get_string('state') !== state)
            this.settings.set_string('state', state);
    }

    action() {
        const [token, id, checked] = this.settings.get_string('request').split('/');
        if (id === 'ping') {
            this.ping = token;
            this.publish();
            return;
        }
        const item = this.entries.get(id)?.item;
        if (token !== this.session || !item?.visible || !item.reactive ||
            String(item.checked) !== checked || Main.sessionMode.isLocked) return;
        // Emitting clicked alone bypasses St.Button's automatic toggle.
        if (item.toggle_mode) item.checked = !item.checked;
        item.emit('clicked', 1);
        this.publish();
    }

    disable() {
        this.grid.disconnect(this.addId);
        if (this.pending) GLib.Source.remove(this.pending);
        this.pending = 0;
        this.settings.disconnect(this.rulesId);
        this.settings.disconnect(this.requestId);
        for (const entry of this.entries.values()) {
            entry.item.disconnectObject(entry.slot);
            this.restore(entry);
            entry.slot.destroy();
        }
        this.entries.clear();
        this.settings.reset('state');
        this.settings = this.grid = this.panel = null;
    }
}
