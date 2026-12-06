import { config } from '../data/config.js';

const fullKey = (key) => config.storagePrefix + key;

export function getStore(key, fallback = null) {
    try {
        const raw = localStorage.getItem(fullKey(key));
        return raw === null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
}

export function setStore(key, value) {
    try {
        localStorage.setItem(fullKey(key), JSON.stringify(value));
    } catch {
        // storage can be disabled; the site still works
    }
}

export function removeStore(key) {
    try {
        localStorage.removeItem(fullKey(key));
    } catch {
        // ignore
    }
}
