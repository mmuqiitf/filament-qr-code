<?php

declare(strict_types=1);

namespace Mmuqiitf\FilamentQrCode\Tests\Unit;

use Mmuqiitf\FilamentQrCode\Enums\InvalidSequenceBehavior;
use Mmuqiitf\FilamentQrCode\Enums\RepeatComplete;
use Mmuqiitf\FilamentQrCode\Enums\ScanInput;
use Mmuqiitf\FilamentQrCode\Gs1\ElementString;
use Mmuqiitf\FilamentQrCode\Support\Gs1ScanCheck;
use Mmuqiitf\FilamentQrCode\Support\ScanResult;
use Mmuqiitf\FilamentQrCode\Support\ScanStep;
use Mmuqiitf\FilamentQrCode\Support\SequenceEngine;
use Mmuqiitf\FilamentQrCode\Support\StepEvaluator;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class SequenceEngineTest extends TestCase
{
    public function test_steps_validate_normalize_and_complete_in_order(): void
    {
        $written = [];
        $accepted = [];
        $completed = null;

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('po')
                    ->normalizeUsing(fn (string $code): string => strtoupper(trim($code)))
                    ->validateUsing(fn (string $code): bool|string => str_starts_with($code, 'PO-') ?: 'Must start with PO-'),
                ScanStep::make('bin')
                    ->validateUsing(fn (string $code, array $values): bool|string => ($values['po'] ?? null) !== null && str_starts_with($code, 'BIN-') ?: 'Invalid bin'),
            ],
            onWriteValues: function (array $values) use (&$written): void {
                $written = $values;
            },
            onStepAccepted: function (ScanResult $result, string $step, array $values) use (&$accepted): void {
                $accepted[] = [$step, $result->code, $values];
            },
            onSequenceCompleted: function (array $values) use (&$completed): ?bool {
                $completed = $values;

                return null;
            },
        );

        $bad = $engine->handleScan('po', 'bad', ScanInput::Camera, []);
        $this->assertFalse($bad->scan->passes);
        $this->assertSame('Must start with PO-', $bad->scan->message);
        $this->assertSame('po', $bad->nextStep);
        $this->assertSame([], $written);

        $first = $engine->handleScan('po', ' po-101 ', ScanInput::Camera, []);
        $this->assertTrue($first->scan->passes);
        $this->assertSame('PO-101', $first->scan->code);
        $this->assertSame('bin', $first->nextStep);
        $this->assertFalse($first->completed);

        $second = $engine->handleScan('bin', 'BIN-9', ScanInput::Hardware, $first->values);
        $this->assertTrue($second->scan->passes);
        $this->assertTrue($second->completed);
        $this->assertNull($second->nextStep);
        $this->assertSame(['po' => 'PO-101', 'bin' => 'BIN-9'], $completed);
        $this->assertSame(['po' => 'PO-101', 'bin' => 'BIN-9'], $written);
        $this->assertCount(2, $accepted);
    }

    public function test_optional_steps_skip_on_hardware_or_camera_but_not_manual_and_can_land_on_repeat(): void
    {
        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('pallet')->optional()->validateUsing(fn (string $code): bool => str_starts_with($code, 'PAL-')),
                ScanStep::make('note')->optional()->validateUsing(fn (string $code): bool => str_starts_with($code, 'NOTE-')),
                ScanStep::make('items')->repeat(2)->validateUsing(fn (string $code): bool => str_starts_with($code, 'SKU-')),
            ],
        );

        $manual = $engine->handleScan('pallet', 'SKU-1', ScanInput::Manual, []);
        $this->assertFalse($manual->scan->passes);
        $this->assertSame('pallet', $manual->nextStep);

        $skipped = $engine->handleScan('pallet', 'SKU-1', ScanInput::Camera, ['pallet' => 'stale']);
        $this->assertTrue($skipped->scan->passes);
        $this->assertSame(['pallet', 'note'], $skipped->skipped);
        $this->assertSame('items', $skipped->step);
        $this->assertSame('items', $skipped->nextStep);
        $this->assertSame(['items' => ['SKU-1']], $skipped->values);
    }

    public function test_optional_repeat_step_skips_forward_on_camera_or_hardware_and_re_normalizes_raw_code(): void
    {
        $rejected = [];
        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('seals')
                    ->optional()
                    ->repeat()
                    ->normalizeUsing(fn (string $code): string => 'S-'.$code)
                    ->validateUsing(fn (string $code): bool => str_starts_with($code, 'S-SEAL-')),
                ScanStep::make('pallet')
                    ->normalizeUsing(fn (string $code): string => strtoupper($code))
                    ->validateUsing(fn (string $code): bool => str_starts_with($code, 'PAL-')),
            ],
            onStepRejected: function (ScanResult $result, string $step) use (&$rejected): void {
                $rejected[] = [$step, $result->code];
            },
        );

        $manual = $engine->handleScan('seals', 'pal-1', ScanInput::Manual, []);
        $this->assertFalse($manual->scan->passes);
        $this->assertSame('seals', $manual->nextStep);
        $this->assertCount(1, $rejected);

        $rejected = [];
        $skipped = $engine->handleScan('seals', 'pal-1', ScanInput::Hardware, ['seals' => []]);
        $this->assertTrue($skipped->scan->passes);
        $this->assertSame(['seals'], $skipped->skipped);
        $this->assertSame('pallet', $skipped->step);
        $this->assertSame('PAL-1', $skipped->values['pallet']);
        $this->assertSame([], $rejected);

        $miss = $engine->handleScan('seals', 'NOPE', ScanInput::Camera, []);
        $this->assertFalse($miss->scan->passes);
        $this->assertSame('seals', $miss->step);
        $this->assertCount(1, $rejected);
        $this->assertSame('seals', $rejected[0][0]);
    }

    public function test_repeat_counting_duplicates_finish_code_and_wait_behavior(): void
    {
        $warnings = [];
        $evaluator = new StepEvaluator(
            onWarning: function (string $message) use (&$warnings): void {
                $warnings[] = $message;
            },
        );

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('qty_hint')->optional(),
                ScanStep::make('serials')
                    ->repeat(function (array $values): int {
                        if (! isset($values['qty_hint'])) {
                            throw new RuntimeException('qty_hint missing');
                        }

                        return (int) $values['qty_hint'];
                    })
                    ->onRepeatComplete(RepeatComplete::Wait)
                    ->finishWith('DONE'),
            ],
            evaluator: $evaluator,
        );

        // Broken repeat() closure falls back to open-ended and emits a warning.
        $one = $engine->handleScan('serials', 'SN-1', ScanInput::Hardware, []);
        $this->assertTrue($one->scan->passes);
        $this->assertNotEmpty($warnings);
        $this->assertStringContainsString('repeat()', $warnings[0]);

        // Duplicate rejected by default.
        $dup = $engine->handleScan('serials', 'SN-1', ScanInput::Hardware, $one->values);
        $this->assertFalse($dup->scan->passes);

        // Counted repeat with Wait stays on step when full until DONE / finishStep.
        $seeded = ['qty_hint' => '2', 'serials' => ['SN-1']];
        $full = $engine->handleScan('serials', 'SN-2', ScanInput::Hardware, $seeded);
        $this->assertTrue($full->scan->passes);
        $this->assertSame('serials', $full->nextStep);
        $this->assertFalse($full->completed);

        $finished = $engine->handleScan('serials', 'DONE', ScanInput::Hardware, $full->values);
        $this->assertTrue($finished->finished);
        $this->assertTrue($finished->completed);
        $this->assertSame(['qty_hint' => '2', 'serials' => ['SN-1', 'SN-2']], $finished->values);

        // Removing a code shrinks the repeat array cleanly.
        $removed = $engine->removeStepCode('serials', 0, $full->values);
        $this->assertSame('SN-1', $removed->scan->code);
        $this->assertSame(['qty_hint' => '2', 'serials' => ['SN-2']], $removed->values);
    }

    public function test_when_conditions_filter_inactive_steps_and_broken_conditions_stay_active(): void
    {
        $warnings = [];
        $evaluator = new StepEvaluator(
            onWarning: function (string $message) use (&$warnings): void {
                $warnings[] = $message;
            },
        );

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('mode'),
                ScanStep::make('lot')->when(fn (array $values): bool => ($values['mode'] ?? '') === 'LOT'),
                ScanStep::make('broken')->when(function (): bool {
                    throw new RuntimeException('boom');
                }),
            ],
            evaluator: $evaluator,
        );

        $step1 = $engine->handleScan('mode', 'PLAIN', ScanInput::Camera, ['lot' => 'OLD-LOT']);
        $this->assertSame('broken', $step1->nextStep);
        $this->assertArrayNotHasKey('lot', $step1->values);
        $this->assertNotEmpty($warnings);
        $this->assertStringContainsString('when()', $warnings[0]);
    }

    public function test_gs1_bridging_validates_normalizes_to_bracketed_and_emits_fill_plan(): void
    {
        $filled = null;

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('label')->gs1(
                    fill: ['01' => 'gtin', '10' => 'batch'],
                    require: ['01', '10'],
                    keepMissing: true,
                ),
            ],
            onFillGs1: function (ElementString $elements, Gs1ScanCheck $check, bool $keepMissing) use (&$filled): void {
                $filled = [
                    'gtin' => $elements->get('01'),
                    'batch' => $elements->get('10'),
                    'targets' => $check->fill,
                    'keepMissing' => $keepMissing,
                ];
            },
        );

        $plain = $engine->handleScan('label', '4006381333931', ScanInput::Camera, []);
        $this->assertFalse($plain->scan->passes);

        $missing = $engine->handleScan('label', '(01)09506000134352', ScanInput::Camera, []);
        $this->assertFalse($missing->scan->passes);

        $raw = "]C1010950600013435210LOT7\x1d17261231";
        $ok = $engine->handleScan('label', $raw, ScanInput::Hardware, []);
        $this->assertTrue($ok->scan->passes);
        $this->assertSame('(01)09506000134352(10)LOT7(17)261231', $ok->scan->code);
        $this->assertSame([
            'gtin' => '09506000134352',
            'batch' => 'LOT7',
            'targets' => ['01' => 'gtin', '10' => 'batch'],
            'keepMissing' => true,
        ], $filled);

        // Repeat GS1 step compares duplicate rules against the normalized bracketed form.
        $repeatEngine = new SequenceEngine(
            steps: [ScanStep::make('labels')->repeat()->gs1(require: ['01'])],
        );
        $first = $repeatEngine->handleScan('labels', $raw, ScanInput::Hardware, []);
        $this->assertTrue($first->scan->passes);

        $dupRaw = $repeatEngine->handleScan('labels', '010950600013435210LOT7'."\x1d".'17261231', ScanInput::Hardware, $first->values);
        $this->assertFalse($dupRaw->scan->passes);
        $this->assertStringContainsString('already scanned in this step', (string) $dupRaw->scan->message);

        // Standalone evaluator honors strict GS1 rules and injects ElementString into validateUsing().
        $seenGtin = null;
        $strictEngine = new SequenceEngine(
            steps: [
                ScanStep::make('label')
                    ->gs1(require: ['01'], strict: true)
                    ->validateUsing(function (ElementString $gs1) use (&$seenGtin): bool {
                        $seenGtin = $gs1->get('01');

                        return true;
                    }),
            ],
        );

        $invalidStrict = $strictEngine->handleScan('label', '(01)09506000134352(7003)2612312400', ScanInput::Hardware, []);
        $this->assertFalse($invalidStrict->scan->passes);

        $validStrict = $strictEngine->handleScan('label', '(01)09506000134352(17)261231', ScanInput::Hardware, []);
        $this->assertTrue($validStrict->scan->passes);
        $this->assertSame('09506000134352', $seenGtin);
    }

    public function test_invalid_whole_set_jump_and_restart_with_sticky_and_state_merging(): void
    {
        $jumpEngine = new SequenceEngine(
            steps: [
                ScanStep::make('wh')->sticky(),
                ScanStep::make('items')->repeat(2),
            ],
            invalidBehavior: InvalidSequenceBehavior::JumpToStep,
            validateAllUsing: fn (array $values): array => ['items' => 'Pair mismatch'],
        );

        $jumped = $jumpEngine->handleScan('items', 'B', ScanInput::Camera, ['wh' => 'WH-1', 'items' => ['A']]);
        $this->assertFalse($jumped->scan->passes);
        $this->assertSame('items', $jumped->invalidStep);
        $this->assertSame('items', $jumped->nextStep);
        $this->assertSame(['wh' => 'WH-1', 'items' => ['A']], $jumped->values);

        $restartEngine = new SequenceEngine(
            steps: [
                ScanStep::make('wh')->sticky(),
                ScanStep::make('sku'),
            ],
            invalidBehavior: InvalidSequenceBehavior::Restart,
            validateAllUsing: fn (): string => 'Rejected set',
        );

        $restarted = $restartEngine->handleScan('sku', 'SKU-1', ScanInput::Camera, ['wh' => 'WH-1']);
        $this->assertFalse($restarted->scan->passes);
        $this->assertTrue($restarted->reset);
        $this->assertSame('sku', $restarted->nextStep);
        $this->assertSame(['wh' => 'WH-1'], $restarted->values);

        // State merging preserves existing non-blank form fields and fills missing ones.
        $merged = $restartEngine->mergeState(
            ['wh' => 'FORM-WH', 'sku' => ''],
            ['wh' => 'SEQ-WH', 'sku' => 'SKU-2'],
        );
        $this->assertSame(['wh' => 'FORM-WH', 'sku' => 'SKU-2'], $merged);
        $this->assertSame([], $restartEngine->missingKeys($merged));
        $this->assertSame(['sku'], $restartEngine->missingKeys(['wh' => 'FORM-WH']));

        $optionalEngine = new SequenceEngine(
            steps: [
                ScanStep::make('wh'),
                ScanStep::make('note')->optional(),
                ScanStep::make('seals')->optional()->repeat(),
                ScanStep::make('extra')->when(fn (array $values): bool => ($values['wh'] ?? null) === 'SPECIAL'),
            ],
        );
        $this->assertSame([], $optionalEngine->missingKeys(['wh' => 'WH-1']));
        $this->assertSame(['extra'], $optionalEngine->missingKeys(['wh' => 'SPECIAL']));
        $this->assertSame(['wh'], $optionalEngine->missingKeys([]));

        $emptyLabel = new class implements \Stringable
        {
            public function __toString(): string
            {
                return '  ';
            }
        };
        $keptLabel = new class implements \Stringable
        {
            public function __toString(): string
            {
                return 'SKU-9';
            }
        };

        $this->assertTrue(StepEvaluator::isBlank($emptyLabel));
        $this->assertFalse(StepEvaluator::isBlank($keptLabel));
        $this->assertFalse(StepEvaluator::isBlank(0));
        $this->assertFalse(StepEvaluator::isBlank(false));
        $this->assertSame(
            ['sku' => 'SKU-2'],
            $restartEngine->mergeState(['sku' => $emptyLabel], ['sku' => 'SKU-2']),
        );
        $this->assertSame(
            ['sku' => $keptLabel],
            $restartEngine->mergeState(['sku' => $keptLabel], ['sku' => 'SKU-2']),
        );
    }

    public function test_continuous_reset_keeps_sticky_and_values_before_step_slices_active_history(): void
    {
        $evaluator = new StepEvaluator;
        $steps = [
            ScanStep::make('wh')->sticky(),
            ScanStep::make('hidden')->when(fn (): bool => false),
            ScanStep::make('items')->repeat(3),
            ScanStep::make('bin'),
        ];

        $engine = new SequenceEngine(
            steps: $steps,
            evaluator: $evaluator,
            isContinuous: true,
        );

        $before = $evaluator->valuesBeforeStep(
            $steps,
            $steps[2],
            ['wh' => 'WH-1', 'hidden' => 'STALE', 'items' => ['A', 'B', 'C'], 'bin' => 'BIN-1'],
            position: 2,
        );
        $this->assertSame(['wh' => 'WH-1', 'items' => ['A', 'B']], $before);

        $completed = $engine->handleScan('bin', 'BIN-9', ScanInput::Camera, ['wh' => 'WH-1', 'items' => ['A', 'B', 'C']]);
        $this->assertTrue($completed->completed);
        $this->assertTrue($completed->reset);
        $this->assertSame('items', $completed->nextStep);
        $this->assertSame(['wh' => 'WH-1'], $completed->values);

        $cleared = $engine->clearStep('wh', $completed->values);
        $this->assertTrue($cleared->scan->passes);
        $this->assertSame([], $cleared->values);
        $this->assertSame(['wh' => 'WH-2'], $engine->resetValues($completed->values, keepSticky: false, seedValues: ['wh' => 'WH-2']));
    }

    public function test_finish_step_handles_optional_empty_undercount_overlimit_and_unknown_steps(): void
    {
        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('opt')->optional()->repeat(),
                ScanStep::make('req')->repeat(2),
            ],
        );

        $unknown = $engine->handleScan('missing', 'X', ScanInput::Camera, []);
        $this->assertFalse($unknown->scan->passes);
        $this->assertNull($unknown->step);

        $optFinished = $engine->finishStep('opt', []);
        $this->assertTrue($optFinished->finished);
        $this->assertSame('req', $optFinished->nextStep);

        $under = $engine->finishStep('req', ['req' => ['ONE']]);
        $this->assertFalse($under->scan->passes);
        $this->assertSame('req', $under->nextStep);

        $over = $engine->finishStep('req', ['req' => ['1', '2', '3']]);
        $this->assertFalse($over->scan->passes);
        $this->assertSame('req', $over->nextStep);

        $badRemove = $engine->removeStepCode('missing', 0, []);
        $this->assertFalse($badRemove->scan->passes);
        $this->assertNull($badRemove->step);
    }

    public function test_frame_scans_match_out_of_order_codes_respect_optional_and_fill_repeats(): void
    {
        $accepted = [];
        $rejected = [];
        $completed = null;

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('opt')->optional()->validateUsing(fn (string $code): bool => str_starts_with($code, 'OPT-')),
                ScanStep::make('po')->validateUsing(fn (string $code): bool|string => str_starts_with($code, 'PO-') ?: 'Invalid PO'),
                ScanStep::make('serials')->repeat(2)->validateUsing(fn (string $code): bool|string => str_starts_with($code, 'SN-') ?: 'Invalid SN'),
            ],
            onStepAccepted: function (ScanResult $result, string $step) use (&$accepted): void {
                $accepted[] = [$step, $result->code];
            },
            onStepRejected: function (ScanResult $result, string $step) use (&$rejected): void {
                $rejected[] = [$step, $result->code];
            },
            onSequenceCompleted: function (array $values) use (&$completed): ?bool {
                $completed = $values;

                return null;
            },
        );

        // Out-of-order codes in one frame: OPT-1 is matched before PO-1 even when PO-1 arrives first,
        // and SN-1 + SN-2 fill the repeat(2) step while SN-3 stays unused.
        $frame = $engine->handleFrameScans('opt', ['PO-1', 'SN-1', 'OPT-1', 'SN-2', 'SN-3'], ScanInput::Camera, []);
        $this->assertTrue($frame['passes']);
        $this->assertTrue($frame['completed']);
        $this->assertSame([
            ['step' => 'opt', 'code' => 'OPT-1', 'skipped' => []],
            ['step' => 'po', 'code' => 'PO-1', 'skipped' => []],
            ['step' => 'serials', 'code' => 'SN-1', 'skipped' => []],
            ['step' => 'serials', 'code' => 'SN-2', 'skipped' => []],
        ], $frame['accepted_steps']);
        $this->assertSame(['opt' => 'OPT-1', 'po' => 'PO-1', 'serials' => ['SN-1', 'SN-2']], $completed);
        $this->assertSame([], $rejected);
        $this->assertCount(4, $accepted);

        // Optional step skips when no candidate in the frame matches it directly.
        $skipped = $engine->handleFrameScans('opt', ['PO-2'], ScanInput::Camera, []);
        $this->assertTrue($skipped['passes']);
        $this->assertSame([['step' => 'po', 'code' => 'PO-2', 'skipped' => ['opt']]], $skipped['accepted_steps']);
        $this->assertSame('serials', $skipped['next_step']);

        // When zero candidates match, rejects once on the current step.
        $noneMatched = $engine->handleFrameScans('po', ['BAD-1', 'BAD-2'], ScanInput::Camera, []);
        $this->assertFalse($noneMatched['passes']);
        $this->assertSame('Invalid PO', $noneMatched['message']);
        $this->assertSame([['po', 'BAD-1']], $rejected);
    }

    public function test_frame_scans_match_repeat_codes_before_finish_code_and_evaluate_unmatched_once(): void
    {
        $validations = 0;
        $rejections = 0;

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('serials')
                    ->repeat()
                    ->validateUsing(function (string $code) use (&$validations): bool|string {
                        $validations++;

                        return str_starts_with($code, 'SN-') ?: 'Invalid SN';
                    }),
                ScanStep::make('bin')->validateUsing(fn (string $code): bool => str_starts_with($code, 'BIN-')),
            ],
            defaultFinishCode: 'DONE',
            onStepRejected: function () use (&$rejections): void {
                $rejections++;
            },
        );

        // Finish code arriving earlier in the frame than serials must not end the repeat step early.
        $finishedAfterItems = $engine->handleFrameScans('serials', ['DONE', 'SN-1', 'SN-2'], ScanInput::Camera, []);
        $this->assertTrue($finishedAfterItems['passes']);
        $this->assertTrue($finishedAfterItems['finished']);
        $this->assertSame('bin', $finishedAfterItems['next_step']);
        $this->assertSame(['serials' => ['SN-1', 'SN-2']], $finishedAfterItems['values']);
        $this->assertSame([
            ['step' => 'serials', 'code' => 'SN-1', 'skipped' => []],
            ['step' => 'serials', 'code' => 'SN-2', 'skipped' => []],
        ], $finishedAfterItems['accepted_steps']);

        // Single finish code uses the same accepted_steps rule as multi-code frames (does not list finish code as captured).
        $singleFinish = $engine->handleFrameScans('serials', ['DONE'], ScanInput::Camera, ['serials' => ['SN-9']]);
        $this->assertTrue($singleFinish['passes']);
        $this->assertTrue($singleFinish['finished']);
        $this->assertSame([], $singleFinish['accepted_steps']);

        // Unmatched frame evaluates each candidate exactly once and rejects once.
        $validations = 0;
        $rejections = 0;
        $unmatched = $engine->handleFrameScans('serials', ['BAD-1', 'BAD-2', 'BAD-3'], ScanInput::Camera, []);
        $this->assertFalse($unmatched['passes']);
        $this->assertSame(3, $validations);
        $this->assertSame(1, $rejections);

        // Oversized frames are deduplicated and capped.
        $validations = 0;
        $oversized = array_map(static fn (int $i): string => "BAD-{$i}", range(1, 80));
        $engine->handleFrameScans('serials', ['BAD-1', ...$oversized], ScanInput::Camera, []);
        $this->assertSame(50, $validations);
    }

    public function test_static_linearity_detection_covers_steps_and_continuous_mode(): void
    {
        $linear = new SequenceEngine(steps: [
            ScanStep::make('po')->validateUsing(['min:2']),
            ScanStep::make('operator')->sticky(),
            ScanStep::make('sku')->optional(false)->gs1(),
        ]);

        $this->assertTrue($linear->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: []))->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po')], isContinuous: true))->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('opt')->optional()]))->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('opt')->optional(fn (): bool => false)]))->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('cond')->when(fn (): bool => true)]))->isStaticallyLinear());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('serials')->repeat(2)]))->isStaticallyLinear());
    }

    public function test_deferred_completion_waits_for_complete_deferred_and_handles_missing_steps(): void
    {
        $completions = [];

        $engine = new SequenceEngine(
            steps: [
                ScanStep::make('po'),
                ScanStep::make('sku'),
            ],
            validateAllUsing: fn (array $values): ?string => ($values['po'] ?? '') === 'PO-BAD' ? 'Bad batch' : null,
            onSequenceCompleted: function (array $values) use (&$completions): bool {
                $completions[] = $values;

                return true;
            },
        );

        $deferred = $engine->handleScan('po', 'PO-1', ScanInput::Hardware, ['sku' => 'SKU-1'], deferCompletion: true);
        $this->assertTrue($deferred->scan->passes);
        $this->assertFalse($deferred->completed);
        $this->assertTrue($deferred->deferredCompletion);
        $this->assertTrue($deferred->toClient()['deferred_completion']);
        $this->assertSame([], $completions);

        $incomplete = $engine->completeDeferred(['po' => 'PO-1']);
        $this->assertFalse($incomplete->completed);
        $this->assertSame('sku', $incomplete->nextStep);
        $this->assertSame([], $completions);

        $invalid = $engine->completeDeferred(['po' => 'PO-BAD', 'sku' => 'SKU-1']);
        $this->assertFalse($invalid->scan->passes);
        $this->assertSame('sku', $invalid->invalidStep);
        $this->assertSame([], $completions);

        $done = $engine->completeDeferred(['po' => 'PO-1', 'sku' => 'SKU-1']);
        $this->assertTrue($done->completed);
        $this->assertTrue($done->submitted);
        $this->assertSame([['po' => 'PO-1', 'sku' => 'SKU-1']], $completions);
    }

    public function test_offline_queue_eligibility_allows_static_optional_and_open_ended_repeat_and_blocks_dynamic_steps(): void
    {
        $countedRepeat = new SequenceEngine(steps: [
            ScanStep::make('po')->validateUsing(['min:2']),
            ScanStep::make('serials')->repeat(3)->finishWith('DONE')->onRepeatComplete(RepeatComplete::Wait),
        ]);

        $this->assertTrue($countedRepeat->supportsOfflineQueue());
        $this->assertFalse($countedRepeat->isStaticallyLinear());

        $this->assertTrue((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('serials')->repeat()]))->supportsOfflineQueue());
        $this->assertTrue((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('opt')->optional(), ScanStep::make('serials')->repeat(2)]))->supportsOfflineQueue());
        $this->assertTrue((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('opt')->optional(false)]))->supportsOfflineQueue());
        $this->assertTrue((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('serials')->repeat()->optional()]))->supportsOfflineQueue());

        $this->assertFalse((new SequenceEngine(steps: []))->supportsOfflineQueue());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('serials')->repeat(2)], isContinuous: true))->supportsOfflineQueue());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('serials')->repeat(fn (array $values): int => 2)]))->supportsOfflineQueue());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('opt')->optional(fn (): bool => false), ScanStep::make('serials')->repeat(2)]))->supportsOfflineQueue());
        $this->assertFalse((new SequenceEngine(steps: [ScanStep::make('po'), ScanStep::make('cond')->when(fn (): bool => true), ScanStep::make('serials')->repeat(2)]))->supportsOfflineQueue());
    }

    public function test_deferred_completion_applies_to_counted_repeat_and_finish_step(): void
    {
        $completions = [];

        $advanceEngine = new SequenceEngine(
            steps: [
                ScanStep::make('serials')->repeat(2),
                ScanStep::make('po'),
            ],
            onSequenceCompleted: function (array $values) use (&$completions): bool {
                $completions[] = $values;

                return true;
            },
        );

        $deferred = $advanceEngine->handleScan('serials', 'SN-2', ScanInput::Hardware, ['po' => 'PO-1', 'serials' => ['SN-1']], deferCompletion: true);
        $this->assertTrue($deferred->scan->passes);
        $this->assertFalse($deferred->completed);
        $this->assertTrue($deferred->deferredCompletion);
        $this->assertSame([], $completions);

        $waitEngine = new SequenceEngine(
            steps: [
                ScanStep::make('serials')->repeat(2)->onRepeatComplete(RepeatComplete::Wait)->finishWith('DONE'),
                ScanStep::make('po'),
            ],
            onSequenceCompleted: function (array $values) use (&$completions): bool {
                $completions[] = $values;

                return true;
            },
        );

        $deferredFinishCode = $waitEngine->handleScan('serials', 'DONE', ScanInput::Hardware, ['po' => 'PO-1', 'serials' => ['SN-1', 'SN-2']], deferCompletion: true);
        $this->assertTrue($deferredFinishCode->scan->passes);
        $this->assertTrue($deferredFinishCode->finished);
        $this->assertFalse($deferredFinishCode->completed);
        $this->assertTrue($deferredFinishCode->deferredCompletion);
        $this->assertSame([], $completions);

        $deferredFinishButton = $waitEngine->finishStep('serials', ['po' => 'PO-1', 'serials' => ['SN-1', 'SN-2']], deferCompletion: true);
        $this->assertTrue($deferredFinishButton->scan->passes);
        $this->assertTrue($deferredFinishButton->finished);
        $this->assertFalse($deferredFinishButton->completed);
        $this->assertTrue($deferredFinishButton->deferredCompletion);
        $this->assertSame([], $completions);
    }
}
