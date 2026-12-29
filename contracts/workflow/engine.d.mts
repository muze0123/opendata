export function validateDefinition<T extends object>(definition: T, complete?: boolean): void;

export function start<T extends { nodes: readonly object[] }>(
  definition: T,
  context: Record<string, unknown>,
  actor: string,
): {
  id: string;
  definition: T;
  status: 'running' | 'completed';
  tasks: { id: string; node: T['nodes'][number]; assignees: string[]; status: string }[];
};

export function normalizeFormContext(fields: readonly object[], context: Record<string, unknown>): Record<string, unknown>;
