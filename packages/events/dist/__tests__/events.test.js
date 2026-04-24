import { emitEvent, onEvent } from '../index';
// jsdom-style window mock for node environment
global.window = {
    _listeners: {},
    dispatchEvent(e) {
        const ls = this._listeners[e.type] || [];
        ls.forEach(l => l(e));
    },
    addEventListener(type, fn) {
        if (!this._listeners[type])
            this._listeners[type] = [];
        this._listeners[type].push(fn);
    },
    removeEventListener(type, fn) {
        this._listeners[type] = (this._listeners[type] || []).filter(l => l !== fn);
    }
};
describe('@ycompany/events — emitEvent + onEvent', () => {
    afterEach(() => {
        // Reset listeners
        global.window._listeners = {};
    });
    test('CART_UPDATE: emitted payload is received by subscriber', () => {
        const received = [];
        const unsub = onEvent('CART_UPDATE', (p) => received.push(p));
        emitEvent('CART_UPDATE', { productId: 'p-001', action: 'ADD', quantity: 2 });
        expect(received).toHaveLength(1);
        expect(received[0]).toEqual({ productId: 'p-001', action: 'ADD', quantity: 2 });
        unsub();
    });
    test('onEvent returns unsubscribe function that stops receiving events', () => {
        const received = [];
        const unsub = onEvent('OFFER_DISMISSED', (p) => received.push(p));
        emitEvent('OFFER_DISMISSED', { offerId: 'o-001', timestamp: 1000 });
        unsub();
        emitEvent('OFFER_DISMISSED', { offerId: 'o-002', timestamp: 2000 });
        expect(received).toHaveLength(1);
        expect(received[0].offerId).toBe('o-001');
    });
});
