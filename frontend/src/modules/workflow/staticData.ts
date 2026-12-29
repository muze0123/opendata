import type { WorkflowPlatform } from "./data/model";

/** 静态演示用的平台/表单目录，逐字段复制自后端 registry.mjs 的 defaults。 */
export const platforms: WorkflowPlatform[] = [
  {
    "code": "opendata",
    "name": "OpenData",
    "forms": [
      {
        "code": "regulation",
        "name": "法规",
        "nameEn": "Regulation",
        "fields": [
          {
            "code": "code",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "name",
            "name": "法规名称",
            "nameEn": "Regulation name",
            "type": "text"
          },
          {
            "code": "region",
            "name": "适用区域",
            "nameEn": "Region",
            "type": "text"
          },
          {
            "code": "country",
            "name": "适用国家",
            "nameEn": "Country",
            "type": "text"
          },
          {
            "code": "date",
            "name": "发布日期",
            "nameEn": "Publication date",
            "type": "date"
          },
          {
            "code": "version",
            "name": "版本号",
            "nameEn": "Version",
            "type": "text"
          },
          {
            "code": "status",
            "name": "状态",
            "nameEn": "Status",
            "type": "enum",
            "options": [
              {
                "value": "submitting",
                "label": "待提交"
              },
              {
                "value": "reviewing",
                "label": "审批中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              },
              {
                "value": "withdrawn",
                "label": "已撤回"
              }
            ]
          },
          {
            "code": "note",
            "name": "备注",
            "nameEn": "Note",
            "type": "text"
          },
          {
            "code": "creator",
            "name": "创建人",
            "nameEn": "Created by",
            "type": "text"
          },
          {
            "code": "updater",
            "name": "更新人",
            "nameEn": "Updated by",
            "type": "text"
          }
        ]
      },
      {
        "code": "certificate",
        "name": "证书",
        "nameEn": "Certificate",
        "fields": [
          {
            "code": "code",
            "name": "证书编号",
            "nameEn": "Certificate number",
            "type": "text"
          },
          {
            "code": "name",
            "name": "证书名称",
            "nameEn": "Certificate name",
            "type": "text"
          },
          {
            "code": "project",
            "name": "关联项目",
            "nameEn": "Project",
            "type": "text"
          },
          {
            "code": "regulation",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "issuer",
            "name": "签发机构",
            "nameEn": "Issuer",
            "type": "text"
          },
          {
            "code": "authority",
            "name": "认证机构",
            "nameEn": "Certification authority",
            "type": "text"
          },
          {
            "code": "issued",
            "name": "签发日期",
            "nameEn": "Issue date",
            "type": "date"
          },
          {
            "code": "expires",
            "name": "有效期至",
            "nameEn": "Expiry date",
            "type": "date"
          },
          {
            "code": "status",
            "name": "状态",
            "nameEn": "Status",
            "type": "enum",
            "options": [
              {
                "value": "draft",
                "label": "草稿"
              },
              {
                "value": "reviewing",
                "label": "审批中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              }
            ]
          }
        ]
      },
      {
        "code": "part",
        "name": "零部件",
        "nameEn": "Part",
        "fields": [
          {
            "code": "code",
            "name": "零部件编号",
            "nameEn": "Part number",
            "type": "text"
          },
          {
            "code": "name",
            "name": "零部件名称",
            "nameEn": "Part name",
            "type": "text",
            "maxLength": 100
          },
          {
            "code": "regulationCode",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "certificateNo",
            "name": "零部件证书编号",
            "nameEn": "Certificate number",
            "type": "text",
            "maxLength": 200
          },
          {
            "code": "certificateVersion",
            "name": "零部件证书版本号",
            "nameEn": "Certificate version",
            "type": "text",
            "maxLength": 200
          },
          {
            "code": "issueDate",
            "name": "签发日期",
            "nameEn": "Issue date",
            "type": "date"
          },
          {
            "code": "issuer",
            "name": "签发机构",
            "nameEn": "Issuer",
            "type": "text",
            "maxLength": 100
          },
          {
            "code": "agency",
            "name": "认证机构",
            "nameEn": "Certification authority",
            "type": "text",
            "maxLength": 100
          },
          {
            "code": "validUntil",
            "name": "有效期至",
            "nameEn": "Expiry date",
            "type": "date"
          },
          {
            "code": "model",
            "name": "型号",
            "nameEn": "Model",
            "type": "text",
            "maxLength": 100
          },
          {
            "code": "versionNote",
            "name": "版本说明",
            "nameEn": "Version note",
            "type": "text",
            "maxLength": 200
          },
          {
            "code": "status",
            "name": "状态",
            "nameEn": "Status",
            "type": "enum",
            "options": [
              {
                "value": "submitting",
                "label": "待提交"
              },
              {
                "value": "reviewing",
                "label": "审批中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              },
              {
                "value": "withdrawn",
                "label": "已撤回"
              }
            ]
          }
        ]
      },
      {
        "code": "vehicle",
        "name": "车型车辆",
        "nameEn": "Vehicle",
        "fields": [
          {
            "code": "code",
            "name": "车辆编号",
            "nameEn": "Vehicle number",
            "type": "text"
          },
          {
            "code": "directory",
            "name": "所属目录",
            "nameEn": "Directory",
            "type": "text"
          },
          {
            "code": "production",
            "name": "量产车辆",
            "nameEn": "Production vehicle",
            "type": "boolean"
          },
          {
            "code": "effective",
            "name": "生效日期",
            "nameEn": "Effective date",
            "type": "date"
          },
          {
            "code": "region",
            "name": "适用区域",
            "nameEn": "Region",
            "type": "text"
          },
          {
            "code": "owner",
            "name": "负责人",
            "nameEn": "Owner",
            "type": "text"
          },
          {
            "code": "description",
            "name": "描述",
            "nameEn": "Description",
            "type": "text"
          }
        ]
      },
      {
        "code": "task-center",
        "name": "任务中心",
        "nameEn": "Task center",
        "fields": [
          {
            "code": "name",
            "name": "任务名称",
            "nameEn": "Task name",
            "type": "text",
            "required": true,
            "maxLength": 200
          },
          {
            "code": "description",
            "name": "任务描述",
            "nameEn": "Task description",
            "type": "text",
            "maxLength": 200
          },
          {
            "code": "priority",
            "name": "优先级",
            "nameEn": "Priority",
            "type": "enum",
            "options": [
              {
                "value": "low",
                "label": "低"
              },
              {
                "value": "medium",
                "label": "中"
              },
              {
                "value": "high",
                "label": "高"
              },
              {
                "value": "urgent",
                "label": "紧急"
              }
            ]
          },
          {
            "code": "status",
            "name": "任务状态",
            "nameEn": "Task status",
            "type": "enum",
            "options": [
              {
                "value": "pending",
                "label": "待处理"
              },
              {
                "value": "in-progress",
                "label": "处理中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              },
              {
                "value": "recalled",
                "label": "已撤回"
              },
              {
                "value": "cancelled",
                "label": "已作废"
              }
            ]
          },
          {
            "code": "deadline",
            "name": "截止时间",
            "nameEn": "Deadline",
            "type": "text"
          },
          {
            "code": "creator",
            "name": "创建人",
            "nameEn": "Created by",
            "type": "text"
          },
          {
            "code": "vehicle",
            "name": "车型",
            "nameEn": "Vehicle model",
            "type": "text"
          }
        ]
      },
      {
        "code": "activity-extension",
        "name": "申请延期",
        "nameEn": "Extension request",
        "fields": [
          {
            "code": "extensionDays",
            "name": "延期天数",
            "nameEn": "Extension days",
            "type": "number",
            "min": 1,
            "precision": 0
          },
          {
            "code": "activityId",
            "name": "安全活动编号",
            "nameEn": "Activity ID",
            "type": "text"
          }
        ]
      },
      {
        "code": "activity-risk",
        "name": "添加风险",
        "nameEn": "Risk handling",
        "fields": [
          {
            "code": "riskDescription",
            "name": "风险描述",
            "nameEn": "Risk description",
            "type": "text"
          },
          {
            "code": "responsible",
            "name": "责任人",
            "nameEn": "Responsible person",
            "type": "text"
          },
          {
            "code": "activityId",
            "name": "安全活动编号",
            "nameEn": "Activity ID",
            "type": "text"
          }
        ]
      }
    ]
  },
  {
    "code": "hmg",
    "name": "HMG",
    "forms": [
      {
        "code": "certificate-management",
        "name": "证书管理",
        "nameEn": "Certificate management",
        "fields": [
          {
            "code": "name",
            "name": "任务名称",
            "nameEn": "Task name",
            "type": "text"
          },
          {
            "code": "project",
            "name": "项目编号",
            "nameEn": "Project number",
            "type": "text"
          },
          {
            "code": "regulation",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "number",
            "name": "证书编号",
            "nameEn": "Certificate number",
            "type": "text"
          },
          {
            "code": "issuer",
            "name": "签发机构",
            "nameEn": "Issuer",
            "type": "text"
          },
          {
            "code": "agency",
            "name": "认证机构",
            "nameEn": "Certification authority",
            "type": "text"
          },
          {
            "code": "issued",
            "name": "签发日期",
            "nameEn": "Issue date",
            "type": "date"
          },
          {
            "code": "expires",
            "name": "有效期至",
            "nameEn": "Expiry date",
            "type": "date"
          },
          {
            "code": "priority",
            "name": "优先级",
            "nameEn": "Priority",
            "type": "text"
          },
          {
            "code": "end",
            "name": "计划结束日期",
            "nameEn": "Planned end date",
            "type": "date"
          },
          {
            "code": "owner",
            "name": "负责人",
            "nameEn": "Owner",
            "type": "text"
          },
          {
            "code": "reviewer",
            "name": "审批人",
            "nameEn": "Reviewer",
            "type": "text"
          },
          {
            "code": "opinion",
            "name": "审批意见",
            "nameEn": "Opinion",
            "type": "text"
          },
          {
            "code": "status",
            "name": "任务状态",
            "nameEn": "Task status",
            "type": "enum",
            "options": [
              {
                "value": "pending",
                "label": "未开始"
              },
              {
                "value": "submitting",
                "label": "待提交"
              },
              {
                "value": "active",
                "label": "进行中"
              },
              {
                "value": "reviewing",
                "label": "审批中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              },
              {
                "value": "withdrawn",
                "label": "已撤回"
              },
              {
                "value": "voided",
                "label": "已作废"
              }
            ]
          }
        ]
      },
      {
        "code": "task-fill-template",
        "name": "任务填写模版",
        "nameEn": "Task entry template",
        "fields": [
          {
            "code": "name",
            "name": "模版名称",
            "nameEn": "Template name",
            "type": "text"
          },
          {
            "code": "type",
            "name": "模版类型",
            "nameEn": "Template type",
            "type": "enum",
            "options": [
              {
                "value": "vehicle",
                "label": "车型配置"
              },
              {
                "value": "technical",
                "label": "技术资料"
              },
              {
                "value": "testing",
                "label": "测试记录"
              },
              {
                "value": "report",
                "label": "报告"
              },
              {
                "value": "certificate",
                "label": "证书"
              }
            ]
          },
          {
            "code": "description",
            "name": "模版描述",
            "nameEn": "Description",
            "type": "text"
          },
          {
            "code": "regulation",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "region",
            "name": "适用区域",
            "nameEn": "Region",
            "type": "enum",
            "options": [
              {
                "value": "asia",
                "label": "亚洲",
                "labelEn": "Asia"
              },
              {
                "value": "europe",
                "label": "欧洲",
                "labelEn": "Europe"
              },
              {
                "value": "northAmerica",
                "label": "北美洲",
                "labelEn": "North America"
              },
              {
                "value": "southAmerica",
                "label": "南美洲",
                "labelEn": "South America"
              },
              {
                "value": "africa",
                "label": "非洲",
                "labelEn": "Africa"
              },
              {
                "value": "oceania",
                "label": "大洋洲",
                "labelEn": "Oceania"
              }
            ]
          },
          {
            "code": "country",
            "name": "适用国家",
            "nameEn": "Country",
            "type": "enum",
            "options": [
              {
                "value": "china",
                "label": "中国",
                "labelEn": "China"
              },
              {
                "value": "japan",
                "label": "日本",
                "labelEn": "Japan"
              },
              {
                "value": "korea",
                "label": "韩国",
                "labelEn": "South Korea"
              },
              {
                "value": "india",
                "label": "印度",
                "labelEn": "India"
              },
              {
                "value": "singapore",
                "label": "新加坡",
                "labelEn": "Singapore"
              },
              {
                "value": "thailand",
                "label": "泰国",
                "labelEn": "Thailand"
              },
              {
                "value": "malaysia",
                "label": "马来西亚",
                "labelEn": "Malaysia"
              },
              {
                "value": "indonesia",
                "label": "印度尼西亚",
                "labelEn": "Indonesia"
              },
              {
                "value": "vietnam",
                "label": "越南",
                "labelEn": "Vietnam"
              },
              {
                "value": "philippines",
                "label": "菲律宾",
                "labelEn": "Philippines"
              },
              {
                "value": "saudiArabia",
                "label": "沙特阿拉伯",
                "labelEn": "Saudi Arabia"
              },
              {
                "value": "unitedArabEmirates",
                "label": "阿联酋",
                "labelEn": "United Arab Emirates"
              },
              {
                "value": "turkey",
                "label": "土耳其",
                "labelEn": "Türkiye"
              },
              {
                "value": "germany",
                "label": "德国",
                "labelEn": "Germany"
              },
              {
                "value": "eu",
                "label": "欧盟",
                "labelEn": "European Union"
              },
              {
                "value": "france",
                "label": "法国",
                "labelEn": "France"
              },
              {
                "value": "uk",
                "label": "英国",
                "labelEn": "United Kingdom"
              },
              {
                "value": "italy",
                "label": "意大利",
                "labelEn": "Italy"
              },
              {
                "value": "spain",
                "label": "西班牙",
                "labelEn": "Spain"
              },
              {
                "value": "netherlands",
                "label": "荷兰",
                "labelEn": "Netherlands"
              },
              {
                "value": "sweden",
                "label": "瑞典",
                "labelEn": "Sweden"
              },
              {
                "value": "switzerland",
                "label": "瑞士",
                "labelEn": "Switzerland"
              },
              {
                "value": "poland",
                "label": "波兰",
                "labelEn": "Poland"
              },
              {
                "value": "belgium",
                "label": "比利时",
                "labelEn": "Belgium"
              },
              {
                "value": "austria",
                "label": "奥地利",
                "labelEn": "Austria"
              },
              {
                "value": "usa",
                "label": "美国",
                "labelEn": "United States"
              },
              {
                "value": "canada",
                "label": "加拿大",
                "labelEn": "Canada"
              },
              {
                "value": "mexico",
                "label": "墨西哥",
                "labelEn": "Mexico"
              },
              {
                "value": "brazil",
                "label": "巴西",
                "labelEn": "Brazil"
              },
              {
                "value": "argentina",
                "label": "阿根廷",
                "labelEn": "Argentina"
              },
              {
                "value": "chile",
                "label": "智利",
                "labelEn": "Chile"
              },
              {
                "value": "colombia",
                "label": "哥伦比亚",
                "labelEn": "Colombia"
              },
              {
                "value": "egypt",
                "label": "埃及",
                "labelEn": "Egypt"
              },
              {
                "value": "southAfrica",
                "label": "南非",
                "labelEn": "South Africa"
              },
              {
                "value": "nigeria",
                "label": "尼日利亚",
                "labelEn": "Nigeria"
              },
              {
                "value": "kenya",
                "label": "肯尼亚",
                "labelEn": "Kenya"
              },
              {
                "value": "morocco",
                "label": "摩洛哥",
                "labelEn": "Morocco"
              },
              {
                "value": "australia",
                "label": "澳大利亚",
                "labelEn": "Australia"
              },
              {
                "value": "newZealand",
                "label": "新西兰",
                "labelEn": "New Zealand"
              },
              {
                "value": "AF",
                "label": "阿富汗",
                "labelEn": "Afghanistan"
              },
              {
                "value": "AM",
                "label": "亚美尼亚",
                "labelEn": "Armenia"
              },
              {
                "value": "AZ",
                "label": "阿塞拜疆",
                "labelEn": "Azerbaijan"
              },
              {
                "value": "BH",
                "label": "巴林",
                "labelEn": "Bahrain"
              },
              {
                "value": "BD",
                "label": "孟加拉国",
                "labelEn": "Bangladesh"
              },
              {
                "value": "BT",
                "label": "不丹",
                "labelEn": "Bhutan"
              },
              {
                "value": "BN",
                "label": "文莱",
                "labelEn": "Brunei"
              },
              {
                "value": "KH",
                "label": "柬埔寨",
                "labelEn": "Cambodia"
              },
              {
                "value": "CN",
                "label": "中国",
                "labelEn": "China"
              },
              {
                "value": "CY",
                "label": "塞浦路斯",
                "labelEn": "Cyprus"
              },
              {
                "value": "GE",
                "label": "格鲁吉亚",
                "labelEn": "Georgia"
              },
              {
                "value": "IN",
                "label": "印度",
                "labelEn": "India"
              },
              {
                "value": "ID",
                "label": "印度尼西亚",
                "labelEn": "Indonesia"
              },
              {
                "value": "IR",
                "label": "伊朗",
                "labelEn": "Iran"
              },
              {
                "value": "IQ",
                "label": "伊拉克",
                "labelEn": "Iraq"
              },
              {
                "value": "IL",
                "label": "以色列",
                "labelEn": "Israel"
              },
              {
                "value": "JP",
                "label": "日本",
                "labelEn": "Japan"
              },
              {
                "value": "JO",
                "label": "约旦",
                "labelEn": "Jordan"
              },
              {
                "value": "KZ",
                "label": "哈萨克斯坦",
                "labelEn": "Kazakhstan"
              },
              {
                "value": "KW",
                "label": "科威特",
                "labelEn": "Kuwait"
              },
              {
                "value": "KG",
                "label": "吉尔吉斯斯坦",
                "labelEn": "Kyrgyzstan"
              },
              {
                "value": "LA",
                "label": "老挝",
                "labelEn": "Laos"
              },
              {
                "value": "LB",
                "label": "黎巴嫩",
                "labelEn": "Lebanon"
              },
              {
                "value": "MY",
                "label": "马来西亚",
                "labelEn": "Malaysia"
              },
              {
                "value": "MV",
                "label": "马尔代夫",
                "labelEn": "Maldives"
              },
              {
                "value": "MN",
                "label": "蒙古",
                "labelEn": "Mongolia"
              },
              {
                "value": "MM",
                "label": "缅甸",
                "labelEn": "Myanmar (Burma)"
              },
              {
                "value": "NP",
                "label": "尼泊尔",
                "labelEn": "Nepal"
              },
              {
                "value": "KP",
                "label": "朝鲜",
                "labelEn": "North Korea"
              },
              {
                "value": "OM",
                "label": "阿曼",
                "labelEn": "Oman"
              },
              {
                "value": "PK",
                "label": "巴基斯坦",
                "labelEn": "Pakistan"
              },
              {
                "value": "PS",
                "label": "巴勒斯坦领土",
                "labelEn": "Palestinian Territories"
              },
              {
                "value": "PH",
                "label": "菲律宾",
                "labelEn": "Philippines"
              },
              {
                "value": "QA",
                "label": "卡塔尔",
                "labelEn": "Qatar"
              },
              {
                "value": "SA",
                "label": "沙特阿拉伯",
                "labelEn": "Saudi Arabia"
              },
              {
                "value": "SG",
                "label": "新加坡",
                "labelEn": "Singapore"
              },
              {
                "value": "KR",
                "label": "韩国",
                "labelEn": "South Korea"
              },
              {
                "value": "LK",
                "label": "斯里兰卡",
                "labelEn": "Sri Lanka"
              },
              {
                "value": "SY",
                "label": "叙利亚",
                "labelEn": "Syria"
              },
              {
                "value": "TW",
                "label": "台湾",
                "labelEn": "Taiwan"
              },
              {
                "value": "TJ",
                "label": "塔吉克斯坦",
                "labelEn": "Tajikistan"
              },
              {
                "value": "TH",
                "label": "泰国",
                "labelEn": "Thailand"
              },
              {
                "value": "TL",
                "label": "东帝汶",
                "labelEn": "Timor-Leste"
              },
              {
                "value": "TR",
                "label": "土耳其",
                "labelEn": "Türkiye"
              },
              {
                "value": "TM",
                "label": "土库曼斯坦",
                "labelEn": "Turkmenistan"
              },
              {
                "value": "AE",
                "label": "阿拉伯联合酋长国",
                "labelEn": "United Arab Emirates"
              },
              {
                "value": "UZ",
                "label": "乌兹别克斯坦",
                "labelEn": "Uzbekistan"
              },
              {
                "value": "VN",
                "label": "越南",
                "labelEn": "Vietnam"
              },
              {
                "value": "YE",
                "label": "也门",
                "labelEn": "Yemen"
              },
              {
                "value": "AL",
                "label": "阿尔巴尼亚",
                "labelEn": "Albania"
              },
              {
                "value": "AD",
                "label": "安道尔",
                "labelEn": "Andorra"
              },
              {
                "value": "AT",
                "label": "奥地利",
                "labelEn": "Austria"
              },
              {
                "value": "BY",
                "label": "白俄罗斯",
                "labelEn": "Belarus"
              },
              {
                "value": "BE",
                "label": "比利时",
                "labelEn": "Belgium"
              },
              {
                "value": "BA",
                "label": "波斯尼亚和黑塞哥维那",
                "labelEn": "Bosnia & Herzegovina"
              },
              {
                "value": "BG",
                "label": "保加利亚",
                "labelEn": "Bulgaria"
              },
              {
                "value": "HR",
                "label": "克罗地亚",
                "labelEn": "Croatia"
              },
              {
                "value": "CZ",
                "label": "捷克",
                "labelEn": "Czechia"
              },
              {
                "value": "DK",
                "label": "丹麦",
                "labelEn": "Denmark"
              },
              {
                "value": "EE",
                "label": "爱沙尼亚",
                "labelEn": "Estonia"
              },
              {
                "value": "FI",
                "label": "芬兰",
                "labelEn": "Finland"
              },
              {
                "value": "FR",
                "label": "法国",
                "labelEn": "France"
              },
              {
                "value": "DE",
                "label": "德国",
                "labelEn": "Germany"
              },
              {
                "value": "GR",
                "label": "希腊",
                "labelEn": "Greece"
              },
              {
                "value": "HU",
                "label": "匈牙利",
                "labelEn": "Hungary"
              },
              {
                "value": "IS",
                "label": "冰岛",
                "labelEn": "Iceland"
              },
              {
                "value": "IE",
                "label": "爱尔兰",
                "labelEn": "Ireland"
              },
              {
                "value": "IT",
                "label": "意大利",
                "labelEn": "Italy"
              },
              {
                "value": "LV",
                "label": "拉脱维亚",
                "labelEn": "Latvia"
              },
              {
                "value": "LI",
                "label": "列支敦士登",
                "labelEn": "Liechtenstein"
              },
              {
                "value": "LT",
                "label": "立陶宛",
                "labelEn": "Lithuania"
              },
              {
                "value": "LU",
                "label": "卢森堡",
                "labelEn": "Luxembourg"
              },
              {
                "value": "MT",
                "label": "马耳他",
                "labelEn": "Malta"
              },
              {
                "value": "MD",
                "label": "摩尔多瓦",
                "labelEn": "Moldova"
              },
              {
                "value": "MC",
                "label": "摩纳哥",
                "labelEn": "Monaco"
              },
              {
                "value": "ME",
                "label": "黑山",
                "labelEn": "Montenegro"
              },
              {
                "value": "NL",
                "label": "荷兰",
                "labelEn": "Netherlands"
              },
              {
                "value": "MK",
                "label": "北马其顿",
                "labelEn": "North Macedonia"
              },
              {
                "value": "NO",
                "label": "挪威",
                "labelEn": "Norway"
              },
              {
                "value": "PL",
                "label": "波兰",
                "labelEn": "Poland"
              },
              {
                "value": "PT",
                "label": "葡萄牙",
                "labelEn": "Portugal"
              },
              {
                "value": "RO",
                "label": "罗马尼亚",
                "labelEn": "Romania"
              },
              {
                "value": "RU",
                "label": "俄罗斯",
                "labelEn": "Russia"
              },
              {
                "value": "SM",
                "label": "圣马力诺",
                "labelEn": "San Marino"
              },
              {
                "value": "RS",
                "label": "塞尔维亚",
                "labelEn": "Serbia"
              },
              {
                "value": "SK",
                "label": "斯洛伐克",
                "labelEn": "Slovakia"
              },
              {
                "value": "SI",
                "label": "斯洛文尼亚",
                "labelEn": "Slovenia"
              },
              {
                "value": "ES",
                "label": "西班牙",
                "labelEn": "Spain"
              },
              {
                "value": "SE",
                "label": "瑞典",
                "labelEn": "Sweden"
              },
              {
                "value": "CH",
                "label": "瑞士",
                "labelEn": "Switzerland"
              },
              {
                "value": "UA",
                "label": "乌克兰",
                "labelEn": "Ukraine"
              },
              {
                "value": "GB",
                "label": "英国",
                "labelEn": "United Kingdom"
              },
              {
                "value": "VA",
                "label": "梵蒂冈",
                "labelEn": "Vatican City"
              },
              {
                "value": "AG",
                "label": "安提瓜和巴布达",
                "labelEn": "Antigua & Barbuda"
              },
              {
                "value": "BS",
                "label": "巴哈马",
                "labelEn": "Bahamas"
              },
              {
                "value": "BB",
                "label": "巴巴多斯",
                "labelEn": "Barbados"
              },
              {
                "value": "BZ",
                "label": "伯利兹",
                "labelEn": "Belize"
              },
              {
                "value": "CA",
                "label": "加拿大",
                "labelEn": "Canada"
              },
              {
                "value": "CR",
                "label": "哥斯达黎加",
                "labelEn": "Costa Rica"
              },
              {
                "value": "CU",
                "label": "古巴",
                "labelEn": "Cuba"
              },
              {
                "value": "DM",
                "label": "多米尼克",
                "labelEn": "Dominica"
              },
              {
                "value": "DO",
                "label": "多米尼加共和国",
                "labelEn": "Dominican Republic"
              },
              {
                "value": "SV",
                "label": "萨尔瓦多",
                "labelEn": "El Salvador"
              },
              {
                "value": "GD",
                "label": "格林纳达",
                "labelEn": "Grenada"
              },
              {
                "value": "GT",
                "label": "危地马拉",
                "labelEn": "Guatemala"
              },
              {
                "value": "HT",
                "label": "海地",
                "labelEn": "Haiti"
              },
              {
                "value": "HN",
                "label": "洪都拉斯",
                "labelEn": "Honduras"
              },
              {
                "value": "JM",
                "label": "牙买加",
                "labelEn": "Jamaica"
              },
              {
                "value": "MX",
                "label": "墨西哥",
                "labelEn": "Mexico"
              },
              {
                "value": "NI",
                "label": "尼加拉瓜",
                "labelEn": "Nicaragua"
              },
              {
                "value": "PA",
                "label": "巴拿马",
                "labelEn": "Panama"
              },
              {
                "value": "KN",
                "label": "圣基茨和尼维斯",
                "labelEn": "St. Kitts & Nevis"
              },
              {
                "value": "LC",
                "label": "圣卢西亚",
                "labelEn": "St. Lucia"
              },
              {
                "value": "VC",
                "label": "圣文森特和格林纳丁斯",
                "labelEn": "St. Vincent & Grenadines"
              },
              {
                "value": "TT",
                "label": "特立尼达和多巴哥",
                "labelEn": "Trinidad & Tobago"
              },
              {
                "value": "US",
                "label": "美国",
                "labelEn": "United States"
              },
              {
                "value": "AR",
                "label": "阿根廷",
                "labelEn": "Argentina"
              },
              {
                "value": "BO",
                "label": "玻利维亚",
                "labelEn": "Bolivia"
              },
              {
                "value": "BR",
                "label": "巴西",
                "labelEn": "Brazil"
              },
              {
                "value": "CL",
                "label": "智利",
                "labelEn": "Chile"
              },
              {
                "value": "CO",
                "label": "哥伦比亚",
                "labelEn": "Colombia"
              },
              {
                "value": "EC",
                "label": "厄瓜多尔",
                "labelEn": "Ecuador"
              },
              {
                "value": "GY",
                "label": "圭亚那",
                "labelEn": "Guyana"
              },
              {
                "value": "PY",
                "label": "巴拉圭",
                "labelEn": "Paraguay"
              },
              {
                "value": "PE",
                "label": "秘鲁",
                "labelEn": "Peru"
              },
              {
                "value": "SR",
                "label": "苏里南",
                "labelEn": "Suriname"
              },
              {
                "value": "UY",
                "label": "乌拉圭",
                "labelEn": "Uruguay"
              },
              {
                "value": "VE",
                "label": "委内瑞拉",
                "labelEn": "Venezuela"
              },
              {
                "value": "DZ",
                "label": "阿尔及利亚",
                "labelEn": "Algeria"
              },
              {
                "value": "AO",
                "label": "安哥拉",
                "labelEn": "Angola"
              },
              {
                "value": "BJ",
                "label": "贝宁",
                "labelEn": "Benin"
              },
              {
                "value": "BW",
                "label": "博茨瓦纳",
                "labelEn": "Botswana"
              },
              {
                "value": "BF",
                "label": "布基纳法索",
                "labelEn": "Burkina Faso"
              },
              {
                "value": "BI",
                "label": "布隆迪",
                "labelEn": "Burundi"
              },
              {
                "value": "CV",
                "label": "佛得角",
                "labelEn": "Cape Verde"
              },
              {
                "value": "CM",
                "label": "喀麦隆",
                "labelEn": "Cameroon"
              },
              {
                "value": "CF",
                "label": "中非共和国",
                "labelEn": "Central African Republic"
              },
              {
                "value": "TD",
                "label": "乍得",
                "labelEn": "Chad"
              },
              {
                "value": "KM",
                "label": "科摩罗",
                "labelEn": "Comoros"
              },
              {
                "value": "CG",
                "label": "刚果（布）",
                "labelEn": "Congo - Brazzaville"
              },
              {
                "value": "CD",
                "label": "刚果（金）",
                "labelEn": "Congo - Kinshasa"
              },
              {
                "value": "CI",
                "label": "科特迪瓦",
                "labelEn": "Côte d’Ivoire"
              },
              {
                "value": "DJ",
                "label": "吉布提",
                "labelEn": "Djibouti"
              },
              {
                "value": "EG",
                "label": "埃及",
                "labelEn": "Egypt"
              },
              {
                "value": "GQ",
                "label": "赤道几内亚",
                "labelEn": "Equatorial Guinea"
              },
              {
                "value": "ER",
                "label": "厄立特里亚",
                "labelEn": "Eritrea"
              },
              {
                "value": "SZ",
                "label": "斯威士兰",
                "labelEn": "Eswatini"
              },
              {
                "value": "ET",
                "label": "埃塞俄比亚",
                "labelEn": "Ethiopia"
              },
              {
                "value": "GA",
                "label": "加蓬",
                "labelEn": "Gabon"
              },
              {
                "value": "GM",
                "label": "冈比亚",
                "labelEn": "Gambia"
              },
              {
                "value": "GH",
                "label": "加纳",
                "labelEn": "Ghana"
              },
              {
                "value": "GN",
                "label": "几内亚",
                "labelEn": "Guinea"
              },
              {
                "value": "GW",
                "label": "几内亚比绍",
                "labelEn": "Guinea-Bissau"
              },
              {
                "value": "KE",
                "label": "肯尼亚",
                "labelEn": "Kenya"
              },
              {
                "value": "LS",
                "label": "莱索托",
                "labelEn": "Lesotho"
              },
              {
                "value": "LR",
                "label": "利比里亚",
                "labelEn": "Liberia"
              },
              {
                "value": "LY",
                "label": "利比亚",
                "labelEn": "Libya"
              },
              {
                "value": "MG",
                "label": "马达加斯加",
                "labelEn": "Madagascar"
              },
              {
                "value": "MW",
                "label": "马拉维",
                "labelEn": "Malawi"
              },
              {
                "value": "ML",
                "label": "马里",
                "labelEn": "Mali"
              },
              {
                "value": "MR",
                "label": "毛里塔尼亚",
                "labelEn": "Mauritania"
              },
              {
                "value": "MU",
                "label": "毛里求斯",
                "labelEn": "Mauritius"
              },
              {
                "value": "MA",
                "label": "摩洛哥",
                "labelEn": "Morocco"
              },
              {
                "value": "MZ",
                "label": "莫桑比克",
                "labelEn": "Mozambique"
              },
              {
                "value": "NA",
                "label": "纳米比亚",
                "labelEn": "Namibia"
              },
              {
                "value": "NE",
                "label": "尼日尔",
                "labelEn": "Niger"
              },
              {
                "value": "NG",
                "label": "尼日利亚",
                "labelEn": "Nigeria"
              },
              {
                "value": "RW",
                "label": "卢旺达",
                "labelEn": "Rwanda"
              },
              {
                "value": "ST",
                "label": "圣多美和普林西比",
                "labelEn": "São Tomé & Príncipe"
              },
              {
                "value": "SN",
                "label": "塞内加尔",
                "labelEn": "Senegal"
              },
              {
                "value": "SC",
                "label": "塞舌尔",
                "labelEn": "Seychelles"
              },
              {
                "value": "SL",
                "label": "塞拉利昂",
                "labelEn": "Sierra Leone"
              },
              {
                "value": "SO",
                "label": "索马里",
                "labelEn": "Somalia"
              },
              {
                "value": "ZA",
                "label": "南非",
                "labelEn": "South Africa"
              },
              {
                "value": "SS",
                "label": "南苏丹",
                "labelEn": "South Sudan"
              },
              {
                "value": "SD",
                "label": "苏丹",
                "labelEn": "Sudan"
              },
              {
                "value": "TZ",
                "label": "坦桑尼亚",
                "labelEn": "Tanzania"
              },
              {
                "value": "TG",
                "label": "多哥",
                "labelEn": "Togo"
              },
              {
                "value": "TN",
                "label": "突尼斯",
                "labelEn": "Tunisia"
              },
              {
                "value": "UG",
                "label": "乌干达",
                "labelEn": "Uganda"
              },
              {
                "value": "ZM",
                "label": "赞比亚",
                "labelEn": "Zambia"
              },
              {
                "value": "ZW",
                "label": "津巴布韦",
                "labelEn": "Zimbabwe"
              },
              {
                "value": "AU",
                "label": "澳大利亚",
                "labelEn": "Australia"
              },
              {
                "value": "FJ",
                "label": "斐济",
                "labelEn": "Fiji"
              },
              {
                "value": "KI",
                "label": "基里巴斯",
                "labelEn": "Kiribati"
              },
              {
                "value": "MH",
                "label": "马绍尔群岛",
                "labelEn": "Marshall Islands"
              },
              {
                "value": "FM",
                "label": "密克罗尼西亚",
                "labelEn": "Micronesia"
              },
              {
                "value": "NR",
                "label": "瑙鲁",
                "labelEn": "Nauru"
              },
              {
                "value": "NZ",
                "label": "新西兰",
                "labelEn": "New Zealand"
              },
              {
                "value": "PW",
                "label": "帕劳",
                "labelEn": "Palau"
              },
              {
                "value": "PG",
                "label": "巴布亚新几内亚",
                "labelEn": "Papua New Guinea"
              },
              {
                "value": "WS",
                "label": "萨摩亚",
                "labelEn": "Samoa"
              },
              {
                "value": "SB",
                "label": "所罗门群岛",
                "labelEn": "Solomon Islands"
              },
              {
                "value": "TO",
                "label": "汤加",
                "labelEn": "Tonga"
              },
              {
                "value": "TV",
                "label": "图瓦卢",
                "labelEn": "Tuvalu"
              },
              {
                "value": "VU",
                "label": "瓦努阿图",
                "labelEn": "Vanuatu"
              }
            ]
          },
          {
            "code": "vehicleType",
            "name": "适用车辆类型",
            "nameEn": "Vehicle type",
            "type": "enum",
            "options": [
              {
                "value": "m1n1",
                "label": "M1/N1",
                "labelEn": "M1/N1"
              },
              {
                "value": "n2n3",
                "label": "N2/N3",
                "labelEn": "N2/N3"
              },
              {
                "value": "m2m3",
                "label": "M2/M3",
                "labelEn": "M2/M3"
              }
            ]
          },
          {
            "code": "version",
            "name": "版本号",
            "nameEn": "Version",
            "type": "text"
          },
          {
            "code": "status",
            "name": "状态",
            "nameEn": "Status",
            "type": "enum",
            "options": [
              {
                "value": "submitting",
                "label": "待提交"
              },
              {
                "value": "reviewing",
                "label": "审批中"
              },
              {
                "value": "completed",
                "label": "已完成"
              },
              {
                "value": "rejected",
                "label": "已驳回"
              },
              {
                "value": "withdrawn",
                "label": "已撤回"
              }
            ]
          },
          {
            "code": "submitter",
            "name": "提交人",
            "nameEn": "Submitted by",
            "type": "text"
          },
          {
            "code": "createdBy",
            "name": "创建人",
            "nameEn": "Created by",
            "type": "text"
          },
          {
            "code": "updatedBy",
            "name": "更新人",
            "nameEn": "Updated by",
            "type": "text"
          }
        ]
      },
      {
        "code": "document-export-template",
        "name": "文档导出模版",
        "nameEn": "Document export template",
        "fields": [
          {
            "code": "name",
            "name": "模版名称",
            "nameEn": "Template name",
            "type": "text"
          },
          {
            "code": "kind",
            "name": "模版类型",
            "nameEn": "Template type",
            "type": "enum",
            "options": [
              {
                "value": "VEHICLE",
                "label": "车型配置"
              },
              {
                "value": "TECHNICAL",
                "label": "技术资料"
              },
              {
                "value": "TESTING",
                "label": "测试记录"
              },
              {
                "value": "REPORT",
                "label": "报告"
              },
              {
                "value": "CERTIFICATE",
                "label": "证书"
              }
            ]
          },
          {
            "code": "regulation",
            "name": "法规编号",
            "nameEn": "Regulation number",
            "type": "text"
          },
          {
            "code": "versionName",
            "name": "填写模版名称",
            "nameEn": "Entry template name",
            "type": "text"
          },
          {
            "code": "revision",
            "name": "版本号",
            "nameEn": "Version",
            "type": "text"
          },
          {
            "code": "fileName",
            "name": "文件名称",
            "nameEn": "File name",
            "type": "text"
          },
          {
            "code": "status",
            "name": "状态",
            "nameEn": "Status",
            "type": "enum",
            "options": [
              {
                "value": "DRAFT",
                "label": "草稿"
              },
              {
                "value": "REVIEWING",
                "label": "审批中"
              },
              {
                "value": "COMPLETED",
                "label": "已完成"
              },
              {
                "value": "REJECTED",
                "label": "已驳回"
              },
              {
                "value": "WITHDRAWN",
                "label": "已撤回"
              }
            ]
          },
          {
            "code": "reviewer",
            "name": "审批人",
            "nameEn": "Reviewer",
            "type": "text"
          },
          {
            "code": "opinion",
            "name": "审批意见",
            "nameEn": "Opinion",
            "type": "text"
          },
          {
            "code": "createdBy",
            "name": "创建人",
            "nameEn": "Created by",
            "type": "text"
          },
          {
            "code": "updatedBy",
            "name": "更新人",
            "nameEn": "Updated by",
            "type": "text"
          }
        ]
      }
    ]
  },
  {
    "code": "ecoc",
    "name": "ECOC",
    "forms": [
      {
        "code": "whole-order-review",
        "name": "整单审核",
        "nameEn": "Whole order review",
        "fields": [
          {
            "code": "name",
            "name": "任务名称",
            "nameEn": "Task name",
            "type": "text"
          },
          {
            "code": "creator",
            "name": "创建人",
            "nameEn": "Created by",
            "type": "text"
          },
          {
            "code": "productionOwner",
            "name": "生产填报负责人",
            "nameEn": "Production owner",
            "type": "text"
          },
          {
            "code": "salesOwner",
            "name": "销售填报负责人",
            "nameEn": "Sales owner",
            "type": "text"
          },
          {
            "code": "status",
            "name": "任务状态",
            "nameEn": "Task status",
            "type": "text"
          }
        ]
      },
      {
        "code": "vin-review",
        "name": "VIN逐车审核",
        "nameEn": "VIN review",
        "fields": [
          {
            "code": "Header.IviReferenceId",
            "name": "IviReferenceId",
            "nameEn": "IviReferenceId",
            "required": true,
            "type": "text"
          },
          {
            "code": "Header.IviVersionNumberXsd",
            "name": "IviVersionNumberXsd",
            "nameEn": "IviVersionNumberXsd",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "2.0",
                "label": "2.0"
              }
            ],
            "maxLength": 8
          },
          {
            "code": "Header.IviVersionNumber",
            "name": "IviVersionNumber",
            "nameEn": "IviVersionNumber",
            "required": true,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "Header.IviVersionDateTime",
            "name": "IviVersionDateTime",
            "nameEn": "IviVersionDateTime",
            "required": true,
            "type": "text"
          },
          {
            "code": "Header.IntendedCountryRegistration",
            "name": "IntendedCountryRegistration",
            "nameEn": "IntendedCountryRegistration",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "A",
                "label": "A"
              },
              {
                "value": "AL",
                "label": "AL"
              },
              {
                "value": "AND",
                "label": "AND"
              },
              {
                "value": "AM",
                "label": "AM"
              },
              {
                "value": "AUS",
                "label": "AUS"
              },
              {
                "value": "AZ",
                "label": "AZ"
              },
              {
                "value": "B",
                "label": "B"
              },
              {
                "value": "BD",
                "label": "BD"
              },
              {
                "value": "BDS",
                "label": "BDS"
              },
              {
                "value": "BG",
                "label": "BG"
              },
              {
                "value": "BH",
                "label": "BH"
              },
              {
                "value": "BIH",
                "label": "BIH"
              },
              {
                "value": "BR",
                "label": "BR"
              },
              {
                "value": "BRN",
                "label": "BRN"
              },
              {
                "value": "BRU",
                "label": "BRU"
              },
              {
                "value": "BS",
                "label": "BS"
              },
              {
                "value": "BW",
                "label": "BW"
              },
              {
                "value": "BY",
                "label": "BY"
              },
              {
                "value": "C",
                "label": "C"
              },
              {
                "value": "CDN",
                "label": "CDN"
              },
              {
                "value": "CGO",
                "label": "CGO"
              },
              {
                "value": "CH",
                "label": "CH"
              },
              {
                "value": "CI",
                "label": "CI"
              },
              {
                "value": "CL",
                "label": "CL"
              },
              {
                "value": "CO",
                "label": "CO"
              },
              {
                "value": "CR",
                "label": "CR"
              },
              {
                "value": "CV",
                "label": "CV"
              },
              {
                "value": "CY",
                "label": "CY"
              },
              {
                "value": "CZ",
                "label": "CZ"
              },
              {
                "value": "D",
                "label": "D"
              },
              {
                "value": "DK",
                "label": "DK"
              },
              {
                "value": "DOM",
                "label": "DOM"
              },
              {
                "value": "DZ",
                "label": "DZ"
              },
              {
                "value": "E",
                "label": "E"
              },
              {
                "value": "EAK",
                "label": "EAK"
              },
              {
                "value": "EAT",
                "label": "EAT"
              },
              {
                "value": "EAU",
                "label": "EAU"
              },
              {
                "value": "EC",
                "label": "EC"
              },
              {
                "value": "EG",
                "label": "EG"
              },
              {
                "value": "EST",
                "label": "EST"
              },
              {
                "value": "F",
                "label": "F"
              },
              {
                "value": "FIN",
                "label": "FIN"
              },
              {
                "value": "FJI",
                "label": "FJI"
              },
              {
                "value": "FL",
                "label": "FL"
              },
              {
                "value": "FO",
                "label": "FO"
              },
              {
                "value": "GBA",
                "label": "GBA"
              },
              {
                "value": "GBG",
                "label": "GBG"
              },
              {
                "value": "GBJ",
                "label": "GBJ"
              },
              {
                "value": "GBM",
                "label": "GBM"
              },
              {
                "value": "GBZ",
                "label": "GBZ"
              },
              {
                "value": "GCA",
                "label": "GCA"
              },
              {
                "value": "GE",
                "label": "GE"
              },
              {
                "value": "GH",
                "label": "GH"
              },
              {
                "value": "GR",
                "label": "GR"
              },
              {
                "value": "GUY",
                "label": "GUY"
              },
              {
                "value": "H",
                "label": "H"
              },
              {
                "value": "HK",
                "label": "HK"
              },
              {
                "value": "HKJ",
                "label": "HKJ"
              },
              {
                "value": "HR",
                "label": "HR"
              },
              {
                "value": "I",
                "label": "I"
              },
              {
                "value": "IL",
                "label": "IL"
              },
              {
                "value": "IND",
                "label": "IND"
              },
              {
                "value": "IR",
                "label": "IR"
              },
              {
                "value": "IRL",
                "label": "IRL"
              },
              {
                "value": "IRQ",
                "label": "IRQ"
              },
              {
                "value": "IS",
                "label": "IS"
              },
              {
                "value": "J",
                "label": "J"
              },
              {
                "value": "JA",
                "label": "JA"
              },
              {
                "value": "KH",
                "label": "KH"
              },
              {
                "value": "KG",
                "label": "KG"
              },
              {
                "value": "KWT",
                "label": "KWT"
              },
              {
                "value": "KZ",
                "label": "KZ"
              },
              {
                "value": "L",
                "label": "L"
              },
              {
                "value": "LAO",
                "label": "LAO"
              },
              {
                "value": "LS",
                "label": "LS"
              },
              {
                "value": "LT",
                "label": "LT"
              },
              {
                "value": "LV",
                "label": "LV"
              },
              {
                "value": "M",
                "label": "M"
              },
              {
                "value": "MA",
                "label": "MA"
              },
              {
                "value": "MAL",
                "label": "MAL"
              },
              {
                "value": "MC",
                "label": "MC"
              },
              {
                "value": "MD",
                "label": "MD"
              },
              {
                "value": "MEX",
                "label": "MEX"
              },
              {
                "value": "MGL",
                "label": "MGL"
              },
              {
                "value": "MNE",
                "label": "MNE"
              },
              {
                "value": "MS",
                "label": "MS"
              },
              {
                "value": "MW",
                "label": "MW"
              },
              {
                "value": "MYA",
                "label": "MYA"
              },
              {
                "value": "N",
                "label": "N"
              },
              {
                "value": "NA",
                "label": "NA"
              },
              {
                "value": "NAM",
                "label": "NAM"
              },
              {
                "value": "NIC",
                "label": "NIC"
              },
              {
                "value": "NL",
                "label": "NL"
              },
              {
                "value": "NZ",
                "label": "NZ"
              },
              {
                "value": "OM",
                "label": "OM"
              },
              {
                "value": "P",
                "label": "P"
              },
              {
                "value": "PA",
                "label": "PA"
              },
              {
                "value": "PK",
                "label": "PK"
              },
              {
                "value": "PAL",
                "label": "PAL"
              },
              {
                "value": "PE",
                "label": "PE"
              },
              {
                "value": "PL",
                "label": "PL"
              },
              {
                "value": "PNG",
                "label": "PNG"
              },
              {
                "value": "PS",
                "label": "PS"
              },
              {
                "value": "PY",
                "label": "PY"
              },
              {
                "value": "RA",
                "label": "RA"
              },
              {
                "value": "RC",
                "label": "RC"
              },
              {
                "value": "RCA",
                "label": "RCA"
              },
              {
                "value": "RCB",
                "label": "RCB"
              },
              {
                "value": "RCH",
                "label": "RCH"
              },
              {
                "value": "RH",
                "label": "RH"
              },
              {
                "value": "RI",
                "label": "RI"
              },
              {
                "value": "RL",
                "label": "RL"
              },
              {
                "value": "RM",
                "label": "RM"
              },
              {
                "value": "RMM",
                "label": "RMM"
              },
              {
                "value": "RN",
                "label": "RN"
              },
              {
                "value": "RO",
                "label": "RO"
              },
              {
                "value": "ROK",
                "label": "ROK"
              },
              {
                "value": "ROU",
                "label": "ROU"
              },
              {
                "value": "RP",
                "label": "RP"
              },
              {
                "value": "RSM",
                "label": "RSM"
              },
              {
                "value": "RUS",
                "label": "RUS"
              },
              {
                "value": "RWA",
                "label": "RWA"
              },
              {
                "value": "S",
                "label": "S"
              },
              {
                "value": "SD",
                "label": "SD"
              },
              {
                "value": "SGP",
                "label": "SGP"
              },
              {
                "value": "SK",
                "label": "SK"
              },
              {
                "value": "SLO",
                "label": "SLO"
              },
              {
                "value": "SME",
                "label": "SME"
              },
              {
                "value": "SN",
                "label": "SN"
              },
              {
                "value": "SRB",
                "label": "SRB"
              },
              {
                "value": "SY",
                "label": "SY"
              },
              {
                "value": "SYR",
                "label": "SYR"
              },
              {
                "value": "T",
                "label": "T"
              },
              {
                "value": "TG",
                "label": "TG"
              },
              {
                "value": "TJ",
                "label": "TJ"
              },
              {
                "value": "TM",
                "label": "TM"
              },
              {
                "value": "TN",
                "label": "TN"
              },
              {
                "value": "TR",
                "label": "TR"
              },
              {
                "value": "TT",
                "label": "TT"
              },
              {
                "value": "UA",
                "label": "UA"
              },
              {
                "value": "UAE",
                "label": "UAE"
              },
              {
                "value": "UK",
                "label": "UK"
              },
              {
                "value": "USA",
                "label": "USA"
              },
              {
                "value": "UZ",
                "label": "UZ"
              },
              {
                "value": "V",
                "label": "V"
              },
              {
                "value": "VN",
                "label": "VN"
              },
              {
                "value": "WAG",
                "label": "WAG"
              },
              {
                "value": "WAL",
                "label": "WAL"
              },
              {
                "value": "WAN",
                "label": "WAN"
              },
              {
                "value": "WG",
                "label": "WG"
              },
              {
                "value": "WL",
                "label": "WL"
              },
              {
                "value": "WS",
                "label": "WS"
              },
              {
                "value": "WV",
                "label": "WV"
              },
              {
                "value": "YV",
                "label": "YV"
              },
              {
                "value": "Z",
                "label": "Z"
              },
              {
                "value": "ZA",
                "label": "ZA"
              },
              {
                "value": "ZW",
                "label": "ZW"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "Header.DesignatedTypeApprovalCountry",
            "name": "DesignatedTypeApprovalCountry",
            "nameEn": "DesignatedTypeApprovalCountry",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "e1",
                "label": "e1"
              },
              {
                "value": "e2",
                "label": "e2"
              },
              {
                "value": "e3",
                "label": "e3"
              },
              {
                "value": "e4",
                "label": "e4"
              },
              {
                "value": "e5",
                "label": "e5"
              },
              {
                "value": "e6",
                "label": "e6"
              },
              {
                "value": "e7",
                "label": "e7"
              },
              {
                "value": "e8",
                "label": "e8"
              },
              {
                "value": "e9",
                "label": "e9"
              },
              {
                "value": "e12",
                "label": "e12"
              },
              {
                "value": "e13",
                "label": "e13"
              },
              {
                "value": "e17",
                "label": "e17"
              },
              {
                "value": "e18",
                "label": "e18"
              },
              {
                "value": "e19",
                "label": "e19"
              },
              {
                "value": "e20",
                "label": "e20"
              },
              {
                "value": "e21",
                "label": "e21"
              },
              {
                "value": "e23",
                "label": "e23"
              },
              {
                "value": "e24",
                "label": "e24"
              },
              {
                "value": "e25",
                "label": "e25"
              },
              {
                "value": "e26",
                "label": "e26"
              },
              {
                "value": "e27",
                "label": "e27"
              },
              {
                "value": "e29",
                "label": "e29"
              },
              {
                "value": "e32",
                "label": "e32"
              },
              {
                "value": "e34",
                "label": "e34"
              },
              {
                "value": "e36",
                "label": "e36"
              },
              {
                "value": "e49",
                "label": "e49"
              },
              {
                "value": "e50",
                "label": "e50"
              }
            ],
            "maxLength": 4
          },
          {
            "code": "CocDataGroup.VehicleIdentificationNumber",
            "name": "车辆识别代号（VIN）",
            "nameEn": "VehicleIdentificationNumber",
            "required": true,
            "type": "text",
            "maxLength": 17
          },
          {
            "code": "CocDataGroup.TypeApprovalType",
            "name": "TypeApprovalType",
            "nameEn": "TypeApprovalType",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "NSS",
                "label": "NSS"
              },
              {
                "value": "ESS",
                "label": "ESS"
              },
              {
                "value": "EU",
                "label": "EU"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.ProvisionalTypeApprovalIndicator",
            "name": "ProvisionalTypeApprovalIndicator",
            "nameEn": "ProvisionalTypeApprovalIndicator",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.StageOfCompletion",
            "name": "StageOfCompletion",
            "nameEn": "StageOfCompletion",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "C",
                "label": "C"
              },
              {
                "value": "I",
                "label": "I"
              },
              {
                "value": "V",
                "label": "V"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ProductionYearSmallSeries",
            "name": "ProductionYearSmallSeries",
            "nameEn": "ProductionYearSmallSeries",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.ProductionSequentialNumberSmallSeries",
            "name": "ProductionSequentialNumberSmallSeries",
            "nameEn": "ProductionSequentialNumberSmallSeries",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.Type",
            "name": "型式",
            "nameEn": "Type",
            "required": true,
            "type": "text",
            "maxLength": 15
          },
          {
            "code": "CocDataGroup.Variant",
            "name": "变型",
            "nameEn": "Variant",
            "required": true,
            "type": "text",
            "maxLength": 25
          },
          {
            "code": "CocDataGroup.Version",
            "name": "版本",
            "nameEn": "Version",
            "required": true,
            "type": "text",
            "maxLength": 35
          },
          {
            "code": "CocDataGroup.VehicleCategory",
            "name": "车辆类别",
            "nameEn": "VehicleCategory",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "C1a",
                "label": "C1a"
              },
              {
                "value": "C1b",
                "label": "C1b"
              },
              {
                "value": "C2a",
                "label": "C2a"
              },
              {
                "value": "C2b",
                "label": "C2b"
              },
              {
                "value": "C3a",
                "label": "C3a"
              },
              {
                "value": "C3b",
                "label": "C3b"
              },
              {
                "value": "C4.1a",
                "label": "C4.1a"
              },
              {
                "value": "C4.1b",
                "label": "C4.1b"
              },
              {
                "value": "C4.2a",
                "label": "C4.2a"
              },
              {
                "value": "C4.2b",
                "label": "C4.2b"
              },
              {
                "value": "C4.3a",
                "label": "C4.3a"
              },
              {
                "value": "C4.3b",
                "label": "C4.3b"
              },
              {
                "value": "L1e-A",
                "label": "L1e-A"
              },
              {
                "value": "L1e-B",
                "label": "L1e-B"
              },
              {
                "value": "L2e-P",
                "label": "L2e-P"
              },
              {
                "value": "L2e-U",
                "label": "L2e-U"
              },
              {
                "value": "L3e-A1",
                "label": "L3e-A1"
              },
              {
                "value": "L3e-A1E",
                "label": "L3e-A1E"
              },
              {
                "value": "L3e-A1T",
                "label": "L3e-A1T"
              },
              {
                "value": "L3e-A2",
                "label": "L3e-A2"
              },
              {
                "value": "L3e-A2E",
                "label": "L3e-A2E"
              },
              {
                "value": "L3e-A2T",
                "label": "L3e-A2T"
              },
              {
                "value": "L3e-A3",
                "label": "L3e-A3"
              },
              {
                "value": "L3e-A3E",
                "label": "L3e-A3E"
              },
              {
                "value": "L3e-A3T",
                "label": "L3e-A3T"
              },
              {
                "value": "L4e-A1",
                "label": "L4e-A1"
              },
              {
                "value": "L4e-A2",
                "label": "L4e-A2"
              },
              {
                "value": "L4e-A3",
                "label": "L4e-A3"
              },
              {
                "value": "L5e-A",
                "label": "L5e-A"
              },
              {
                "value": "L5e-B",
                "label": "L5e-B"
              },
              {
                "value": "L6e-A",
                "label": "L6e-A"
              },
              {
                "value": "L6e-BP",
                "label": "L6e-BP"
              },
              {
                "value": "L6e-BU",
                "label": "L6e-BU"
              },
              {
                "value": "L7e-A1",
                "label": "L7e-A1"
              },
              {
                "value": "L7e-A2",
                "label": "L7e-A2"
              },
              {
                "value": "L7e-B1",
                "label": "L7e-B1"
              },
              {
                "value": "L7e-B2",
                "label": "L7e-B2"
              },
              {
                "value": "L7e-CP",
                "label": "L7e-CP"
              },
              {
                "value": "L7e-CU",
                "label": "L7e-CU"
              },
              {
                "value": "M1",
                "label": "M1"
              },
              {
                "value": "M1G",
                "label": "M1G"
              },
              {
                "value": "M1GS",
                "label": "M1GS"
              },
              {
                "value": "M1S",
                "label": "M1S"
              },
              {
                "value": "M2",
                "label": "M2"
              },
              {
                "value": "M2G",
                "label": "M2G"
              },
              {
                "value": "M2GS",
                "label": "M2GS"
              },
              {
                "value": "M2S",
                "label": "M2S"
              },
              {
                "value": "M3",
                "label": "M3"
              },
              {
                "value": "M3G",
                "label": "M3G"
              },
              {
                "value": "M3GS",
                "label": "M3GS"
              },
              {
                "value": "M3S",
                "label": "M3S"
              },
              {
                "value": "N1",
                "label": "N1"
              },
              {
                "value": "N1G",
                "label": "N1G"
              },
              {
                "value": "N1GS",
                "label": "N1GS"
              },
              {
                "value": "N1S",
                "label": "N1S"
              },
              {
                "value": "N2",
                "label": "N2"
              },
              {
                "value": "N2G",
                "label": "N2G"
              },
              {
                "value": "N2GS",
                "label": "N2GS"
              },
              {
                "value": "N2S",
                "label": "N2S"
              },
              {
                "value": "N3",
                "label": "N3"
              },
              {
                "value": "N3G",
                "label": "N3G"
              },
              {
                "value": "N3GS",
                "label": "N3GS"
              },
              {
                "value": "N3S",
                "label": "N3S"
              },
              {
                "value": "O1",
                "label": "O1"
              },
              {
                "value": "O1S",
                "label": "O1S"
              },
              {
                "value": "O2",
                "label": "O2"
              },
              {
                "value": "O2S",
                "label": "O2S"
              },
              {
                "value": "O3",
                "label": "O3"
              },
              {
                "value": "O3S",
                "label": "O3S"
              },
              {
                "value": "O4",
                "label": "O4"
              },
              {
                "value": "O4S",
                "label": "O4S"
              },
              {
                "value": "R1a",
                "label": "R1a"
              },
              {
                "value": "R1b",
                "label": "R1b"
              },
              {
                "value": "R2a",
                "label": "R2a"
              },
              {
                "value": "R2b",
                "label": "R2b"
              },
              {
                "value": "R3a",
                "label": "R3a"
              },
              {
                "value": "R3b",
                "label": "R3b"
              },
              {
                "value": "R4a",
                "label": "R4a"
              },
              {
                "value": "R4b",
                "label": "R4b"
              },
              {
                "value": "S1a",
                "label": "S1a"
              },
              {
                "value": "S1b",
                "label": "S1b"
              },
              {
                "value": "S2a",
                "label": "S2a"
              },
              {
                "value": "S2b",
                "label": "S2b"
              },
              {
                "value": "T1a",
                "label": "T1a"
              },
              {
                "value": "T1b",
                "label": "T1b"
              },
              {
                "value": "T2a",
                "label": "T2a"
              },
              {
                "value": "T2b",
                "label": "T2b"
              },
              {
                "value": "T3a",
                "label": "T3a"
              },
              {
                "value": "T3b",
                "label": "T3b"
              },
              {
                "value": "T4.1a",
                "label": "T4.1a"
              },
              {
                "value": "T4.1b",
                "label": "T4.1b"
              },
              {
                "value": "T4.2a",
                "label": "T4.2a"
              },
              {
                "value": "T4.2b",
                "label": "T4.2b"
              },
              {
                "value": "T4.3a",
                "label": "T4.3a"
              },
              {
                "value": "T4.3b",
                "label": "T4.3b"
              }
            ],
            "maxLength": 10
          },
          {
            "code": "CocDataGroup.LocationStatutoryPlate23Wheel",
            "name": "LocationStatutoryPlate23Wheel",
            "nameEn": "LocationStatutoryPlate23Wheel",
            "required": false,
            "type": "text",
            "maxLength": 50
          },
          {
            "code": "CocDataGroup.MethodAttachmentStatutoryPlate",
            "name": "MethodAttachmentStatutoryPlate",
            "nameEn": "MethodAttachmentStatutoryPlate",
            "required": true,
            "type": "enum",
            "options": [
              {
                "value": "A1",
                "label": "A1"
              },
              {
                "value": "A2",
                "label": "A2"
              },
              {
                "value": "A3",
                "label": "A3"
              },
              {
                "value": "A4",
                "label": "A4"
              }
            ],
            "maxLength": 2
          },
          {
            "code": "CocDataGroup.LocationVin23Wheel",
            "name": "LocationVin23Wheel",
            "nameEn": "LocationVin23Wheel",
            "required": false,
            "type": "text",
            "maxLength": 50
          },
          {
            "code": "CocDataGroup.DateManufactureVehicle",
            "name": "车辆制造日期",
            "nameEn": "DateManufactureVehicle",
            "required": false,
            "type": "date"
          },
          {
            "code": "CocDataGroup.CompletedAltered",
            "name": "CompletedAltered",
            "nameEn": "CompletedAltered",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "A",
                "label": "A"
              },
              {
                "value": "B",
                "label": "B"
              },
              {
                "value": "C",
                "label": "C"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.DescriptionCompletedAltered",
            "name": "DescriptionCompletedAltered",
            "nameEn": "DescriptionCompletedAltered",
            "required": false,
            "type": "text",
            "maxLength": 500
          },
          {
            "code": "CocDataGroup.TypeApprovalNumber",
            "name": "型式批准号",
            "nameEn": "TypeApprovalNumber",
            "required": true,
            "type": "text",
            "maxLength": 35
          },
          {
            "code": "CocDataGroup.TypeApprovalIssueDate",
            "name": "型式批准签发日期",
            "nameEn": "TypeApprovalIssueDate",
            "required": true,
            "type": "date"
          },
          {
            "code": "CocDataGroup.ConvertingPerformanceIndicator",
            "name": "ConvertingPerformanceIndicator",
            "nameEn": "ConvertingPerformanceIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.RightLeftHandTraffic",
            "name": "RightLeftHandTraffic",
            "nameEn": "RightLeftHandTraffic",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "BOTH",
                "label": "BOTH"
              },
              {
                "value": "LEFT",
                "label": "LEFT"
              },
              {
                "value": "RIGHT",
                "label": "RIGHT"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.MetricImperialSpeedometer",
            "name": "MetricImperialSpeedometer",
            "nameEn": "MetricImperialSpeedometer",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "B",
                "label": "B"
              },
              {
                "value": "I",
                "label": "I"
              },
              {
                "value": "M",
                "label": "M"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.MetricImperialOdometer",
            "name": "MetricImperialOdometer",
            "nameEn": "MetricImperialOdometer",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "B",
                "label": "B"
              },
              {
                "value": "I",
                "label": "I"
              },
              {
                "value": "M",
                "label": "M"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.MaximumSpeed",
            "name": "MaximumSpeed",
            "nameEn": "MaximumSpeed",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.DeclaredMaximumSpeedForward",
            "name": "DeclaredMaximumSpeedForward",
            "nameEn": "DeclaredMaximumSpeedForward",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.DeclaredMaximumSpeedRearward",
            "name": "DeclaredMaximumSpeedRearward",
            "nameEn": "DeclaredMaximumSpeedRearward",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.MaximumAssistanceFactor",
            "name": "MaximumAssistanceFactor",
            "nameEn": "MaximumAssistanceFactor",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.MaximumAssistanceSpeed",
            "name": "MaximumAssistanceSpeed",
            "nameEn": "MaximumAssistanceSpeed",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.TypeApprovalTransportDangerousGoodsIndicator",
            "name": "TypeApprovalTransportDangerousGoodsIndicator",
            "nameEn": "TypeApprovalTransportDangerousGoodsIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.EcoInnovationsFittedIndicator",
            "name": "EcoInnovationsFittedIndicator",
            "nameEn": "EcoInnovationsFittedIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.CategoryHybridElectricVehicle",
            "name": "CategoryHybridElectricVehicle",
            "nameEn": "CategoryHybridElectricVehicle",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "OVC",
                "label": "OVC"
              },
              {
                "value": "NOVC",
                "label": "NOVC"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.ThreePointLiftingMechanism",
            "name": "ThreePointLiftingMechanism",
            "nameEn": "ThreePointLiftingMechanism",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "BOTH",
                "label": "BOTH"
              },
              {
                "value": "INEXT",
                "label": "INEXT"
              },
              {
                "value": "FRONT",
                "label": "FRONT"
              },
              {
                "value": "REAR",
                "label": "REAR"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.AdditionalCouplingPoints",
            "name": "AdditionalCouplingPoints",
            "nameEn": "AdditionalCouplingPoints",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              },
              {
                "value": "O",
                "label": "O"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ElectronicBrakingSystem",
            "name": "ElectronicBrakingSystem",
            "nameEn": "ElectronicBrakingSystem",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              },
              {
                "value": "O",
                "label": "O"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ElectricalControlLineIndicator",
            "name": "ElectricalControlLineIndicator",
            "nameEn": "ElectricalControlLineIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.Iso7638ConnectorIndicator",
            "name": "Iso7638ConnectorIndicator",
            "nameEn": "Iso7638ConnectorIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.DescriptionServiceAndMaintenance",
            "name": "DescriptionServiceAndMaintenance",
            "nameEn": "DescriptionServiceAndMaintenance",
            "required": false,
            "type": "text",
            "maxLength": 4000
          },
          {
            "code": "CocDataGroup.VehicleCertified155Indicator",
            "name": "VehicleCertified155Indicator",
            "nameEn": "VehicleCertified155Indicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.VehicleCertified156Indicator",
            "name": "VehicleCertified156Indicator",
            "nameEn": "VehicleCertified156Indicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ConsolidatedMaximum30MinutesPower",
            "name": "ConsolidatedMaximum30MinutesPower",
            "nameEn": "ConsolidatedMaximum30MinutesPower",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.ConsolidatedMaximumNetPowerElectric",
            "name": "ConsolidatedMaximumNetPowerElectric",
            "nameEn": "ConsolidatedMaximumNetPowerElectric",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.PureElectricVehicleIndicator",
            "name": "PureElectricVehicleIndicator",
            "nameEn": "PureElectricVehicleIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ExhaustEmissionLevel",
            "name": "ExhaustEmissionLevel",
            "nameEn": "ExhaustEmissionLevel",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Euro 0",
                "label": "Euro 0"
              },
              {
                "value": "Euro 1",
                "label": "Euro 1"
              },
              {
                "value": "Euro 2",
                "label": "Euro 2"
              },
              {
                "value": "Euro 3",
                "label": "Euro 3"
              },
              {
                "value": "Euro 4",
                "label": "Euro 4"
              },
              {
                "value": "Euro 5",
                "label": "Euro 5"
              },
              {
                "value": "Euro 5+",
                "label": "Euro 5+"
              },
              {
                "value": "Euro 5 A",
                "label": "Euro 5 A"
              },
              {
                "value": "Euro 5 B",
                "label": "Euro 5 B"
              },
              {
                "value": "Euro 5 C",
                "label": "Euro 5 C"
              },
              {
                "value": "Euro 5 D",
                "label": "Euro 5 D"
              },
              {
                "value": "Euro 5 E",
                "label": "Euro 5 E"
              },
              {
                "value": "Euro 5 F",
                "label": "Euro 5 F"
              },
              {
                "value": "Euro 5 G",
                "label": "Euro 5 G"
              },
              {
                "value": "Euro 5 H",
                "label": "Euro 5 H"
              },
              {
                "value": "Euro 5 I",
                "label": "Euro 5 I"
              },
              {
                "value": "Euro 5 J",
                "label": "Euro 5 J"
              },
              {
                "value": "Euro 5 K",
                "label": "Euro 5 K"
              },
              {
                "value": "Euro 5 L",
                "label": "Euro 5 L"
              },
              {
                "value": "Euro 5 M",
                "label": "Euro 5 M"
              },
              {
                "value": "Euro 6",
                "label": "Euro 6"
              },
              {
                "value": "Euro 6 AA",
                "label": "Euro 6 AA"
              },
              {
                "value": "Euro 6 AB",
                "label": "Euro 6 AB"
              },
              {
                "value": "Euro 6 AC",
                "label": "Euro 6 AC"
              },
              {
                "value": "Euro 6 AD",
                "label": "Euro 6 AD"
              },
              {
                "value": "Euro 6 AE",
                "label": "Euro 6 AE"
              },
              {
                "value": "Euro 6 AF",
                "label": "Euro 6 AF"
              },
              {
                "value": "Euro 6 AG",
                "label": "Euro 6 AG"
              },
              {
                "value": "Euro 6 AH",
                "label": "Euro 6 AH"
              },
              {
                "value": "Euro 6 AI",
                "label": "Euro 6 AI"
              },
              {
                "value": "Euro 6 AJ",
                "label": "Euro 6 AJ"
              },
              {
                "value": "Euro 6 AK",
                "label": "Euro 6 AK"
              },
              {
                "value": "Euro 6 AL",
                "label": "Euro 6 AL"
              },
              {
                "value": "Euro 6 AM",
                "label": "Euro 6 AM"
              },
              {
                "value": "Euro 6 AN",
                "label": "Euro 6 AN"
              },
              {
                "value": "Euro 6 AO",
                "label": "Euro 6 AO"
              },
              {
                "value": "Euro 6 AP",
                "label": "Euro 6 AP"
              },
              {
                "value": "Euro 6 AQ",
                "label": "Euro 6 AQ"
              },
              {
                "value": "Euro 6 AR",
                "label": "Euro 6 AR"
              },
              {
                "value": "Euro 6 AS",
                "label": "Euro 6 AS"
              },
              {
                "value": "Euro 6 AT",
                "label": "Euro 6 AT"
              },
              {
                "value": "Euro 6 BA",
                "label": "Euro 6 BA"
              },
              {
                "value": "Euro 6 BB",
                "label": "Euro 6 BB"
              },
              {
                "value": "Euro 6 BC",
                "label": "Euro 6 BC"
              },
              {
                "value": "Euro 6 BG",
                "label": "Euro 6 BG"
              },
              {
                "value": "Euro 6 BH",
                "label": "Euro 6 BH"
              },
              {
                "value": "Euro 6 BI",
                "label": "Euro 6 BI"
              },
              {
                "value": "Euro 6 CG",
                "label": "Euro 6 CG"
              },
              {
                "value": "Euro 6 CH",
                "label": "Euro 6 CH"
              },
              {
                "value": "Euro 6 CI",
                "label": "Euro 6 CI"
              },
              {
                "value": "Euro 6 DG",
                "label": "Euro 6 DG"
              },
              {
                "value": "Euro 6 EA",
                "label": "Euro 6 EA"
              },
              {
                "value": "Euro 6 EB",
                "label": "Euro 6 EB"
              },
              {
                "value": "Euro 6 EC",
                "label": "Euro 6 EC"
              },
              {
                "value": "Euro 6 ED",
                "label": "Euro 6 ED"
              },
              {
                "value": "Euro 6 EE",
                "label": "Euro 6 EE"
              },
              {
                "value": "Euro 6 N",
                "label": "Euro 6 N"
              },
              {
                "value": "Euro 6 O",
                "label": "Euro 6 O"
              },
              {
                "value": "Euro 6 P",
                "label": "Euro 6 P"
              },
              {
                "value": "Euro 6 PLN",
                "label": "Euro 6 PLN"
              },
              {
                "value": "Euro 6 Q",
                "label": "Euro 6 Q"
              },
              {
                "value": "Euro 6 R",
                "label": "Euro 6 R"
              },
              {
                "value": "Euro 6 S",
                "label": "Euro 6 S"
              },
              {
                "value": "Euro 6 T",
                "label": "Euro 6 T"
              },
              {
                "value": "Euro 6 U",
                "label": "Euro 6 U"
              },
              {
                "value": "Euro 6 V",
                "label": "Euro 6 V"
              },
              {
                "value": "Euro 6 W",
                "label": "Euro 6 W"
              },
              {
                "value": "Euro 6 X",
                "label": "Euro 6 X"
              },
              {
                "value": "Euro 6 Y",
                "label": "Euro 6 Y"
              },
              {
                "value": "Euro 6 ZA",
                "label": "Euro 6 ZA"
              },
              {
                "value": "Euro 6 ZB",
                "label": "Euro 6 ZB"
              },
              {
                "value": "Euro 6 ZC",
                "label": "Euro 6 ZC"
              },
              {
                "value": "Euro 6 ZD",
                "label": "Euro 6 ZD"
              },
              {
                "value": "Euro 6 ZE",
                "label": "Euro 6 ZE"
              },
              {
                "value": "Euro 6 ZF",
                "label": "Euro 6 ZF"
              },
              {
                "value": "Euro 6 ZG",
                "label": "Euro 6 ZG"
              },
              {
                "value": "Euro 6 ZH",
                "label": "Euro 6 ZH"
              },
              {
                "value": "Euro 6 ZI",
                "label": "Euro 6 ZI"
              },
              {
                "value": "Euro 6 ZJ",
                "label": "Euro 6 ZJ"
              },
              {
                "value": "Euro 6 ZK",
                "label": "Euro 6 ZK"
              },
              {
                "value": "Euro 6 ZL",
                "label": "Euro 6 ZL"
              },
              {
                "value": "Euro 7 FE",
                "label": "Euro 7 FE"
              },
              {
                "value": "Euro 7 FL",
                "label": "Euro 7 FL"
              },
              {
                "value": "Euro 7 GE",
                "label": "Euro 7 GE"
              },
              {
                "value": "Euro 7 GL",
                "label": "Euro 7 GL"
              },
              {
                "value": "Euro 7 GS",
                "label": "Euro 7 GS"
              },
              {
                "value": "Euro 7 GT",
                "label": "Euro 7 GT"
              },
              {
                "value": "Euro 7 HE",
                "label": "Euro 7 HE"
              },
              {
                "value": "Euro 7 HL",
                "label": "Euro 7 HL"
              },
              {
                "value": "Euro 7 HS",
                "label": "Euro 7 HS"
              },
              {
                "value": "Euro 7 HT",
                "label": "Euro 7 HT"
              },
              {
                "value": "Euro 7 TE",
                "label": "Euro 7 TE"
              },
              {
                "value": "Euro 7 TL",
                "label": "Euro 7 TL"
              },
              {
                "value": "Euro 7 TS",
                "label": "Euro 7 TS"
              },
              {
                "value": "Euro 7 TT",
                "label": "Euro 7 TT"
              },
              {
                "value": "Euro V G",
                "label": "Euro V G"
              },
              {
                "value": "Euro V K",
                "label": "Euro V K"
              },
              {
                "value": "EEV",
                "label": "EEV"
              },
              {
                "value": "EEV K",
                "label": "EEV K"
              },
              {
                "value": "Euro I",
                "label": "Euro I"
              },
              {
                "value": "Euro II",
                "label": "Euro II"
              },
              {
                "value": "Euro III",
                "label": "Euro III"
              },
              {
                "value": "Euro IV",
                "label": "Euro IV"
              },
              {
                "value": "Euro V",
                "label": "Euro V"
              },
              {
                "value": "Euro VI",
                "label": "Euro VI"
              },
              {
                "value": "Euro VI A",
                "label": "Euro VI A"
              },
              {
                "value": "Euro VI B",
                "label": "Euro VI B"
              },
              {
                "value": "Euro VI C",
                "label": "Euro VI C"
              },
              {
                "value": "Euro VI D",
                "label": "Euro VI D"
              },
              {
                "value": "Euro VI E",
                "label": "Euro VI E"
              },
              {
                "value": "Euro VI E+",
                "label": "Euro VI E+"
              },
              {
                "value": "AX",
                "label": "AX"
              },
              {
                "value": "AY",
                "label": "AY"
              },
              {
                "value": "AZ",
                "label": "AZ"
              },
              {
                "value": "ZX",
                "label": "ZX"
              },
              {
                "value": "ZY",
                "label": "ZY"
              },
              {
                "value": "ZZ",
                "label": "ZZ"
              }
            ],
            "maxLength": 25
          },
          {
            "code": "CocDataGroup.ExhaustEmissionLatestRegulationNumber",
            "name": "ExhaustEmissionLatestRegulationNumber",
            "nameEn": "ExhaustEmissionLatestRegulationNumber",
            "required": false,
            "type": "text",
            "maxLength": 35
          },
          {
            "code": "CocDataGroup.WltpTotalCo2EmissionSavedDueEcoInnovation",
            "name": "WltpTotalCo2EmissionSavedDueEcoInnovation",
            "nameEn": "WltpTotalCo2EmissionSavedDueEcoInnovation",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.ManufacturerHybridApplication",
            "name": "ManufacturerHybridApplication",
            "nameEn": "ManufacturerHybridApplication",
            "required": false,
            "type": "text",
            "maxLength": 150
          },
          {
            "code": "CocDataGroup.HybridApplicationCode",
            "name": "HybridApplicationCode",
            "nameEn": "HybridApplicationCode",
            "required": false,
            "type": "text",
            "maxLength": 40
          },
          {
            "code": "CocDataGroup.ClassHybridVehicle",
            "name": "ClassHybridVehicle",
            "nameEn": "ClassHybridVehicle",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "OVC-HEV",
                "label": "OVC-HEV"
              },
              {
                "value": "NOVC-HEV",
                "label": "NOVC-HEV"
              },
              {
                "value": "OVC-FCHV",
                "label": "OVC-FCHV"
              },
              {
                "value": "NOVC-FCHV",
                "label": "NOVC-FCHV"
              }
            ],
            "maxLength": 15
          },
          {
            "code": "CocDataGroup.FuelType",
            "name": "FuelType",
            "nameEn": "FuelType",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "B",
                "label": "B"
              },
              {
                "value": "D",
                "label": "D"
              },
              {
                "value": "F",
                "label": "F"
              },
              {
                "value": "M",
                "label": "M"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SubFuelType",
            "name": "SubFuelType",
            "nameEn": "SubFuelType",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "LNG",
                "label": "LNG"
              },
              {
                "value": "RH",
                "label": "RH"
              },
              {
                "value": "RL",
                "label": "RL"
              },
              {
                "value": "U",
                "label": "U"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.FuellingArrangement",
            "name": "FuellingArrangement",
            "nameEn": "FuellingArrangement",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "D1A",
                "label": "D1A"
              },
              {
                "value": "D1B",
                "label": "D1B"
              },
              {
                "value": "D2A",
                "label": "D2A"
              },
              {
                "value": "D2B",
                "label": "D2B"
              },
              {
                "value": "D3B",
                "label": "D3B"
              },
              {
                "value": "G",
                "label": "G"
              },
              {
                "value": "L",
                "label": "L"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.DualFuelType",
            "name": "DualFuelType",
            "nameEn": "DualFuelType",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Type 1A",
                "label": "Type 1A"
              },
              {
                "value": "Type 1B",
                "label": "Type 1B"
              },
              {
                "value": "Type 2A",
                "label": "Type 2A"
              },
              {
                "value": "Type 2B",
                "label": "Type 2B"
              },
              {
                "value": "Type 3B",
                "label": "Type 3B"
              }
            ],
            "maxLength": 10
          },
          {
            "code": "CocDataGroup.ElectricVehicleConfiguration",
            "name": "ElectricVehicleConfiguration",
            "nameEn": "ElectricVehicleConfiguration",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "HYBRE",
                "label": "HYBRE"
              },
              {
                "value": "MNPWE",
                "label": "MNPWE"
              },
              {
                "value": "PUREE",
                "label": "PUREE"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedActualMass",
            "name": "AllowedActualMass",
            "nameEn": "AllowedActualMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedActualMassMin",
            "name": "AllowedActualMassMin",
            "nameEn": "AllowedActualMassMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedActualMassMax",
            "name": "AllowedActualMassMax",
            "nameEn": "AllowedActualMassMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedTechnicallyPermissibleMaximumLadenMass",
            "name": "AllowedTechnicallyPermissibleMaximumLadenMass",
            "nameEn": "AllowedTechnicallyPermissibleMaximumLadenMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedTechnicallyPermissibleMaximumLadenMassMin",
            "name": "AllowedTechnicallyPermissibleMaximumLadenMassMin",
            "nameEn": "AllowedTechnicallyPermissibleMaximumLadenMassMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedTechnicallyPermissibleMaximumLadenMassMax",
            "name": "AllowedTechnicallyPermissibleMaximumLadenMassMax",
            "nameEn": "AllowedTechnicallyPermissibleMaximumLadenMassMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedFrontalArea",
            "name": "AllowedFrontalArea",
            "nameEn": "AllowedFrontalArea",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedFrontalAreaMin",
            "name": "AllowedFrontalAreaMin",
            "nameEn": "AllowedFrontalAreaMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedFrontalAreaMax",
            "name": "AllowedFrontalAreaMax",
            "nameEn": "AllowedFrontalAreaMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedRollingResistance",
            "name": "AllowedRollingResistance",
            "nameEn": "AllowedRollingResistance",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.999,
            "precision": 3
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedRollingResistanceMin",
            "name": "AllowedRollingResistanceMin",
            "nameEn": "AllowedRollingResistanceMin",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.999,
            "precision": 3
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedRollingResistanceMax",
            "name": "AllowedRollingResistanceMax",
            "nameEn": "AllowedRollingResistanceMax",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.999,
            "precision": 3
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedCrossSectionalAreaAirFrontGrill",
            "name": "AllowedCrossSectionalAreaAirFrontGrill",
            "nameEn": "AllowedCrossSectionalAreaAirFrontGrill",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedCrossSectionalAreaAirFrontGrillMin",
            "name": "AllowedCrossSectionalAreaAirFrontGrillMin",
            "nameEn": "AllowedCrossSectionalAreaAirFrontGrillMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.AllowedParameterValuesMultistageGroup.AllowedCrossSectionalAreaAirFrontGrillMax",
            "name": "AllowedCrossSectionalAreaAirFrontGrillMax",
            "nameEn": "AllowedCrossSectionalAreaAirFrontGrillMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativeName",
            "name": "EURepresentativeName",
            "nameEn": "EURepresentativeName",
            "required": false,
            "type": "text",
            "maxLength": 150
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativeAddressLine1",
            "name": "EURepresentativeAddressLine1",
            "nameEn": "EURepresentativeAddressLine1",
            "required": false,
            "type": "text",
            "maxLength": 150
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativeAddressLine2",
            "name": "EURepresentativeAddressLine2",
            "nameEn": "EURepresentativeAddressLine2",
            "required": false,
            "type": "text",
            "maxLength": 150
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativeAddressLine3",
            "name": "EURepresentativeAddressLine3",
            "nameEn": "EURepresentativeAddressLine3",
            "required": false,
            "type": "text",
            "maxLength": 150
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativePlaceOfResidence",
            "name": "EURepresentativePlaceOfResidence",
            "nameEn": "EURepresentativePlaceOfResidence",
            "required": false,
            "type": "text",
            "maxLength": 80
          },
          {
            "code": "CocDataGroup.EURepresentativeGroup.EURepresentativeCountryOfResidence",
            "name": "EURepresentativeCountryOfResidence",
            "nameEn": "EURepresentativeCountryOfResidence",
            "required": false,
            "type": "text",
            "maxLength": 80
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfAxles",
            "name": "NumberOfAxles",
            "nameEn": "NumberOfAxles",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfWheels",
            "name": "NumberOfWheels",
            "nameEn": "NumberOfWheels",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfAxlesWithTwinWheels",
            "name": "NumberOfAxlesWithTwinWheels",
            "nameEn": "NumberOfAxlesWithTwinWheels",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSteeredAxles",
            "name": "NumberOfSteeredAxles",
            "nameEn": "NumberOfSteeredAxles",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfPoweredAxles",
            "name": "NumberOfPoweredAxles",
            "nameEn": "NumberOfPoweredAxles",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfBrakedAxles",
            "name": "NumberOfBrakedAxles",
            "nameEn": "NumberOfBrakedAxles",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfDoors",
            "name": "NumberOfDoors",
            "nameEn": "NumberOfDoors",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.AutomatedVehicle",
            "name": "AutomatedVehicle",
            "nameEn": "AutomatedVehicle",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "AUTOM",
                "label": "AUTOM"
              },
              {
                "value": "FULAT",
                "label": "FULAT"
              },
              {
                "value": "NONAT",
                "label": "NONAT"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSeatingPositionsIncludingDriver",
            "name": "NumberOfSeatingPositionsIncludingDriver",
            "nameEn": "NumberOfSeatingPositionsIncludingDriver",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSeatingPositionsExcludingDriver",
            "name": "NumberOfSeatingPositionsExcludingDriver",
            "nameEn": "NumberOfSeatingPositionsExcludingDriver",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSeatsStationaryUseOnly",
            "name": "NumberOfSeatsStationaryUseOnly",
            "nameEn": "NumberOfSeatsStationaryUseOnly",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSeatingPositionsLowerDeck",
            "name": "NumberOfSeatingPositionsLowerDeck",
            "nameEn": "NumberOfSeatingPositionsLowerDeck",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSeatingPositionsUpperDeck",
            "name": "NumberOfSeatingPositionsUpperDeck",
            "nameEn": "NumberOfSeatingPositionsUpperDeck",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfWheelchairUserAccessiblePositions",
            "name": "NumberOfWheelchairUserAccessiblePositions",
            "nameEn": "NumberOfWheelchairUserAccessiblePositions",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfStandingPlaces",
            "name": "NumberOfStandingPlaces",
            "nameEn": "NumberOfStandingPlaces",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.SeatingPositionConfiguration",
            "name": "SeatingPositionConfiguration",
            "nameEn": "SeatingPositionConfiguration",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "SAD",
                "label": "SAD"
              },
              {
                "value": "SEA",
                "label": "SEA"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.ReversibleDrivingPositionIndicator",
            "name": "ReversibleDrivingPositionIndicator",
            "nameEn": "ReversibleDrivingPositionIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.LocationArrangementSeats",
            "name": "LocationArrangementSeats",
            "nameEn": "LocationArrangementSeats",
            "required": false,
            "type": "text",
            "maxLength": 40
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.SteeringCategory",
            "name": "SteeringCategory",
            "nameEn": "SteeringCategory",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "DIFFL",
                "label": "DIFFL"
              },
              {
                "value": "HYDRL",
                "label": "HYDRL"
              },
              {
                "value": "MANUL",
                "label": "MANUL"
              },
              {
                "value": "POWER",
                "label": "POWER"
              },
              {
                "value": "SERVO",
                "label": "SERVO"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.NumberOfSetsBallastMasses",
            "name": "NumberOfSetsBallastMasses",
            "nameEn": "NumberOfSetsBallastMasses",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.GeneralConstructionGroup.AdvancedBrakingSystem",
            "name": "AdvancedBrakingSystem",
            "nameEn": "AdvancedBrakingSystem",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "ABS",
                "label": "ABS"
              },
              {
                "value": "ACB",
                "label": "ACB"
              },
              {
                "value": "CBS",
                "label": "CBS"
              },
              {
                "value": "NON",
                "label": "NON"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.DimensionGroup.Wheelbase",
            "name": "Wheelbase",
            "nameEn": "Wheelbase",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WheelbaseAdjustableMin",
            "name": "WheelbaseAdjustableMin",
            "nameEn": "WheelbaseAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WheelbaseAdjustableMax",
            "name": "WheelbaseAdjustableMax",
            "nameEn": "WheelbaseAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WheelBaseSideCar",
            "name": "WheelBaseSideCar",
            "nameEn": "WheelBaseSideCar",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WheelBaseGroundRatio",
            "name": "WheelBaseGroundRatio",
            "nameEn": "WheelBaseGroundRatio",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.DimensionGroup.Length",
            "name": "Length",
            "nameEn": "Length",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.LengthAdjustableMin",
            "name": "LengthAdjustableMin",
            "nameEn": "LengthAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.LengthAdjustableMax",
            "name": "LengthAdjustableMax",
            "nameEn": "LengthAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.Width",
            "name": "Width",
            "nameEn": "Width",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WidthAdjustableMin",
            "name": "WidthAdjustableMin",
            "nameEn": "WidthAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.WidthAdjustableMax",
            "name": "WidthAdjustableMax",
            "nameEn": "WidthAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.Height",
            "name": "Height",
            "nameEn": "Height",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.HeightAdjustableMin",
            "name": "HeightAdjustableMin",
            "nameEn": "HeightAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.HeightAdjustableMax",
            "name": "HeightAdjustableMax",
            "nameEn": "HeightAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.SeatingHeight",
            "name": "SeatingHeight",
            "nameEn": "SeatingHeight",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.RearOverhang",
            "name": "RearOverhang",
            "nameEn": "RearOverhang",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.RearOverhangAdjustableMin",
            "name": "RearOverhangAdjustableMin",
            "nameEn": "RearOverhangAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.RearOverhangAdjustableMax",
            "name": "RearOverhangAdjustableMax",
            "nameEn": "RearOverhangAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleRearOverhang",
            "name": "MaximumPermissibleRearOverhang",
            "nameEn": "MaximumPermissibleRearOverhang",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleLength",
            "name": "MaximumPermissibleLength",
            "nameEn": "MaximumPermissibleLength",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleLengthMin",
            "name": "MaximumPermissibleLengthMin",
            "nameEn": "MaximumPermissibleLengthMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleLengthMax",
            "name": "MaximumPermissibleLengthMax",
            "nameEn": "MaximumPermissibleLengthMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleWidth",
            "name": "MaximumPermissibleWidth",
            "nameEn": "MaximumPermissibleWidth",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleWidthMin",
            "name": "MaximumPermissibleWidthMin",
            "nameEn": "MaximumPermissibleWidthMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleWidthMax",
            "name": "MaximumPermissibleWidthMax",
            "nameEn": "MaximumPermissibleWidthMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleHeight",
            "name": "MaximumPermissibleHeight",
            "nameEn": "MaximumPermissibleHeight",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleHeightMin",
            "name": "MaximumPermissibleHeightMin",
            "nameEn": "MaximumPermissibleHeightMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumPermissibleHeightMax",
            "name": "MaximumPermissibleHeightMax",
            "nameEn": "MaximumPermissibleHeightMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.DimensionGroup.LengthLoadingArea",
            "name": "LengthLoadingArea",
            "nameEn": "LengthLoadingArea",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.LengthLoadingAreaAdjustableMin",
            "name": "LengthLoadingAreaAdjustableMin",
            "nameEn": "LengthLoadingAreaAdjustableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.LengthLoadingAreaAdjustableMax",
            "name": "LengthLoadingAreaAdjustableMax",
            "nameEn": "LengthLoadingAreaAdjustableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.DimensionGroup.ElongatedCabIndicator",
            "name": "ElongatedCabIndicator",
            "nameEn": "ElongatedCabIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.DimensionGroup.AerodynamicDeviceEquipped",
            "name": "AerodynamicDeviceEquipped",
            "nameEn": "AerodynamicDeviceEquipped",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "BOTH",
                "label": "BOTH"
              },
              {
                "value": "FRONT",
                "label": "FRONT"
              },
              {
                "value": "NONE",
                "label": "NONE"
              },
              {
                "value": "REAR",
                "label": "REAR"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.DimensionGroup.MaximumAuthorisedDimensionsDerogationIndicator",
            "name": "MaximumAuthorisedDimensionsDerogationIndicator",
            "nameEn": "MaximumAuthorisedDimensionsDerogationIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.MassGroup.MassInRunningOrder",
            "name": "MassInRunningOrder",
            "nameEn": "MassInRunningOrder",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.MassInRunningOrderVariableMin",
            "name": "MassInRunningOrderVariableMin",
            "nameEn": "MassInRunningOrderVariableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.MassInRunningOrderVariableMax",
            "name": "MassInRunningOrderVariableMax",
            "nameEn": "MassInRunningOrderVariableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.ActualMass",
            "name": "ActualMass",
            "nameEn": "ActualMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.MassInRunningOrderIncomplete",
            "name": "MassInRunningOrderIncomplete",
            "nameEn": "MassInRunningOrderIncomplete",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.TechnicallyPermissibleMaximumLadenMass",
            "name": "TechnicallyPermissibleMaximumLadenMass",
            "nameEn": "TechnicallyPermissibleMaximumLadenMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.TechnicallyPermissibleMaximumLadenMassVariableMin",
            "name": "TechnicallyPermissibleMaximumLadenMassVariableMin",
            "nameEn": "TechnicallyPermissibleMaximumLadenMassVariableMin",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.TechnicallyPermissibleMaximumLadenMassVariableMax",
            "name": "TechnicallyPermissibleMaximumLadenMassVariableMax",
            "nameEn": "TechnicallyPermissibleMaximumLadenMassVariableMax",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.MinimumMassCompleted",
            "name": "MinimumMassCompleted",
            "nameEn": "MinimumMassCompleted",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.AdditionalMassAlternativePropulsion",
            "name": "AdditionalMassAlternativePropulsion",
            "nameEn": "AdditionalMassAlternativePropulsion",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99999
          },
          {
            "code": "CocDataGroup.MassGroup.AdditionalMassDueToBatteries",
            "name": "AdditionalMassDueToBatteries",
            "nameEn": "AdditionalMassDueToBatteries",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 9999
          },
          {
            "code": "CocDataGroup.MassGroup.BallastMassTotal",
            "name": "BallastMassTotal",
            "nameEn": "BallastMassTotal",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.MassGroup.ThreePointLiftingMechanismMaximumTowableMass",
            "name": "ThreePointLiftingMechanismMaximumTowableMass",
            "nameEn": "ThreePointLiftingMechanismMaximumTowableMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.GearGroup.GearboxType",
            "name": "GearboxType",
            "nameEn": "GearboxType",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "A",
                "label": "A"
              },
              {
                "value": "C",
                "label": "C"
              },
              {
                "value": "D",
                "label": "D"
              },
              {
                "value": "F",
                "label": "F"
              },
              {
                "value": "G",
                "label": "G"
              },
              {
                "value": "H",
                "label": "H"
              },
              {
                "value": "M",
                "label": "M"
              },
              {
                "value": "O",
                "label": "O"
              },
              {
                "value": "S",
                "label": "S"
              },
              {
                "value": "W",
                "label": "W"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.ConfigurationDoorsGroup.NumberOfDoorsFront",
            "name": "NumberOfDoorsFront",
            "nameEn": "NumberOfDoorsFront",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.ConfigurationDoorsGroup.NumberOfDoorsLeft",
            "name": "NumberOfDoorsLeft",
            "nameEn": "NumberOfDoorsLeft",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.ConfigurationDoorsGroup.NumberOfDoorsRight",
            "name": "NumberOfDoorsRight",
            "nameEn": "NumberOfDoorsRight",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.ConfigurationDoorsGroup.NumberOfDoorsBack",
            "name": "NumberOfDoorsBack",
            "nameEn": "NumberOfDoorsBack",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.WltpEmissionTestMass",
            "name": "WltpEmissionTestMass",
            "nameEn": "WltpEmissionTestMass",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.WltpFrontalArea",
            "name": "WltpFrontalArea",
            "nameEn": "WltpFrontalArea",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 99.999999,
            "precision": 6
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.WltpRoadLoadCoefficientF0",
            "name": "WltpRoadLoadCoefficientF0",
            "nameEn": "WltpRoadLoadCoefficientF0",
            "required": false,
            "type": "number",
            "min": -999.999999,
            "max": 999.999999,
            "precision": 6
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.WltpRoadLoadCoefficientF1",
            "name": "WltpRoadLoadCoefficientF1",
            "nameEn": "WltpRoadLoadCoefficientF1",
            "required": false,
            "type": "number",
            "min": -999.999999,
            "max": 999.999999,
            "precision": 6
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.WltpRoadLoadCoefficientF2",
            "name": "WltpRoadLoadCoefficientF2",
            "nameEn": "WltpRoadLoadCoefficientF2",
            "required": false,
            "type": "number",
            "min": -999.999999,
            "max": 999.999999,
            "precision": 6
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.ProjectedFrontalAreaAirEntranceFrontGrill",
            "name": "ProjectedFrontalAreaAirEntranceFrontGrill",
            "nameEn": "ProjectedFrontalAreaAirEntranceFrontGrill",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 999999
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.DrivingCycleClass",
            "name": "DrivingCycleClass",
            "nameEn": "DrivingCycleClass",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "1",
                "label": "1"
              },
              {
                "value": "2",
                "label": "2"
              },
              {
                "value": "3a",
                "label": "3a"
              },
              {
                "value": "3b",
                "label": "3b"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.DrivingCycleDownscalingFactor",
            "name": "DrivingCycleDownscalingFactor",
            "nameEn": "DrivingCycleDownscalingFactor",
            "required": false,
            "type": "number",
            "min": -99.999,
            "max": 99.999,
            "precision": 3
          },
          {
            "code": "CocDataGroup.WltpEmissionTestParametersGroup.DrivingCycleCappedSpeedIndicator",
            "name": "DrivingCycleCappedSpeedIndicator",
            "nameEn": "DrivingCycleCappedSpeedIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.VectoGroup.CryptographicHashManufacturerRecord",
            "name": "CryptographicHashManufacturerRecord",
            "nameEn": "CryptographicHashManufacturerRecord",
            "required": false,
            "type": "text",
            "maxLength": 64
          },
          {
            "code": "CocDataGroup.VectoGroup.ZeroEmissionHeavyDutyIndicator",
            "name": "ZeroEmissionHeavyDutyIndicator",
            "nameEn": "ZeroEmissionHeavyDutyIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.VectoGroup.VocationalVehicleIndicator",
            "name": "VocationalVehicleIndicator",
            "nameEn": "VocationalVehicleIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.VectoGroup.CryptographicHashCustomerInformationFile",
            "name": "CryptographicHashCustomerInformationFile",
            "nameEn": "CryptographicHashCustomerInformationFile",
            "required": false,
            "type": "text",
            "maxLength": 64
          },
          {
            "code": "CocDataGroup.VectoGroup.AveragePayload",
            "name": "AveragePayload",
            "nameEn": "AveragePayload",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.AverageOccupancy",
            "name": "AverageOccupancy",
            "nameEn": "AverageOccupancy",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.99,
            "precision": 2
          },
          {
            "code": "CocDataGroup.VectoGroup.VehicleGroup",
            "name": "VehicleGroup",
            "nameEn": "VehicleGroup",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "1",
                "label": "1"
              },
              {
                "value": "10",
                "label": "10"
              },
              {
                "value": "10v",
                "label": "10v"
              },
              {
                "value": "11",
                "label": "11"
              },
              {
                "value": "111",
                "label": "111"
              },
              {
                "value": "111V",
                "label": "111V"
              },
              {
                "value": "112",
                "label": "112"
              },
              {
                "value": "112V",
                "label": "112V"
              },
              {
                "value": "113",
                "label": "113"
              },
              {
                "value": "12",
                "label": "12"
              },
              {
                "value": "121",
                "label": "121"
              },
              {
                "value": "121V",
                "label": "121V"
              },
              {
                "value": "122",
                "label": "122"
              },
              {
                "value": "122V",
                "label": "122V"
              },
              {
                "value": "123",
                "label": "123"
              },
              {
                "value": "123V",
                "label": "123V"
              },
              {
                "value": "124",
                "label": "124"
              },
              {
                "value": "124V",
                "label": "124V"
              },
              {
                "value": "125",
                "label": "125"
              },
              {
                "value": "126",
                "label": "126"
              },
              {
                "value": "13",
                "label": "13"
              },
              {
                "value": "131",
                "label": "131"
              },
              {
                "value": "131V",
                "label": "131V"
              },
              {
                "value": "132",
                "label": "132"
              },
              {
                "value": "132V",
                "label": "132V"
              },
              {
                "value": "133",
                "label": "133"
              },
              {
                "value": "14",
                "label": "14"
              },
              {
                "value": "141",
                "label": "141"
              },
              {
                "value": "141V",
                "label": "141V"
              },
              {
                "value": "142",
                "label": "142"
              },
              {
                "value": "142V",
                "label": "142V"
              },
              {
                "value": "143",
                "label": "143"
              },
              {
                "value": "15",
                "label": "15"
              },
              {
                "value": "16",
                "label": "16"
              },
              {
                "value": "17",
                "label": "17"
              },
              {
                "value": "18",
                "label": "18"
              },
              {
                "value": "19",
                "label": "19"
              },
              {
                "value": "1s",
                "label": "1s"
              },
              {
                "value": "2",
                "label": "2"
              },
              {
                "value": "221",
                "label": "221"
              },
              {
                "value": "222",
                "label": "222"
              },
              {
                "value": "223",
                "label": "223"
              },
              {
                "value": "231",
                "label": "231"
              },
              {
                "value": "232",
                "label": "232"
              },
              {
                "value": "233",
                "label": "233"
              },
              {
                "value": "3",
                "label": "3"
              },
              {
                "value": "31a",
                "label": "31a"
              },
              {
                "value": "31b1",
                "label": "31b1"
              },
              {
                "value": "31b2",
                "label": "31b2"
              },
              {
                "value": "31c",
                "label": "31c"
              },
              {
                "value": "31d",
                "label": "31d"
              },
              {
                "value": "31e",
                "label": "31e"
              },
              {
                "value": "32a",
                "label": "32a"
              },
              {
                "value": "32b",
                "label": "32b"
              },
              {
                "value": "32c",
                "label": "32c"
              },
              {
                "value": "32d",
                "label": "32d"
              },
              {
                "value": "32e",
                "label": "32e"
              },
              {
                "value": "32f",
                "label": "32f"
              },
              {
                "value": "33a",
                "label": "33a"
              },
              {
                "value": "33b1",
                "label": "33b1"
              },
              {
                "value": "33b2",
                "label": "33b2"
              },
              {
                "value": "33c",
                "label": "33c"
              },
              {
                "value": "33d",
                "label": "33d"
              },
              {
                "value": "33e",
                "label": "33e"
              },
              {
                "value": "34a",
                "label": "34a"
              },
              {
                "value": "34b",
                "label": "34b"
              },
              {
                "value": "34c",
                "label": "34c"
              },
              {
                "value": "34d",
                "label": "34d"
              },
              {
                "value": "34e",
                "label": "34e"
              },
              {
                "value": "34f",
                "label": "34f"
              },
              {
                "value": "35a",
                "label": "35a"
              },
              {
                "value": "35b1",
                "label": "35b1"
              },
              {
                "value": "35b2",
                "label": "35b2"
              },
              {
                "value": "35c",
                "label": "35c"
              },
              {
                "value": "36a",
                "label": "36a"
              },
              {
                "value": "36b",
                "label": "36b"
              },
              {
                "value": "36c",
                "label": "36c"
              },
              {
                "value": "36d",
                "label": "36d"
              },
              {
                "value": "36e",
                "label": "36e"
              },
              {
                "value": "36f",
                "label": "36f"
              },
              {
                "value": "37a",
                "label": "37a"
              },
              {
                "value": "37b1",
                "label": "37b1"
              },
              {
                "value": "37b2",
                "label": "37b2"
              },
              {
                "value": "37c",
                "label": "37c"
              },
              {
                "value": "37d",
                "label": "37d"
              },
              {
                "value": "37e",
                "label": "37e"
              },
              {
                "value": "38a",
                "label": "38a"
              },
              {
                "value": "38b",
                "label": "38b"
              },
              {
                "value": "38c",
                "label": "38c"
              },
              {
                "value": "38d",
                "label": "38d"
              },
              {
                "value": "38e",
                "label": "38e"
              },
              {
                "value": "38f",
                "label": "38f"
              },
              {
                "value": "39a",
                "label": "39a"
              },
              {
                "value": "39b1",
                "label": "39b1"
              },
              {
                "value": "39b2",
                "label": "39b2"
              },
              {
                "value": "39c",
                "label": "39c"
              },
              {
                "value": "4",
                "label": "4"
              },
              {
                "value": "40a",
                "label": "40a"
              },
              {
                "value": "40b",
                "label": "40b"
              },
              {
                "value": "40c",
                "label": "40c"
              },
              {
                "value": "40d",
                "label": "40d"
              },
              {
                "value": "40e",
                "label": "40e"
              },
              {
                "value": "40f",
                "label": "40f"
              },
              {
                "value": "421",
                "label": "421"
              },
              {
                "value": "421V",
                "label": "421V"
              },
              {
                "value": "422",
                "label": "422"
              },
              {
                "value": "422V",
                "label": "422V"
              },
              {
                "value": "423",
                "label": "423"
              },
              {
                "value": "431",
                "label": "431"
              },
              {
                "value": "431V",
                "label": "431V"
              },
              {
                "value": "432",
                "label": "432"
              },
              {
                "value": "432V",
                "label": "432V"
              },
              {
                "value": "433",
                "label": "433"
              },
              {
                "value": "441",
                "label": "441"
              },
              {
                "value": "441V",
                "label": "441V"
              },
              {
                "value": "442",
                "label": "442"
              },
              {
                "value": "442V",
                "label": "442V"
              },
              {
                "value": "443",
                "label": "443"
              },
              {
                "value": "4v",
                "label": "4v"
              },
              {
                "value": "5",
                "label": "5"
              },
              {
                "value": "51",
                "label": "51"
              },
              {
                "value": "52",
                "label": "52"
              },
              {
                "value": "53",
                "label": "53"
              },
              {
                "value": "54",
                "label": "54"
              },
              {
                "value": "541",
                "label": "541"
              },
              {
                "value": "542",
                "label": "542"
              },
              {
                "value": "543",
                "label": "543"
              },
              {
                "value": "55",
                "label": "55"
              },
              {
                "value": "56",
                "label": "56"
              },
              {
                "value": "5v",
                "label": "5v"
              },
              {
                "value": "6",
                "label": "6"
              },
              {
                "value": "611",
                "label": "611"
              },
              {
                "value": "611V",
                "label": "611V"
              },
              {
                "value": "612",
                "label": "612"
              },
              {
                "value": "612V",
                "label": "612V"
              },
              {
                "value": "621",
                "label": "621"
              },
              {
                "value": "621V",
                "label": "621V"
              },
              {
                "value": "622",
                "label": "622"
              },
              {
                "value": "622V",
                "label": "622V"
              },
              {
                "value": "623",
                "label": "623"
              },
              {
                "value": "623V",
                "label": "623V"
              },
              {
                "value": "624",
                "label": "624"
              },
              {
                "value": "624V",
                "label": "624V"
              },
              {
                "value": "625",
                "label": "625"
              },
              {
                "value": "631",
                "label": "631"
              },
              {
                "value": "631V",
                "label": "631V"
              },
              {
                "value": "632",
                "label": "632"
              },
              {
                "value": "632V",
                "label": "632V"
              },
              {
                "value": "633",
                "label": "633"
              },
              {
                "value": "7",
                "label": "7"
              },
              {
                "value": "8",
                "label": "8"
              },
              {
                "value": "9",
                "label": "9"
              },
              {
                "value": "9v",
                "label": "9v"
              },
              {
                "value": "31",
                "label": "31"
              },
              {
                "value": "32",
                "label": "32"
              },
              {
                "value": "33",
                "label": "33"
              },
              {
                "value": "34",
                "label": "34"
              },
              {
                "value": "35",
                "label": "35"
              },
              {
                "value": "36",
                "label": "36"
              },
              {
                "value": "37",
                "label": "37"
              },
              {
                "value": "38",
                "label": "38"
              },
              {
                "value": "39",
                "label": "39"
              },
              {
                "value": "40",
                "label": "40"
              }
            ],
            "maxLength": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.VehicleSubgroup",
            "name": "VehicleSubgroup",
            "nameEn": "VehicleSubgroup",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "4-UD",
                "label": "4-UD"
              },
              {
                "value": "4-RD",
                "label": "4-RD"
              },
              {
                "value": "4-LH",
                "label": "4-LH"
              },
              {
                "value": "9-RD",
                "label": "9-RD"
              },
              {
                "value": "9-LH",
                "label": "9-LH"
              },
              {
                "value": "5-RD",
                "label": "5-RD"
              },
              {
                "value": "5-LH",
                "label": "5-LH"
              },
              {
                "value": "10-RD",
                "label": "10-RD"
              },
              {
                "value": "10-LH",
                "label": "10-LH"
              },
              {
                "value": "P31 SD",
                "label": "P31 SD"
              },
              {
                "value": "P31 DD",
                "label": "P31 DD"
              },
              {
                "value": "P32 SD",
                "label": "P32 SD"
              },
              {
                "value": "P32 DD",
                "label": "P32 DD"
              },
              {
                "value": "P33 SD",
                "label": "P33 SD"
              },
              {
                "value": "P33 DD",
                "label": "P33 DD"
              },
              {
                "value": "P34 SD",
                "label": "P34 SD"
              },
              {
                "value": "P34 DD",
                "label": "P34 DD"
              },
              {
                "value": "P35 SD",
                "label": "P35 SD"
              },
              {
                "value": "P35 DD",
                "label": "P35 DD"
              },
              {
                "value": "P36 SD",
                "label": "P36 SD"
              },
              {
                "value": "P36 DD",
                "label": "P36 DD"
              },
              {
                "value": "P37 SD",
                "label": "P37 SD"
              },
              {
                "value": "P37 DD",
                "label": "P37 DD"
              },
              {
                "value": "P38 SD",
                "label": "P38 SD"
              },
              {
                "value": "P38 DD",
                "label": "P38 DD"
              },
              {
                "value": "P39 SD",
                "label": "P39 SD"
              },
              {
                "value": "P39 DD",
                "label": "P39 DD"
              },
              {
                "value": "P40 SD",
                "label": "P40 SD"
              },
              {
                "value": "P40 DD",
                "label": "P40 DD"
              }
            ],
            "maxLength": 10
          },
          {
            "code": "CocDataGroup.VectoGroup.CryptographicHashVehicleFile",
            "name": "CryptographicHashVehicleFile",
            "nameEn": "CryptographicHashVehicleFile",
            "required": false,
            "type": "text",
            "maxLength": 64
          },
          {
            "code": "CocDataGroup.VectoGroup.CargoVolume",
            "name": "CargoVolume",
            "nameEn": "CargoVolume",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 999.999,
            "precision": 3
          },
          {
            "code": "CocDataGroup.VectoGroup.VolumeOrientationIndicator",
            "name": "VolumeOrientationIndicator",
            "nameEn": "VolumeOrientationIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.VectoGroup.SpecificCo2EmissionsMass",
            "name": "SpecificCo2EmissionsMass",
            "nameEn": "SpecificCo2EmissionsMass",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.SpecificCo2EmissionsPerson",
            "name": "SpecificCo2EmissionsPerson",
            "nameEn": "SpecificCo2EmissionsPerson",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.EfficiencyRatioKilometer",
            "name": "EfficiencyRatioKilometer",
            "nameEn": "EfficiencyRatioKilometer",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.EfficiencyRatioTonKilometer",
            "name": "EfficiencyRatioTonKilometer",
            "nameEn": "EfficiencyRatioTonKilometer",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.VectoGroup.EfficiencyRatioM3Kilometer",
            "name": "EfficiencyRatioM3Kilometer",
            "nameEn": "EfficiencyRatioM3Kilometer",
            "required": false,
            "type": "number",
            "min": 0,
            "max": 9999.99999,
            "precision": 5
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainCrawlerUndercarriageConfiguration",
            "name": "TrackTrainCrawlerUndercarriageConfiguration",
            "nameEn": "TrackTrainCrawlerUndercarriageConfiguration",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "STF",
                "label": "STF"
              },
              {
                "value": "STR",
                "label": "STR"
              },
              {
                "value": "TFR",
                "label": "TFR"
              },
              {
                "value": "CTT",
                "label": "CTT"
              }
            ],
            "maxLength": 3
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainNumberOfBrakedSet",
            "name": "TrackTrainNumberOfBrakedSet",
            "nameEn": "TrackTrainNumberOfBrakedSet",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainNumberOfPoweredSet",
            "name": "TrackTrainNumberOfPoweredSet",
            "nameEn": "TrackTrainNumberOfPoweredSet",
            "required": false,
            "type": "number",
            "precision": 0,
            "min": 0,
            "max": 99
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainSteeringBySpeedSideIndicator",
            "name": "TrackTrainSteeringBySpeedSideIndicator",
            "nameEn": "TrackTrainSteeringBySpeedSideIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainSteeringByArticulationCentreAxisIndicator",
            "name": "TrackTrainSteeringByArticulationCentreAxisIndicator",
            "nameEn": "TrackTrainSteeringByArticulationCentreAxisIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainSteeringByArticulationCentreAxisDirectionIndicator",
            "name": "TrackTrainSteeringByArticulationCentreAxisDirectionIndicator",
            "nameEn": "TrackTrainSteeringByArticulationCentreAxisDirectionIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.TrackTrainGroup.TrackTrainSteeringByPivotingOppositeIndicator",
            "name": "TrackTrainSteeringByPivotingOppositeIndicator",
            "nameEn": "TrackTrainSteeringByPivotingOppositeIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.FallingObjectsProtectiveStructureForestryIndicator",
            "name": "FallingObjectsProtectiveStructureForestryIndicator",
            "nameEn": "FallingObjectsProtectiveStructureForestryIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.FallingObjectsProtectiveStructureNonForestryIndicator",
            "name": "FallingObjectsProtectiveStructureNonForestryIndicator",
            "nameEn": "FallingObjectsProtectiveStructureNonForestryIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.ProtectionPenetratingObjectsForestryIndicator",
            "name": "ProtectionPenetratingObjectsForestryIndicator",
            "nameEn": "ProtectionPenetratingObjectsForestryIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.ProtectionPenetratingObjectsNonForestryIndicator",
            "name": "ProtectionPenetratingObjectsNonForestryIndicator",
            "nameEn": "ProtectionPenetratingObjectsNonForestryIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.CabCategory",
            "name": "CabCategory",
            "nameEn": "CabCategory",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "2",
                "label": "2"
              },
              {
                "value": "3",
                "label": "3"
              },
              {
                "value": "4",
                "label": "4"
              }
            ],
            "maxLength": 2
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.DustFilterIndicator",
            "name": "DustFilterIndicator",
            "nameEn": "DustFilterIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.AerosolIndicator",
            "name": "AerosolIndicator",
            "nameEn": "AerosolIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.VapourFilterIndicator",
            "name": "VapourFilterIndicator",
            "nameEn": "VapourFilterIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.MachineryMountedIndicator",
            "name": "MachineryMountedIndicator",
            "nameEn": "MachineryMountedIndicator",
            "required": false,
            "type": "enum",
            "options": [
              {
                "value": "Y",
                "label": "Y"
              },
              {
                "value": "N",
                "label": "N"
              }
            ],
            "maxLength": 1
          },
          {
            "code": "CocDataGroup.SpecialPurposesConstructionCharacteristicsGroup.GeneralDescriptionMachinery",
            "name": "GeneralDescriptionMachinery",
            "nameEn": "GeneralDescriptionMachinery",
            "required": false,
            "type": "text",
            "maxLength": 500
          }
        ]
      }
    ]
  }
];

/** 静态演示用的条件字典，与后端 engine.mjs 的 dictionaries 保持一致。 */
export const dictionaries: Record<string, string[]> = {
  projectStatus: ["planned", "active", "suspended", "completed", "cancelled"],
  projectStage: [
    "concept",
    "development",
    "prototype",
    "validation",
    "production",
    "maintenance",
  ],
  activityStatus: ["pending", "active", "overdue", "completed", "cancelled"],
  approvalResult: ["approved", "rejected"],
};
