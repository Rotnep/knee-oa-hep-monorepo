import type { ConditionPlugin } from "./types";

const conditionRegistry = new Map<string, ConditionPlugin>();

export function registerCondition(plugin: ConditionPlugin): void {
  if (!plugin || !plugin.conditionId || !plugin.conditionId.trim()) {
    throw new Error("ConditionPlugin must specify a non-empty conditionId.");
  }
  conditionRegistry.set(plugin.conditionId, plugin);
}

export function getConditionPlugin(conditionId: string): ConditionPlugin {
  const plugin = conditionRegistry.get(conditionId);
  if (!plugin) {
    const available = Array.from(conditionRegistry.keys());
    const availableText = available.length > 0 ? available.join(", ") : "(none)";
    throw new Error(
      `Condition plugin "${conditionId}" is not registered. Registered conditions: ${availableText}. Call registerCondition() first.`
    );
  }
  return plugin;
}

export function listRegisteredConditions(): ConditionPlugin[] {
  return Array.from(conditionRegistry.values());
}

export function hasConditionPlugin(conditionId: string): boolean {
  return conditionRegistry.has(conditionId);
}
