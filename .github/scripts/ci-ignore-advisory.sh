#!/usr/bin/env bash
set -euo pipefail

# Temporary CI-only exception while filament/actions v5.12.7 still requires
# openspout/openspout ^4.23, which is blocked by PKSA-fzw3-cjhk-3239
# (GHSA-84qc-g7hh-cwgg, fixed in >=5.16.1). Remove this script and its calls
# once filament/actions allows openspout/openspout ^5.16.1 or a 4.x patch ships.
php -r '
  $path = "composer.json";
  $data = json_decode((string) file_get_contents($path), false, 512, JSON_THROW_ON_ERROR);
  $data->config ??= new stdClass;
  $data->config->policy ??= new stdClass;
  $data->config->policy->advisories ??= new stdClass;
  $data->config->policy->advisories->{"ignore-id"} ??= new stdClass;
  $data->config->policy->advisories->{"ignore-id"}->{"PKSA-fzw3-cjhk-3239"} =
      "Upstream filament/actions pins openspout/openspout ^4.23; remove once ^5.16.1 is allowed or 4.x is patched.";
  file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n");
'
