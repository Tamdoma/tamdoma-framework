/**
 * SPAWN GATE RULE
 * Priority: 40 (Advisory)
 *
 * Enforces deterministic user confirmation for spawning skills.
 * Requires user PROCEED confirmation before spawning - the handoff's
 * `user_confirmation.proceed: true` field is NOT sufficient; the user
 * must actually type PROCEED in chat (detected by UserPromptSubmit).
 *
 * This prevents the orchestrator from bypassing confirmation by
 * directly writing `proceed: true` to handoff JSON.
 */

import { makeRuleResult, pushBlock, pushNotice } from '../../hook-logger';
import { isTamdomaSkill } from '../normalize';
import type { NormalizedInvocation, EnforcementContext, RuleResult } from '../../../types';
import { issueIntentGate, consumeIntentGate, getPendingIntentGate, getSpawnOverride, clearSpawnOverride } from '../../hook-state';

const rule = {
  id: 'spawn-gate',
  appliesTo: {
    tools: ['Task'],
    phase: 'pre' as const
  },

  run(invocation: NormalizedInvocation, ctx: EnforcementContext): RuleResult {
    const result = makeRuleResult();

    // Only applies to Task tool with tamdoma skills
    if (invocation.tool !== 'Task' || !isTamdomaSkill(invocation)) {
      return result;
    }

    const taskContent = invocation.taskPrompt || '';
    const skill = invocation.skillName!;

    // Check for overrides (escape hatch for testing/debugging)
    // SECURITY: Spawn override is ONLY accepted from hook-state (set by UserPromptSubmit).
    // Task prompt content scanning is NOT accepted — prevents LLM self-bypass.
    const spawnOverride = getSpawnOverride();
    const hasValidHandoff = !!invocation.handoff;

    if (spawnOverride) {
      clearSpawnOverride(); // One-shot: consume after use
      pushNotice(result, 'spawn-override', 'Spawn override active (set by user) - bypassing confirmation');
      return result;
    }

    // =========================================================================
    // DETERMINISTIC CONFIRMATION CHECK (for handoff-based spawns)
    //
    // Handoff may contain user_confirmation.proceed: true, but we VERIFY
    // that confirmation came from user via intent gate system. The handoff
    // field is NOT trusted - only the user typing PROCEED is authoritative.
    // =========================================================================

    if (hasValidHandoff) {
      const handoff = invocation.handoff as Record<string, unknown>;
      const work = handoff.work as Record<string, unknown> | undefined;
      const batchId = (work?.batchId || handoff.batchId || null) as string | null;

      // Try to consume an intent gate (user must have typed PROCEED)
      const consumeResult = consumeIntentGate({ skill, batchId });

      if (consumeResult.ok && consumeResult.gate) {
        // Valid confirmation found - allow spawn
        pushNotice(result, 'spawn-confirmed',
          `Spawn confirmed by user at ${consumeResult.gate.confirmedAt ? new Date(consumeResult.gate.confirmedAt).toISOString() : 'unknown'}`);

        return result;
      }

      // No valid confirmation - check if gate was already issued and is pending
      const pendingGate = getPendingIntentGate();

      if (pendingGate && pendingGate.scope?.skill?.toLowerCase() === skill.toLowerCase()) {
        // Gate exists but not confirmed - user hasn't typed PROCEED yet
        const pendingAlias = pendingGate.alias || '';
        const instruction = pendingAlias
          ? `Type PROCEED ${pendingAlias} to continue`
          : 'Type PROCEED to continue';

        pushBlock(result, 'spawn-confirmation-required',
          `Spawn blocked: ${instruction} before spawning ${skill}.`,
          { skill, gateId: pendingGate.id, alias: pendingAlias });
        return result;
      }

      // No gate exists yet - issue one and block
      const batchSize = (work?.items as unknown[])?.length || 1;
      const newGate = issueIntentGate({
        kind: 'spawn',
        scope: { skill, batchId },
        consumeLimit: batchId ? batchSize : 1
      });

      const newGateAlias = newGate.alias || '';
      const instruction = newGateAlias
        ? `Type PROCEED ${newGateAlias} to spawn all ${batchSize} items`
        : 'Type PROCEED to continue';

      pushBlock(result, 'spawn-confirmation-required',
        `Spawn blocked: present the input checklist, then wait for explicit user authority. ${instruction}.`,
        { skill, gateId: newGate.id, alias: newGateAlias });
      return result;
    }

    // No handoff and no override - if skill was detected from text, handoff-schema
    // (priority 20) already blocked before spawn-gate runs. If no skill detected,
    // this is a non-framework Task.
    return result;
  }
};

export default rule;
