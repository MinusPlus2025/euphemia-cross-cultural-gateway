window.__EU_DATA__ = window.__EU_DATA__ || {};
window.__EU_DATA__.rules = {
  "schemaVersion": "1.1",
  "note": "出海合规与跨文化兜底规则库：覆盖日本景品表示法、欧美 FTC/Amazon 合规、东南亚清真与中东宗教红线。",
  "rules": [
    {
      "market": "japan",
      "blindSpotType": "visual_symbol",
      "level": "high",
      "pattern": [
        "红色",
        "喜庆",
        "红红火火",
        "正红"
      ],
      "localReading": "红色在日本送礼场合存在忌讳，部分语境与「凶相」或火灾联想相关",
      "why": "日本赠答文化对色彩有隐性规范，纯红单独作为礼盒主色在部分场合被读作不吉",
      "suggestion": "改用黑金或素色和纸配色，文案强调质感与收藏价值而非喜庆寓意",
      "source": "rule"
    },
    {
      "market": "japan",
      "blindSpotType": "visual_symbol",
      "level": "medium",
      "pattern": [
        "4件",
        "4个",
        "四件套",
        "9件",
        "九件套"
      ],
      "localReading": "数字 4（死）与 9（苦）在日本礼品套装中属于典型忌讳数字",
      "why": "日本赠礼普遍采用奇数（3/5/7）或吉利偶数，4 件装/9 件装在百货渠道极易被避开",
      "suggestion": "礼盒规格调整为 3 件装或 5 件装，避开 4 与 9",
      "source": "rule"
    },
    {
      "market": "japan",
      "blindSpotType": "narrative",
      "level": "high",
      "pattern": [
        "日本第一",
        "No.1",
        "最强",
        "世界初",
        "全网第一",
        "销量第一"
      ],
      "localReading": "涉嫌违反日本《景品表示法》（优良误认），无第三方客观调查报告直接面临下架与行政处罚",
      "why": "日本消费者厅对「No.1 / 最強 / 世界初」等最上级表示审查极严，必须附权威调研机构与统计口径",
      "suggestion": "改为具体可验证的实测参数或限定口径描述，避免无依据的最上级宣称",
      "source": "rule"
    },
    {
      "market": "japan",
      "blindSpotType": "narrative",
      "level": "high",
      "pattern": [
        "面子",
        "排场",
        "气派"
      ],
      "localReading": "「面子」不构成日本消费者的购买理由，强调排场反而显得不体贴收礼人",
      "why": "日本送礼文化重视对收礼者处境的体贴（相手への配慮），而非送礼者的体面",
      "suggestion": "转向「贈り物としての品格」，强调对收礼人的细微体贴",
      "source": "rule"
    },
    {
      "market": "sea",
      "blindSpotType": "religious_taboo",
      "level": "high",
      "pattern": [
        "狗",
        "犬",
        "猪",
        "爪印",
        "酒精",
        "pork",
        "alcohol",
        "bacon"
      ],
      "localReading": "马来西亚/印尼穆斯林市场对犬类、猪相关符号与酒精表述高度敏感，出现在食品包装上极易遭抵制",
      "why": "伊斯兰教法（尤其马来西亚沙斐仪派）对犬类与猪肉有严格清真规范（JAKIM / MS 1500）",
      "suggestion": "改用品类中性符号（食盆、植物/抽象线条），并提前完成当地清真合规筛查",
      "source": "rule"
    },
    {
      "market": "sea",
      "blindSpotType": "pricing_signal",
      "level": "medium",
      "pattern": [
        "高端",
        "轻奢",
        "溢价",
        "家喻户晓",
        "国内销量第一"
      ],
      "localReading": "国内知名度在东南亚接近于零，缺少支撑的「高端」定位会被当地消费者读成「凭什么卖这么贵」",
      "why": "品牌认知无法跨境继承，当地消费者不接触国内媒体，需要用本地化实证从零建立信任",
      "suggestion": "用当地 KOL 实测、质检认证与具体材质数据支撑价格，而非复用国内头衔",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "values",
      "level": "high",
      "pattern": [
        "cure",
        "heal",
        "treat disease",
        "100% effective",
        "根治",
        "治疗",
        "防癌"
      ],
      "localReading": "涉嫌违反美国 FDA / FTC 与 Amazon 医疗功效宣称红线，Listing 将面临直接下架与封店风险",
      "why": "非医疗器械/非药品严禁在欧美电商及广告中使用治病、根治等医学疗效承诺",
      "suggestion": "改为合规健康支持表述（如 supports daily comfort / designed for everyday wellness）",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "narrative",
      "level": "high",
      "pattern": [
        "100% waterproof",
        "best in the world",
        "guaranteed",
        "zero risk",
        "绝对安全"
      ],
      "localReading": "欧美 FTC 广告法严禁无客观标准支撑的绝对化承诺，且极易引发恶意退货与集体诉讼",
      "why": "成熟欧美市场以可验证测试标准（IP67、UL、CE、实测循环次数）替代绝对化口号",
      "suggestion": "替换为可验证标准与明确质保条款（如 IP67 water-resistant, 5-year limited warranty）",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "narrative",
      "level": "high",
      "pattern": [
        "参数",
        "配置",
        "性能强劲",
        "行业领先",
        "Core specs",
        "most powerful"
      ],
      "localReading": "欧美受众先问「这解决我什么具体麻烦」，纯参数罗列会被判定为流水线模板文案",
      "why": "成熟市场消费者高度细分，只因为「你特别懂他的具体痛点场景」才买单",
      "suggestion": "开篇换成具体使用场景（如两晚离网露营/停电应急），参数服务于场景",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "chinglish",
      "level": "high",
      "pattern": [
        "cheap price",
        "cheap",
        "very good",
        "everything is possible",
        "reply me soon",
        "lowest price"
      ],
      "localReading": "cheap 在商务语境带「质量低劣」含义；everything is possible 不自然；直白催促引起反感",
      "why": "中式表达的问题常不在语法，而在母语者的商业语感——语法检查工具查不出来",
      "suggestion": "cheap → affordable / competitive；everything is possible → anything is possible；reply me soon → Pledge now / Get yours",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "pricing_signal",
      "level": "high",
      "pattern": [
        "half the price",
        "no middleman",
        "much lower",
        "factory direct",
        "半价"
      ],
      "localReading": "显著低于品类参照系的低价比价叙事，在欧美会被读成偷工减料或众筹骗局红旗",
      "why": "欧美消费者把价格视为品质与售后承诺的信号，过度强调便宜反而摧毁信任",
      "suggestion": "撤掉比价叙事，改用独立零售价锚点 + 质保年限支撑价值",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "values",
      "level": "medium",
      "pattern": [
        "加班",
        "拼搏",
        "奋斗",
        "家国",
        "集体",
        "sacrifice",
        "past midnight"
      ],
      "localReading": "加班奋斗不会被视为值得宣扬的事，工作生活平衡与个人创造力才是被推崇的价值",
      "why": "欧美个人主义文化下，过度宣扬牺牲个人生活反而引发对企业血汗工厂的负面联想",
      "suggestion": "转向工匠精神、用户自主体验与可持续理念，避免集体牺牲叙事",
      "source": "rule"
    },
    {
      "market": "mena",
      "blindSpotType": "religious_taboo",
      "level": "high",
      "pattern": [
        "酒",
        "猪",
        "十字",
        "圣诞",
        "alcohol",
        "wine",
        "pork",
        "christmas",
        "左手"
      ],
      "localReading": "中东海湾市场对酒精、猪肉、非伊斯兰宗教符号及左手递物高度敏感，广告素材将被直接拒审或遭抵制",
      "why": "伊斯兰教义与当地媒体审查机构对饮食、手势与宗教视觉元素有严格合规红线",
      "suggestion": "移除酒杯/猪肉/非伊斯兰节日元素，确保模特使用右手持物，改用当地斋月/开斋节等合规文化视觉",
      "source": "rule"
    },
    {
      "market": "japan",
      "blindSpotType": "narrative",
      "level": "medium",
      "pattern": [
        "reply ASAP",
        "cannot do",
        "impossible",
        "尽快回复",
        "做不到",
        "一口价"
      ],
      "localReading": "在日企 B2B 商务邮件中直接催促（ASAP）或生硬拒绝会被视为极度失礼，极易导致采购商中止对接",
      "why": "日本商贸沟通高度重视「クッション言葉（缓冲敬语）」与渐进式协商，忌讳命令式催单与直白否定",
      "suggestion": "改用礼貌缓冲句式（如「恐れ入りますが、〇〇日までにご確認いただけますと幸いです」/ 委婉提供替代交付方案）",
      "source": "rule"
    },
    {
      "market": "us_eu",
      "blindSpotType": "pricing_signal",
      "level": "high",
      "pattern": [
        "Western Union",
        "personal account",
        "no invoice",
        "西联汇款",
        "私人账户",
        "无需认证"
      ],
      "localReading": "欧美 B2B 采购商看到私人账户收款、西联汇款或规避清关/认证表述，会立刻触发贸易欺诈风控并拉黑供应商",
      "why": "欧美企业财务审计与海关合规（CE / FCC / UL）要求严格，非公对公结算或无合规单证属于一票否决红线",
      "suggestion": "明确提供公司对公 T/T、L/C 或平台信用保障结算方式，并主动附上 CE/FCC/RoHS 合规测试报告编号",
      "source": "rule"
    },
    {
      "market": "mena",
      "blindSpotType": "religious_taboo",
      "level": "medium",
      "pattern": [
        "Friday meeting",
        "reply today",
        "周五开会",
        "斋月加急",
        "先打全款"
      ],
      "localReading": "中东海湾地区周五为主麻日（法定休息日），斋月期间工作节奏放缓，强行催单或要求周五会议显得不尊重当地习俗",
      "why": "海湾国家（阿联酋/沙特等）商务文化重关系建立与宗教作息尊重，且大额 B2B 订单普遍偏好 L/C 或分期付款",
      "suggestion": "主动避开周五主麻日排期，在斋月期间附上「Ramadan Kareem」祝福，并给出灵活的 30% 定金 + 验货尾款或 L/C 方案",
      "source": "rule"
    },
    {
      "market": "korea",
      "blindSpotType": "narrative",
      "level": "high",
      "pattern": [
        "韩国第一",
        "한국 1위",
        "최고",
        "No.1",
        "最强",
        "100%"
      ],
      "localReading": "涉嫌违反韩国《表示广告法》虚假夸大宣称条款，无公证调研报告面临 Coupang/Naver 下架与公正交易委员会处罚",
      "why": "韩国公正交易委员会（KFTC）对最上级表述（1위/최고/최초）审查严格，需标明权威机构与调查时间口径",
      "suggestion": "改为具体可验证的实验室参数或限定统计口径描述（如「자사 테스트 기준」+ 实测数值）",
      "source": "rule"
    },
    {
      "market": "korea",
      "blindSpotType": "visual_symbol",
      "level": "high",
      "pattern": [
        "红字姓名",
        "红色名字",
        "4件",
        "4个",
        "四件套",
        "빨간 글씨"
      ],
      "localReading": "韩国传统文化中严忌用红墨水书写人名/收件人姓名（联想死亡与忌讳），且数字 4（사/死）在礼赠与楼层中高度避讳",
      "why": "韩国民俗对红字写人名与数字 4 有强烈忌讳，定制礼盒贺卡或规格设置踩雷会直接引发差评退货",
      "suggestion": "品牌卡片与收件人姓名统一使用黑/深灰/烫金字体，套装规格优先设为 3 件装或 5 件装",
      "source": "rule"
    },
    {
      "market": "korea",
      "blindSpotType": "values",
      "level": "medium",
      "pattern": [
        "半语",
        "반말",
        "无需KC",
        "no KC",
        "尽快付款",
        "reply ASAP"
      ],
      "localReading": "韩国消费者与 B2B 买手高度重视敬语礼仪（존댓말）与 KC 强制安规认证，生硬催促或缺失 KC 标识将直接丧失信任",
      "why": "韩国社会长幼与商务敬语体系严密，且带电/无线消费品无 KC 认证无法在 Coupang/Wadiz 合规清关销售",
      "suggestion": "统一使用标准敬语（합니다/해요体）并主动在首屏与报价单标注 KC/KCC 认证编号",
      "source": "rule"
    }
  ]
};
