import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

export default class HideAirplaneMode extends Extension {
    enable() {
        this._retryId = 0;
        if (!this._detach()) {
            this._retryId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 250, () => {
                if (!this._detach())
                    return GLib.SOURCE_CONTINUE;
                this._retryId = 0;
                return GLib.SOURCE_REMOVE;
            });
        }
    }

    _detach() {
        const item = Main.panel.statusArea.quickSettings?._rfkill?.quickSettingsItems[0];
        const parent = item?.get_parent();
        if (!parent)
            return false;
        this._item = item;
        this._parent = parent;
        this._index = parent.get_children().indexOf(item);
        parent.remove_child(item);
        return true;
    }

    disable() {
        if (this._retryId) {
            GLib.source_remove(this._retryId);
            this._retryId = 0;
        }
        if (this._item && this._parent && !this._item.get_parent())
            this._parent.insert_child_at_index(this._item, this._index);
        this._item = null;
        this._parent = null;
    }
}
