(() => {
  const tasks=[
    '请以研究生会的名义写一则通知，为全球化国际会议招募志愿者。说明申请人的基本条件，并补充你认为相关的信息。请在答题卡 2 上写约 100 词。请勿署真名，用“Postgraduates’ Association”署名。',
    '给朋友写一封信，推荐一部你最喜欢的电影并说明推荐理由。',
    '一些国际学生即将来你校学习。请以学生会的名义给他们写一封邮件，表示欢迎，并就校园生活提出建议。',
    '给你校一位外籍教师写一封约 100 词的邮件，邀请对方担任即将举行的英语演讲比赛的评委。请补充必要的细节。',
    '给校长写一封约 100 词的信，就如何改善学生的身体状况提出建议。请补充必要的细节。',
    '你将主持一次读书会。请写一封约 100 词的邮件，向会员推荐一本书并说明理由。',
    '假设你是本校图书管理员。请写一则约 100 词的通知，向新入学的国际学生介绍图书馆的相关信息。',
    '给刚到这里的澳大利亚教授詹姆斯·库克写一封邮件，推荐你所在城市的几处旅游景点并说明理由。',
    '给校内所有国际专家写一封邮件，邀请他们参加毕业典礼。邮件应包括典礼的时间、地点和其他相关信息。',
    '假设你正在参与学校的“支援农村小学”项目。请写一封邮件，回复一名国际学生志愿者的咨询，详细介绍项目情况。',
    '校学生会委托你通知国际学生即将举行的歌唱比赛。写一则约 100 词的通知。请在答题卡上作答，勿署真名。',
    '你的外国朋友刚刚大学毕业，打算在中国找工作。请给对方写一封邮件，提出一些建议。',
    '给英国一所大学的教授写一封邮件，邀请对方组队参加即将在你校举行的国际创新大赛。',
    '写一则通知，为史密斯教授关于校园体育活动的研究项目招募一名学生，说明岗位职责与要求。',
    '阅读一位国际学生的邮件并回复。\n亲爱的李明，老师布置了一项作业，让我就一位中国古代科学家做口头报告，但我不知道如何准备。你能给些建议吗？谢谢你的帮助。\n保罗',
    '阅读同学保罗的邮件并回复。\n亲爱的李明，听说你要邀请几位年轻手艺人来学校展示创新工艺，我非常兴奋。能多介绍一下他们要展示的内容吗？我也想帮忙做准备工作。请告诉我能做些什么。\n保罗',
    '阅读朋友保罗的邮件并回复。\n李明，你好！你昨天发布的中国家庭手写家书让我深受感动。这些家书太珍贵了！能多给我讲讲吗？它们现在有在哪里公开展出吗？我非常想亲眼看看。谢谢！\n保罗'
  ];
  const writingTranslations=`
Directions:\t写作要求：
You are supposed to write for the Postgraduates’ Association a notice to recruit volunteers for an international conference on globalization.\t请以研究生会的名义写一则通知，为一场有关全球化的国际会议招募志愿者。
The notice should include the basic qualifications for applicants and the other information which you think is relevant.\t通知应说明申请人的基本条件，以及你认为相关的其他信息。
You should write about 100 words on ANSWER SHEET 2.\t请在答题卡 2 上写约 100 词。
Do not sign your own name at the end of the notice.\t请勿在通知末尾署自己的姓名。
Use “Postgraduates’ Association” instead.\t请改用“研究生会”署名。
(10 points)\t（10 分）
Write an essay of 160-200 words based on the following drawing.\t请根据下图写一篇 160 至 200 词的文章。
In your essay, you should\t文章应当：
1)describe the drawing briefly,\t1）简要描述图画；
2)explain its intended meaning, and\t2）解释图画的寓意；
3)give your comments.\t3）并发表你的看法。
You should write neatly on ANSWER SHEET 2.\t请工整地写在答题卡 2 上。
(20 points)\t（20 分）
Write a letter to a friend of yours to\t给一位朋友写一封信，并完成以下内容：
1)recommend one of your favorite movies and\t1）推荐一部你最喜欢的电影；
2)give reasons for your recommendation.\t2）说明推荐理由。
Do not sign your own name at the end of the letter, use “Li Ming ” instead.\t请勿在信末署自己的姓名，改用“Li Ming”署名。
Do not write the address.\t请勿填写地址。
Some international students are coming to your university.\t一些国际学生即将来到你的大学。
Write them an email in the name of the Students’ Union to\t请以学生会的名义给他们写一封邮件，并完成以下内容：
1)extend your welcome and\t1）向他们表示欢迎；
2)provide some suggestions for their campus life here. You should write about 100 words on ANSWER SHEET 2.\t2）为他们在这里的校园生活提出一些建议。请在答题卡 2 上写约 100 词。
In your essay you should\t文章应当：
1)describe the drawing briefly\t1）简要描述图画；
Write an e-mail of about 100 words to a foreign teacher in your college, inviting him/her to be a judge for the upcoming English speech contest.\t给你所在学院的一位外籍教师写一封约 100 词的邮件，邀请对方担任即将举行的英语演讲比赛评委。
You should include the details you think necessary.\t请补充你认为必要的细节。
You should write neatly on ANSWER SHEET.\t请工整地写在答题卡上。
2)interpret its intended meaning, and\t2）阐释其寓意；
Write a letter of about 100 words to the president  of  your  university,  suggesting how to improve students’ physical condition.\t给你所在大学的校长写一封约 100 词的信，就如何改善学生的身体状况提出建议。
You should write neatly on the ANSWER SHEET.\t请工整地写在答题卡上。
In  your essay, you should\t文章应当：
You are going to host a club reading session.\t你将主持一次读书会。
Write an email of about 100  words recommending a book to the club members.\t给读书会成员写一封约 100 词的邮件，向他们推荐一本书。
You should state reasons for your recommendation.\t请说明推荐理由。
Write an essay of 160-200 words based on the following picture.\t请根据下图写一篇 160 至 200 词的文章。
1）describe the picture briefly,\t1）简要描述图片；
2）interpret its intended meaning, and 3）give your comments.\t2）阐释图片的寓意，并发表你的看法。
Suppose you are a librarian in your university.\t假设你是本校的图书管理员。
Write a notice of about 100 words, providing the newly-enrolled international students with relevant information about the library.\t写一则约 100 词的通知，向新入学的国际学生介绍图书馆的相关信息。
Use “Li Ming” instead.\t请改用“Li Ming”署名。
Write an essay of 160-200 words based on the following  pictures.\t请根据下列图片写一篇 160 至 200 词的文章。
l) describe the pictures briefly,\t1）简要描述图片；
2)interpret the meaning, and\t2）解释图片的含义；
You are to write an email to James Cook, a  newly-arrived  Australian  professor, recommending some tourist attractions in your city.\t给刚到你所在城市的澳大利亚教授詹姆斯·库克写一封邮件，向他推荐几处旅游景点。
Please give reasons  for your recommendation.\t请说明推荐理由。
Do not sign your own name at the end of the email.\t请勿在邮件末尾署自己的姓名。
Write an essay of 160-200 words based on the following pictures.\t请根据下列图片写一篇 160 至 200 词的文章。
In  your  essay, you should\t文章应当：
1）describe the pictures briefly,\t1）简要描述图片；
2）interpret the meaning, and 3）give your comments.\t2）阐释图片的含义，并发表你的看法。
Write an email to all international experts on campus inviting them to attend the graduation ceremony.\t给校内所有国际专家写一封邮件，邀请他们参加毕业典礼。
In your email you should include time, place and other relevant information about the ceremony.\t邮件应包含典礼的时间、地点及其他相关信息。
You should write about 100 words neatly on the ANSWER SHEET.\t请在答题卡上工整地写约 100 词。
Do not use your own name at the end of the email.\t请勿在邮件末尾署自己的姓名。
Write an essay of 160-200 words based on the picture below.\t请根据下图写一篇 160 至 200 词的文章。
1)describe the picture briefly,\t1）简要描述图片；
Suppose you are working for the “Aiding Rural Primary School” project of your university.\t假设你正在参与本校的“支援农村小学”项目。
Write an email to answer the inquiry from an international student volunteer, specifying the details of the project.\t给一名国际学生志愿者写一封邮件，回复对方的咨询，并说明项目的具体情况。
You should write about 100 words on the ANSWER SHEET.\t请在答题卡上写约 100 词。
Do not use your own name in the email.\t请勿在邮件中署自己的姓名。
2)interpret the implied meaning, and\t2）阐释其中隐含的寓意；
The Students Union of your university has assigned you to inform the international students about an upcoming singing contest.\t你校学生会委托你通知国际学生即将举行的一场歌唱比赛。
White a notice in about 100 words.\t写一则约 100 词的通知。
Write your answer on the ANSWER SHEET.\t请在答题卡上作答。
Do not use your own name in the notice.\t请勿在通知中署自己的姓名。
A foreign friend of yours has recently graduated from college and intends to find a\t你的一位外国朋友最近大学毕业，打算在中国找一份
job in China.\t工作。
Write him/her an email to make some suggestions .\t给他/她写一封邮件，提出一些建议。
Do not sign your own name at the end.\t请勿在末尾署自己的姓名。
( 10 points)\t（10 分）
Write an essay of 160 - 200 words based on the following picture.\t请根据下图写一篇 160 至 200 词的文章。
1) describe the picture briefly,\t1）简要描述图片；
2) interpret its intended meaning, and\t2）阐释图片的寓意；
3) give your comments.\t3）并发表你的看法。
Write an email to a professor at a British university, inviting him/her to organize a team for the international innovation contest to be held at your university.\t给英国一所大学的教授写一封邮件，邀请对方组队参加将在你校举行的国际创新大赛。
Do not use your own name.\t请勿署自己的姓名。
2) explain its intended meaning, and\t2）解释图片的寓意；
Write a notice to recruit a student for Prof.\t写一则通知，为……招募一名学生。
Smith’s research project on campus sports activities.\t史密斯教授关于校园体育活动的研究项目。
Specify the duties and requirements of the job.\t请说明这项工作的职责和要求。
Write your answer in about 100 words on the ANSWER SHEET.\t请在答题卡上写约 100 词。
Do not use your own name in the notice; use “Li Ming” instead.\t请勿在通知中署自己的姓名，改用“Li Ming”署名。
Write an essay based on the picture below.\t请根据下图写一篇文章。
2) interpret the implied meaning, and\t2）阐释其中隐含的寓意；
Write your answer in 160-200 words on the ANSWER SHEET.\t请在答题卡上写 160 至 200 词。
Read the following email from an international student and write a reply.\t阅读下面一位国际学生的邮件，并写一封回复。
Dear Li Ming,\t亲爱的李明：
I've got a class assignment to make an oral report on an ancient Chinese scientist, but I'm not sure how to prepare for it.\t老师布置了一项课程作业，要我就一位中国古代科学家作口头报告，但我不太确定该如何准备。
Can you give me some advice?\t你能给我一些建议吗？
Thank you for your help.\t谢谢你的帮助。
Yours,\t此致
Paul\t保罗
Write an essay based on the picture and the chart below.\t请根据下图和图表写一篇文章。
1) describe the picture and the chart briefly,\t1）简要描述图片和图表；
Read the following email from your classmate Paul and write him a reply.\t阅读下面同学保罗的邮件，并给他写一封回复。
I was really excited to hear that you'd invite some young craftsmen to demonstrate their innovative craft-making on campus.\t听说你要邀请几位年轻手艺人到校园展示创新工艺，我真的很高兴。
May I know more about what they'll show?\t我可以多了解一些他们将展示的内容吗？
Also, I'd like to help with your preparation work.\t另外，我想帮忙做准备工作。
Please let me know what I can do.\t请告诉我能帮上什么忙。
Write an essay based on the table below.\t请根据下表写一篇文章。
1) describe the table briefly,\t1）简要描述表格；
2) interpret the table, and\t2）解读表格；
Read the following email from your friend Paul and write him a reply.\t阅读下面朋友保罗的邮件，并给他写一封回复。
Hi Li Ming,\t李明，你好：
I was really moved by the Chinese families' handwritten letters you posted yesterday.\t你昨天发布的中国家庭手写家书让我很感动。
They are priceless!\t这些家书非常珍贵！
Could you please tell me a bit more about them?\t你能再多给我讲一些关于它们的事吗？
And are they currently on public display somewhere?\t它们现在有在什么地方公开展出吗？
I'm very keen to see them in person.\t我非常希望能亲眼看看这些家书。
Thanks.\t谢谢。
Do not use your own name in the email; use "Li Ming" instead.\t请勿在邮件中署自己的姓名，改用“Li Ming”署名。
Write an essay based on the charts below.\t请根据下图表写一篇文章。
1) describe the charts briefly,\t1）简要描述图表；
2) interpret the charts, and\t2）解读图表；
2)provide some suggestions for their campus life here.\t为他们在这里的校园生活提供一些建议。
（20 points）\t（20 分）
( 20 points)\t（20 分）
`.trim();
  const writingZh={};
  writingTranslations.split('\n').forEach(line=>{const i=line.indexOf('\t');writingZh[line.slice(0,i)]=line.slice(i+1);});
  writingZh['Do not use your own name in your email; use"Li Ming" instead.']='请勿在邮件中署真名，请用“Li Ming”署名。';
  window.WRITING_ZH=Object.freeze(writingZh);
  const writingGlossText=`
a\t一；某个
about\t关于；大约
activities\t活动
address\t地址（通信地址）
advice\t建议
aiding\t支援；帮扶
all\t所有的
also\t也
an\t一；一个
ancient\t古代的
and\t和；并且
answer\t作答；答案
applicants\t申请人
are\t是；处于
arrived\t刚到达的
assigned\t委托；安排
assignment\t课程作业
association\t协会
at\t在；向
attend\t参加；出席
attractions\t景点
Australian\t澳大利亚的
based\t根据；基于
basic\t基本的
be\t是；成为
below\t下方的
bit\t一点；一些
book\t书
briefly\t简要地
British\t英国的
but\t但是
by\t由；通过；在……之前
campus\t校园
can\t能；可以
ceremony\t典礼
chart\t图表
charts\t图表
China\t中国
Chinese\t中国的；中国人
city\t城市
class\t课程；班级
classmate\t同学
club\t社团；俱乐部
college\t大学
coming\t即将到来的
comments\t看法；评论
condition\t身体状况
conference\t会议
contest\t比赛
Cook\t库克（姓氏）
could\t能；可以
craft\t工艺
craftsmen\t手艺人
currently\t目前
Dear\t亲爱的
demonstrate\t展示
describe\t描述
details\t细节
directions\t写作要求；指示
display\t公开展出
Do\t做；构成疑问或否定句
drawing\t图画
duties\t职责
email\t邮件
end\t末尾
English\t英语；英语的
enrolled\t入学的；注册的
essay\t文章
excited\t高兴的；兴奋的
experts\t专家
explain\t解释；说明
extend\t致以（欢迎）
families\t家庭；家族
favorite\t最喜欢的
find\t找到；发现
following\t下列的；下面的
for\t为；给
foreign\t外国的；外籍的
friend\t朋友
from\t来自；从
give\t给；提供
globalization\t全球化
going\t将要；进行
 got\t收到；有
graduated\t毕业
graduation\t毕业；毕业典礼
handwritten\t手写的
has\t有；已经
hear\t听说；听到
held\t举行；举办
help\t帮助
her\t她；她的
here\t这里
hi\t你好
him\t他
host\t主持；主办
how\t如何
I\t我
I'd\t我想；我会
I'm\t我是；我
I've\t我已经；我有
implied\t隐含的
improve\t改善
in\t在；以；于
include\t包括
inform\t通知
information\t信息
innovation\t创新
innovative\t创新的
inquiry\t咨询；询问
instead\t改为；而不是
intended\t寓意的；意在表达的
intends\t打算
international\t国际的
interpret\t阐释；解读
invite\t邀请
inviting\t邀请
is\t是
it\t它；这件事
its\t它的
James\t詹姆斯（名字）
job\t工作；职位
judge\t评委
keen\t热切的；很想
know\t知道；了解
let\t让；告诉
letter\t信
letters\t信件；家书
Li\t李（姓氏）
librarian\t图书管理员
library\t图书馆
life\t生活
like\t想要；喜欢
mail\t邮件
make\t写作；作出
making\t制作
May\t可以；能
me\t我
meaning\t含义；寓意
members\t成员
Ming\t明（名字）
more\t更多
moved\t感动
movies\t电影
name\t姓名
neatly\t工整地
necessary\t必要的
newly\t新近；刚刚
not\t不；不要
notice\t通知
of\t……的
on\t在；关于
one\t一个；一部
oral\t口头的
organize\t组织；组建
other\t其他的
own\t自己的
Paul\t保罗（名字）
person\t人
physical\t身体的
picture\t图片；图画
pictures\t图片；图画
place\t地点；放置
please\t请
points\t分
posted\t发布
postgraduates\t研究生
preparation\t准备工作
prepare\t准备
president\t校长
priceless\t极其珍贵的
primary\t小学的
Prof\t教授（professor 的缩写）
professor\t教授
project\t项目
provide\t提供
providing\t提供
public\t公开的；公众的
qualifications\t资格；基本条件
read\t阅读
reading\t读书
really\t确实；真的
reasons\t理由
recently\t最近
recommend\t推荐
recommendation\t推荐；推荐理由
recommending\t推荐
recruit\t招募
relevant\t相关的
reply\t回复
report\t报告；作报告
research\t研究
rural\t农村的
school\t学校
scientist\t科学家
see\t看见
session\t活动；集会
sheet\t答题卡
should\t应当；应该
show\t展示；呈现
sign\t署名
singing\t歌唱
Smith’s\t史密斯（姓氏所有格）
some\t一些
somewhere\t某处
specify\t说明；明确指出
specifying\t说明
speech\t演讲
sports\t体育；运动
state\t说明；陈述
student\t学生
students\t学生
suggesting\t提出建议
suggestions\t建议
suppose\t假设
supposed\t应当；被要求
sure\t确定的
table\t表格
teacher\t教师
team\t队伍
tell\t告诉
thank\t感谢
thanks\t谢谢
that\t那个；引导从句
the\t该；这；这些
their\t他们的
them\t他们；她们；它们
they\t他们；她们；它们
they'll\t他们将
think\t认为
time\t时间
to\t到；给；不定式标记
tourist\t旅游的
union\t学生会；工会
university\t大学
upcoming\t即将举行的
use\t使用；采用
very\t非常
volunteer\t志愿者
volunteers\t志愿者
was\t是；处于
welcome\t欢迎
what\t什么；所……的内容
which\t哪一个；引导定语从句
White\t写（原题拼写，结合语境应为 Write）
with\t与；带有；用
words\t词
work\t工作；活动
working\t参与；工作
write\t写
writing\t写作
yesterday\t昨天
you\t你；你们
you'd\t你将；你会
young\t年轻的
your\t你的；你们的
yours\t你（们）的；信末敬语
`.trim();
  const writingGloss={};
  writingGlossText.split('\n').forEach(row=>{const i=row.indexOf('\t');writingGloss[row.slice(0,i).trim().toLowerCase().replace(/’/g,"'")]=row.slice(i+1).trim();});
  writingGloss['e-mail']='电子邮件';
  writingGloss['craft-making']='工艺制作';
  writingGloss['newly-arrived']='新近到达的';
  writingGloss['newly-enrolled']='新入学的';
  writingGloss['l']='序号 1（原题识别成字母 l）';
  writingGloss['requirements']='工作要求';
  window.WRITING_GLOSS=Object.freeze(writingGloss);
  window.writingTask=(year,id)=>{
    const n=Number(year);
    if(n<2010||n>2026)return '';
    if(Number(id)===52){
      const material=({2024:'图画和图表',2025:'表格',2026:'图表'})[n]||'图画';
      return '请根据下方'+material+'写一篇 160 至 200 词的文章。简要描述'+material+'，'+(n>=2025?'解读数据':'阐释其寓意')+'，并发表自己的看法。请在答题卡'+(n<=2012?' 2 ':'')+'上工整作答。（20 分）';
    }
    let result=tasks[n-2010];
    if(n!==2010&&n!==2020){
      result+='\n请在答题卡'+(n<=2012?' 2 ':'')+'上'+(n>=2013&&n<=2017?'工整作答':'写约 100 词')+'。请勿署真名，用“Li Ming”署名。';
      if(n<=2017||n===2021)result+='不写地址。';
    }
    return result+'（10 分）';
  };
})();
