import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { coupons } from '../data/content.js';
import { getStore, setStore, removeStore } from '../lib/storage.js';
import { el, openSheet, toast, vibrate, istParts } from '../lib/ui.js';

const storeKey = 'redeemedCoupons';
const countKey = 'couponCounts';

function redeemed() {
    return getStore(storeKey, {});
}

function counts() {
    return getStore(countKey, {});
}

function isStackable(coupon) {
    return coupon.id === 'kiss';
}

function render() {
    const grid = $('coupon-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const used = redeemed();
    const tally = counts();

    coupons.forEach((coupon) => {
        const stackable = isStackable(coupon);
        const count = tally[coupon.id] || 0;
        const isUsed = !stackable && Boolean(used[coupon.id]);
        const ticket = el('button', `coupon${isUsed ? ' used' : ''}`);
        ticket.type = 'button';
        ticket.appendChild(el('span', 'coupon-emoji', coupon.emoji));
        ticket.appendChild(el('span', 'coupon-title', coupon.title));
        ticket.appendChild(el('span', 'coupon-desc', coupon.description));
        if (stackable && count > 0) ticket.appendChild(el('span', 'coupon-stamp', `x${count} ♡`));
        else if (isUsed) ticket.appendChild(el('span', 'coupon-stamp', `redeemed ♡ ${used[coupon.id]}`));
        else ticket.appendChild(el('span', 'coupon-cta', stackable ? 'tap to add one ♡' : 'tap to redeem →'));
        ticket.addEventListener('click', () => openCoupon(coupon, isUsed, count));
        grid.appendChild(ticket);
    });
}

function openCoupon(coupon, isUsed, count) {
    const wrap = el('div', 'coupon-sheet');
    wrap.appendChild(el('div', 'coupon-emoji big', coupon.emoji));
    wrap.appendChild(el('h3', 'letter-title handwritten', coupon.title));
    wrap.appendChild(el('p', 'letter-line', coupon.description));

    if (isStackable(coupon)) {
        wrap.appendChild(el('p', 'coupon-used-note', count > 0 ? `you have ${count} waiting ♡` : 'one is waiting to be given ♡'));
        const btn = el('button', 'btn btn-primary coupon-redeem', 'add one more ♡');
        btn.addEventListener('click', () => {
            const tally = counts();
            tally[coupon.id] = (tally[coupon.id] || 0) + 1;
            setStore(countKey, tally);
            document.querySelector('.sheet-close')?.click();
            render();
            toast(`forehead kiss x${tally[coupon.id]} ♡`);
            vibrate(14);
        });
        wrap.appendChild(btn);
    } else if (isUsed) {
        wrap.appendChild(el('p', 'coupon-used-note', `already redeemed on ${redeemed()[coupon.id]} ♡`));
    } else {
        const btn = el('button', 'btn btn-primary coupon-redeem', 'redeem this ♡');
        btn.addEventListener('click', () => {
            const used = redeemed();
            used[coupon.id] = istParts().date;
            setStore(storeKey, used);
            document.querySelector('.sheet-close')?.click();
            render();
            toast('redeemed ♡ tell me when you want it');
            vibrate(18);
        });
        wrap.appendChild(btn);
    }
    openSheet({ title: 'a little coupon', node: wrap });
}

export function setupCoupons() {
    $('btn-coupons')?.addEventListener('click', () => { render(); showScreen('coupons'); });
    $('coupons-back-btn')?.addEventListener('click', () => showScreen('home'));
    $('coupon-reset')?.addEventListener('click', () => {
        removeStore(storeKey);
        removeStore(countKey);
        render();
        toast('coupons are fresh again ♡');
    });
    render();
}
