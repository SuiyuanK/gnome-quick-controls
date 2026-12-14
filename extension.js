import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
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
        this.requestId = this.settings.connect('changed::request', () => this.watchPrefs());
        this.addId = this.grid.connect('child-added', () => {
            if (!this.moving && this.entries.size < Object.keys(tiles).length)
                this.schedule();
        });
        this.scan();
        this.watchPrefs();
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
        for (const [id, [key]] of Object.entries(tiles)) {
            if (this.entries.has(id)) continue;
            const item = this.panel._network?.[key] ??
                this.panel[key]?.quickSettingsItems?.[0];
            if (!item || item.get_parent() !== this.grid) continue;
            this.entries.set(id, {id, item, signals: new Map()});
        }
        this.applyRules();
    }

    applyRules() {
        const rules = this.settings.get_value('rules').deepUnpack();
        for (const entry of this.entries.values()) {
            const mode = rules[entry.id] ?? 0;
            if (entry.mode !== mode) {
                entry.mode = mode;
                this.updateTile(entry);
            }
            this.listen(entry);
        }
        this.publish();
    }

    listen(entry) {
        const {item, signals} = entry;
        for (const key of ['visible', 'checked', 'reactive', 'subtitle']) {
            const needed = this.viewer || (key === 'visible' && entry.mode === 2);
            if (needed && !signals.has(key)) {
                signals.set(key, item.connect('notify::' + key, () => {
                    if (key === 'visible' && entry.mode === 2)
                        this.updateTile(entry);
                    this.publish();
                }));
            } else if (!needed && signals.has(key)) {
                item.disconnect(signals.get(key));
                signals.delete(key);
            }
        }
    }

    updateTile(entry) {
        const {item, mode, id} = entry;
        this.moving = true;
        try {
            if (mode !== 1 && entry.anchor) {
                if (!item.get_parent())
                    this.grid.insert_child_above(item, entry.anchor);
                entry.anchor.destroy();
                entry.anchor = null;
            }
            const fallback = mode === 2 && !item.visible && item.get_parent() === this.grid;
            if (!fallback && entry.slot) {
                entry.slot.destroy();
                entry.slot = null;
            }
            if (mode === 1 && item.get_parent() === this.grid) {
                item.menu?.close();
                entry.anchor = new St.Widget({visible: false});
                this.grid.insert_child_below(entry.anchor, item);
                this.grid.remove_child(item);
            } else if (fallback && !entry.slot) {
                const [, title, iconName, panel] = tiles[id];
                entry.slot = new QuickToggle({title, iconName,
                    subtitle: id === 'wired' ? '未连接' : '不可用'});
                entry.slot.connect('clicked', () => {
                    this.panel.menu.close();
                    Util.spawn(['gnome-control-center', panel]);
                });
                this.grid.insert_child_below(entry.slot, item);
            }
        } finally {
            this.moving = false;
        }
    }

    // Watch the preferences process so even an abnormal exit stops updates.
    watchPrefs() {
        this.stopWatching();
        const [nonce, op, owner] = this.settings.get_string('request').split('/');
        if (!nonce || op !== 'ping' || !owner || !Gio.dbus_is_unique_name(owner)) return;
        this.watch = Gio.bus_watch_name(Gio.BusType.SESSION, owner,
            Gio.BusNameWatcherFlags.NONE, () => {
                this.viewer = nonce;
                for (const entry of this.entries.values()) this.listen(entry);
                this.publish();
            }, () => this.stopWatching());
    }

    stopWatching() {
        if (this.watch) Gio.bus_unwatch_name(this.watch);
        this.watch = 0;
        if (this.viewer) {
            this.viewer = null;
            for (const entry of this.entries.values()) this.listen(entry);
        }
        this.settings.reset('state');
    }

    publish() {
        if (!this.viewer || this.flush) return;
        this.flush = GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
            this.flush = 0;
            if (!this.viewer) return GLib.SOURCE_REMOVE;
            const data = {};
            for (const [id, {item}] of this.entries)
                data[id] = [item.visible && item.reactive, item.checked, item.subtitle];
            const state = JSON.stringify([this.session, data, this.viewer]);
            if (this.settings.get_string('state') !== state)
                this.settings.set_string('state', state);
            return GLib.SOURCE_REMOVE;
        });
    }

    disable() {
        this.grid.disconnect(this.addId);
        this.settings.disconnect(this.rulesId);
        this.settings.disconnect(this.requestId);
        this.stopWatching();
        for (const source of [this.pending, this.flush])
            if (source) GLib.Source.remove(source);
        this.pending = this.flush = 0;
        for (const entry of this.entries.values()) {
            for (const signal of entry.signals.values()) entry.item.disconnect(signal);
            entry.mode = 0;
            this.updateTile(entry);
        }
        this.entries.clear();
        this.settings = this.grid = this.panel = null;
    }
}
