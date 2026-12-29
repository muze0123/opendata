import { formFields } from './registry.mjs';
import { start as startWorkflow, validateDefinition as validateWorkflow } from '../../contracts/workflow/engine.mjs';

export * from '../../contracts/workflow/engine.mjs';

export function validateDefinition(definition, complete = true) {
  return validateWorkflow(definition, complete, definition.formFields ?? formFields(definition));
}

export function start(definition, context, actor) {
  return startWorkflow(definition, context, actor, definition.formFields ?? formFields(definition));
}
