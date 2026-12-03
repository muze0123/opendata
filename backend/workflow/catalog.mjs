import { DomainError } from './engine.mjs';
import { platforms } from './registry.mjs';
export { platforms } from './registry.mjs';
export function validateBinding(definition) {
  if (!platforms.find(platform => platform.code === definition.platformCode)?.forms.some(form => form.code === definition.formCode)) throw new DomainError('binding');
}
export function assertUniqueBinding(definition, definitions) {
  if (definitions.some(other => other.id !== definition.id && other.enabled && other.platformCode === definition.platformCode && other.formCode === definition.formCode)) throw new DomainError('bindingConflict');
}
