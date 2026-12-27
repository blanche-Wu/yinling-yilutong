export interface HospitalInfo {
  name: string;
  keyDepartments: string[];
  bookingChannels: string[];
  source: string;
  verifyDate: string;
  bookingUrl: string;
  phone: string[];
  bookingTime: string;
  address: string[];
  category: 'general' | 'elderly';
  elderlyDepartments?: string[];
}

export const hospitals: HospitalInfo[] = [
  {
    name: '中国医学科学院北京协和医院',
    keyDepartments: ['全科综合', '风湿免疫科', '妇产科', '内分泌科', '重症医学科'],
    bookingChannels: ['北京协和医院 APP / 公众号', '北京 114 预约挂号公众号', '京通小程序健康服务'],
    source: '协和官网、首都之窗',
    verifyDate: '2026-10-20',
    bookingUrl: '',
    phone: ['010-69151188（东单院区）', '010-69158100（西单院区）'],
    bookingTime: '每日15:00放号，可提前7天预约',
    address: ['东城区帅府园一号（东单院区）', '西城区大木仓胡同41号（西单院区）', '大兴区榆垡镇金融街73号（大兴院区）'],
    category: 'general',
    elderlyDepartments: ['老年医学科', '心内科', '内分泌科', '风湿免疫科'],
  },
  {
    name: '首都医科大学附属北京安贞医院',
    keyDepartments: ['心血管内科', '心脏外科', '血管外科'],
    bookingChannels: ['安贞医院公众号', '北京 114 预约挂号'],
    source: '安贞官网、北京市卫健委',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.anzhen.org.cn/Html/News/Columns/629/Index.html',
    phone: ['010-64412431（总机/24小时）', '010-64456637（咨询）'],
    bookingTime: '',
    address: ['朝阳区安贞路2号（朝阳院区）', '通州区宋庄南一街225号（通州院区）'],
    category: 'general',
    elderlyDepartments: ['心血管内科', '心脏外科', '老年心血管病门诊'],
  },
  {
    name: '中国医学科学院阜外医院',
    keyDepartments: ['心血管内科', '心外科', '心律失常中心'],
    bookingChannels: ['掌上阜外 APP', '阜外医院公众号', '北京 114 预约挂号'],
    source: '阜外官网、首都之窗',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.fuwai.com/News/Articles/Index/208510',
    phone: ['010-68314466', '010-88398866（总机）'],
    bookingTime: '掌上阜外APP/微信每日12:00放号；114电话每日9:00起放号（可提前7日）',
    address: ['西城区北礼士路167号'],
    category: 'general',
  },
  {
    name: '首都医科大学附属北京天坛医院',
    keyDepartments: ['神经外科', '神经内科', '脑血管病中心'],
    bookingChannels: ['北京天坛医院公众号 / APP', '北京 114 预约挂号'],
    source: '天坛官网、北京市卫健委',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.bjtth.cn/Html/News/Articles/206510.html',
    phone: ['010-59976611（总机）', '010-59978585（24小时服务热线）'],
    bookingTime: '',
    address: ['丰台区南四环西路119号'],
    category: 'general',
  },
  {
    name: '首都医科大学附属北京宣武医院',
    keyDepartments: ['神经内科', '神经外科', '老年医学科'],
    bookingChannels: ['宣武医院公众号', '北京 114 预约挂号'],
    source: '宣武官网、首都之窗',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.xwhosp.com.cn/Html/News/Articles/10004068.html',
    phone: ['010-83922345（24小时咨询）'],
    bookingTime: 'APP号源每日15:00刷新第8天号源，可预约7天内号源',
    address: ['西城区长椿街45号'],
    category: 'general',
    elderlyDepartments: ['老年医学科', '神经内科', '记忆门诊（阿尔茨海默病）'],
  },
  {
    name: '首都医科大学附属北京同仁医院',
    keyDepartments: ['眼科', '耳鼻咽喉头颈外科'],
    bookingChannels: ['北京同仁医院小程序', '北京 114 预约挂号'],
    source: '同仁官网、北京市卫健委',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.114yygh.com/',
    phone: ['010-58266699'],
    bookingTime: '每日15:00放第8天号源；每日07:00放当天剩余号源',
    address: ['东城区东交民巷1号（崇文门院区/西区）', '北京经济技术开发区西环南路2号（亦庄院区）'],
    category: 'general',
  },
  {
    name: '北京大学人民医院',
    keyDepartments: ['血液科', '心内科', '风湿免疫科', '骨科'],
    bookingChannels: ['北大人民医院公众号', '北京 114 预约挂号'],
    source: '北大人民官网、首都之窗',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.pkuph.edu.cn/yuyueguahao',
    phone: ['010-88326666（总机）', '010-88325219（门诊部咨询）'],
    bookingTime: '每日07:00开始放第8日号源，可预约8日内号源',
    address: ['西城区西直门南大街11号（西直门院区）', '西城区阜内大街133号（白塔寺院区）', '通州区宋庄镇（通州院区）'],
    category: 'general',
  },
  {
    name: '中国中医科学院广安门医院',
    keyDepartments: ['中医肿瘤科', '中医内分泌', '中医肛肠'],
    bookingChannels: ['广安门医院公众号', '北京 114 预约挂号'],
    source: '广安门官网、北京市卫健委',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.114yygh.com/hospital/H04151001/home',
    phone: ['010-83123311'],
    bookingTime: '每日15:00放号，可预约7日内号源',
    address: ['西城区北线阁5号（总院）'],
    category: 'general',
  },
  {
    name: '中国医学科学院肿瘤医院',
    keyDepartments: ['肿瘤内科', '胸外科', '放疗科'],
    bookingChannels: ['中国医学科学院肿瘤医院公众号', '北京 114 预约挂号'],
    source: '东肿官网、首都之窗',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.114yygh.com/',
    phone: ['010-67781331（总机/咨询）'],
    bookingTime: '',
    address: ['朝阳区潘家园南里17号'],
    category: 'general',
  },
  {
    name: '北京大学第一医院',
    keyDepartments: ['肾内科', '泌尿外科', '皮肤科'],
    bookingChannels: ['北大一院公众号', '北京 114 预约挂号'],
    source: '北大一院官网、北京市卫健委',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.pkufh.com/Mobile/SchedulingAppointments/OPIndex',
    phone: ['010-83572211'],
    bookingTime: '每日18:00放号，可预约第8日号源',
    address: ['西城区西什库大街8号'],
    category: 'general',
  },
  {
    name: '中日友好医院',
    keyDepartments: ['呼吸与危重症医学科', '内分泌科', '胸外科', '风湿免疫科', '老年病科'],
    bookingChannels: ['中日友好医院微信公众号/APP', '支付宝预约', '电话114', '北京市预约挂号统一平台(www.114yygh.com)'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.zryhyy.com.cn/zryh/c100014/jyzn_yygh.shtml',
    phone: ['010-84205566（本部总机）'],
    bookingTime: '每日16:00更新号源，可预约7天内号源；每日23:00停止次日预约',
    address: ['朝阳区樱花园东街2号（本部）', '朝阳区文学馆路47号（北区）'],
    category: 'general',
  },
  {
    name: '北京大学第三医院',
    keyDepartments: ['骨科（脊柱外科）', '运动医学科', '生殖医学中心', '消化科', '心血管内科'],
    bookingChannels: ['北医三院APP', '微信服务号', '电话010-114', '网络预约www.114yygh.com'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://puh3.net.cn/ylfw.htm',
    phone: ['010-82266699（24小时服务热线/总机）'],
    bookingTime: '每天下午15:00开放第8天号源（可预约8日内含当日号源）',
    address: ['海淀区花园北路49号（本部）'],
    category: 'general',
  },
  {
    name: '首都医科大学附属北京朝阳医院',
    keyDepartments: ['呼吸与危重症医学科', '心脏中心', '急诊医学中心', '泌尿外科', '妇产科'],
    bookingChannels: ['北京朝阳医院患者服务微信小程序', '朝阳健康云APP', '北京114挂号平台'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.bjcyh.com.cn/html/news/main/909.html',
    phone: ['010-85231777（公众与健康服务热线）'],
    bookingTime: '每日早7:00开始放第14天号源',
    address: ['朝阳区工人体育场南路8号（东大桥院区/本部）', '石景山区京原路5号（石景山院区）'],
    category: 'general',
  },
  {
    name: '首都医科大学附属北京友谊医院',
    keyDepartments: ['消化内科', '普通外科', '重症医学科', '热带病/地方病科', '老年病科'],
    bookingChannels: ['北京友谊医院微信服务号/患者服务平台小程序', '电话010-114'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: '',
    phone: ['010-63138585（西城院区）', '010-80838585（通州院区）'],
    bookingTime: '每日下午15:00放第15天号源',
    address: ['西城区永安路95号（西城院区）', '通州区潞苑东路101号院（通州院区）'],
    category: 'general',
  },
  {
    name: '北京积水潭医院',
    keyDepartments: ['骨科', '手外科', '烧伤整形与创面修复科', '运动医学科'],
    bookingChannels: ['北京积水潭医院挂号小程序/智慧医院小程序', '支付宝小程序', '北京市预约挂号统一平台(114)'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.jst-hosp.com.cn/Html/News/Columns/24/',
    phone: ['010-58516688（总机）'],
    bookingTime: '每日早6:00放当天号源，11:00放7日后号源',
    address: ['西城区新街口东街31号（新街口院区）', '昌平区回南北路68号（回龙观院区）'],
    category: 'general',
  },
  {
    name: '北京医院（国家老年医学中心）',
    keyDepartments: ['老年医学科', '心血管内科', '呼吸与危重症医学科', '神经内科', '泌尿外科'],
    bookingChannels: ['掌上北京医院APP', '北京医院微信公众号', '北京市预约挂号统一平台(www.114yygh.com)'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.bjhmoh.cn/index.php?id=93&r=archives/guide',
    phone: ['010-85132266（总机）', '010-65282171（医疗热线）'],
    bookingTime: '每日下午18:00开放未来第7天号源',
    address: ['东城区东单大华路1号'],
    category: 'general',
    elderlyDepartments: ['老年医学科', '心血管内科', '呼吸与危重症医学科', '神经内科'],
  },
  {
    name: '中国人民解放军总医院',
    keyDepartments: ['肝胆外科', '骨科', '心血管内科', '神经外科', '老年医学科'],
    bookingChannels: ['解放军总医院医疗健康服务微信公众号/小程序', '北京114预约挂号平台'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.301hospital.com.cn/register/first/yuyue.html',
    phone: [],
    bookingTime: '每日上午7:00开放号源（可预约未来7天号源）',
    address: ['海淀区复兴路28号（第一医学中心/院本部）'],
    category: 'general',
  },
  {
    name: '首都医科大学附属北京安定医院',
    keyDepartments: ['精神病学/精神科', '抑郁焦虑障碍', '儿童精神科', '老年精神科', '临床心理'],
    bookingChannels: ['北京安定医院微信服务号', '支付宝北京安定医院小程序', '电话010-114'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://www.114yygh.com/',
    phone: ['010-86430066（健康服务热线，24小时）'],
    bookingTime: '',
    address: ['西城区德胜门外安康胡同5号'],
    category: 'general',
  },
  {
    name: '中国中医科学院西苑医院',
    keyDepartments: ['心血管科', '老年病科', '血液病科', '脾胃病所'],
    bookingChannels: ['西苑医院微信公众号', '西苑医院APP', '电话010-62835678', '北京114预约挂号'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: '',
    phone: ['010-62835678（预约挂号）', '010-62835103'],
    bookingTime: '每日15:00开放2周内号源',
    address: ['海淀区西苑操场1号'],
    category: 'general',
  },
  {
    name: '北京中医药大学东直门医院',
    keyDepartments: ['脑病科', '心血管科', '肿瘤科', '呼吸科'],
    bookingChannels: ['医院官网预约', '北京中医药大学东直门医院公众号', '北京114预约挂号'],
    source: '医院官网',
    verifyDate: '2026-10-20',
    bookingUrl: 'https://dzmyy.com.cn/Interactions/SchedulingAppointments/OPIndex?num=1',
    phone: ['010-84013276', '010-84018292'],
    bookingTime: '每日15:00，放号周期为投放当日后14日内号源',
    address: ['东城区海运仓5号（东城院区）', '通州区翠屏西路116号（通州院区）'],
    category: 'general',
  },
];

// Keyword to department mapping for intelligent matching
export const departmentKeywords: Record<string, string[]> = {
  '心血管': ['胸痛', '胸闷', '心悸', '心慌', '心脏', '血压', '心前区', '心跳'],
  '神经内科': ['头痛', '头晕', '头疼', '偏头痛', '麻木', '抽搐', '癫痫', '眩晕'],
  '神经外科': ['头痛', '头晕', '脑外伤', '脑瘤', '脑血管'],
  '骨科': ['骨折', '关节痛', '腰痛', '背痛', '膝盖', '肩痛', '颈椎', '腰椎', '骨痛', '扭伤'],
  '呼吸科': ['咳嗽', '喘', '呼吸困难', '气喘', '肺炎', '支气管炎', '感冒', '发烧', '咳痰'],
  '消化科': ['胃痛', '腹痛', '腹泻', '便秘', '恶心', '呕吐', '胃胀', '反酸', '便血', '拉肚子'],
  '眼科': ['视力', '眼睛', '眼痛', '眼红', '近视', '白内障', '青光眼', '模糊'],
  '耳鼻喉': ['耳鸣', '听力', '鼻塞', '鼻炎', '咽喉', '扁桃体', '打鼾', '鼻子'],
  '皮肤科': ['皮疹', '瘙痒', '湿疹', '过敏', '痘痘', '皮肤', '荨麻疹', '脱发', '癣'],
  '泌尿外科': ['尿频', '尿急', '尿痛', '血尿', '肾结石', '前列腺'],
  '内分泌': ['糖尿病', '血糖', '甲状腺', '肥胖', '代谢', '激素'],
  '风湿免疫': ['关节肿', '类风湿', '红斑狼疮', '痛风', '免疫'],
  '肿瘤': ['肿瘤', '癌症', '化疗', '放疗', '肿块', '结节', '恶性'],
  '精神心理': ['失眠', '焦虑', '抑郁', '情绪', '心理', '精神', '烦躁', '紧张'],
  '妇产科': ['月经', '怀孕', '产检', '妇科', '孕期', '分娩'],
  '老年科': ['老年', '衰老', '记忆力', '阿尔茨海默', '帕金森'],
  '中医': ['中医', '调理', '针灸', '推拿', '中药'],
  '康复': ['康复', '瘫痪', '中风后', '术后恢复', '功能障碍'],
};

export function findHospitalsBySymptoms(symptoms: string): HospitalInfo[] {
  if (!symptoms.trim()) return [];

  const matchedDepts = new Set<string>();
  for (const [dept, keywords] of Object.entries(departmentKeywords)) {
    for (const keyword of keywords) {
      if (symptoms.includes(keyword)) {
        matchedDepts.add(dept);
        break;
      }
    }
  }

  if (matchedDepts.size === 0) return hospitals.slice(0, 5);

  const results: HospitalInfo[] = [];
  for (const hospital of hospitals) {
    const allDepts = [...hospital.keyDepartments, ...(hospital.elderlyDepartments || [])];
    const hasMatch = allDepts.some(dept => {
      for (const matchedDept of matchedDepts) {
        if (dept.includes(matchedDept) || matchedDept.includes(dept.replace(/（.*）/, ''))) {
          return true;
        }
      }
      return false;
    });
    if (hasMatch) {
      results.push(hospital);
    }
  }

  return results.length > 0 ? results : hospitals.slice(0, 5);
}
