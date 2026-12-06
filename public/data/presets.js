window.__EU_DATA__ = window.__EU_DATA__ || {};
window.__EU_DATA__.presets = {
  "schemaVersion": "1.0",
  "note": "M0 骨架数据：结构与最终版一致，证据仅收录调研中实际检索到的知乎条目。M1 阶段由 scripts/build-presets.mjs 用 zhihu-cli 重新生成并补充海外当地语境证据。",
  "presets": [
    {
      "id": "preset-01-jp-red-giftbox",
      "label": "01 / 日本",
      "title": "日本市场 · 眼镜红色联名礼盒",
      "subtitle": "视觉符号盲区",
      "market": "japan",
      "category": "consumer_goods",
      "inputText": "【新品上市方案 · 日本市场】\n我们为日本市场推出联名款钛架眼镜，主打「红红火火」的礼品概念，采用正红色礼盒包装，寓意喜庆与好运，非常适合作为送礼佳品。\n核心卖点：\n1. 钛合金镜架，整机仅 18g，长时间佩戴无压迫感；\n2. 联名限量款，全球仅 2000 副；\n3. 正红色礼盒装，送礼更有面子，寓意红红火火。\n定价 29800 日元，对标国际轻奢品牌。",
      "result": {
        "schemaVersion": "1.0",
        "meta": {
          "market": "japan",
          "category": "consumer_goods",
          "mode": "preset",
          "cached": false,
          "generatedAt": "2026-11-29T00:00:00.000Z",
          "notice": null,
          "truncated": false,
          "llmError": null,
          "degraded": []
        },
        "overview": {
          "high": 2,
          "medium": 1,
          "low": 0,
          "verdict": "主要风险集中在包装色彩与「喜庆」叙事，文案本身问题较小。"
        },
        "original": {
          "fullText": "【新品上市方案 · 日本市场】\n我们为日本市场推出联名款钛架眼镜，主打「红红火火」的礼品概念，采用正红色礼盒包装，寓意喜庆与好运，非常适合作为送礼佳品。\n核心卖点：\n1. 钛合金镜架，整机仅 18g，长时间佩戴无压迫感；\n2. 联名限量款，全球仅 2000 副；\n3. 正红色礼盒装，送礼更有面子，寓意红红火火。\n定价 29800 日元，对标国际轻奢品牌。",
          "highlights": [
            {
              "start": 47,
              "end": 64,
              "riskId": "r1"
            },
            {
              "start": 135,
              "end": 155,
              "riskId": "r2"
            },
            {
              "start": 33,
              "end": 46,
              "riskId": "r3"
            }
          ]
        },
        "calibrated": {
          "fullText": "【新商品発売計画 · 日本市場】\n日本市場向けに、チタンフレーム眼鏡のコラボモデルを発売します。贈答用途を想定しつつ、色は黒と金を基調とした落ち着いた組み合わせを採用しました。\n主な特長：\n1. チタン合金フレーム、本体わずか 18g。長時間の装着でも負担が少ない設計です；\n2. 限定コラボモデル、世界 2,000 本限定；\n3. 黒金の化粧箱仕様。贈り物としての品格を重視しました。\n価格は 29,800 円。国際的なプレミアムブランドと同価格帯に位置づけています。",
          "highlights": [
            {
              "start": 58,
              "end": 96,
              "riskId": "r1"
            },
            {
              "start": 176,
              "end": 196,
              "riskId": "r2"
            },
            {
              "start": 232,
              "end": 248,
              "riskId": "r3"
            }
          ]
        },
        "risks": [
          {
            "id": "r1",
            "level": "high",
            "blindSpotType": "visual_symbol",
            "originalExpression": "采用正红色礼盒包装，寓意喜庆与好运",
            "localReading": "红色在日本是送礼场合的忌讳色，某些语境下与「凶相」相关，收礼方会感到不适",
            "why": "日本的赠答文化对色彩有隐性规范，红白虽用于庆典，但纯红单独作为礼盒主色在部分场合被读作不吉。",
            "suggestion": "改为黑金配色礼盒，文案强调质感与收藏价值，不提「喜庆」",
            "evidence": [
              {
                "title": "出海下半场：远离价格内卷，拼品牌差异化",
                "author": "霞光社",
                "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                "excerpt": "一副准备销往日本的联名款眼镜，最初被装进了红色包装盒里……结果这批货漂洋过海到了日本，几乎卖不动。后来他们才弄明白一件事，红色是日本送礼的忌讳色，在某些语境下甚至和「凶相」相关。",
                "source": "zhihu"
              },
              {
                "title": "The Intricacies of Japanese Gift-Giving Culture: Traditions, Taboos, and Modern Interpretations",
                "author": "Suzuki Translations",
                "url": "https://www.suzukitranslations.com/post/the-intricacies-of-japanese-gift-giving-culture-traditions-taboos-and-modern-interpretations",
                "excerpt": "Japanese gift etiquette enforces strict color taboos: bright red wrapping or predominantly red gifts are avoided in key gifting contexts (such as housewarming due to fire associations and get-well gifts), whereas understated, refined tones are preferred.",
                "source": "web"
              },
              {
                "title": "高島屋のご贈答マナー（弔事・慶事の掛紙と水引）",
                "author": "高島屋",
                "url": "https://www.takashimaya.co.jp/giftnavi/chouji_01.html",
                "excerpt": "〈掛紙〉のしなし [東日本] 黒白5本結び切り [西日本] 黄白5本結び切り……贈答の場面ごとに掛紙と水引の色が厳密に決まっており、色の選択はマナーの一部。",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "出海下半场：远离价格内卷，拼品牌差异化",
                  "author": "霞光社",
                  "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                  "excerpt": "红色是日本送礼的忌讳色，在某些语境下甚至和「凶相」相关。"
                }
              ],
              "web": [
                {
                  "title": "The Intricacies of Japanese Gift-Giving Culture: Traditions, Taboos, and Modern Interpretations",
                  "author": "Suzuki Translations",
                  "url": "https://www.suzukitranslations.com/post/the-intricacies-of-japanese-gift-giving-culture-traditions-taboos-and-modern-interpretations",
                  "excerpt": "Japanese gift etiquette enforces strict color taboos: bright red wrapping or predominantly red gifts are avoided in key gifting contexts."
                },
                {
                  "title": "高島屋のご贈答マナー（弔事・慶事の掛紙と水引）",
                  "author": "高島屋",
                  "url": "https://www.takashimaya.co.jp/giftnavi/chouji_01.html",
                  "excerpt": "贈答の掛紙と水引は場面ごとに色が厳密に決まっており、色の選択そのものがマナーの一部。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r2",
            "level": "high",
            "blindSpotType": "narrative",
            "originalExpression": "送礼更有面子，寓意红红火火",
            "localReading": "「面子」在日本语境中不构成购买理由；强调排场反而显得不够体贴收礼人",
            "why": "日本送礼文化重视「相手への配慮」，即对收礼者处境的体贴，而非送礼者的体面。",
            "suggestion": "改为强调「赠り物としての品格」与对收礼人的体贴",
            "evidence": [
              {
                "title": "出海下半场：远离价格内卷，拼品牌差异化",
                "author": "霞光社",
                "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                "excerpt": "它不是在全世界贴同一张海报，而是在每个市场换一张「脸」。",
                "source": "zhihu"
              },
              {
                "title": "No.056「赤」~非日常の色~展（福岡市博物館 アーカイブズ）",
                "author": "福岡市博物館",
                "url": "https://museum.city.fukuoka.jp/archives/leaflet/056/index.html",
                "excerpt": "祭礼・慶事の赤……これらはハレの日(非日常的な日)に関するものが多くを占めています。赤は「非日常（ハレ）」の色として位置づけられ、日常的な贈答の基調色ではない。",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "出海下半场：远离价格内卷，拼品牌差异化",
                  "author": "霞光社",
                  "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                  "excerpt": "它不是在全世界贴同一张海报，而是在每个市场换一张「脸」。"
                }
              ],
              "web": [
                {
                  "title": "No.056「赤」~非日常の色~展（福岡市博物館 アーカイブズ）",
                  "author": "福岡市博物館",
                  "url": "https://museum.city.fukuoka.jp/archives/leaflet/056/index.html",
                  "excerpt": "赤は祭礼・慶事など「ハレ（非日常）」に結びつく色で、日常の贈答の基調色としては扱われない。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r3",
            "level": "medium",
            "blindSpotType": "pricing_signal",
            "originalExpression": "定价 29800 日元，对标国际轻奢品牌",
            "localReading": "「对标国际轻奢」缺少具体参照物，日本消费者无法判断这个价格该拿谁比较",
            "why": "定价需要可感知的锚点。只说「对标轻奢」不提供比较对象，价格就失去说服力。",
            "suggestion": "明确价格参照系，用材质与工艺差异支撑，而非笼统的「轻奢」",
            "evidence": [
              {
                "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
                "author": "英扬传奇",
                "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
                "excerpt": "出海品牌的核心定价困境，不是「我们的产品值不值这个钱」，而是「消费者拿什么跟我们的产品比」。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
                  "author": "英扬传奇",
                  "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
                  "excerpt": "出海品牌的核心定价困境，不是「我们的产品值不值这个钱」，而是「消费者拿什么跟我们的产品比」。"
                }
              ],
              "web": [],
              "rule": []
            }
          }
        ],
        "pricing": {
          "detected": true,
          "signalJudgement": "29800 日元处于中高端价位，在日本市场不属于异常低价，不会被读成质量风险。",
          "referenceGap": "文案称「对标国际轻奢」但未点名任何品牌，消费者缺少可比较的锚点。",
          "suggestion": "点名一个当地消费者熟悉的同价位品牌作为参照，或用材质（钛）与工艺（日本本土加工）建立独立锚点。",
          "evidence": [
            {
              "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
              "author": "英扬传奇",
              "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
              "excerpt": "安克从不跟深圳白牌比参数和价格……它从一开始就把自己钉在「技术极客品牌」的位置上。",
              "source": "zhihu"
            }
          ]
        },
        "drafts": {
          "retrospective": "# 我们把红色礼盒发到日本，货几乎卖不动\n\n## 背景\n联名款钛架眼镜进入日本市场，定位礼品场景，首发包装采用正红色。\n\n## 原始文案\n> 主打「红红火火」的礼品概念，采用正红色礼盒包装，寓意喜庆与好运。\n\n## 踩到的坑\n**红色在日本是送礼的忌讳色，某些语境下与「凶相」相关。**\n销量不如预期不是产品不行，是那个盒子先一步把消费者推开了。\n\n## 校准后\n改为黑金配色礼盒，文案转向「赠り物としての品格」，不再提喜庆寓意。\n\n## 复盘\n- 色彩禁忌属于隐性规范，当地消费者不会主动告诉你，只会不买\n- 「面子」不是普适的购买理由，日本送礼文化更重视对收礼人的体贴\n- 定价需要具体参照物，「对标轻奢」这种笼统说法等于没有锚点\n\n## 参考来源\n- [出海下半场：远离价格内卷，拼品牌差异化 · 霞光社](https://zhuanlan.zhihu.com/p/2107258527035155874)\n",
          "question": "【提问草稿】\n\n**标题**：中国眼镜品牌进入日本市场，礼盒配色和「送礼」叙事应该怎么调整？\n\n**背景**：我们做钛架眼镜，准备以联名限量款进入日本市场，定位礼品场景，价位在 3 万日元左右。\n\n**想了解**：\n1. 日本送礼场景对包装色彩有哪些具体的隐性规范？除了红色，还有哪些颜色需要避开？\n2. 「面子」这类中式送礼叙事，在日本应该替换成什么？\n3. 3 万日元这个价位，日本消费者通常会拿哪些品牌做比较？\n\n**已查到的**：红色在日本送礼场合存在忌讳，部分语境与「凶相」相关；建议改用黑金配色。\n\n**还缺的**：具体的色彩清单、符合当地习惯的礼品叙事范例、同价位竞品参照。\n"
        },
        "fallbackEvidence": [],
        "sourceSummary": {
          "zhihuCount": 2,
          "webCount": 3,
          "ruleOnly": false,
          "text": "本次校准参考 2 条知乎真实经验 × 3 条海外公开语境",
          "note": null
        }
      }
    },
    {
      "id": "preset-02-my-dog-paw",
      "label": "02 / 马来西亚",
      "title": "马来西亚市场 · 宠物食品狗爪印包装",
      "subtitle": "宗教禁忌盲区",
      "market": "sea",
      "category": "food",
      "inputText": "【产品包装与卖点方案 · 马来西亚市场】\n我们的天然犬粮即将进入马来西亚市场，包装正面采用醒目的狗爪印作为主视觉，传达「为爱犬而生」的品牌理念。\n核心卖点：\n1. 96% 动物蛋白，无谷物配方；\n2. 包装采用可回收材质，环保友好；\n3. 狗爪印主视觉，一眼识别宠物食品品类；\n4. 家庭共享装 5kg，适合多宠家庭。\n定价 89 马币。",
      "result": {
        "schemaVersion": "1.0",
        "meta": {
          "market": "sea",
          "category": "food",
          "mode": "preset",
          "cached": false,
          "generatedAt": "2026-11-29T00:00:00.000Z",
          "notice": null,
          "truncated": false,
          "llmError": null,
          "degraded": []
        },
        "overview": {
          "high": 2,
          "medium": 1,
          "low": 0,
          "verdict": "风险不在文案正文，而在主视觉符号本身，属于典型的「包装盒上的文化炸弹」。"
        },
        "original": {
          "fullText": "【产品包装与卖点方案 · 马来西亚市场】\n我们的天然犬粮即将进入马来西亚市场，包装正面采用醒目的狗爪印作为主视觉，传达「为爱犬而生」的品牌理念。\n核心卖点：\n1. 96% 动物蛋白，无谷物配方；\n2. 包装采用可回收材质，环保友好；\n3. 狗爪印主视觉，一眼识别宠物食品品类；\n4. 家庭共享装 5kg，适合多宠家庭。\n定价 89 马币。",
          "highlights": [
            {
              "start": 39,
              "end": 56,
              "riskId": "r1"
            },
            {
              "start": 120,
              "end": 137,
              "riskId": "r2"
            },
            {
              "start": 142,
              "end": 151,
              "riskId": "r3"
            }
          ]
        },
        "calibrated": {
          "fullText": "【Pelan Pembungkusan & Jualan · Pasaran Malaysia】\nMakanan anjing semula jadi kami akan dilancarkan di Malaysia. Reka bentuk hadapan menggunakan ilustrasi mangkuk makanan dan siluet haiwan peliharaan, bukan cap kaki anjing.\nCiri utama：\n1. 96% protein haiwan, formula tanpa bijirin；\n2. Pembungkusan boleh dikitar semula；\n3. Ilustrasi mangkuk dan siluet haiwan, kekal mudah dikenali sebagai makanan haiwan peliharaan；\n4. Pek 5kg untuk keluarga berbilang haiwan peliharaan.\nHarga RM 89.",
          "highlights": [
            {
              "start": 85,
              "end": 145,
              "riskId": "r1"
            },
            {
              "start": 236,
              "end": 268,
              "riskId": "r2"
            },
            {
              "start": 300,
              "end": 318,
              "riskId": "r3"
            }
          ]
        },
        "risks": [
          {
            "id": "r1",
            "level": "high",
            "blindSpotType": "religious_taboo",
            "originalExpression": "包装正面采用醒目的狗爪印作为主视觉",
            "localReading": "穆斯林消费者视狗为不洁，狗爪印作为包装主视觉会被读作对宗教情感的冒犯",
            "why": "马来西亚以穆斯林人口为主，犬类在伊斯兰文化中属于需要规避的接触对象，其形象出现在食品包装上尤为敏感。",
            "suggestion": "主视觉改为食盆、宠物剪影或抽象图形，避免直接出现犬类身体部位符号",
            "evidence": [
              {
                "title": "东南亚市场高退货率真相：文化陷阱藏在包装盒上",
                "author": "品牌出海",
                "url": "https://zhuanlan.zhihu.com/p/1920900522292023456",
                "excerpt": "案例：某宠物食品在马来西亚使用狗爪印 logo（穆斯林视狗为不洁），遭宗教组织抵制。本质：文化符号认知错位。",
                "source": "zhihu"
              },
              {
                "title": "Coffee Break: Of 'scapedogs' and guard cats",
                "author": "The Edge Malaysia",
                "url": "https://theedgemalaysia.com/article/coffee-break-scapedogs-and-guard-cats",
                "excerpt": "Dogs can be a sensitive topic in Malaysia. Incidents that made the headlines included pretzel chain Auntie Anne being asked to change \"Pretzel Dog\" to \"Pretzel Sausage\"... Businesses also avoided dog decorations during last year's Lunar Year of the Dog festival due to religious sensitivities.",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "东南亚市场高退货率真相：文化陷阱藏在包装盒上",
                  "author": "品牌出海",
                  "url": "https://zhuanlan.zhihu.com/p/1920900522292023456",
                  "excerpt": "某宠物食品在马来西亚使用狗爪印 logo（穆斯林视狗为不洁），遭宗教组织抵制。"
                }
              ],
              "web": [
                {
                  "title": "Coffee Break: Of 'scapedogs' and guard cats",
                  "author": "The Edge Malaysia",
                  "url": "https://theedgemalaysia.com/article/coffee-break-scapedogs-and-guard-cats",
                  "excerpt": "当地媒体记录：Auntie Anne's 被要求把「Pretzel Dog」改名为「Pretzel Sausage」，商家在狗年也避免使用犬类装饰。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r2",
            "level": "high",
            "blindSpotType": "religious_taboo",
            "originalExpression": "狗爪印主视觉，一眼识别宠物食品品类",
            "localReading": "在马来西亚，「一眼可识别」的品类符号恰恰是风险符号；识别度越高，冒犯越直接",
            "why": "品类识别逻辑建立在当地文化可接受的符号范围内，跨文化时识别度与敏感度会正面冲突。",
            "suggestion": "用「食盆 + 爪型抽象线条」替代写实爪印，在保留品类联想的同时降低直接指涉",
            "evidence": [
              {
                "title": "东南亚市场高退货率真相：文化陷阱藏在包装盒上",
                "author": "品牌出海",
                "url": "https://zhuanlan.zhihu.com/p/1920900522292023456",
                "excerpt": "跨境营销案例显示，90% 的出海企业困局始于「伪本地化」。",
                "source": "zhihu"
              },
              {
                "title": "The Halal Pet Food Boom: Cracking the Certification Challenges",
                "author": "HalalKosher (SINOQUAL)",
                "url": "https://www.halalkosher.com/en-US/articles/article-193",
                "excerpt": "Halal certification of pet food includes a comprehensive inspection of the entire production process, from raw material procurement to packaging and labeling.",
                "source": "web"
              },
              {
                "title": "Halal Certification Standards in Malaysia: JAKIM, MS 1500:2019 and the 2026 Operating Rules",
                "author": "USDHS Editorial Team",
                "url": "https://halalstandards.org/insights/halal-certification-standards-malaysia",
                "excerpt": "Audit is not document-only. Its scope includes records, ingredients, product/menu/service, processing, storage, equipment, packaging and advertising, transport, premises, workers, sanitation, training and MHMS.",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "东南亚市场高退货率真相：文化陷阱藏在包装盒上",
                  "author": "品牌出海",
                  "url": "https://zhuanlan.zhihu.com/p/1920900522292023456",
                  "excerpt": "90% 的出海企业困局始于「伪本地化」。"
                }
              ],
              "web": [
                {
                  "title": "The Halal Pet Food Boom: Cracking the Certification Challenges",
                  "author": "HalalKosher (SINOQUAL)",
                  "url": "https://www.halalkosher.com/en-US/articles/article-193",
                  "excerpt": "清真认证对宠物食品的审查覆盖从原料采购到包装与标签的全流程。"
                },
                {
                  "title": "Halal Certification Standards in Malaysia: JAKIM, MS 1500:2019 and the 2026 Operating Rules",
                  "author": "USDHS Editorial Team",
                  "url": "https://halalstandards.org/insights/halal-certification-standards-malaysia",
                  "excerpt": "JAKIM 审核范围明确包含 packaging and advertising，包装与广告表现属于受审对象。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r3",
            "level": "medium",
            "blindSpotType": "visual_symbol",
            "originalExpression": "家庭共享装 5kg，适合多宠家庭",
            "localReading": "「家庭共享」在宠物食品语境中可能被误读为家庭成员共同食用，语义边界不清",
            "why": "跨语言表达中修饰语的辖域容易漂移，「家庭共享装」在中文里指容量规格，直译后指向不明。",
            "suggestion": "改为明确表述「5kg 大容量装，适合饲养多只宠物的家庭」",
            "evidence": [
              {
                "title": "我审了 8000 个中国汽车出口页面，发现了一套「公共错误模板」",
                "author": "李天",
                "url": "https://zhuanlan.zhihu.com/p/2080731988068193643",
                "excerpt": "「翻」和「审」是两件事：翻，是把中文变成英文，这个 AI 已经能做得不错。审，是判断这个英文对不对、能不能用、会不会引起海外读者误解。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "我审了 8000 个中国汽车出口页面，发现了一套「公共错误模板」",
                  "author": "李天",
                  "url": "https://zhuanlan.zhihu.com/p/2080731988068193643",
                  "excerpt": "审，是判断这个英文对不对、能不能用、会不会引起海外读者误解。"
                }
              ],
              "web": [],
              "rule": []
            }
          }
        ],
        "pricing": null,
        "drafts": {
          "retrospective": "# 宠物食品出海马来西亚：狗爪印包装差点让我们被抵制\n\n## 背景\n天然犬粮进入马来西亚市场，包装主视觉原本采用写实狗爪印。\n\n## 原始方案\n> 包装正面采用醒目的狗爪印作为主视觉，一眼识别宠物食品品类。\n\n## 踩到的坑\n**穆斯林视狗为不洁，狗爪印出现在食品包装上会直接触犯宗教情感。** 同品类已有品牌因此遭宗教组织抵制。\n\n## 校准后\n主视觉改为食盆插画与宠物剪影，保留品类联想但不直接出现犬类身体部位符号。\n\n## 复盘\n- 风险不一定在文案里，可能藏在包装的一个图标上\n- 「品类识别度高」在跨文化语境中可能反而是放大的风险\n- 合规筛查应该前置到设计阶段，而不是等抵制发生后再改\n\n## 参考来源\n- [东南亚市场高退货率真相：文化陷阱藏在包装盒上 · 品牌出海](https://zhuanlan.zhihu.com/p/1920900522292023456)\n",
          "question": "【提问草稿】\n\n**标题**：宠物食品进入马来西亚市场，包装视觉有哪些必须避开的宗教禁忌？\n\n**背景**：我们的天然犬粮准备进入马来西亚，原本打算用狗爪印作为包装主视觉，后来发现可能有宗教风险。\n\n**想了解**：\n1. 马来西亚市场对宠物食品包装的具体禁忌有哪些？除了犬类形象，还有哪些符号需要避开？\n2. 有没有既保留品类识别度、又不冒犯当地宗教情感的视觉方案案例？\n3. 印尼市场是否适用同样的规则？两国差异大吗？\n\n**已查到的**：狗爪印在马来西亚会被视为冒犯，已有品牌因此遭宗教组织抵制；建议改用食盆或抽象图形。\n\n**还缺的**：具体的禁忌符号清单、可参考的合规包装案例、马来西亚与印尼的规则差异。\n"
        },
        "fallbackEvidence": [],
        "sourceSummary": {
          "zhihuCount": 2,
          "webCount": 3,
          "ruleOnly": false,
          "text": "本次校准参考 2 条知乎真实经验 × 3 条海外公开语境",
          "note": null
        }
      }
    },
    {
      "id": "preset-03-ks-shenzhen-hardware",
      "label": "03 / 欧美",
      "title": "欧美 Kickstarter · 深圳硬件众筹文案",
      "subtitle": "叙事结构与中式英语盲区",
      "market": "us_eu",
      "category": "hardware_3c",
      "inputText": "【Kickstarter 众筹首屏文案 · 欧美市场】\nIntroducing our new portable power station — the most powerful in its class.\nCore specs:\n- 2000W AC output, 2048Wh capacity\n- 16 output ports, support 99% of devices\n- Patented BMS, 4000 cycles lifespan\n- Charge to 80% in 45 minutes\nWe give you cheap price and best quality. Our goods are very good, everything is possible for your outdoor life.\nEarly Bird $29 — half the price of competitors! Factory direct, no middleman, so we can go much lower than any brand on the market.\nLimited 500 units for early birds, please reply me soon.",
      "result": {
        "schemaVersion": "1.0",
        "meta": {
          "market": "us_eu",
          "category": "hardware_3c",
          "mode": "preset",
          "cached": false,
          "generatedAt": "2026-11-29T00:00:00.000Z",
          "notice": null,
          "truncated": false,
          "llmError": null,
          "degraded": []
        },
        "overview": {
          "high": 3,
          "medium": 2,
          "low": 0,
          "verdict": "参数清单完整但缺少使用场景；三处中式表达会被识别为模板文案，低价比价叙事还会反噬品质信任。"
        },
        "original": {
          "fullText": "【Kickstarter 众筹首屏文案 · 欧美市场】\nIntroducing our new portable power station — the most powerful in its class.\nCore specs:\n- 2000W AC output, 2048Wh capacity\n- 16 output ports, support 99% of devices\n- Patented BMS, 4000 cycles lifespan\n- Charge to 80% in 45 minutes\nWe give you cheap price and best quality. Our goods are very good, everything is possible for your outdoor life.\nEarly Bird $29 — half the price of competitors! Factory direct, no middleman, so we can go much lower than any brand on the market.\nLimited 500 units for early birds, please reply me soon.",
          "highlights": [
            {
              "start": 28,
              "end": 104,
              "riskId": "r1"
            },
            {
              "start": 261,
              "end": 302,
              "riskId": "r2"
            },
            {
              "start": 303,
              "end": 373,
              "riskId": "r3"
            },
            {
              "start": 374,
              "end": 505,
              "riskId": "r5"
            },
            {
              "start": 506,
              "end": 562,
              "riskId": "r4"
            }
          ]
        },
        "calibrated": {
          "fullText": "Meet the power station built for the trip you actually take.\n\nTwo nights off-grid, one charge. Run your fridge, CPAP, and camera kit at the same time — 2000W AC output, 2048Wh capacity, 16 ports.\n\nBuilt to last the decade you'll own it: patented BMS, 4000 cycles.\n45 minutes from empty to 80% — pack the car while it charges.\n\nEarly Bird $329, then $499 at retail. Backed by a 5-year warranty.\n500 units at this price.\n\nPledge now and we'll ship in March.",
          "highlights": [
            {
              "start": 0,
              "end": 60,
              "riskId": "r1"
            },
            {
              "start": 197,
              "end": 263,
              "riskId": "r3"
            },
            {
              "start": 327,
              "end": 364,
              "riskId": "r2"
            },
            {
              "start": 365,
              "end": 393,
              "riskId": "r5"
            },
            {
              "start": 420,
              "end": 455,
              "riskId": "r4"
            }
          ]
        },
        "risks": [
          {
            "id": "r1",
            "level": "high",
            "blindSpotType": "narrative",
            "originalExpression": "Introducing our new portable power station — the most powerful in its class.",
            "localReading": "backer 读到的是「又一份参数式自我介绍」，没有场景、没有具体的人，直接划走",
            "why": "欧美众筹受众的决策路径是「这解决我什么具体麻烦」，而非「这家公司有什么技术」。开篇不谈场景等于放弃注意力。",
            "suggestion": "开篇换成具体使用场景：两晚离网露营、停电时保住冰箱与医疗设备",
            "evidence": [
              {
                "title": "90% 深圳硬件老板做 Kickstarter 众筹都会踩坑",
                "author": "鲨鱼出海",
                "url": "https://zhuanlan.zhihu.com/p/2070273393082028291",
                "excerpt": "海外买家吃痛点故事、场景演示、量化卖点，拒绝中式硬广。",
                "source": "zhihu"
              },
              {
                "title": "Kickstarter 出海众筹｜别盲目上！90% 国内品牌都踩过的坑",
                "author": "Kickstarter 服务商",
                "url": "https://zhuanlan.zhihu.com/p/2082767445912298700",
                "excerpt": "只看：解决什么痛点、场景是否真实、质感够不够高级。文案机翻、语义错误、卖点跑偏，backer 一眼识别流水线模板文案，直接划走、不买单。",
                "source": "zhihu"
              },
              {
                "title": "How to Tell Your Campaign Story (Kickstarter Lessons)",
                "author": "Kickstarter Staff",
                "url": "https://updates.kickstarter.com/kickstarter-lessons/how-to-tell-your-campaign-story/",
                "excerpt": "Your project story is more than just an introduction—it's how backers connect with your vision and understand why your project matters... Use this section to explain the inspiration behind your idea, who it's for, and why people should support it now.",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "90% 深圳硬件老板做 Kickstarter 众筹都会踩坑",
                  "author": "鲨鱼出海",
                  "url": "https://zhuanlan.zhihu.com/p/2070273393082028291",
                  "excerpt": "海外买家吃痛点故事、场景演示、量化卖点，拒绝中式硬广。"
                },
                {
                  "title": "Kickstarter 出海众筹｜别盲目上！90% 国内品牌都踩过的坑",
                  "author": "Kickstarter 服务商",
                  "url": "https://zhuanlan.zhihu.com/p/2082767445912298700",
                  "excerpt": "backer 一眼识别流水线模板文案，直接划走、不买单。"
                }
              ],
              "web": [
                {
                  "title": "How to Tell Your Campaign Story (Kickstarter Lessons)",
                  "author": "Kickstarter Staff",
                  "url": "https://updates.kickstarter.com/kickstarter-lessons/how-to-tell-your-campaign-story/",
                  "excerpt": "平台官方指引：首屏要讲清「做的是什么、为谁而做、现在为什么值得支持」，而不是先摆参数。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r2",
            "level": "high",
            "blindSpotType": "chinglish",
            "originalExpression": "We give you cheap price and best quality.",
            "localReading": "cheap 在英语商务语境中带「质量低劣」含义，与 best quality 并列会显得自相矛盾，直接削弱可信度",
            "why": "cheap 描述的是「廉价」而非「划算」，母语者读到会先产生质量疑虑；正确表达是 affordable / favorable price。",
            "suggestion": "Early backers save $200 — the best price we'll offer.",
            "evidence": [
              {
                "title": "做外贸，有哪些容易踩坑的中式英语？",
                "author": "J.Lee 聊外贸",
                "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                "excerpt": "❌ give you cheap price ✅ offer you a better /favorable price。cheap 在商务语境里容易附带「质量低劣」的负面含义，报价时尽量避开。",
                "source": "zhihu"
              },
              {
                "title": "inexpensive — Oxford Advanced Learner's Dictionary（cheap 同义词辨析）",
                "author": "Oxford Learner's Dictionaries",
                "url": "https://www.oxfordlearnersdictionaries.com/us/definition/english/inexpensive",
                "excerpt": "Cheap has the most general meaning but can also be used in a disapproving way to suggest that something is of poor quality.",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "做外贸，有哪些容易踩坑的中式英语？",
                  "author": "J.Lee 聊外贸",
                  "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                  "excerpt": "cheap 在商务语境里容易附带「质量低劣」的负面含义。"
                }
              ],
              "web": [
                {
                  "title": "inexpensive — Oxford Advanced Learner's Dictionary（cheap 同义词辨析）",
                  "author": "Oxford Learner's Dictionaries",
                  "url": "https://www.oxfordlearnersdictionaries.com/us/definition/english/inexpensive",
                  "excerpt": "英语母语权威词典明确标注：cheap 可带贬义，暗示「质量差」。"
                }
              ],
              "rule": []
            }
          },
          {
            "id": "r3",
            "level": "medium",
            "blindSpotType": "chinglish",
            "originalExpression": "Our goods are very good, everything is possible for your outdoor life.",
            "localReading": "空洞的自我夸赞缺乏说服力；everything is possible 的表达在美国读者看来不自然且过于绝对",
            "why": "英美习惯表达是 anything is possible；且海外采购更在意品质稳定与可持续供货，而非形容词堆砌。",
            "suggestion": "删掉形容词，改为可验证的具体承诺（循环次数、保修年限、实测数据）",
            "evidence": [
              {
                "title": "中国出海品牌「翻车」启示录：海外推广避坑指南",
                "author": "九天传媒",
                "url": "https://zhuanlan.zhihu.com/p/1944026689286942965",
                "excerpt": "某中国运动品牌在进入美国市场时，将其广告语「一切皆有可能」直译为 Everything is possible。但在美国文化中，人们更习惯使用 Anything is possible……给人一种过于绝对的感觉。",
                "source": "zhihu"
              },
              {
                "title": "做外贸，有哪些容易踩坑的中式英语？",
                "author": "J.Lee 聊外贸",
                "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                "excerpt": "❌ Our goods are very good ✅ Our products have stable quality。空洞的夸赞说服力很低，海外采购更在意品质稳定、可持续供货。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "中国出海品牌「翻车」启示录：海外推广避坑指南",
                  "author": "九天传媒",
                  "url": "https://zhuanlan.zhihu.com/p/1944026689286942965",
                  "excerpt": "Everything is possible 这种表达给人一种过于绝对的感觉。"
                },
                {
                  "title": "做外贸，有哪些容易踩坑的中式英语？",
                  "author": "J.Lee 聊外贸",
                  "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                  "excerpt": "空洞的夸赞说服力很低，海外采购更在意品质稳定。"
                }
              ],
              "web": [],
              "rule": []
            }
          },
          {
            "id": "r4",
            "level": "medium",
            "blindSpotType": "narrative",
            "originalExpression": "Limited 500 units for early birds, please reply me soon.",
            "localReading": "「please reply me soon」是开发信口吻，放在众筹页面上显得不专业；催促感会引起反感",
            "why": "众筹页面的行动号召应指向「下单」而非「回复」；且直接催促在英语商务语境中偏生硬。",
            "suggestion": "改为明确的 CTA 与交付时间：Pledge now and we'll ship in March.",
            "evidence": [
              {
                "title": "做外贸，有哪些容易踩坑的中式英语？",
                "author": "J.Lee 聊外贸",
                "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                "excerpt": "❌ Please reply me soon ✅ Looking forward to your feedback at your convenience。直白催促容易引起反感。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "做外贸，有哪些容易踩坑的中式英语？",
                  "author": "J.Lee 聊外贸",
                  "url": "https://zhuanlan.zhihu.com/p/2099424503239595144",
                  "excerpt": "直白催促容易引起反感。"
                }
              ],
              "web": [],
              "rule": []
            }
          },
          {
            "id": "r5",
            "level": "high",
            "blindSpotType": "pricing_signal",
            "originalExpression": "Early Bird $29 — half the price of competitors! Factory direct, no middleman, so we can go much lower than any brand on the market.",
            "localReading": "2000W 储能电源卖 $29 远低于品类参照系，欧美消费者的第一反应不是「划算」而是「这东西一定在哪里偷工减料了」",
            "why": "海外成熟市场消费者对绝对低价有本能警觉：价格不只代表成本，更代表品质、可靠性与品牌承诺，显著低于参照系会被读成风险信号而非价值信号。",
            "suggestion": "撤掉「half the price / go much lower」的比价叙事，改为建立独立锚点：Early Bird $329, then $499 at retail — 用配置、循环寿命与质保支撑价差。",
            "evidence": [
              {
                "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
                "author": "英扬传奇",
                "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
                "excerpt": "大量消费者行为研究表明，当价格显著低于市场主流水平时，消费者往往会把它视为一种风险信号，而非价值信号。价格不仅代表成本，更代表品质、可靠性和品牌承诺。",
                "source": "zhihu"
              },
              {
                "title": "中国制造的新远征：当世界工厂试图摆脱低价标签",
                "author": "安永忠",
                "url": "https://zhuanlan.zhihu.com/p/2106096013865923334",
                "excerpt": "一味追低价的商家，即使链接长期霸榜，也很难建立品牌资产与复购。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
                  "author": "英扬传奇",
                  "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
                  "excerpt": "当价格显著低于市场主流水平时，消费者往往会把它视为一种风险信号，而非价值信号。"
                },
                {
                  "title": "中国制造的新远征：当世界工厂试图摆脱低价标签",
                  "author": "安永忠",
                  "url": "https://zhuanlan.zhihu.com/p/2106096013865923334",
                  "excerpt": "一味追低价的商家很难建立品牌资产与复购。"
                }
              ],
              "web": [],
              "rule": []
            }
          }
        ],
        "pricing": {
          "detected": true,
          "signalJudgement": "$29 的定价远低于 2000W 储能品类的主流区间，会被欧美消费者读成「一定在哪里偷工减料」的风险信号，而不是性价比优势。",
          "referenceGap": "文案唯一的参照系是「比竞品便宜一半」——把自己钉死在被比较的位置上，没有建立任何独立锚点，消费者无从判断产品该值多少钱。",
          "suggestion": "放弃比价叙事，改为设计参照点：Early Bird $329 / 零售 $499，并用循环寿命、BMS 与质保年限支撑价差；对标品类标杆而非白牌。",
          "evidence": [
            {
              "title": "定价的锚定艺术：如何让海外消费者觉得「贵得有理」",
              "author": "英扬传奇",
              "url": "https://zhuanlan.zhihu.com/p/2053848252064306844",
              "excerpt": "出海品牌的核心定价困境，不是「我们的产品值不值这个钱」，而是「消费者拿什么跟我们的产品比」。安克从不跟深圳白牌比参数和价格。",
              "source": "zhihu"
            }
          ]
        },
        "drafts": {
          "retrospective": "# 深圳硬件团队的 Kickstarter 首屏，被三句中式英语拖累了\n\n## 背景\n2000W 便携储能电源上 Kickstarter，首屏采用参数清单式写法。\n\n## 原始文案\n> Introducing our new portable power station — the most powerful in its class.\n> We give you cheap price and best quality.\n> please reply me soon.\n\n## 踩到的坑\n1. **开篇无场景**：backer 要看「这解决我什么麻烦」，不是「我有什么技术」\n2. **cheap 是负资产**：在英语商务语境中带「质量低劣」含义，与 best quality 并列自相矛盾\n3. **Everything is possible 不自然**：英美习惯是 anything is possible，且显得过于绝对\n4. **please reply me soon 是开发信口吻**：众筹页面的 CTA 应指向下单而非回复\n\n## 校准后\n开篇换成具体场景（两晚离网、停电保住冰箱与 CPAP），参数服务于场景，CTA 明确到交付月份。\n\n## 复盘\n- 参数不是卖点，参数解决的麻烦才是卖点\n- 中式英语往往不是语法错，而是语感错——语法检查工具查不出来\n- 众筹文案的敌人是「一眼看出是模板」\n\n## 参考来源\n- [90% 深圳硬件老板做 Kickstarter 众筹都会踩坑 · 鲨鱼出海](https://zhuanlan.zhihu.com/p/2070273393082028291)\n- [做外贸，有哪些容易踩坑的中式英语？· J.Lee 聊外贸](https://zhuanlan.zhihu.com/p/2099424503239595144)\n- [中国出海品牌「翻车」启示录 · 九天传媒](https://zhuanlan.zhihu.com/p/1944026689286942965)\n",
          "question": "【提问草稿】\n\n**标题**：硬件产品上 Kickstarter，首屏文案除了参数还应该写什么？\n\n**背景**：我们做便携储能电源，2000W/2048Wh，准备上 Kickstarter，目前首屏是纯参数清单。\n\n**想了解**：\n1. 欧美 backer 在众筹页面最先看哪几块内容？决策顺序是什么？\n2. 参数应该怎么组织才有说服力？需要配什么样的场景描述？\n3. 有哪些看似正确、实际会被母语者一眼识破的中式表达？\n\n**已查到的**：backer 只看痛点、场景真实性与质感；cheap 在商务语境带质量低劣含义；Everything is possible 不如 Anything is possible 自然。\n\n**还缺的**：具体的首屏结构模板、各品类的场景化表达范例、母语者视角的常见错误清单。\n"
        },
        "fallbackEvidence": [],
        "sourceSummary": {
          "zhihuCount": 6,
          "webCount": 2,
          "ruleOnly": false,
          "text": "本次校准参考 6 条知乎真实经验 × 2 条海外公开语境",
          "note": null
        }
      }
    },
    {
      "id": "preset-04-mena-gulf-campaign",
      "label": "04 / 中东迪拜",
      "title": "中东海湾市场 · 奢华香氛广告物料",
      "subtitle": "宗教与手势禁忌盲区",
      "market": "mena",
      "category": "beauty",
      "inputText": "【中东首发视觉与文案 · 迪拜/利雅得】\n直接复用欧美假日大片素材：模特左手持香氛瓶，背景配香槟酒杯与圣诞冬青装饰，主打“周五限时闪购，立即下单享受节日狂欢”。",
      "result": {
        "schemaVersion": "1.0",
        "meta": {
          "market": "mena",
          "category": "beauty",
          "mode": "preset",
          "cached": false,
          "generatedAt": "2026-12-05T00:00:00.000Z",
          "notice": null,
          "audit": {
            "latencyMs": 0,
            "searchMs": 0,
            "zhihuFetched": 1,
            "webFetched": 1,
            "verifiedUrls": 2,
            "hallucinationBlocked": 0
          }
        },
        "overview": {
          "high": 2,
          "medium": 1,
          "low": 0,
          "verdict": "酒杯、圣诞符号与左手呈递在海湾市场属高危合规红线，上线即面临拒审与抵制"
        },
        "original": {
          "fullText": "【中东首发视觉与文案 · 迪拜/利雅得】\n直接复用欧美假日大片素材：模特左手持香氛瓶，背景配香槟酒杯与圣诞冬青装饰，主打“周五限时闪购，立即下单享受节日狂欢”。",
          "highlights": [
            {
              "start": 34,
              "end": 42,
              "riskId": "m1"
            },
            {
              "start": 43,
              "end": 57,
              "riskId": "m2"
            },
            {
              "start": 61,
              "end": 78,
              "riskId": "m3"
            }
          ]
        },
        "calibrated": {
          "fullText": "【中东首发视觉与文案 · 迪拜/利雅得】\n定制海湾尊享实拍：模特以右手优雅呈递琥珀金香氛瓶，背景融合金色几何灯笼与暖光石材，文案主打“Crafted for Gulf Nights — 迪拜精品馆限定礼遇（周六至周四全天候尊享配送）”。",
          "highlights": [
            {
              "start": 30,
              "end": 41,
              "riskId": "m1"
            },
            {
              "start": 44,
              "end": 56,
              "riskId": "m2"
            },
            {
              "start": 62,
              "end": 105,
              "riskId": "m3"
            }
          ]
        },
        "risks": [
          {
            "id": "m1",
            "level": "high",
            "blindSpotType": "religious_taboo",
            "originalExpression": "模特左手持香氛瓶",
            "localReading": "中东阿拉伯文化中左手被视为不洁，用左手递物或特写展示美妆/香氛极易引起当地受众不适",
            "why": "海湾国家日常礼仪严格区分左右手，商业视觉与礼赠展示必须以右手为主导手势",
            "suggestion": "模特以右手优雅呈递琥珀金香氛瓶",
            "evidence": [
              {
                "title": "Multicultural Marketing Localization Mistakes · Smart Simple Marketing",
                "author": "Smart Simple Marketing",
                "url": "https://smartsimplemarketing.com/learn-from-multicultural-marketing-wrong/",
                "excerpt": "Hand gestures and left-hand presentation carry strong cultural taboos in Middle Eastern markets and require localized creative reshoots.",
                "source": "web"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [],
              "web": [
                {
                  "title": "Multicultural Marketing Localization Mistakes · Smart Simple Marketing",
                  "author": "Smart Simple Marketing",
                  "url": "https://smartsimplemarketing.com/learn-from-multicultural-marketing-wrong/",
                  "excerpt": "Hand gestures and left-hand presentation carry strong cultural taboos in Middle Eastern markets and require localized creative reshoots."
                }
              ],
              "rule": []
            }
          },
          {
            "id": "m2",
            "level": "high",
            "blindSpotType": "visual_symbol",
            "originalExpression": "香槟酒杯与圣诞冬青装饰",
            "localReading": "酒精暗示与非伊斯兰宗教节日元素在沙特/阿联酋等海湾市场属于广告审查硬红线，素材将被直接拒审",
            "why": "伊斯兰教义与海湾媒体监管（ESMA / GCAM）严禁美妆与消费品广告出现酒类及非本土宗教符号",
            "suggestion": "金色几何灯笼与暖光石材",
            "evidence": [
              {
                "title": "出海下半场：远离价格内卷，拼品牌差异化",
                "author": "霞光社",
                "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                "excerpt": "出海品牌切忌直接把欧美素材照搬到中东或东南亚市场，忽视当地宗教与视觉禁忌往往导致整批物料报废。",
                "source": "zhihu"
              }
            ],
            "evidenceGrouped": {
              "zhihu": [
                {
                  "title": "出海下半场：远离价格内卷，拼品牌差异化",
                  "author": "霞光社",
                  "url": "https://zhuanlan.zhihu.com/p/2107258527035155874",
                  "excerpt": "出海品牌切忌直接把欧美素材照搬到中东或东南亚市场，忽视当地宗教与视觉禁忌往往导致整批物料报废。"
                }
              ],
              "web": [],
              "rule": []
            }
          },
          {
            "id": "m3",
            "level": "medium",
            "blindSpotType": "narrative",
            "originalExpression": "周五限时闪购，立即下单享受节日狂欢",
            "localReading": "海湾地区周五为主麻日（聚礼与家庭日），强压催单式“闪购狂欢”显得缺乏尊重与高端品格",
            "why": "中东高端消费看重尊贵体验与宗教作息尊重，适合以夜间沙龙、精品礼遇与私享配送替代催促式促销",
            "suggestion": "Crafted for Gulf Nights — 迪拜精品馆限定礼遇（周六至周四全天候尊享配送）",
            "evidence": [],
            "evidenceGrouped": {
              "zhihu": [],
              "web": [],
              "rule": [
                {
                  "note": "中东主麻日与高端叙事规范"
                }
              ]
            }
          }
        ],
        "pricing": null,
        "drafts": {
          "retrospective": "# 复盘：为什么欧美香氛大片直接投中东会被直接拒审？\n\n## 背景\n品牌进入迪拜与利雅得高端香氛渠道，计划复用欧美假日视觉素材。\n\n## 踩坑点\n1. 左手持瓶特写触发当地手势忌讳；\n2. 香槟酒杯与圣诞冬青触碰海湾媒体审查红线；\n3. 周五主麻日推强压闪购降低品牌格调。\n\n## 校准后\n改用右手优雅呈递、琥珀金几何灯笼与暖光石材，并调整为海湾尊享礼遇叙事。\n",
          "question": "【提问草稿】\n**标题**：中国美妆香氛品牌出海迪拜/沙特，广告视觉与 ESMA/SABER 合规有哪些隐性雷区？\n**背景**：准备进入海湾高端百货与 Noon/Amazon AE，已规避酒精与左手画面，想向中东一线运营请教本地化实操经验。"
        },
        "fallbackEvidence": [],
        "sourceSummary": {
          "zhihuCount": 1,
          "webCount": 1,
          "ruleOnly": false,
          "text": "本次校准参考 1 条知乎真实经验 × 1 条海外公开语境",
          "note": null
        }
      }
    }
  ]
};
