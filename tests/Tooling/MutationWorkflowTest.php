<?php

declare(strict_types=1);

use Symfony\Component\Process\Process;

it('covers every non-excluded src file in a mutation workflow shard', function () {
    $root = dirname(__DIR__, 2);
    $config = json_decode((string) file_get_contents($root.'/infection.json5'), true, 512, JSON_THROW_ON_ERROR);
    $excludes = $config['source']['excludes'] ?? [];

    $workflow = (string) file_get_contents($root.'/.github/workflows/mutation.yml');
    preg_match_all('/^\s*filter:\s*(.+)$/m', $workflow, $matches);

    $filters = [];
    foreach ($matches[1] as $line) {
        foreach (explode(',', trim($line)) as $entry) {
            $entry = trim($entry);
            if ($entry !== '') {
                $filters[] = $entry;
            }
        }
    }

    expect($filters)->not->toBeEmpty();

    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root.'/src'));
    $uncovered = [];

    foreach ($iterator as $file) {
        if (! $file instanceof SplFileInfo || ! $file->isFile() || $file->getExtension() !== 'php') {
            continue;
        }

        $relativeFromSrc = str_replace('\\', '/', substr($file->getPathname(), strlen($root.'/src/')));
        $relativeFromRoot = 'src/'.$relativeFromSrc;

        $isExcluded = false;
        foreach ($excludes as $exclude) {
            if ($relativeFromSrc === $exclude || str_starts_with($relativeFromSrc, rtrim($exclude, '/').'/')) {
                $isExcluded = true;
                break;
            }
        }

        if ($isExcluded) {
            continue;
        }

        $isFiltered = false;
        foreach ($filters as $filter) {
            if (str_ends_with($filter, '/') ? str_starts_with($relativeFromRoot, $filter) : $relativeFromRoot === $filter) {
                $isFiltered = true;
                break;
            }
        }

        if (! $isFiltered) {
            $uncovered[] = $relativeFromRoot;
        }
    }

    expect($uncovered)->toBe([]);
});

it('delegates --version from the Infection Pest runner to PHPUnit', function () {
    $root = dirname(__DIR__, 2);
    $process = new Process([PHP_BINARY, $root.'/.github/scripts/infection-pest-runner.php', '--version'], $root);
    $process->run();

    expect($process->isSuccessful())->toBeTrue()
        ->and($process->getOutput())->toContain('PHPUnit');
});

it('appends the PHPUnit OK marker only when Pest runs at least one passing test', function () {
    $root = dirname(__DIR__, 2);
    $runner = $root.'/.github/scripts/infection-pest-runner.php';

    $passing = new Process([PHP_BINARY, $runner, 'tests/Unit/WorkflowActionPinningTest.php'], $root);
    $passing->run();

    expect($passing->isSuccessful())->toBeTrue()
        ->and($passing->getOutput())->toContain('OK (1 test, 1 assertion)');

    $empty = new Process([PHP_BINARY, $runner, 'tests/Unit/WorkflowActionPinningTest.php', '--filter=__nonexistent_test__'], $root);
    $empty->run();

    // Newer Pest/PHPUnit versions exit non-zero when --filter matches no tests
    // (phpunit.xml.dist sets failOnEmptyTestSuite="true"). The runner must still
    // omit the OK marker so Infection does not treat an empty run as a passing mutant.
    $emptyOutput = $empty->getOutput().$empty->getErrorOutput();

    expect($emptyOutput)->toContain('No tests found')
        ->and($emptyOutput)->not->toContain('OK (1 test, 1 assertion)');
});
