(() => {
  'use strict';

  const lessons = [
    {
      unit: '01 · 词与句子', title: '先认词性：单词在句中做什么', time: '8 分钟', level: '起步',
      lead: '先看一个词在句子里承担什么工作，再查它的具体意思。词性是读句子的第一张地图。',
      blocks: [
        ['先记住这些常用词性', '名词表示人、事物或概念，如 student, idea；动词表示动作或状态，如 study, seem；形容词描述名词，如 useful；副词修饰动作、形容词或整句话，如 carefully, very。代词替代名词，如 they；介词连接名词与其他成分，如 in, of；连词连接词语或句子，如 and, because；冠词 a, an, the 放在名词前。'],
        ['动词要特别留意', '一句完整的主句通常需要一个限定动词。动词有时态或情态变化，如 works, worked, can work。working 和 to work 是非谓语形式，不能单独充当完整主句的谓语。']
      ], examples: [
        ['The careful student reads the article slowly.', 'careful 是形容词，修饰名词 student；reads 是动词；slowly 是副词，修饰 reads。译：这位认真的学生慢慢地读这篇文章。'],
        ['They found the idea useful.', 'They 是代词作主语；idea 是名词作宾语；useful 是形容词作宾语补足语。译：他们认为这个想法很有用。']
      ], quiz: { q: '在 “She explained the problem clearly.” 中，clearly 是什么词性？', options: ['名词', '形容词', '副词', '介词'], answer: 2, why: 'clearly 描述 explain 这个动作“怎样进行”，所以是副词。' }
    },
    {
      unit: '01 · 词与句子', title: '找主干：主语、谓语、宾语和补语', time: '10 分钟', level: '起步',
      lead: '先找谓语动词，再问“谁做这件事”“动作作用于什么”。修饰成分可以先放到一边。',
      blocks: [
        ['五个常见句子成分', '主语 S 是句子谈论的对象；谓语 V 说明主语做什么或是什么；宾语 O 是动作涉及的对象；表语 C 跟在 be、become、seem 等系动词后，说明主语的状态或身份；宾语补足语 OC 补充说明宾语。定语修饰名词，状语说明时间、地点、原因、方式等。'],
        ['实际操作顺序', '①圈出带时态的动词；②找到执行动作的人或事物；③确认动词后是否有宾语；④把时间、地点、插入说明等修饰信息暂时括起来。']
      ], examples: [
        ['Researchers carefully examined the old records.', '主干：Researchers examined records. 主语 Researchers，谓语 examined，宾语 records。carefully 是方式状语，old 是定语。译：研究人员仔细检查了这些旧记录。'],
        ['The result seems surprising.', '主语 The result，系动词 seems，表语 surprising。surprising 说明 result 的状态，不是宾语。译：这个结果似乎令人惊讶。']
      ], quiz: { q: '“The news made the students anxious.” 中，anxious 是什么成分？', options: ['主语', '宾语', '表语', '宾语补足语'], answer: 3, why: 'anxious 补充说明宾语 the students 的状态，构成 make + 宾语 + 宾补。' }
    },
    {
      unit: '01 · 词与句子', title: '五种基本句型', time: '10 分钟', level: '起步',
      lead: '英语长句的中心仍由五种基本结构组成。认出结构后，句子不再像一串同等重要的单词。',
      blocks: [
        ['五种骨架', '①主语 + 不及物动词：Birds fly. ②主语 + 系动词 + 表语：The plan seems practical. ③主语 + 及物动词 + 宾语：They examined the data. ④主语 + 双宾动词 + 人 + 物：She gave him advice. ⑤主语 + 动词 + 宾语 + 宾语补足语：They considered the plan useful。'],
        ['怎么快速判断', '看动词后面的成分。动词后没有宾语时，可能是不及物用法；后面有“谁/什么”承受动作时，是宾语；若后面形容词是在描述前面的主语或宾语，它就是表语或宾语补足语。']
      ], examples: [
        ['The policy made housing more affordable.', 'The policy（主语）+ made（谓语）+ housing（宾语）+ more affordable（宾语补足语）。译：这项政策降低了住房成本，使其更容易负担。'],
        ['The cost of the program remains high.', '主语中心词是 cost；of the program 修饰 cost。remains 是系动词，high 是表语。译：这个项目的成本依然很高。']
      ], quiz: { q: '“The evidence proved the theory wrong.” 属于哪种基本句型？', options: ['主谓', '主系表', '主谓宾', '主谓宾补'], answer: 3, why: 'the theory 是宾语，wrong 补充说明 theory，属于主谓宾补。' }
    },
    {
      unit: '02 · 动词系统', title: '谓语动词：时态与时间线', time: '12 分钟', level: '基础',
      lead: '先判断动作发生的时间，再判断说话者关注过程、结果还是持续状态。读考研文章时，优先抓住句子的时态和主谓一致。',
      blocks: [
        ['先学最常见的四种', '一般现在时：事实、习惯或普遍观点，如 Research suggests...；一般过去时：过去发生的动作，如 The study found...；一般将来时：预测或安排，如 The policy will affect...；现在完成时 have/has + 过去分词：过去发生且与现在相关，或从过去持续到现在，如 Costs have risen.'],
        ['配合时间词读', 'yesterday, in 2010 通常提示过去；now, currently 常提示现在；since, over the past decade 常与完成时搭配；by 2030 常提示未来时间界限。上下文比单个提示词更重要。']
      ], examples: [
        ['Researchers have identified several risks.', 'have identified 是现在完成时，强调“已经发现”的结果与当前讨论相关。译：研究人员已经发现了几项风险。'],
        ['The earlier report underestimated the cost.', 'underestimated 是一般过去时，说明先前报告中的判断。译：早先的报告低估了成本。']
      ], quiz: { q: '“Since 2020, the number of applicants ___ steadily.” 最合适的是？', options: ['increased', 'has increased', 'will increase', 'increases'], answer: 1, why: 'since 2020 表示从过去延续到现在，主语 the number 为单数，使用 has increased。' }
    },
    {
      unit: '02 · 动词系统', title: '情态动词与语气', time: '8 分钟', level: '基础',
      lead: '情态动词常表达可能、必要、能力、推测或建议。它们会改变作者对观点的把握程度。',
      blocks: [
        ['高频情态词', 'can/could 可表示能力或可能性；may/might 表示可能；must 表示必要或较强推测；should 表示建议或预期；would 常用于假设、委婉表达或过去习惯。情态动词后接动词原形。'],
        ['阅读时看“力度”', 'must be 表示较强推断；may be 只表示一种可能；should improve 常是预期或建议，不等同于已经改善。把情态词译出来有助于判断作者态度。']
      ], examples: [
        ['The findings may apply to other groups.', 'may 表示“可能”，作者没有断言结论适用于所有群体。译：这些研究发现可能适用于其他群体。'],
        ['The results should be interpreted with care.', 'should 表示建议；with care 是“谨慎地”。译：这些结果应当谨慎解读。']
      ], quiz: { q: '“The change might reduce costs.” 中的 might 最接近？', options: ['必然', '可能', '过去发生', '必须'], answer: 1, why: 'might 在这里表示不确定的可能性，语气弱于确定判断。' }
    },
    {
      unit: '02 · 动词系统', title: '被动语态：动作对象成为主语', time: '10 分钟', level: '基础',
      lead: '学术文章常关注“某事被怎样处理”，所以被动语态很常见。识别 be + 过去分词，就能避免把动作对象误看成施动者。',
      blocks: [
        ['基本结构', '被动语态的核心形式是 be + 过去分词。看完整个助动词组合判断时态和体：is collected（一般现在时），was collected（一般过去时），has been collected（现在完成时），will be collected（一般将来时）。by 后的施动者常省略，因为作者更关心结果或过程。'],
        ['主被动对照', 'Researchers collected the data. 研究者收集了数据。The data were collected. 数据被收集。后一句的主语 data 是动作对象。']
      ], examples: [
        ['Several explanations have been proposed.', 'have been proposed 是现在完成时被动语态，意为“已有若干解释被提出”。译：目前已有若干种解释被提出。'],
        ['The policy was introduced in response to public concern.', 'was introduced 是一般过去时被动；主语 policy 是被实施的对象。译：这项政策是为回应公众关切而出台的。']
      ], quiz: { q: '“The samples ___ under controlled conditions.” 表示样本被保存，选什么？', options: ['stored', 'were stored', 'were storing', 'have store'], answer: 1, why: '被动结构要有 be + 过去分词。samples 为复数且语境用过去时，故 were stored。' }
    },
    {
      unit: '02 · 动词系统', title: '非谓语一：to do 与 doing', time: '12 分钟', level: '基础',
      lead: '一个句子可以包含多个动作，但通常只有一个核心谓语。to do、doing 和 done 让其他动作以短语形式进入句子。',
      blocks: [
        ['三种形式先有直觉', 'to do 可表示目的，也常接在 want、plan 等动词后：aim to improve；doing 可表示主动动作、过程，也可作名词：by reducing costs；done 常表示被动或完成后的状态：data collected last year。具体含义要结合结构和上下文判断。'],
        ['识别方法', '先找带时态或情态变化的谓语组合。to do、doing、done 常作非谓语，但也可能和助动词组成谓语，如 is working、has finished、was invited；let、make 等结构后也可能出现不带 to 的非谓语动词。to do 里的 to 是不定式标志，不一定表示“去”。']
      ], examples: [
        ['To reduce errors, the team checked each entry.', 'To reduce errors 是目的状语“为了减少错误”；主句谓语是 checked。译：为了减少错误，团队逐项进行了检查。'],
        ['The approach used by the team proved effective.', 'used by the team 是过去分词短语，修饰 approach，含被动意义“团队采用的方法”。译：团队采用的方法证明是有效的。']
      ], quiz: { q: '“The rules introduced last year remain in force.” 中 introduced 的作用是？', options: ['主句谓语', '修饰 rules 的过去分词', '现在进行时', '连接词'], answer: 1, why: '主句谓语是 remain。introduced last year 修饰 rules，意为“去年引入的规则”。' }
    },
    {
      unit: '02 · 动词系统', title: '非谓语二：分词短语与逻辑主语', time: '12 分钟', level: '进阶',
      lead: '分词短语通常省略自己的主语，其逻辑主语常与主句主语一致。先判断谁在做这个动作，避免把修饰关系挂错。Weather permitting 一类独立结构会另有自己的逻辑主语。',
      blocks: [
        ['主动与被动', 'doing 常表达主动或同时发生：Students working in groups...（正在小组学习的学生）。done 常表达被动或已完成：data collected from schools...（从学校收集的数据）。'],
        ['句首分词短语', '通常与主句主语共享逻辑主语。Reading the report, she noticed an error. 读报告的人是 she。若本应共享主语却无法对应，会形成悬垂修饰；遇到 Weather permitting 这类独立结构时，则要单独识别它自己的逻辑主语。']
      ], examples: [
        ['Facing rising costs, many families changed their plans.', 'Facing 的逻辑主语是 many families。可还原为 When many families faced rising costs... 译：面对不断上涨的成本，许多家庭改变了计划。'],
        ['Designed for beginners, the course uses short lessons.', 'Designed 的逻辑主语是 the course，含被动意义。可还原为 Because the course was designed for beginners... 译：这门为初学者设计的课程采用了简短课时。']
      ], quiz: { q: '“Using the new method, the results became more reliable.” 按规范逻辑，Using 的执行者应当是？', options: ['the results', '使用方法的人或研究者', 'the method', '句子没有执行者'], answer: 1, why: '结果不会主动使用方法。句子实际想表达研究者使用方法后结果更可靠。阅读时应从语义恢复被省略的逻辑主语。' }
    },
    {
      unit: '03 · 从句识别', title: '名词性从句：把一整句话当名词', time: '12 分钟', level: '基础',
      lead: '一个从句可以整体充当主语、宾语、表语或同位语。先找连接词，再找从句自己的主谓结构。',
      blocks: [
        ['四种位置', '主语从句：What matters is the evidence.；宾语从句：Researchers found that costs had risen.；表语从句：The problem is that data are limited.；同位语从句：the claim that the policy failed。that 在宾语从句里只负责连接，不作句子成分。'],
        ['连接词怎么选', 'that 表示“某件事”；whether/if 表示“是否”（主语从句通常用 whether）；what 通常在从句内部作主语或宾语，意思是“什么/所……的”；why、how、when 等表示原因、方式或时间。']
      ], examples: [
        ['The assumption that everyone benefits is questionable.', '中心词 assumption；that everyone benefits 是同位语从句，解释 assumption 的具体内容。译：“人人都能受益”这一假设值得怀疑。'],
        ['What the study reveals is more important than its size.', 'What the study reveals 整体作主语；what 在从句内作 reveals 的宾语。译：这项研究揭示的内容比它的规模更重要。']
      ], quiz: { q: '“Researchers questioned whether the measure would work.” 中 whether 引导？', options: ['定语从句', '宾语从句', '状语从句', '主语'], answer: 1, why: 'whether the measure would work 是 questioned 的宾语，表示研究者质疑“措施是否有效”。' }
    },
    {
      unit: '03 · 从句识别', title: '定语从句：从句修饰名词', time: '14 分钟', level: '基础',
      lead: '先找到被修饰的名词，再看关系词在从句里代替什么成分。',
      blocks: [
        ['常见关系词', 'who/whom 指人；which 指物；that 可指人或物（有使用限制）；whose 表所属；where 指地点；when 指时间。关系代词在从句中可作主语或宾语，不能因为看到 which 就直接译成“哪个”。'],
        ['关系词是否作成分', 'The policy that the city adopted... 中 that 代替 policy，作 adopted 的宾语。The policy that reduced costs... 中 that 代替 policy，作 reduced 的主语。关系副词 where/when 通常在从句里作地点/时间状语。']
      ], examples: [
        ['The communities that lack public transport face higher costs.', 'that lack public transport 修饰 communities；that 在从句中作主语。译：缺少公共交通的社区面临更高的成本。'],
        ['The report, which was published in June, drew attention.', 'which 引导非限制性定语从句，补充说明 report。逗号内内容不是区分哪份报告所必需的信息。译：这份六月发布的报告引起了关注。']
      ], quiz: { q: '“The plan that the committee approved was costly.” 中 that 在从句里作？', options: ['approved 的主语', 'approved 的宾语', '地点状语', '连接副词'], answer: 1, why: 'committee 是主语，approved 是谓语，that 代替 plan 作 approved 的宾语。' }
    },
    {
      unit: '03 · 从句识别', title: '状语从句：时间、原因、条件与让步', time: '14 分钟', level: '基础',
      lead: '状语从句说明主句发生的时间、原因、条件、目的、结果或让步。连接词能快速提示句间逻辑。',
      blocks: [
        ['常见逻辑词', '时间：when, while, after, before, until；原因：because, since, as；条件：if, unless；让步：although, though, even if；目的：so that；结果：so...that。'],
        ['先翻关系，再整理语序', 'Although the program is costly, it may save resources later. 先译让步：尽管项目成本较高；再译主句：它以后可能节省资源。英文常把背景或条件放在句首，中文可根据意思调整分句顺序。']
      ], examples: [
        ['Unless costs fall, the program cannot expand.', 'unless = if...not，表示“除非成本下降，否则项目无法扩大”。译：除非成本下降，否则这个项目无法扩大。'],
        ['Although the sample was small, the pattern was consistent.', 'although 引导让步状语从句，主句是 the pattern was consistent。译：尽管样本数量很少，这一规律仍然一致。']
      ], quiz: { q: '“The policy may work, provided that local groups are consulted.” provided that 表示？', options: ['因为', '尽管', '只要/如果', '直到'], answer: 2, why: 'provided that 引导条件状语从句，意思接近 if。' }
    },
    {
      unit: '03 · 从句识别', title: '并列结构与句间逻辑', time: '10 分钟', level: '进阶',
      lead: 'and, but, or 等连接并列成分。转折、因果和递进关系往往是考研阅读理解的关键信息。',
      blocks: [
        ['高频连接表达', '并列/递进：and, moreover, in addition；转折/让步：but, yet, however, although；因果：because, therefore, as a result；对比：whereas, while；举例：for example, such as。'],
        ['区分词义与逻辑', 'however 常标记转折；therefore 常标记结果。作者也可能不用明显连接词，而用前后观点形成对照。做题时要确认转折前后分别说了什么。']
      ], examples: [
        ['The model is simple, yet it explains the pattern well.', 'yet 表示转折：模型虽然简单，却能很好解释这一模式。译：这个模型虽然简单，却能很好地解释这一规律。'],
        ['Costs increased; therefore, the project was delayed.', 'therefore 引出结果，项目延期是成本上升后的结果。译：成本上升了，因此项目被推迟了。']
      ], quiz: { q: '“The tool is inexpensive. However, few schools use it.” 两句关系是？', options: ['举例', '转折', '因果', '时间先后'], answer: 1, why: 'However 表示转折，前句说成本低，后句指出使用者仍然很少。' }
    },
    {
      unit: '04 · 修饰与语气', title: '后置定语、介词短语与名词中心词', time: '12 分钟', level: '进阶',
      lead: '名词后面的长串内容常在修饰名词。读这类结构时，先抓住名词中心词，避免逐词硬译。',
      blocks: [
        ['常见后置修饰', '介词短语：the effects of the policy；不定式：a way to reduce waste；分词短语：people living in cities；定语从句：evidence that supports the claim。'],
        ['名词串的阅读法', 'the role of education in reducing inequality：中心词 role；of education 说明“什么的作用”；in reducing inequality 说明“在哪方面的作用”。中文通常从中心词开始组织，再展开修饰关系。']
      ], examples: [
        ['Researchers examined the effects of sleep on memory.', '中心词 effects；of sleep 说明作用来源，on memory 说明作用对象。译：研究人员考察了睡眠对记忆的影响。'],
        ['The measures taken by local governments varied widely.', '中心词 measures；taken by local governments 为过去分词短语，意为地方政府采取的措施。译：地方政府采取的措施差异很大。']
      ], quiz: { q: '“the impact of technology on employment” 的中心词是？', options: ['technology', 'impact', 'employment', 'on'], answer: 1, why: '整个名词短语的核心是 impact；of technology 和 on employment 都围绕它提供信息。' }
    },
    {
      unit: '04 · 修饰与语气', title: '比较、否定与范围词', time: '10 分钟', level: '进阶',
      lead: '比较级、否定词和范围词容易改变一句话的结论强度。做题时尤其要核对选项是否偷换了范围。',
      blocks: [
        ['比较结构', 'more...than 表示“比……更……”；as...as 表示“和……一样……”；less...than 表示“没有……那么……”。the more..., the more... 表示“越……越……”。'],
        ['范围和否定', 'only 表示仅限；all/every 表示全部；some/several 表示部分；not necessarily 表示未必；few/little 表示很少，a few/a little 表示有一些。not all 是“并非全部”，不等于“全部都不”。']
      ], examples: [
        ['The effect was smaller than earlier estimates suggested.', '实际效果比早先估计的更小；比较双方是 effect 和 estimates suggested 的程度。译：实际效果比早先估计的要小。'],
        ['Not all participants supported the proposal.', 'not all = 并非所有人；不能翻译成“没有人支持”。译：并非所有参与者都支持这项提议。']
      ], quiz: { q: '“The change does not necessarily benefit every group.” 最准确的是？', options: ['变化一定让每个群体受益', '变化未必让每个群体受益', '变化没有让任何群体受益', '变化只让一个群体受益'], answer: 1, why: 'not necessarily 是否定必然性；every group 保留了“每个群体”这一范围。' }
    },
    {
      unit: '04 · 修饰与语气', title: '虚拟语气与假设表达', time: '10 分钟', level: '进阶',
      lead: '虚拟语气表达假设、建议或与事实相反的设想。阅读时重点理解“现实情况”和“假设情况”的差别。',
      blocks: [
        ['常见形式', 'If + 过去式, would/could + 动词原形：表示与现在事实相反或不太可能的假设；If + had + 过去分词, would have + 过去分词：表示与过去事实相反。正式表达建议时，suggest that + 主语 + (should) + 动词原形。'],
        ['快速理解', 'If the city invested more, services would improve. 这里不是说城市已经增加投资，而是在讨论一个假设条件下可能出现的结果。']
      ], examples: [
        ['Without public support, the project would be difficult to sustain.', 'Without public support 相当于 if there were no public support，后半句是对假设结果的描述。译：如果没有公众支持，这个项目将难以持续。'],
        ['The report recommends that each agency review its policy.', 'recommend 后的 that 从句可用动词原形 review，表达建议。译：报告建议各机构审查自己的政策。']
      ], quiz: { q: '“If the data were more complete, the conclusion ___ stronger.”', options: ['is', 'was', 'would be', 'has been'], answer: 2, why: '这是对当前条件的假设，主句使用 would + 动词原形。' }
    },
    {
      unit: '04 · 修饰与语气', title: '倒装、强调与省略', time: '10 分钟', level: '提高',
      lead: '特殊语序通常用于强调、对比或让表达更紧凑。先还原普通语序，再理解重点。',
      blocks: [
        ['常见倒装', '否定或限制词置于句首时，常出现助动词提前：Only then did researchers understand the risk. 还原为 Researchers understood the risk only then。Not until...did... 表示“直到……才……”。'],
        ['强调与省略', 'It is/was...that/who... 可强调某个成分：It was the timing that mattered. 比较结构和并列结构中可能省去重复成分，阅读时按上下文补全即可。']
      ], examples: [
        ['Rarely do such policies affect every household equally.', 'Rarely 置于句首引起倒装；还原为 Such policies rarely affect every household equally。译：这类政策很少会同等影响每个家庭。'],
        ['It is access to information that shapes the decision.', '强调部分是 access to information；句意是信息获取影响了这个决定。译：影响这一决定的正是信息获取。']
      ], quiz: { q: '“Only after the review did officials change the rule.” officials 何时改变规则？', options: ['审查之前', '审查之后', '从未改变', '审查期间'], answer: 1, why: 'Only after... 位于句首引起倒装。还原语序是 officials changed the rule only after the review。' }
    },
    {
      unit: '05 · 考研长难句', title: '长句拆解：六步抓主干', time: '15 分钟', level: '实战',
      lead: '长难句看起来很长，通常是主干加上从句、修饰语和插入说明。按固定顺序拆，避免从左到右硬翻。',
      blocks: [
        ['六步操作', '①找到句末标点，确认句子范围。②圈出限定谓语，区分并列句和从句。③找每个谓语对应的主语。④标出宾语、表语和补语。⑤用括号标出定语、状语和插入语。⑥先译主干，再把修饰关系和逻辑连接回去。'],
        ['遇到生词时', '先用词性和上下文判断它在句中的角色，不要因为一个词卡住整句。确定主干后，局部生词通常可通过修饰对象、转折关系或上下文范围推断。']
      ], examples: [
        ['The policy, which officials introduced after public debate, reduced costs for families who used the service.', '主干：The policy reduced costs. which officials introduced after public debate 修饰 policy；for families... 说明受益对象；who used the service 修饰 families。译：官员在公开讨论后推出的这项政策，降低了使用该服务的家庭的成本。'],
        ['Although the evidence collected over several years remains incomplete, it suggests that the change may have affected younger workers most.', '先找主句：it suggests...；although 引导让步从句。collected over several years 修饰 evidence；that the change... 是 suggests 的宾语从句；may have affected 表示可能已经产生影响。译：尽管多年收集的证据仍不完整，但这些证据表明，这一变化对年轻劳动者的影响可能最大。']
      ], quiz: { q: '在例句 “The report that the committee released last week raised new questions.” 中，主句主干是？', options: ['the committee released', 'The report raised questions', 'last week raised', 'that raised new'], answer: 1, why: '主句是 The report raised new questions。that the committee released last week 是修饰 report 的定语从句。' }
    },
    {
      unit: '05 · 考研长难句', title: '从句套从句：先分层再翻译', time: '15 分钟', level: '实战',
      lead: '当一个从句里又出现另一个从句时，先给每一层标记边界，不要试图一次读完所有信息。',
      blocks: [
        ['画出层级', '主句 [名词性从句 [定语从句]]。先找最高层主句，再在从句内部找谓语和修饰关系。whether/that/what 可能开启名词性从句；who/which/that 可能开启定语从句，需要看它在从句里是否充当成分。'],
        ['翻译顺序', '先说主句判断，再解释主句中的宾语或主语从句，最后把定语从句贴近它修饰的名词翻译。中文不必保留英文原顺序，清楚表达关系优先。']
      ], examples: [
        ['Researchers believe that the programs that communities designed can improve access.', '主句 Researchers believe...；that the programs... 是宾语从句；that communities designed 修饰 programs；can improve access 是从句谓语部分。译：研究者认为，社区设计的项目能够改善服务可及性。'],
        ['What matters is whether the evidence that supports the claim is reliable.', '主语从句 What matters；表语从句 whether...；that supports the claim 修饰 evidence。译：重要的是，支持这一主张的证据是否可靠。']
      ], quiz: { q: '“the evidence that supports the claim” 中，that supports the claim 修饰？', options: ['evidence', 'claim', 'the whole sentence', 'whether'], answer: 0, why: 'that 引导定语从句，that 在从句中作主语，代指前面的 evidence。' }
    },
    {
      unit: '05 · 考研长难句', title: '英译汉：从结构到自然表达', time: '12 分钟', level: '实战',
      lead: '翻译先保证关系准确，再调整成自然中文。不要逐词替换，也不要遗漏否定、范围、时态和情态。',
      blocks: [
        ['四项核对', '主语和动作对象有没有译反？从句修饰谁是否清楚？否定和范围词是否保留？may, could, likely 等语气是否体现？'],
        ['从直译到顺译', '先用短句写清主干，再把修饰信息按中文习惯安放。较长的英文名词短语可以拆成中文分句；抽象名词可按语境转成动词表达。']
      ], examples: [
        ['The proposal was rejected because it failed to address the concerns that residents had raised.', '先拆：proposal was rejected（提议被否决）；because...（原因）；that residents had raised 修饰 concerns。译：这项提议被否决了，因为它没有回应居民提出的担忧。'],
        ['Not every measure that appears effective in the short term will produce lasting benefits.', '保留 not every“并非每项”、that appears effective 修饰 measure、will produce 表未来判断。译：短期内看似有效的措施，并非每一项都能带来持久收益。']
      ], quiz: { q: '翻译 “Not every student who receives support will graduate.” 时，最容易遗漏的关键信息是？', options: ['并非每个', '学生', '支持', '毕业'], answer: 0, why: 'not every 表示“并非每个”，不能误译为“没有学生”或“每个学生都不”。who receives support 修饰 student。' }
    },
    {
      unit: '05 · 考研长难句', title: '真题句子精读：把语法用到阅读里', time: '15 分钟', level: '实战',
      lead: '读真题时，把词汇、语法和篇章逻辑放在同一条线上：先还原句意，再判断作者用这句话支持什么观点。',
      blocks: [
        ['精读记录模板', '①原句中圈出限定谓语。②用斜线划分分句。③标主干 S/V/O/C。④写出代词、关系词指代对象。⑤记录转折、因果和范围。⑥用自己的话复述这一句在段落中的作用。'],
        ['对选项的帮助', '题目常把原文意思改写为同义表达。掌握主干后，比较选项是否保留原文的主语、动作、范围和语气，能更快发现偷换对象、扩大范围和因果颠倒。'],
        ['迁移练习', '打开任一真题阅读，选择一句超过两行或包含两个以上谓语的句子，在本页按六步拆解。遇到不懂的词可点击查词后加入生词本。']
      ], examples: [
        ['句子样例：While the evidence is limited, it does not rule out the possibility that the policy helped some communities.', '主句：it does not rule out the possibility；While 引导让步从句；that the policy helped some communities 是 possibility 的同位语从句。不要把 does not rule out 误读成“证明不可能”。译：尽管证据有限，但这并未排除该政策曾帮助一些社区的可能性。']
      ], quiz: { q: '“The finding does not rule out the possibility of a benefit.” 句子表达的是？', options: ['确定证明有益', '没有排除存在益处的可能', '证明没有任何益处', '益处已经消失'], answer: 1, why: 'does not rule out 是“没有排除”；possibility 表示可能性，不等于确定结论。' }
    }
  ];

  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const appState = () => {
    if (!window.state) window.state = {};
    if (!window.state.lessons || Array.isArray(window.state.lessons)) window.state.lessons = {};
    return window.state;
  };
  const lessonId = index => String(index + 1).padStart(2, '0');
  const persist = () => { if (typeof window.save === 'function') window.save(); };

  function renderGrammar(arg = {}) {
    const root = document.querySelector('#main');
    if (!root) return;
    const shared = appState();
    const state = {
      current: Number.isInteger(shared.lastGrammar) ? Math.max(0, Math.min(lessons.length - 1, shared.lastGrammar)) : 0,
      passed: lessons.map((_, i) => i).filter(i => shared.lessons[lessonId(i)])
    };
    if (arg?.next) state.current = Math.max(0,lessons.findIndex((_,i)=>!shared.lessons[lessonId(i)]));
    const markDone = index => {
      const id = lessonId(index);
      const firstCompletion = !shared.lessons[id];
      shared.lessons[id] = true;
      if (firstCompletion && typeof window.tick === 'function') window.tick('grammar',lessons[index].title);
      persist();
    };
    const rememberIndex = () => { shared.lastGrammar = state.current; persist(); };
    if (arg?.sentence) {
      const parsed=window.SYNTAX?.[arg.sentence];
      const parts=Array.isArray(parsed)?'<details class="grammar-auto"><summary>自动拆分参考 · 仅供线索</summary><p class="grammar-caution">自动分析可能误判主谓、从句边界和填空处。请对照原句核实，优先使用下方拆解步骤。</p><h3>自动提取的结构片段</h3><ol class="grammar-steps">'+parsed.map(([role,phrase])=>'<li><strong>'+esc(role)+'</strong><span>'+window.wordHTML(phrase,arg.source)+'</span></li>').join('')+'</ol></details>':'';
      const source = esc(arg.source || '考研英语一真题');
      const sentence = typeof window.wordHTML === 'function' ? window.wordHTML(arg.sentence, arg.source || '考研英语一真题') : esc(arg.sentence);
      root.innerHTML = `<section class="grammar-app"><header class="grammar-head"><div><h1>基础语法</h1><p>从词性到长难句 · 20 课</p></div></header><article class="grammar-card grammar-sentence-card"><div class="grammar-section-title">原句 · ${source}<span>点击单词可查词</span></div><p class="grammar-sentence-text">${sentence}</p>${parts}<h3 class="grammar-steps-heading">建议拆解顺序</h3><ol class="grammar-steps"><li><strong>圈出谓语</strong><span>先找到句子的核心谓语，留意时态变化、情态动词、助动词和 be + 过去分词。</span></li><li><strong>找到主语与主干</strong><span>问“谁/什么做了这件事”，再找动词对应的宾语、表语或补语。</span></li><li><strong>分出从句</strong><span>留意 that、which、who、when、because 等连接词，确认每个从句修饰谁或充当什么成分。</span></li><li><strong>括起修饰信息</strong><span>把介词短语、分词短语、插入语先放入括号，回到主干理解。</span></li><li><strong>恢复逻辑并翻译</strong><span>核对否定、转折、因果、范围和语气，再按自然中文表达。</span></li></ol><div class="grammar-sentence-actions"><button type="button" class="grammar-next" data-back>返回真题</button><button type="button" class="grammar-prev" data-course>打开基础课程</button></div></article></section>`;
      root.querySelector('[data-back]')?.addEventListener('click', () => { if (typeof window.backApp === 'function') window.backApp(); else window.go?.('exam'); });
      root.querySelector('[data-course]')?.addEventListener('click', () => { shared.lastGrammar = state.current; persist(); renderGrammar({}); });
      return;
    }
    const paint = () => {
      const lesson = lessons[state.current];
      window.rememberStudy('grammar',{lesson:state.current,title:lesson.title});
      const pct = Math.round(state.passed.length / lessons.length * 100);
      root.innerHTML = `<section class="grammar-app">
        <header class="grammar-head"><div><h1>基础语法</h1><p>从词性到长难句 · ${lessons.length} 课</p></div><div class="grammar-progress"><strong>${state.passed.length}<small>/${lessons.length}</small></strong><span>已掌握</span></div></header>
        <div class="grammar-progressline" role="progressbar" aria-label="语法学习进度" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
        <div class="grammar-layout"><nav class="grammar-list" aria-label="语法课程"><div class="grammar-list-heading"><strong>课程路线</strong><span>${state.passed.length} / ${lessons.length} 已学</span></div>${[...new Set(lessons.map(x => x.unit))].map(unit => `<div class="grammar-unit"><div class="grammar-unit-name">${esc(unit)}</div>${lessons.map((item, i) => item.unit === unit ? `<button type="button" class="grammar-nav ${i === state.current ? 'is-current' : ''}" data-lesson="${i}" aria-current="${i === state.current ? 'step' : 'false'}"><span class="grammar-check ${state.passed.includes(i) ? 'is-done' : ''}">${state.passed.includes(i) ? '✓' : String(i + 1).padStart(2, '0')}</span><span>${esc(item.title)}</span></button>` : '').join('')}</div>`).join('')}<button type="button" class="grammar-review" data-review>↻　复习已学内容</button></nav>
        <article class="grammar-card"><div class="grammar-meta"><span>${esc(lesson.unit)}</span><span>${esc(lesson.level)}</span><span>约 ${esc(lesson.time)}</span></div><h2>${esc(lesson.title)}</h2><p class="grammar-lead">${esc(lesson.lead)}</p>
          ${lesson.blocks.map((b, i) => `<section class="grammar-block"><h3><span>${String(i + 1).padStart(2, '0')}</span>${esc(b[0])}</h3><p>${esc(b[1])}</p></section>`).join('')}
          <section class="grammar-examples"><div class="grammar-section-title">例句拆解 <span>点击英文可查词</span></div>${lesson.examples.map(([en, zh], i) => { const source = `基础语法 · ${lesson.title}`; const linked = typeof window.wordHTML === 'function' ? window.wordHTML(en, source) : esc(en); return `<div class="grammar-example"><span class="grammar-example-no">0${i + 1}</span><div><p class="grammar-en">${linked}</p><p class="grammar-zh">${esc(zh)}</p></div></div>`; }).join('')}</section>
          <section class="grammar-quiz" data-quiz><div class="grammar-section-title">随堂练习 <span>CHECK YOURSELF</span></div><h3>${esc(lesson.quiz.q)}</h3><div class="grammar-options">${lesson.quiz.options.map((option, i) => `<button type="button" class="grammar-option" data-option="${i}"><span>${String.fromCharCode(65 + i)}</span>${esc(option)}</button>`).join('')}</div><div class="grammar-feedback" aria-live="polite"></div></section>
          <footer class="grammar-footer"><button type="button" class="grammar-prev" data-prev ${state.current === 0 ? 'disabled' : ''}>← 上一节</button><button type="button" class="grammar-mark ${state.passed.includes(state.current) ? 'is-marked' : ''}" data-mark>${state.passed.includes(state.current) ? '✓ 已学会' : '标记已学会'}</button><button type="button" class="grammar-next" data-next ${state.current === lessons.length - 1 ? 'disabled' : ''}>下一节 →</button></footer>
        </article></div></section>`;
      root.querySelectorAll('[data-lesson]').forEach(button => button.addEventListener('click', () => { state.current = Number(button.dataset.lesson); rememberIndex(); paint(); root.querySelector('.grammar-card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }));
      root.querySelector('[data-prev]')?.addEventListener('click', () => move(-1));
      root.querySelector('[data-next]')?.addEventListener('click', () => move(1));
      root.querySelector('[data-mark]')?.addEventListener('click', () => { if (!state.passed.includes(state.current)) state.passed.push(state.current); markDone(state.current); rememberIndex(); paint(); });
      root.querySelector('[data-review]')?.addEventListener('click', () => { const choices = state.passed.length ? state.passed : lessons.map((_, i) => i); state.current = choices[Math.floor(Math.random() * choices.length)]; rememberIndex(); paint(); });
      root.querySelectorAll('[data-option]').forEach(button => button.addEventListener('click', () => {
        const feedback = root.querySelector('.grammar-feedback');
        const selected = Number(button.dataset.option);
        window.answerHaptic();
        root.querySelectorAll('[data-option]').forEach(option => { option.disabled = true; if (Number(option.dataset.option) === lesson.quiz.answer) option.classList.add('is-correct'); else if (option === button) option.classList.add('is-wrong'); });
        const correct = selected === lesson.quiz.answer;
        feedback.className = `grammar-feedback ${correct ? 'is-correct' : 'is-wrong'}`;
        feedback.innerHTML = `<strong>${correct ? '答对了' : '再看一遍'}</strong><p>${esc(lesson.quiz.why)}</p>`;
        if (correct && !state.passed.includes(state.current)) { state.passed.push(state.current); markDone(state.current); rememberIndex(); root.querySelector('.grammar-progressline i').style.width = `${Math.round(state.passed.length / lessons.length * 100)}%`; root.querySelector('.grammar-progress strong').innerHTML = `${state.passed.length}<small>/${lessons.length}</small>`; }
      }));
    };
    const move = delta => { state.current = Math.max(0, Math.min(lessons.length - 1, state.current + delta)); rememberIndex(); paint(); root.querySelector('.grammar-card')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    rememberIndex();
    paint();
  }

  window.GrammarModule = { render: renderGrammar, lessonCount: lessons.length };
  window.renderGrammar = renderGrammar;
})();
