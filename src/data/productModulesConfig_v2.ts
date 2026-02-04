// 修正后的产品模块配置 - 支持三维度数据（周、月、年）

export interface BaselineField {
  id: string;
  name: string;
  description: string;
  type: 'number' | 'text' | 'date';
  required: boolean;
  unit?: string;
}

export interface DataField {
  id: string;
  name: string;
  description: string;
  type: 'number' | 'text' | 'date';
  required: boolean;
  unit?: string;
  isCalculated: boolean;
  formula?: string;
  dependencies?: string[];
}

export interface ProductConfig {
  id: string;
  name: string;
  description: string;
  icon: string;

  // 基线字段（年度级别）
  baselineFields: BaselineField[];

  // 自然周数据字段（W1-W52）
  weeklyFields: DataField[];

  // 自然月数据字段（1月-12月）
  monthlyFields?: DataField[];

  // 年度汇总数据字段（W52等）
  annualFields?: DataField[];

  // 是否有月度数据
  hasMonthlyData: boolean;

  // 是否有年度数据
  hasAnnualData: boolean;
}

// 产品一：预问诊系统
export const PreConsultationConfig: ProductConfig = {
  id: 'pre-consultation',
  name: '预问诊系统',
  description: '患者在线预问诊系统',
  icon: 'MessageSquare',

  baselineFields: [
    {
      id: 'weekly_online_registration',
      name: '周-线上挂号量',
      description: '第x周线上挂号的总人数,作为预问诊系统的用户基数参考',
      type: 'number',
      required: true,
      unit: '人',
    },
  ],

  weeklyFields: [
    {
      id: 'avg_registration',
      name: '周-平均挂号量',
      description: '第x周医院的平均每日挂号总量,反映医院整体就诊需求',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'department_clicks',
      name: '周-科室入口点击量(人数)',
      description: '第x周用户点击预问诊科室入口的独立用户数',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'inquiry_count',
      name: '周-问询量人数',
      description: '第x周发起预问诊问询的独立用户数',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'completed_count',
      name: '周-完成预问诊人数',
      description: '第x周完整填写并提交预问诊表单的独立用户数',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'sent_doctor_count',
      name: '周-发送医生人数',
      description: '第x周将预问诊信息成功发送给对应科室医生的用户数',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'user_usage_rate',
      name: '周-用户端使用率',
      description: '第x周使用预问诊系统的用户占线上挂号用户的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(inquiry_count / weekly_online_registration) * 100',
      dependencies: ['inquiry_count', 'weekly_online_registration'],
    },
    {
      id: 'fill_rate',
      name: '周-填写率',
      description: '第x周问询用户中完成预问诊表单填写的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(completed_count / inquiry_count) * 100',
      dependencies: ['completed_count', 'inquiry_count'],
    },
    {
      id: 'completion_rate',
      name: '周-完成率',
      description: '第x周进入预问诊流程的用户中最终完成的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(completed_count / department_clicks) * 100',
      dependencies: ['completed_count', 'department_clicks'],
    },
    {
      id: 'send_rate',
      name: '周-发送率',
      description: '第x周完成预问诊后将信息发送给医生的用户比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(sent_doctor_count / completed_count) * 100',
      dependencies: ['sent_doctor_count', 'completed_count'],
    },
  ],

  monthlyFields: [
    {
      id: 'monthly_baseline',
      name: '预问诊月度基数',
      description: '当月线上挂号的总人次,作为月度使用率计算的基础',
      type: 'number',
      required: true,
      unit: '人次',
      isCalculated: false,
    },
    {
      id: 'monthly_usage',
      name: '预问诊月度使用量',
      description: '当月预问诊系统的总使用人次',
      type: 'number',
      required: true,
      unit: '人次',
      isCalculated: false,
    },
    {
      id: 'monthly_usage_rate',
      name: '预问诊月度使用率',
      description: '当月使用预问诊系统的用户占线上挂号用户的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(monthly_usage / monthly_baseline) * 100',
      dependencies: ['monthly_usage', 'monthly_baseline'],
    },
  ],

  annualFields: [
    {
      id: 'w52_usage',
      name: 'W52使用量',
      description: '本年度第52周的预问诊系统使用量',
      type: 'number',
      required: false,
      unit: '人次',
      isCalculated: false,
    },
    {
      id: 'w52_usage_rate',
      name: 'W52使用率',
      description: '本年度第52周的预问诊系统使用率',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: false,
    },
  ],

  hasMonthlyData: true,
  hasAnnualData: true,
};

// 产品二：分导诊系统
export const TriageSystemConfig: ProductConfig = {
  id: 'triage-system',
  name: '分导诊系统',
  description: '患者分导诊引导系统',
  icon: 'Stethoscope',

  baselineFields: [
    {
      id: 'avg_online_outpatients',
      name: '周-平均门诊量(线上)',
      description: '第x周线上门诊的平均访问量,作为分导诊系统使用率的计算基数',
      type: 'number',
      required: true,
      unit: '人',
    },
  ],

  weeklyFields: [
    {
      id: 'triage_clicks',
      name: '周-分导诊点击量(人次)',
      description: '第x周用户点击分导诊功能的总人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'total_usage',
      name: '周-分导诊总使用量',
      description: '第x周分导诊系统的总使用人次,反映系统的整体使用规模',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'conversation_count',
      name: '周-分导诊对话量(人次)',
      description: '第x周用户与分导诊系统产生对话交互的总人次',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'completed_recommendations',
      name: '周-完成科室推荐量(人次)',
      description: '第x周系统成功为用户推荐科室并完成引导的人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'registration_clicks',
      name: '周-点击挂号量(人次)',
      description: '第x周通过分导诊系统引导后点击挂号的人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'usage_rate',
      name: '周-分导诊使用率',
      description: '第x周分导诊使用量占线上门诊量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(total_usage / avg_online_outpatients) * 100',
      dependencies: ['total_usage', 'avg_online_outpatients'],
    },
    {
      id: 'completion_rate',
      name: '周-分导诊完成率',
      description: '第x周完成科室推荐的用户占对话用户的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(completed_recommendations / conversation_count) * 100',
      dependencies: ['completed_recommendations', 'conversation_count'],
    },
    {
      id: 'registration_rate',
      name: '周-分导诊挂号率',
      description: '第x周点击挂号用户占完成科室推荐用户的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(registration_clicks / completed_recommendations) * 100',
      dependencies: ['registration_clicks', 'completed_recommendations'],
    },
  ],

  annualFields: [
    {
      id: 'w52_total_usage',
      name: 'W52-分导诊总使用量',
      description: '本年度第52周的分导诊系统使用量',
      type: 'number',
      required: false,
      unit: '人次',
      isCalculated: false,
    },
    {
      id: 'w52_usage_rate',
      name: 'W52-分导诊总使用率',
      description: '本年度第52周的分导诊系统使用率',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: false,
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: true,
};

// 产品三：智慧检验系统
export const SmartLabConfig: ProductConfig = {
  id: 'smart-lab',
  name: '智慧检验系统',
  description: '智能检验报告查看和解读系统',
  icon: 'Microscope',

  baselineFields: [
    {
      id: 'avg_weekly_tests',
      name: '周-平均周检验量',
      description: '第x周医院检验科的平均检验单数量',
      type: 'number',
      required: true,
      unit: '单',
    },
  ],

  weeklyFields: [
    {
      id: 'usage_count',
      name: '周-使用人次',
      description: '第x周使用智慧检验系统查看检验报告的总人次',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'ai_interpretation',
      name: '周-AI解读',
      description: '第x周使用AI智能解读检验报告功能的人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'referral_triggered',
      name: '周-触发转诊人次',
      description: '第x周系统根据检验结果触发转诊建议的人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'referral_registration',
      name: '周-转诊挂号',
      description: '第x周接受转诊建议并完成挂号的人次数',
      type: 'number',
      required: true,
      unit: '人次',
    },
    {
      id: 'patient_avg_frequency',
      name: '周-患者人均使用频率',
      description: '第x周平均每位患者使用系统的次数',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(usage_count / avg_weekly_tests) * 100',
      dependencies: ['usage_count', 'avg_weekly_tests'],
    },
    {
      id: 'ai_usage_rate',
      name: '周-AI解读使用率',
      description: '第x周AI解读使用占总使用量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(ai_interpretation / usage_count) * 100',
      dependencies: ['ai_interpretation', 'usage_count'],
    },
    {
      id: 'referral_rate',
      name: '周-转诊率',
      description: '第x周转诊挂号人次占触发转诊人次的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(referral_registration / referral_triggered) * 100',
      dependencies: ['referral_registration', 'referral_triggered'],
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 产品四：门诊病历生成系统
export const OutpatientRecordConfig: ProductConfig = {
  id: 'outpatient-record',
  name: '门诊病历生成系统',
  description: 'AI辅助门诊病历生成系统',
  icon: 'FileText',

  baselineFields: [
    {
      id: 'outpatient_visits',
      name: '周-门诊接诊量',
      description: '第x周门诊接诊的总患者数量',
      type: 'number',
      required: true,
      unit: '人',
    },
  ],

  weeklyFields: [
    {
      id: 'record_usage',
      name: '周-门诊病历使用量',
      description: '第x周使用AI辅助生成门诊病历的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'record_usage_rate',
      name: '周-门诊病历使用率',
      description: '第x周门诊病历生成使用量占门诊接诊量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(record_usage / outpatient_visits) * 100',
      dependencies: ['record_usage', 'outpatient_visits'],
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 产品五：住院病历质控系统
export const InpatientQCConfig: ProductConfig = {
  id: 'inpatient-qc',
  name: '住院病历质控系统',
  description: 'AI辅助住院病历质量控制系统',
  icon: 'CheckCircle',

  baselineFields: [
    {
      id: 'discharge_count',
      name: '周-出院量',
      description: '第x周出院患者的总数量',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'doctor_count',
      name: '周-医生量',
      description: '第x周参与住院病历书写的医生总数',
      type: 'number',
      required: true,
      unit: '人',
    },
  ],

  weeklyFields: [
    {
      id: 'admission_qc_usage',
      name: '周-入院记录使用量',
      description: '第x周使用AI质控检查入院记录的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'first_course_qc_usage',
      name: '周-首次病程使用量',
      description: '第x周使用AI质控检查首次病程记录的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'discharge_qc_usage',
      name: '周-出院记录使用量',
      description: '第x周使用AI质控检查出院记录的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'doctor_usage',
      name: '周-医生使用量',
      description: '第x周实际使用住院病历质控系统的医生人数',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'admission_qc_rate',
      name: '周-入院记录使用率',
      description: '第x周入院记录质控使用量占出院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(admission_qc_usage / discharge_count) * 100',
      dependencies: ['admission_qc_usage', 'discharge_count'],
    },
    {
      id: 'first_course_qc_rate',
      name: '周-首次病程使用率',
      description: '第x周首次病程质控使用量占出院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(first_course_qc_usage / discharge_count) * 100',
      dependencies: ['first_course_qc_usage', 'discharge_count'],
    },
    {
      id: 'discharge_qc_rate',
      name: '周-出院记录使用率',
      description: '第x周出院记录质控使用量占出院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(discharge_qc_usage / discharge_count) * 100',
      dependencies: ['discharge_qc_usage', 'discharge_count'],
    },
    {
      id: 'doctor_usage_rate',
      name: '周-医生使用率',
      description: '第x周使用系统的医生占医生总量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(doctor_usage / doctor_count) * 100',
      dependencies: ['doctor_usage', 'doctor_count'],
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 产品六：病情分析系统
export const DiseaseAnalysisConfig: ProductConfig = {
  id: 'disease-analysis',
  name: '病情分析系统',
  description: 'AI辅助病情分析和诊疗建议系统',
  icon: 'Brain',

  baselineFields: [],

  weeklyFields: [
    {
      id: 'disease_analysis_usage',
      name: '周-智能疾病分析使用次数',
      description: '第x周使用AI进行疾病智能分析的总次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'medication_record_usage',
      name: '周-用药记录使用次数',
      description: '第x周使用AI辅助生成或优化用药记录的次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'surgery_record_usage',
      name: '周-手术记录使用次数',
      description: '第x周使用AI辅助生成或优化手术记录的次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'lab_suggestion_usage',
      name: '周-检验检查建议使用次数',
      description: '第x周使用AI提供检验检查建议的次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'medication_suggestion_usage',
      name: '周-用药建议使用次数',
      description: '第x周使用AI提供用药建议的次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'surgery_suggestion_usage',
      name: '周-手术建议使用次数',
      description: '第x周使用AI提供手术方案建议的次数',
      type: 'number',
      required: true,
      unit: '次',
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 产品七：住院病历生成系统
export const InpatientRecordConfig: ProductConfig = {
  id: 'inpatient-record',
  name: '住院病历生成系统',
  description: 'AI辅助住院病历生成系统',
  icon: 'FileText',

  baselineFields: [
    {
      id: 'admission_count',
      name: '周-入院量',
      description: '第x周新入院患者的总数量',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'first_course_count',
      name: '周-首程量',
      description: '第x周需要书写首次病程记录的患者数量',
      type: 'number',
      required: true,
      unit: '人',
    },
    {
      id: 'discharge_count',
      name: '周-出院量',
      description: '第x周出院患者的总数量',
      type: 'number',
      required: true,
      unit: '人',
    },
  ],

  weeklyFields: [
    {
      id: 'admission_record_usage',
      name: '周-入院记录使用量',
      description: '第x周使用AI辅助生成入院记录的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'first_course_usage',
      name: '周-首程记录使用量',
      description: '第x周使用AI辅助生成首次病程记录的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'discharge_record_usage',
      name: '周-出院记录使用量(次数)',
      description: '第x周使用AI辅助生成出院记录的总次数',
      type: 'number',
      required: true,
      unit: '次',
    },
    {
      id: 'disease_certificate_usage',
      name: '周-疾病证明书使用量',
      description: '第x周使用AI辅助生成疾病证明书的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'admission_record_rate',
      name: '周-入院记录使用率',
      description: '第x周入院记录生成使用量占入院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(admission_record_usage / admission_count) * 100',
      dependencies: ['admission_record_usage', 'admission_count'],
    },
    {
      id: 'first_course_rate',
      name: '周-首程记录使用率',
      description: '第x周首程记录生成使用量占首程量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(first_course_usage / first_course_count) * 100',
      dependencies: ['first_course_usage', 'first_course_count'],
    },
    {
      id: 'discharge_record_rate',
      name: '周-出院记录使用率',
      description: '第x周出院记录生成使用量占出院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(discharge_record_usage / discharge_count) * 100',
      dependencies: ['discharge_record_usage', 'discharge_count'],
    },
    {
      id: 'disease_certificate_rate',
      name: '周-疾病证明书使用率',
      description: '第x周疾病证明书生成使用量占出院量的比例',
      type: 'number',
      required: false,
      unit: '%',
      isCalculated: true,
      formula: '(disease_certificate_usage / discharge_count) * 100',
      dependencies: ['disease_certificate_usage', 'discharge_count'],
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 产品八：AI总检系统
export const AIPhysicalExamConfig: ProductConfig = {
  id: 'ai-physical-exam',
  name: 'AI总检系统',
  description: 'AI辅助体检总检报告生成系统',
  icon: 'Activity',

  baselineFields: [],

  weeklyFields: [
    {
      id: 'report_generation_count',
      name: '周-总检报告生成数量',
      description: '第x周AI自动生成体检总检报告的数量',
      type: 'number',
      required: true,
      unit: '份',
    },
    {
      id: 'report_usage_rate',
      name: '周-总检报告使用率',
      description: '第x周AI总检报告的实际使用比例',
      type: 'number',
      required: true,
      unit: '%',
    },
    {
      id: 'term_generation_count',
      name: '周-词条生成数量',
      description: '第x周系统生成的医学术语或诊断词条总数',
      type: 'number',
      required: true,
      unit: '个',
    },
    {
      id: 'term_reference_count',
      name: '周-词条引用总数量',
      description: '第x周生成的词条被实际引用到报告中的总次数',
      type: 'number',
      required: true,
      unit: '次',
    },
  ],

  hasMonthlyData: false,
  hasAnnualData: false,
};

// 所有产品配置
export const AllProductConfigs: ProductConfig[] = [
  PreConsultationConfig,
  TriageSystemConfig,
  SmartLabConfig,
  OutpatientRecordConfig,
  InpatientQCConfig,
  DiseaseAnalysisConfig,
  InpatientRecordConfig,
  AIPhysicalExamConfig,
];

// 根据产品ID获取配置
export function getProductConfig(productId: string): ProductConfig | undefined {
  return AllProductConfigs.find(config => config.id === productId);
}

// 获取所有产品列表
export function getAllProducts() {
  return AllProductConfigs.map(config => ({
    id: config.id,
    name: config.name,
    description: config.description,
    icon: config.icon,
  }));
}
