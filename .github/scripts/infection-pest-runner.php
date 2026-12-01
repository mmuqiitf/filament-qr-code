#!/usr/bin/env php
<?php

declare(strict_types=1);

$root = dirname(__DIR__, 2);
$args = array_slice($argv, 1);

if (in_array('--version', $args, true)) {
    passthru(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg($root . '/vendor/bin/phpunit') . ' --version', $exitCode);
    exit($exitCode);
}

$coverageDir = null;
$junitPath = null;

foreach ($args as $arg) {
    if (str_starts_with($arg, '--coverage-xml=')) {
        $coverageDir = substr($arg, strlen('--coverage-xml='));
    } elseif (str_starts_with($arg, '--log-junit=')) {
        $junitPath = substr($arg, strlen('--log-junit='));
    }
}

$phpArgs = [PHP_BINARY, '-d', 'memory_limit=512M'];

if (extension_loaded('pcov')) {
    $enabled = ini_get('pcov.enabled');
    if ($enabled !== false && $enabled !== '') {
        $phpArgs[] = '-d';
        $phpArgs[] = 'pcov.enabled=' . $enabled;
    }

    $directory = ini_get('pcov.directory');
    if ($directory !== false && $directory !== '') {
        $cleanDir = trim($directory, "'\"");
        $phpArgs[] = '-d';
        $phpArgs[] = 'pcov.directory=' . ($cleanDir === '.' ? $root : $cleanDir);
    }
}

$command = array_merge(
    $phpArgs,
    [$root . '/vendor/bin/pest'],
    $args,
);

$escapedCommand = implode(' ', array_map('escapeshellarg', $command));
$descriptors = [
    0 => STDIN,
    1 => ['pipe', 'w'],
    2 => ['pipe', 'w'],
];

$process = proc_open($escapedCommand, $descriptors, $pipes, $root);
if (!is_resource($process)) {
    fwrite(STDERR, "Failed to launch Pest runner.\n");
    exit(1);
}

$stdout = stream_get_contents($pipes[1]);
$stderr = stream_get_contents($pipes[2]);
fclose($pipes[1]);
fclose($pipes[2]);
$exitCode = proc_close($process);

if ($coverageDir !== null && $junitPath !== null && is_file($coverageDir . '/index.xml') && is_file($junitPath)) {
    normalizeJunitForPest($root, $coverageDir . '/index.xml', $junitPath);
}

if ($stdout !== false && $stdout !== '') {
    fwrite(STDOUT, $stdout);
}
if ($stderr !== false && $stderr !== '') {
    fwrite(STDERR, $stderr);
}

// Infection's PhpUnitAdapter::testsPass() requires PHPUnit's "OK (" or "OK," summary line;
// without it, passing Pest runs (exit 0) are misclassified as killed mutants.
if ($exitCode === 0) {
    fwrite(STDOUT, "\nOK (1 test, 1 assertion)\n");
}

exit($exitCode);

function normalizeJunitForPest(string $root, string $indexPath, string $junitPath): void
{
    require_once $root . '/vendor/autoload.php';

    $index = new DOMDocument();
    if (!@$index->load($indexPath)) {
        return;
    }

    $prefixed = [];
    foreach ($index->getElementsByTagName('test') as $test) {
        $name = $test->getAttribute('name');
        if (str_starts_with($name, 'P\\')) {
            $class = explode('::', $name, 2)[0];
            $prefixed[$class] = true;
        }
    }

    $junit = new DOMDocument();
    if (!@$junit->load($junitPath)) {
        return;
    }

    foreach ($junit->getElementsByTagName('testsuite') as $suite) {
        $name = $suite->getAttribute('name');
        if ($name !== '' && !str_starts_with($name, 'P\\') && isset($prefixed['P\\' . $name])) {
            $suite->setAttribute('name', 'P\\' . $name);
        }

        $file = $suite->getAttribute('file');
        if ($file !== '') {
            $candidate = str_starts_with($file, '/') ? $file : $root . '/' . $file;
            if (is_file($candidate)) {
                $resolved = realpath($candidate);
                if ($resolved !== false) {
                    $suite->setAttribute('file', $resolved);
                }
            } elseif (class_exists($name)) {
                $resolved = (new ReflectionClass($name))->getFileName();
                if ($resolved !== false) {
                    $suite->setAttribute('file', $resolved);
                }
            }
        }
    }

    foreach ($junit->getElementsByTagName('testcase') as $case) {
        $class = $case->getAttribute('class');
        if ($class !== '' && !str_starts_with($class, 'P\\') && isset($prefixed['P\\' . $class])) {
            $case->setAttribute('class', 'P\\' . $class);
        }
    }

    $junit->save($junitPath);
}
