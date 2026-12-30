import { formatMessage } from '../camera/announcer.js';

/**
 * CSV import/export helpers for QrCollector.
 */
export function collectorCsvMixin({
    csvFileName,
    csvImport,
    csvExport,
    componentKey,
    maxItems,
    allowDuplicates,
    quantity,
    messages,
}) {
    return {
        escapeCsvCell(value) {
            let str = String(value ?? '');
            if (/^[=+\-@\t\r]/.test(str)) {
                str = `'${str}`;
            }

            if (/[",\r\n]/.test(str)) {
                return `"${str.replace(/"/g, '""')}"`;
            }

            return str;
        },

        buildCsv() {
            const lines = [quantity ? 'code,qty' : 'code'];

            for (const item of this.items) {
                if (quantity) {
                    const qty = Math.max(1, parseInt(item.qty, 10) || 1);
                    lines.push(`${this.escapeCsvCell(item.code)},${qty}`);
                } else {
                    lines.push(this.escapeCsvCell(item.code));
                }
            }

            return `${lines.join('\n')}\n`;
        },

        exportCsv() {
            if (!csvExport) return;

            const csv = this.buildCsv();
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = csvFileName || 'collected-codes.csv';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        },

        async importCsvFile(event) {
            const file = event?.target?.files?.[0];
            if (!file) return;

            try {
                const text = await file.text();
                await this.importCsvText(text);
            } finally {
                if (event?.target) {
                    event.target.value = '';
                }
            }
        },

        async importCsvText(csv) {
            if (!csvImport || !componentKey || typeof this.$wire?.callSchemaComponentMethod !== 'function') {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            const existing = this.serializedState();
            let result;

            try {
                result = await this.$wire.callSchemaComponentMethod(componentKey, 'importCollectorCsv', {
                    csv,
                    existing,
                });
            } catch {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            if (!result || !Array.isArray(result.items)) {
                this.rejectCode('', messages.scanFailedMessage);

                return;
            }

            const existingTimestamps = new Map(this.items.map((i) => [i.code, i.scanned_at]));
            const now = new Date().toLocaleTimeString();

            if (quantity) {
                const beforeQty = new Map();
                for (const entry of existing) {
                    if (entry && typeof entry === 'object' && entry.code) {
                        const code = String(entry.code);
                        beforeQty.set(code, (beforeQty.get(code) ?? 0) + Math.max(1, parseInt(entry.qty, 10) || 1));
                    }
                }

                const merged = this.items.map((item) => ({ ...item }));
                const byCode = new Map(merged.map((item) => [item.code, item]));

                for (const entry of result.items) {
                    if (!entry || typeof entry !== 'object' || !entry.code) {
                        continue;
                    }

                    const code = String(entry.code);
                    const deltaQty = Math.max(1, parseInt(entry.qty, 10) || 1) - (beforeQty.get(code) ?? 0);
                    if (deltaQty <= 0) {
                        continue;
                    }

                    const current = byCode.get(code);
                    if (current) {
                        current.qty = Math.max(1, parseInt(current.qty, 10) || 1) + deltaQty;
                    } else if (maxItems === null || merged.length < maxItems) {
                        const created = { code, qty: deltaQty, scanned_at: existingTimestamps.get(code) ?? now };
                        merged.push(created);
                        byCode.set(code, created);
                    }
                }

                this.items = merged;
            } else {
                const beforeCounts = new Map();
                for (const entry of existing) {
                    const code = String(entry);
                    beforeCounts.set(code, (beforeCounts.get(code) ?? 0) + 1);
                }

                const merged = this.items.map((item) => ({ ...item }));
                const mergedSet = new Set(merged.map((item) => item.code));

                for (const entry of result.items) {
                    const code = String(entry);
                    const skip = beforeCounts.get(code) ?? 0;
                    if (skip > 0) {
                        beforeCounts.set(code, skip - 1);
                        continue;
                    }

                    if (!allowDuplicates && mergedSet.has(code)) {
                        continue;
                    }

                    if (maxItems !== null && merged.length >= maxItems) {
                        continue;
                    }

                    merged.push({ code, scanned_at: existingTimestamps.get(code) ?? now });
                    mergedSet.add(code);
                }

                this.items = merged;
            }

            this.scannedSet = new Set(this.items.map((i) => i.code));
            this.importReport = {
                added: Number(result.added) || 0,
                rejected: Array.isArray(result.rejected) ? result.rejected : [],
            };
            this.syncState();
        },

        importSummary() {
            if (!this.importReport) return '';

            const rejectedCount = Array.isArray(this.importReport.rejected) ? this.importReport.rejected.length : 0;

            if (rejectedCount > 0) {
                return formatMessage(messages.csvImportSummary, {
                    added: this.importReport.added,
                    rejected: rejectedCount,
                });
            }

            return formatMessage(messages.csvImportSuccess, {
                added: this.importReport.added,
            });
        },

        formatRejectedRow(entry) {
            return formatMessage(messages.csvRejectedRow, {
                row: entry.row,
                code: entry.code || '-',
                reason: entry.reason,
            });
        },
    };
}
