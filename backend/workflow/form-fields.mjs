import { readFileSync } from 'node:fs';
const hmgOptions = JSON.parse(readFileSync(new URL('./schemas/hmg-options.json', import.meta.url), 'utf8'));
const ecocVin = JSON.parse(readFileSync(new URL('./schemas/ecoc-vin.json', import.meta.url), 'utf8'));
// Integration metadata derived from the applications' business record models.
// Codes are payload keys; labels must never be used as routing or comparison values.
const text = (code, name, nameEn, extra = {}) => ({ code, name, nameEn, type: 'text', ...extra });
const date = (code, name, nameEn) => ({ code, name, nameEn, type: 'date' });
const enumeration = (code, name, nameEn, values, labels) => ({ code, name, nameEn, type: 'enum', options: values.map((value, i) => ({ value, label: labels[i] })) });
const status = () => enumeration('status', '状态', 'Status', ['submitting', 'reviewing', 'completed', 'rejected', 'withdrawn'], ['待提交', '审批中', '已完成', '已驳回', '已撤回']);
const fields = {
  'opendata/regulation': [text('code','法规编号','Regulation number'), text('name','法规名称','Regulation name'), text('region','适用区域','Region'), text('country','适用国家','Country'), date('date','发布日期','Publication date'), text('version','版本号','Version'), status(), text('note','备注','Note'), text('creator','创建人','Created by'), text('updater','更新人','Updated by')],
  'opendata/certificate': [text('code','证书编号','Certificate number'), text('name','证书名称','Certificate name'), text('project','关联项目','Project'), text('regulation','法规编号','Regulation number'), text('issuer','签发机构','Issuer'), text('authority','认证机构','Certification authority'), date('issued','签发日期','Issue date'), date('expires','有效期至','Expiry date'), enumeration('status','状态','Status',['draft','reviewing','completed','rejected'],['草稿','审批中','已完成','已驳回'])],
  'opendata/part': [text('code','零部件编号','Part number'), text('name','零部件名称','Part name',{maxLength:100}), text('regulationCode','法规编号','Regulation number'), text('certificateNo','零部件证书编号','Certificate number',{maxLength:100}), text('certificateVersion','零部件证书版本号','Certificate version',{maxLength:20}), date('issueDate','签发日期','Issue date'), text('issuer','签发机构','Issuer',{maxLength:100}), text('agency','认证机构','Certification authority',{maxLength:100}), date('validUntil','有效期至','Expiry date'), text('model','型号','Model',{maxLength:100}), text('versionNote','版本说明','Version note',{maxLength:200}), status()],
  'opendata/vehicle': [text('code','车辆编号','Vehicle number'), text('directory','所属目录','Directory'), {code:'production',name:'量产车辆',nameEn:'Production vehicle',type:'boolean'}, date('effective','生效日期','Effective date'), text('region','适用区域','Region'), text('owner','负责人','Owner'), text('description','描述','Description')],
  'opendata/task-center': [
    text('name','任务名称','Task name',{required:true,maxLength:50}),
    text('description','任务描述','Task description',{maxLength:200}),
    enumeration('priority','优先级','Priority',['low','medium','high','urgent'],['低','中','高','紧急']),
    enumeration('status','任务状态','Task status',['pending','in-progress','completed','rejected','recalled','cancelled'],['待处理','处理中','已完成','已驳回','已撤回','已作废']),
    text('deadline','截止时间','Deadline'),
    text('creator','创建人','Created by'),
    text('vehicle','车型','Vehicle model'),
  ],
  'opendata/activity-extension': [{code:'extensionDays',name:'延期天数',nameEn:'Extension days',type:'number',min:1,precision:0},text('activityId','安全活动编号','Activity ID')],
  'opendata/activity-risk': [text('riskDescription','风险描述','Risk description'),text('responsible','责任人','Responsible person'),text('activityId','安全活动编号','Activity ID')],
  'hmg/certificate-management': [text('name','任务名称','Task name'),text('project','项目编号','Project number'),text('regulation','法规编号','Regulation number'),text('number','证书编号','Certificate number'),text('issuer','签发机构','Issuer'),text('agency','认证机构','Certification authority'),date('issued','签发日期','Issue date'),date('expires','有效期至','Expiry date'),text('priority','优先级','Priority'),date('end','计划结束日期','Planned end date'),text('owner','负责人','Owner'),text('reviewer','审批人','Reviewer'),text('opinion','审批意见','Opinion')],
  'hmg/task-fill-template': [text('name','模版名称','Template name'),enumeration('type','模版类型','Template type',['vehicle','technical','testing','report','certificate'],['车型配置','技术资料','测试记录','报告','证书']),text('description','模版描述','Description'),text('regulation','法规编号','Regulation number'),text('region','适用区域','Region'),text('country','适用国家','Country'),enumeration('vehicleType','适用车辆类型','Vehicle type',['car','truck'],['乘用车','商用车']),text('version','版本号','Version'),status(),text('submitter','提交人','Submitted by'),text('createdBy','创建人','Created by'),text('updatedBy','更新人','Updated by')],
  'hmg/document-export-template': [text('name','模版名称','Template name'),enumeration('kind','模版类型','Template type',['VEHICLE','TECHNICAL','TESTING','REPORT','CERTIFICATE'],['车型配置','技术资料','测试记录','报告','证书']),text('regulation','法规编号','Regulation number'),text('versionName','填写模版名称','Entry template name'),text('revision','版本号','Version'),text('fileName','文件名称','File name'),enumeration('status','状态','Status',['DRAFT','REVIEWING','COMPLETED','REJECTED','WITHDRAWN'],['草稿','审批中','已完成','已驳回','已撤回']),text('reviewer','审批人','Reviewer'),text('opinion','审批意见','Opinion'),text('createdBy','创建人','Created by'),text('updatedBy','更新人','Updated by')],
};
for (const field of fields['hmg/task-fill-template']) {
  const options = hmgOptions[{ region:'regions', country:'countries', vehicleType:'vehicleTypes' }[field.code]];
  if (options) Object.assign(field, { type:'enum', options });
}
fields['hmg/certificate-management'].push(enumeration('status','任务状态','Task status',['pending','submitting','active','reviewing','completed','rejected','withdrawn','voided'],['未开始','待提交','进行中','审批中','已完成','已驳回','已撤回','已作废']));
fields['ecoc/vin-review'] = ecocVin.fields;
fields['ecoc/whole-order-review'] = [text('name','任务名称','Task name'),text('creator','创建人','Created by'),text('productionOwner','生产填报负责人','Production owner'),text('salesOwner','销售填报负责人','Sales owner'),text('status','任务状态','Task status')];
export function defaultFormFields(platform, form) { return structuredClone(fields[`${platform}/${form}`] ?? []); }
export const FIELD_OPERATORS = {
  text: ['eq','ne','contains','notContains','empty','notEmpty'],
  number: ['eq','ne','gt','gte','lt','lte','empty','notEmpty'],
  date: ['eq','ne','gt','gte','lt','lte','empty','notEmpty'],
  enum: ['eq','ne','in','notIn','empty','notEmpty'],
  boolean: ['eq','ne','empty','notEmpty'],
};
