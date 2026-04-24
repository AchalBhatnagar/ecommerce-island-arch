export type CartUpdatePayload = {
    productId: string;
    action: 'ADD' | 'REMOVE';
    quantity: number;
};
export type OfferDismissedPayload = {
    offerId: string;
    timestamp: number;
};
export type NavigationIntentPayload = {
    target: 'SEARCH' | 'SHOWCASE';
    params: Record<string, string>;
};
export type UserAuthChangePayload = {
    userId: string | null;
    event: 'SIGN_IN' | 'SIGN_OUT';
};
export type RIMSSEventMap = {
    CART_UPDATE: CartUpdatePayload;
    OFFER_DISMISSED: OfferDismissedPayload;
    NAVIGATION_INTENT: NavigationIntentPayload;
    USER_AUTH_CHANGE: UserAuthChangePayload;
};
export type RIMSSEventName = keyof RIMSSEventMap;
export declare function emitEvent<K extends RIMSSEventName>(name: K, payload: RIMSSEventMap[K]): void;
export declare function onEvent<K extends RIMSSEventName>(name: K, handler: (payload: RIMSSEventMap[K]) => void): () => void;
