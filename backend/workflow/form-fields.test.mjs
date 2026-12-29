import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTree, evaluate, start } from './engine.mjs';
import { formFields } from './registry.mjs';
import { compileDefinition } from './warmflow.mjs';
const leaf = (field, operator, value) => ({ field: `form.${field}`, operator, value });
const tree = (...children) => ({ logic: 'and', children });
const definition = (platformCode, formCode) => ({ id: 'fields-test', name: 'Fields', type: 'normal', description: '', platformCode, formCode, enabled: true, revision: 1, nodes: [] });
test('business metadata isolates forms and validates operators and values', () => {
  const fields = formFields(definition('hmg','task-fill-template'));
  validateTree(tree(leaf('type','in',['vehicle','technical'])), 'normal', 1, fields);
  assert.throws(() => validateTree(tree(leaf('type','gt','vehicle')), 'normal', 1, fields), /conditions/);
  assert.throws(() => validateTree(tree(leaf('type','eq','INVALID')), 'normal', 1, fields), /conditions/);
  assert.throws(() => validateTree(tree(leaf('certificateNo','eq','x')), 'normal', 1, fields), /conditions/);
  const vehicle = formFields(definition('opendata','vehicle'));
  validateTree(tree(leaf('production','eq',false), leaf('effective','gte','2026-12-01')), 'normal', 1, vehicle);
  assert.throws(() => validateTree(tree(leaf('effective','eq','2026-02-31')), 'normal', 1, vehicle), /conditions/);
  assert.throws(() => validateTree(tree(leaf('production','eq','false')), 'normal', 1, vehicle), /conditions/);
});
test('typed form values are normalized and preserved in instance snapshot', () => {
  const def = definition('opendata','vehicle');
  def.formFields = formFields(def);
  const instance = start(def, { formData: { production: false, effective: '2026-12-01', code: 'VIN-001' } }, 'u-admin');
  assert.equal(evaluate(tree(leaf('production','eq',false), leaf('effective','gte','2026-11-01'), leaf('code','contains','VIN')), instance.context), true);
  assert.equal(evaluate(tree(leaf('code','notContains','ABC')), instance.context), true);
  assert.equal(evaluate(tree(leaf('description','empty','')), instance.context), true);
  assert.equal(evaluate(tree(leaf('description','ne','anything')), instance.context), false);
  assert.throws(() => start(def, { formData: { production: 'false' } }, 'u-admin'), /formData/);
  assert.throws(() => start(def, { formData: { effective: 'bad-date' } }, 'u-admin'), /formData/);
  def.formFields[0].name = 'Changed';
  assert.notEqual(instance.definition.formFields[0].name, 'Changed');
});
test('eCOC VIN metadata resolves real scalar fields and keeps whole order isolated', () => {
  const def = definition('ecoc','vin-review');
  const fields = formFields(def);
  assert.ok(fields.length > 100);
  assert.equal(fields.find(f => f.code === 'CocDataGroup.VehicleIdentificationNumber').maxLength, 17);
  const instance = start(def, { formData: { CocDataGroup: { VehicleIdentificationNumber: '12345678901234567' } } }, 'u-admin');
  assert.equal(instance.context.formData['CocDataGroup.VehicleIdentificationNumber'], '12345678901234567');
  assert.equal(formFields(definition('ecoc','whole-order-review')).some(f => f.code.includes('VehicleIdentificationNumber')), false);
});
test('native compiler generates safe business map expressions', () => {
  const def = definition('opendata','vehicle');
  def.nodes = [{ id:'split',kind:'condition',branches:[
    { id:'first',priority:1,fallback:false,condition:tree(leaf('production','eq',false),leaf('code','contains',"O'Neil")),nodes:[] },
    { id:'second',priority:2,fallback:false,condition:tree(leaf('effective','gte','2026-12-01')),nodes:[] },
    { id:'fallback',priority:3,fallback:true,nodes:[] },
  ] }];
  const model=compileDefinition(def);
  const expression=model.nodeList.find(n=>n.nodeCode==='split').skipList[0].skipCondition;
  assert.ok(expression.includes("#formData['production'] == false"));
  assert.ok(expression.includes("#formData['code'].contains('O''Neil')"));
});

test('HMG template conditions accept current vehicle groups and both country representations', () => {
 const fields=formFields(definition('hmg','task-fill-template'));
 const country=fields.find(field=>field.code==='country');
 const vehicle=fields.find(field=>field.code==='vehicleType');
 assert.deepEqual(vehicle.options.map(option=>option.value),['m1n1','n2n3','m2m3']);
 assert.ok(country.options.some(option=>option.value==='CN'));
 assert.ok(country.options.some(option=>option.value==='china'));
 assert.ok(country.options.some(option=>option.value==='eu'));
 validateTree(tree(leaf('country','eq','CN'),leaf('vehicleType','eq','m1n1')),'normal',1,fields);
 const instance=start({...definition('hmg','task-fill-template'),formFields:fields},{formData:{country:'CN',vehicleType:'m1n1',region:'asia'}},'u-admin');
 assert.equal(evaluate(tree(leaf('country','eq','CN'),leaf('vehicleType','eq','m1n1')),instance.context),true);
});
