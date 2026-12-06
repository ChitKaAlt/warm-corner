import { $ } from '../utils.js';
import { showScreen } from '../navigation.js';
import { coupons } from '../data/content.js';
import { getStore, setStore, removeStore } from '../lib/storage.js';
import { el, openSheet, toast, vibrate, istParts } from '../lib/ui.js';

const storeKey = 'redeemedCoupons';

function redeemed() {
    return getStore(storeKey, {});
}

function render() {
    const grid = $('coupon-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const used = redeemed();

    coupons.forEach((coupon) => {
        const isUsed = Boolean(used[coupon.id]);
        const ticket = el('button', `coupon${isUsed ? ' used' : ''}`);
        ticket.type = 'button';
        ticket.appendChild(el('span', 'coupon-emoji', coupon.emoji));
        ticket.appendChild(el('span', 'coupon-title', coupon.title));
        ticket.appendChild(el('span', 'coupon-desc', coupon.description));
        if (isUsed) ticket.appendChild(el('span', 'coupon-stamp', `redeemed ♡ ${used[coupon.id]}`));
        else ticket.appendChild(el('span', 'coupon-cta', 'tap to redeem →'));
        ticket.addEventListener('click', () => openCoupon(coupon, isUsed));
        grid.appendChild(ticket);
    });
}

function openCoupon(coupon, isUsed) {
    const wrap = el('div', 'coupon-sheet');
    wrap.appendChild(el('div', 'coupon-emoji big', coupon.emoji));
    wrap.appendChild(el('h3', 'letter-title handwritten', coupon.title));
    wrap.appendChild(el('p', 'letter-line', coupon.description));

    if (isUsed) {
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
        render();
        toast('coupons are fresh again ♡');
    });
    render();
}
