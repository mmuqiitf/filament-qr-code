#!/usr/bin/env bash
set -euo pipefail

mkdir -p build
vendor/bin/pest --parallel --coverage --coverage-clover=build/clover.xml --coverage-text=build/coverage.txt

{
  echo "## PHP 8.4 / Laravel 13 Coverage (pcov)"
  echo ""
  php -r '
    $xml = @simplexml_load_file("build/clover.xml");
    if ($xml && isset($xml->project->metrics)) {
      $m = $xml->project->metrics;
      $stmts = (int) $m["statements"];
      $cov = (int) $m["coveredstatements"];
      $methods = (int) $m["methods"];
      $covMethods = (int) $m["coveredmethods"];
      $elements = (int) $m["elements"];
      $covElements = (int) $m["coveredelements"];
      $pct = $stmts > 0 ? round(($cov / $stmts) * 100, 2) : 0;
      $mpct = $methods > 0 ? round(($covMethods / $methods) * 100, 2) : 0;
      $epct = $elements > 0 ? round(($covElements / $elements) * 100, 2) : 0;
      echo "- **Statements:** {$cov} / {$stmts} ({$pct}%)" . PHP_EOL;
      echo "- **Methods:** {$covMethods} / {$methods} ({$mpct}%)" . PHP_EOL;
      echo "- **Elements:** {$covElements} / {$elements} ({$epct}%)" . PHP_EOL . PHP_EOL;
    }
  '
  echo "<details><summary>Coverage report by file</summary>"
  echo ""
  echo '```text'
  cat build/coverage.txt
  echo '```'
  echo "</details>"
} >> "$GITHUB_STEP_SUMMARY"
