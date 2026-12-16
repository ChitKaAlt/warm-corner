// Site-wide 2D / 3D preference (2D is the default).
// Shared by the home room toggle, the 3D room and the Rose Days nook.
import { getStore, setStore } from './storage.js';

const KEY = 'room3d';

export function is3DView() {
    return getStore(KEY, false) === true;
}

export function set3DView(on) {
    const next = Boolean(on);
    setStore(KEY, next);
    window.dispatchEvent(new CustomEvent('viewmodechange', { detail: { on: next } }));
}
