import { formatMessage } from '../camera/announcer.js';

export function normalizeInitialItems(state, quantity) {
    if (!Array.isArray(state)) {
        return [];
    }

    const now = new Date().toLocaleTimeString();

    if (!quantity) {
        return state.map((item) =>
            typeof item === 'object' && item !== null && item.code ? item : { code: String(item), scanned_at: now },
        );
    }

    const grouped = [];
    const byCode = new Map();

    for (const item of state) {
        const isObj = typeof item === 'object' && item !== null && item.code !== undefined;
        const code = isObj ? String(item.code) : String(item);
        const qty = isObj ? Math.max(1, parseInt(item.qty, 10) || 1) : 1;
        const scannedAt = isObj && item.scanned_at ? item.scanned_at : now;

        if (byCode.has(code)) {
            byCode.get(code).qty += qty;
        } else {
            const entry = { code, qty, scanned_at: scannedAt };
            byCode.set(code, entry);
            grouped.push(entry);
        }
    }

    return grouped;
}

/**
 * Quantity, dedupe, and list-mutation helpers for QrCollector.
 */
export function collectorStateMixin({ maxItems, quantity, allowDuplicates, rejectionDeduper, messages }) {
    return {
        totalQuantity() {
            if (!quantity) {
                return this.items.length;
            }

            return this.items.reduce((sum, item) => sum + Math.max(1, parseInt(item.qty, 10) || 1), 0);
        },

        maxItemsError() {
            return formatMessage(messages.maxItemsMessage, { max: maxItems });
        },

        listRejection(code, { pendingCodes = [] } = {}) {
            const pending = new Set(pendingCodes);
            const listed = this.scannedSet.has(code);

            if (!quantity && !allowDuplicates && (listed || pending.has(code))) {
                return messages.duplicateMessage;
            }

            if (maxItems === null) return null;

            const takesRow = !quantity || (!listed && !pending.has(code));
            const waitingRows = quantity
                ? [...pending].filter((pendingCode) => !this.scannedSet.has(pendingCode)).length
                : pendingCodes.length;

            return takesRow && this.items.length + waitingRows >= maxItems ? this.maxItemsError() : null;
        },

        incrementQty(index) {
            const item = this.items[index];
            if (!item) return;

            item.qty = Math.max(1, parseInt(item.qty, 10) || 1) + 1;
            this.syncState();
        },

        decrementQty(index) {
            const item = this.items[index];
            if (!item) return;

            item.qty = Math.max(1, (parseInt(item.qty, 10) || 1) - 1);
            this.syncState();
        },

        setQty(index, rawValue) {
            const item = this.items[index];
            if (!item) return;

            const parsed = parseInt(rawValue, 10);
            item.qty = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
            this.syncState();
        },

        removeItem(index) {
            const item = this.items[index];
            if (item) {
                rejectionDeduper.reset();
                this.scannedSet.delete(item.code);
                this.items.splice(index, 1);
                this.syncState();
            }
        },

        clearAll() {
            rejectionDeduper.reset();
            this.items = [];
            this.scannedSet.clear();
            this.syncState();
        },
    };
}
