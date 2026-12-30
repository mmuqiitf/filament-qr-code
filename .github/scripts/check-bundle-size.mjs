import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const kib = 1024;

const budgets = [
    {
        file: 'resources/dist/filament-qr-code.js',
        maxRawBytes: 155 * kib,
        maxGzipBytes: 42 * kib,
    },
    {
        file: 'resources/dist/filament-qr-code-decoder.js',
        maxRawBytes: 560 * kib,
        maxGzipBytes: 135 * kib,
    },
    {
        file: 'resources/dist/filament-qr-code-zxing.js',
        maxRawBytes: 75 * kib,
        maxGzipBytes: 21 * kib,
    },
    {
        file: 'resources/dist/filament-qr-code.css',
        maxRawBytes: 20 * kib,
        maxGzipBytes: 5 * kib,
    },
    {
        file: 'resources/dist/zxing_reader.wasm',
        maxRawBytes: 1024 * kib,
        maxGzipBytes: 450 * kib,
    },
];

function formatKib(bytes) {
    return `${(bytes / kib).toFixed(1)} KiB`;
}

const rows = [];
const failures = [];

for (const { file, maxRawBytes, maxGzipBytes } of budgets) {
    const absolutePath = resolve(file);

    if (!existsSync(absolutePath)) {
        failures.push(`Missing bundle: ${file}`);
        rows.push(
            `| \`${file}\` | missing | ${formatKib(maxRawBytes)} | missing | ${formatKib(maxGzipBytes)} | FAIL |`,
        );

        continue;
    }

    const content = readFileSync(absolutePath);
    const rawBytes = content.byteLength;
    const gzipBytes = gzipSync(content, { level: 9 }).byteLength;
    const exceeded = [];

    if (rawBytes > maxRawBytes) {
        exceeded.push(`raw ${formatKib(rawBytes)} > ${formatKib(maxRawBytes)}`);
    }

    if (gzipBytes > maxGzipBytes) {
        exceeded.push(`gzip ${formatKib(gzipBytes)} > ${formatKib(maxGzipBytes)}`);
    }

    const status = exceeded.length === 0 ? 'PASS' : `FAIL (${exceeded.join(', ')})`;

    if (exceeded.length > 0) {
        failures.push(`${file}: ${exceeded.join(', ')}`);
    }

    rows.push(
        `| \`${file}\` | ${formatKib(rawBytes)} | ${formatKib(maxRawBytes)} | ${formatKib(gzipBytes)} | ${formatKib(maxGzipBytes)} | ${status} |`,
    );
}

const summary = [
    '## Bundle Size Budgets',
    '',
    '| Bundle | Raw | Max Raw | Gzip | Max Gzip | Status |',
    '| --- | ---: | ---: | ---: | ---: | --- |',
    ...rows,
    '',
].join('\n');

process.stdout.write(summary);

if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
}

if (failures.length > 0) {
    process.stderr.write(`\nBundle size budget exceeded:\n- ${failures.join('\n- ')}\n`);
    process.exit(1);
}
