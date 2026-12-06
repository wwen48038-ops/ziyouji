/* 《字游记》youxi 闯关游戏园 —— 遨游汉字王国 · 汉字真有趣 */
(function () {
  'use strict';
  var ZY = window.ZY, h = ZY.h;

  // ---------- 小工具 ----------
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  // ---------- 题库 ----------
  // 第一关：猜字谜。opts 第一个是正确答案（出题时会打乱）
  var ZIMI = [
    { q: '一口咬掉牛尾巴', opts: ['告', '吉', '舌', '牢'], why: '把“牛”字下面出头的那一截去掉，再在下面加上一个“口”，就是“告”。' },
    { q: '七十二小时', opts: ['晶', '昌', '星', '时'], why: '一天二十四小时，七十二小时就是三天，三个“日”叠在一起是“晶”。' },
    { q: '千里相逢', opts: ['重', '理', '量', '童'], why: '“千”和“里”上下碰在一起，就成了“重”。' },
    { q: '十张口，一颗心', opts: ['思', '想', '恩', '忠'], why: '“十”和“口”合成“田”，下面再放一颗“心”，就是“思”。' },
    { q: '两个月亮并排走', opts: ['朋', '明', '用', '胆'], why: '两个“月”并排站，就是“朋”。' },
    { q: '一加一不是二', opts: ['王', '三', '土', '正'], why: '把“一”“十（加号）”“一”上下摞起来，就是“王”。' },
    { q: '画时圆，写时方，冬时短，夏时长', opts: ['日', '月', '田', '口'], why: '太阳画出来是圆的，“日”字写出来是方的；冬天白天短，夏天白天长。' },
    { q: '左边绿，右边红，左右相遇起凉风，绿的喜欢及时雨，红的最怕水来攻', opts: ['秋', '烧', '种', '灶'], why: '绿的是“禾”（庄稼喜欢雨），红的是“火”（最怕水），合起来是“秋”，秋天起凉风。' },
    { q: '有心走不快，见水装不完，长草难收拾，遇食就可餐', opts: ['曼', '慢', '漫', '馒'], why: '这个字加“忄”是“慢”，加“氵”是“漫”，加“艹”是“蔓”，加“饣”是“馒”，它们都有同一个部件“曼”。' },
    { q: '人在草木中', opts: ['茶', '荣', '苗', '菜'], why: '上面是草字头“艹”，下面是“木”，中间夹着一个“人”，合起来就是“茶”。' },
    { q: '牛过独木桥', opts: ['生', '牢', '午', '告'], why: '“牛”走在一横（独木桥）上，“牛”加一横就是“生”。' },
    { q: '三人同日去观花', opts: ['春', '晴', '秦', '奏'], why: '“三”“人”合在一起是“春”字头，下面加个“日”就是“春”，春天正是看花的时候。' },
    // 扩充题：出题和核对由两组人分开做，逐题核对过
    { q: '大口吞小口', opts: ['回', '吕', '品', '困'], why: '一个大“口”里面包着一个小“口”，就是“回”。' },
    { q: '口中有玉', opts: ['国', '园', '困', '因'], why: '大方框“囗”里面装着一个“玉”，就是“国”。' },
    { q: '十个哥哥', opts: ['克', '兄', '古', '竞'], why: '“十”在上面，“哥哥”就是“兄”，放在下面，合起来是“克”。' },
    { q: '人在云上走', opts: ['会', '云', '坛', '合'], why: '一个“人”站在“云”的上面，就是“会”。' },
    { q: '一人一张口，口下长只手', opts: ['拿', '合', '拳', '舍'], why: '“人”“一”“口”合成“合”，“口”下面再长出一只“手”，就是“拿”。' },
    { q: '一棵树，四面墙，围在当中出不去', opts: ['困', '杏', '呆', '因'], why: '一棵“木”被大方框“囗”四面围住，出不去，就是“困”。' },
    { q: '有水可养鱼，有土可种麦，有人不是你，有马跑千里', opts: ['也', '他', '池', '地'], why: '这个字加“氵”是池塘的“池”，加“土”是土地的“地”，加“亻”是“他”，加“马”是奔驰的“驰”，它们都有同一个部件“也”。' },
    { q: '一斗米', opts: ['料', '科', '斜', '粉'], why: '“米”和“斗”左右并排，就是“料”。' },
    { q: '王先生白小姐坐在石头上', opts: ['碧', '珀', '皇', '砖'], why: '“王”和“白”并排坐在上面，下面是“石”，合起来是“碧”。' },
    { q: '十日十月', opts: ['朝', '早', '胡', '期'], why: '左边从上到下是“十”“日”“十”，右边是“月”，合起来是“朝”。' },
    { q: '九十九', opts: ['白', '百', '旧', '自'], why: '一百少一是九十九，“百”字去掉上面的“一”，就是“白”。' },
    { q: '一点一横长，口字在中央，大口张着嘴，小口里面藏', opts: ['高', '亭', '京', '享'], why: '最上面一点一横，下面一个“口”，再往下是张着嘴的“冂”，里面藏着一个小“口”，就是“高”。' },
    { q: '一只狗，四张口', opts: ['器', '哭', '品', '突'], why: '上面两个“口”，下面两个“口”，中间趴着一只“犬”（狗），就是“器”。' },
    { q: '草长在田上', opts: ['苗', '留', '番', '茁'], why: '草字头“艹”在上面，“田”在下面，就是禾苗的“苗”。' },
    { q: '门里有个人', opts: ['闪', '问', '闯', '们'], why: '“门”里面站着一个“人”，就是“闪”。' },
    { q: '一个人，他姓王，口袋装着两块糖', opts: ['金', '全', '玉', '余'], why: '上面是“人”，下面是“王”，“王”的肚子里装着两点（两块糖），就是“金”。' },
    { q: '一点一横长，一撇到南洋，南洋有个人，只有一寸长', opts: ['府', '付', '床', '座'], why: '一点、一横、一长撇是“广”，里面有个“人”（亻）和一个“寸”，合起来是“府”。' },
    { q: '少女', opts: ['妙', '秒', '抄', '沙'], why: '左边是“女”，右边是“少”，就是“妙”。' },
    { q: '鱼羊相聚', opts: ['鲜', '鲤', '详', '鲸'], why: '左边是“鱼”，右边是“羊”，就是新鲜的“鲜”。' },
    { q: '雨落在田上', opts: ['雷', '雪', '雹', '留'], why: '上面是“雨”，下面是“田”，就是打雷的“雷”。' }
  ];

  // 第二关：形近字。s 里用“＿”表示空；opts 第一个为正确答案
  var XINGJIN = [
    { s: '班会上，大家围绕“该不该带手机”展开了一场＿论。', opts: ['辩', '辨', '辫'], why: '辩论是用嘴说道理，所以“辩”中间是“讠”（言字旁）。' },
    { s: '妹妹梳着两条长长的小＿子。', opts: ['辫', '辩', '辨'], why: '辫子是把头发一股一股编起来的，和丝线有关，所以“辫”中间是“纟”（绞丝旁）。' },
    { s: '雾太大了，我们很难分＿方向。', opts: ['辨', '辩', '瓣'], why: '“辨”中间是一点一撇，意思是分清楚、认出来，如“分辨”“辨认”。“分辩”是为自己说理，不能用在这里。记一记：争论用“辩”，编头发用“辫”，分清楚用“辨”。' },
    { s: '风一吹，桃花的花＿落了一地。', opts: ['瓣', '辨', '辫'], why: '花瓣、瓜瓣是植物的一片一片，所以“瓣”中间是“瓜”。' },
    { s: '冬天空气很干＿，要多喝水。', opts: ['燥', '躁'], why: '火一烤就干，所以“干燥”的“燥”是火字旁。' },
    { s: '他一着急就很烦＿，在屋里走来走去。', opts: ['躁', '燥'], why: '人着急时手脚坐不住、跺脚乱走，所以“烦躁”的“躁”是足字旁。' },
    { s: '老爷爷用力把萝卜＿了出来。', opts: ['拔', '拨'], why: '两个字都是提手旁。“拔”右边像“友”多一点，意思是往外拽；“拨”右边是“发”，意思是用手指推动。这里是往外拽，用“拔”。' },
    { s: '我拿起电话，＿通了外婆家的号码。', opts: ['拨', '拔'], why: '用手指一下一下推动、按动，用“拨”，右边是“发”。' },
    { s: '运动会上，同学们参加了激烈的＿赛。', opts: ['竞', '竟'], why: '“竞”表示比赛、争先，如“竞赛”“竞争”。比一比字形：“竞”是“立”下面一个“兄”，中间是“口”；“竟”是“音”下面一个“儿”，中间是“日”。可以这样记：兄弟俩来竞赛。' },
    { s: '真没想到，小猫＿然自己打开了门。', opts: ['竟', '竞'], why: '“竟”是“音”下面加“儿”，常表示“没想到、居然”，如“竟然”。别和比赛的“竞”弄混：“竞”中间是“口”，“竟”中间是“日”。' },
    { s: '听到铃声，同学们立＿回到教室。', opts: ['即', '既'], why: '“即”读 jí，表示马上、就，如“立即”“即将”。它和“既”左边一样，右边不同：“即”右边是“卩”，“既”右边是“旡”。' },
    { s: '＿然下雨了，我们就在家里看书吧。', opts: ['既', '即'], why: '“既”读 jì，表示已经，常用在“既然”“既……又……”里。比一比：“即”读 jí，表示马上，如“立即”。' },
    { s: '放学后，妈妈在校门口等＿我。', opts: ['候', '侯'], why: '看字形：“候”比“侯”中间多一小竖。“候”表示等候、时候，如“等候”“时候”；“侯”多用于姓氏和古代爵位，如“王侯”。' },
    { s: '蜜蜂在花丛中忙着采花酿＿。', opts: ['蜜', '密'], why: '蜂蜜是虫子酿的，所以“蜜”下面是“虫”。' },
    { s: '山上的树林长得十分茂＿。', opts: ['密', '蜜'], why: '山林长得又多又挤，所以“茂密”的“密”下面是“山”。' },
    { s: '雨停了，天＿了，太阳露出了笑脸。', opts: ['晴', '睛', '清'], why: '天晴和太阳有关，所以“晴”是日字旁。' },
    { s: '她有一双又黑又亮的大眼＿。', opts: ['睛', '晴', '请'], why: '眼睛长在脸上看东西，所以“睛”是目字旁。' },
    { s: '小河里的水真＿，能看见小鱼游来游去。', opts: ['清', '晴', '请'], why: '水干净透亮，所以“清”是三点水。' },
    { s: '＿你帮我把这本书递过来。', opts: ['请', '清', '睛'], why: '“请”是开口说出来的客气话，所以是言字旁。' },
    { s: '跑完八百米，我口＿极了。', opts: ['渴', '喝'], why: '口渴是想喝水，所以“渴”是三点水。' },
    { s: '妈妈提醒我每天要多＿水。', opts: ['喝', '渴'], why: '喝水要用嘴，所以“喝”是口字旁。' },
    { s: '演出结束，舞台上的＿布缓缓落下。', opts: ['幕', '暮', '墓'], why: '幕布是用布做的，所以“幕”下面是“巾”。' },
    { s: '＿色降临，鸟儿纷纷飞回树林。', opts: ['暮', '幕', '慕'], why: '“暮”下面是“日”，表示太阳落山、天快黑了。' },
    { s: '他画画得这么好，大家都很羡＿他。', opts: ['慕', '暮', '墓'], why: '羡慕是心里的感觉，所以“慕”下面是“心”的变形。' },
    { s: '植树节，我们在山坡上＿下了一排小树苗。', opts: ['栽', '载', '裁'], why: '种树和树木有关，所以“栽”里面是“木”。' },
    { s: '这辆大卡车满＿着蔬菜开进了城。', opts: ['载', '栽', '裁'], why: '用车装东西，所以“载”里面是“车”。' },
    { s: '足球比赛开始了，＿判吹响了哨子。', opts: ['裁', '栽', '载'], why: '“裁”里面是“衣”，本义是剪布做衣服，引申为判断、决定，所以“裁判”用它。' },
    { s: '夏夜，我们躺在草地上＿望星空。', opts: ['仰', '抑'], why: '人抬起头往上看，所以“仰”是单人旁。' },
    { s: '听到好消息，她＿制不住心里的激动。', opts: ['抑', '仰'], why: '“抑制”是用力压住，和手往下按有关，所以“抑”是提手旁。' },
    // 扩充题：出题和核对由两组人分开做，逐题核对过
    { s: '我们终于爬上了山＿，看到了美丽的日出。', opts: ['峰', '锋', '蜂'], why: '山峰是山最高的尖顶，和山有关，所以“峰”是山字旁。记一记：山尖用“峰”，刀尖用“锋”，会采蜜的虫子用“蜂”。' },
    { s: '花丛中，小蜜＿嗡嗡地飞来飞去。', opts: ['蜂', '峰', '锋'], why: '蜜蜂是一种小虫子，所以“蜂”是虫字旁。' },
    { s: '骏马在辽阔的草原上奔＿。', opts: ['驰', '池', '弛'], why: '奔驰是马跑得飞快，所以“驰”是马字旁。“池”是三点水，指水塘；“弛”是弓字旁，指放松。' },
    { s: '＿塘里的荷花开了，粉红粉红的。', opts: ['池', '驰', '弛'], why: '池塘里装着水，所以“池”是三点水。' },
    { s: '早餐我吃了一个热乎乎的＿头。', opts: ['馒', '慢', '漫'], why: '馒头是吃的东西，所以“馒”是食字旁“饣”。' },
    { s: '雪花＿天飞舞，大地一片洁白。', opts: ['漫', '慢', '馒'], why: '“漫”是三点水，有“水满得往外流”的意思，也表示到处都是，如“漫天”“弥漫”。“慢”是竖心旁，表示速度不快；“馒”是食字旁，是吃的馒头。' },
    { s: '他伸出手，轻轻＿了一下小猫的头。', opts: ['摸', '模', '膜'], why: '用手去碰一碰，所以“摸”是提手旁。' },
    { s: '哥哥送给我一架飞机＿型。', opts: ['模', '摸', '膜'], why: '“模”是木字旁，“模子”是照着它做东西的样子，所以照着实物样子做出来的东西叫“模型”。“摸”是提手旁，表示用手碰；“膜”是月字旁，指身体里或物体表面的薄皮。' },
    { s: '太阳的光＿洒满了大地。', opts: ['辉', '挥'], why: '光辉是光彩，和光有关，所以“辉”左边是“光”。' },
    { s: '汽车开动了，我向奶奶＿手告别。', opts: ['挥', '辉'], why: '挥手要动手，所以“挥”是提手旁。' },
    { s: '这个周＿，爸爸带我去动物园。', opts: ['末', '未'], why: '“末”上面一横长、下面一横短，表示树梢、最后，如“周末”“末尾”。' },
    { s: '＿来的城市会是什么样子呢？', opts: ['未', '末'], why: '“未”上面一横短、下面一横长，表示还没有，如“未来”“未完成”。和“末”正好相反：“末”上长下短。' }
  ];

  // 第三关：部件组字。parts 按书写顺序（先左后右 / 先上后下）；no 是不拿来当多余部件的字（它和正确部件能拼成另一个也合提示的字）
  var PINZI = [
    { c: '明', parts: ['日', '月'], hint: '太阳和月亮一起照，真亮', why: '日月一起照，所以“明”就是亮。' },
    { c: '林', parts: ['木', '木'], hint: '两棵树站在一起', why: '两棵树并排，就成了一片树林。' },
    { c: '休', parts: ['亻', '木'], hint: '一个人靠在树旁歇一歇', why: '“休”就是一个人靠在树旁歇一歇。' },
    { c: '尖', parts: ['小', '大'], hint: '上面小，下面大，像笔尖、塔尖', why: '上小下大，顶上那一点就是“尖”。' },
    { c: '尘', parts: ['小', '土'], hint: '很小很小的土', why: '细小的土飞起来，就是灰尘。' },
    { c: '男', parts: ['田', '力'], no: ['土'], hint: '在田里出力气干活', why: '一般认为，“男”表示在田里出力气耕作的人。' },
    { c: '好', parts: ['女', '子'], hint: '妈妈抱着孩子', why: '一般认为，“好”像妈妈抱着孩子，表示美好。' },
    { c: '看', parts: ['手', '目'], no: ['木'], hint: '把手搭在眼睛上往远处望', why: '“看”上面是“手”的变形，下面是“目”，手搭凉棚往远处望。' },
    { c: '清', parts: ['氵', '青'], hint: '水干干净净的', why: '“氵”表示和水有关，“青”表示读音，水干净就是“清”。' },
    { c: '晴', parts: ['日', '青'], no: ['十'], hint: '太阳出来，天空晴朗', why: '有太阳的好天气，所以“晴”是日字旁。' },
    { c: '睛', parts: ['目', '青'], hint: '眼珠子', why: '眼睛和“目”有关，所以“睛”是目字旁。' },
    { c: '秋', parts: ['禾', '火'], hint: '庄稼成熟的季节', why: '一般认为，“秋”表示禾谷成熟的季节。' },
    { c: '歪', parts: ['不', '正'], no: ['口'], hint: '不正', why: '“不”加“正”，不正就是“歪”，一看就懂。' },
    // 扩充题：出题和核对由两组人分开做，逐题核对过
    { c: '从', parts: ['人', '人'], hint: '前面一个走，后面一个紧紧跟着', why: '两个“人”一前一后，后面的跟着前面的，本义就是跟随。' },
    { c: '灭', parts: ['一', '火'], hint: '盖上盖子，火苗就熄了', why: '简化字“灭”上面一横像盖子，压在“火”上，火透不过气就熄灭了。' },
    { c: '岩', parts: ['山', '石'], hint: '悬崖峭壁上又大又硬的大块头', why: '上面是“山”，下面是“石”，山上的大石头就是岩石。' },
    { c: '泪', parts: ['氵', '目'], hint: '伤心或感动的时候，从眼睛里流出来', why: '简化字“泪”左边“氵”表示水，右边“目”是眼睛，从眼睛里流出的水就是眼泪。' },
    { c: '信', parts: ['亻', '言'], hint: '说话算数、不骗人；邮递员送来的也是它', why: '《说文解字》说“信”是“从人从言”：人说的话要真实可靠，所以表示诚实、守信用。' },
    { c: '香', parts: ['禾', '日'], hint: '饭菜和花儿闻起来的那种好闻的气味', why: '《说文解字》说“香，芳也”：古字上面是“黍”（一种谷子），下面是“甘”（甜美）。后来上面写成了“禾”，下面写成了“日”——所以这里的“日”不是太阳。谷物散发的甜美气味，就是“香”。' },
    { c: '初', parts: ['衤', '刀'], hint: '做衣服的第一步是拿剪子裁布——事情刚开始的时候', why: '左边“衤”表示衣服，右边是“刀”。古人做衣服先用刀裁布，这是开头的一步，所以“初”是开始的意思。' },
    { c: '姓', parts: ['女', '生'], hint: '名字里排在最前面、告诉别人你是哪一家的，比如王、李、张、欧阳', why: '《说文解字》说“姓”是“人所生也，从女从生”：表示人从哪个家族生出来，“生”也兼表读音。' },
    { c: '安', parts: ['宀', '女'], hint: '待在家里，平平稳稳，不用担心危险', why: '上面“宀”像房子，下面是“女”，《说文解字》说“从女在宀下”：女子在屋里，平安稳当。' },
    { c: '宝', parts: ['宀', '玉'], hint: '家里收藏的最值钱、最珍贵的东西', why: '上面“宀”是房子，下面是“玉”。屋里藏着美玉，就是宝贝。繁体“寶”里还有“贝”等部件，简化后只留下屋和玉。' },
    { c: '闯', parts: ['门', '马'], hint: '勇敢地猛冲过去，一关又一关', why: '《说文解字》说“闯”是“马出门貌”：一匹马从门里猛冲出来，所以是猛冲、闯过去的意思。' },
    { c: '鸣', parts: ['口', '鸟'], hint: '小鸟张开嘴，叽叽喳喳地叫', why: '左边“口”是嘴，右边是“鸟”。《说文解字》说“鸣”是“鸟声也”，鸟张嘴叫就是鸣。' },
    { c: '吹', parts: ['口', '欠'], no: ['土'], hint: '过生日许完愿，鼓起腮帮子“呼”地一下，让蜡烛熄掉', why: '左边“口”是嘴，右边“欠”古时像人张大嘴出气的样子。张嘴往外送气就是吹。' },
    { c: '苗', parts: ['艹', '田'], no: ['土'], hint: '春天地里刚冒出来、嫩绿嫩绿的小庄稼', why: '上面“艹”表示草木，下面是“田”。《说文解字》说“苗”是“草生于田者”：田里长出的嫩庄稼就是苗。' },
    { c: '沙', parts: ['氵', '少'], hint: '海滩上一粒粒、细细的，可以用来堆城堡', why: '左边“氵”是水，右边是“少”。《说文解字》说“水少沙见”：水少了，水底的细沙就露出来了。' },
    { c: '息', parts: ['自', '心'], hint: '用鼻子一呼一吸，进进出出的那口气', why: '上面的“自”本来画的就是鼻子，下面是“心”。《说文解字》说“息，喘也”，就是从鼻子进出的那口气。一般认为，古人觉得气从心里发出、再从鼻子呼出，所以用“自”和“心”合成“息”。后来又有了“停下来歇一歇”的意思，比如“休息”。' },
    { c: '甜', parts: ['舌', '甘'], hint: '糖和蜂蜜尝起来的味道', why: '左边“舌”是舌头，右边“甘”是美味。《说文解字》说“舌，知甘者”，用舌头尝到美味，就是甜。' },
    { c: '睡', parts: ['目', '垂'], hint: '眼皮慢慢耷拉下来，进入梦乡', why: '左边“目”是眼睛，右边“垂”是往下耷拉。《说文解字》说“睡”是“坐寐也，从目垂”：眼皮垂下来，就睡着了。' },
    { c: '孙', parts: ['子', '小'], hint: '我是爷爷奶奶的什么人？', why: '简化字“孙”左边是“子”，右边是“小”（繁体写作“孫”）。可以这样记：比儿子还小一辈的孩子，就是孙子。' },
    { c: '阳', parts: ['阝', '日'], no: ['十'], hint: '和“阴”相反，山坡上能晒到日光、暖洋洋的那一面', why: '左边“阝”（左耳旁）古时表示山坡，右边是“日”。简化字“阳”就是山坡上照得到太阳的那一面。' },
    { c: '星', parts: ['日', '生'], hint: '夜空里一闪一闪的小亮点', why: '形声字：上面的“日”在这里不是太阳——古时这里写成三个“日”形，画的是一颗颗星星，表示意思；下面的“生”表示读音。《说文解字》说它“从晶，生声”，后来简省成一个“日”。' },
    { c: '饭', parts: ['饣', '反'], hint: '肚子饿了就要吃，一日三餐都离不开', why: '形声字：左边“饣”表示和吃东西有关，右边“反”表示读音。' }
  ];
  var PINZI_EXTRA = ['口', '目', '日', '人', '土', '木', '十', '心', '山', '水'];

  // 第四关：谐音歇后语。a 为正确后半句；no 是按字面也说得通、所以不拿来当这道题错误选项的后半句
  var XHY = [
    { q: '外甥打灯笼', a: '照旧', why: '外甥打着灯笼，照的是舅舅——“照舅”。“舅”和“旧”同音，意思是跟原来一样。' },
    { q: '小葱拌豆腐', a: '一清二白', no: ['真好'], why: '小葱是青的，豆腐是白的——“一青二白”。“青”谐音“清”，比喻清清楚楚、清清白白。' },
    { q: '孔夫子搬家', a: '净是输', no: ['名声在外'], why: '孔夫子家里全是书，搬家搬的“净是书”。“书”谐音“输”，意思是总是输。' },
    { q: '老虎拉车', a: '谁敢', why: '老虎拉的车，谁去赶它呢——“谁赶”。“赶”谐音“敢”，意思是谁也不敢。' },
    { q: '梁山泊的军师', a: '无用', no: ['高水平'], why: '《水浒传》里梁山泊的军师叫“吴用”。“吴”谐音“无”，意思是没有用处。' },
    { q: '隔着门缝吹喇叭', a: '名声在外', why: '在门里吹喇叭，“鸣声”传到了门外。“鸣”谐音“名”，意思是名气已经传出去了。' },
    { q: '咸菜烧豆腐', a: '有言在先', no: ['真好', '一清二白'], why: '咸菜里本来就有盐，“有盐在先”。“盐”谐音“言”，意思是事先已经说好了。' },
    { q: '上鞋不用锥子', a: '真好', no: ['高水平', '无用'], why: '缝鞋不用锥子先扎眼，说明“针好”。“针”谐音“真”，意思是真好。' },
    { q: '和尚打伞', a: '无法无天', no: ['无用'], why: '和尚没有头发，打着伞又看不见天，“无发无天”。“发”谐音“法”，形容不守规矩、胡作非为。' },
    { q: '飞机上挂暖壶', a: '高水平', why: '暖壶就是暖水瓶，挂在高高的飞机上，“高水瓶”。“瓶”谐音“平”，意思是水平很高。' },
    // 扩充题：出题和核对由两组人分开做，逐题核对过
    { q: '腊月里的萝卜', a: '动了心', why: '腊月里天寒地冻，萝卜从外到里都冻透了，“冻了心”。“冻”谐音“动”，意思是心被打动了、有了想法。' },
    { q: '火烧旗杆', a: '长叹', no: ['无用'], why: '长长的旗杆被火烧了，烧成一根“长炭”。“炭”谐音“叹”，意思是长长地叹一口气。' },
    { q: '老九的弟弟', a: '老实', why: '排行老九的人，他的弟弟就是“老十”。“十”谐音“实”，意思是为人老实、本分。' }
  ];

  // 第五关：多音字。w 词语，i 加点字下标，opts 第一个为正确读音
  var DUOYIN = [
    { w: '音乐', i: 1, opts: ['yuè', 'lè'], why: '和声音、乐器有关读 yuè，如“音乐”“乐器”。' },
    { w: '快乐', i: 1, opts: ['lè', 'yuè'], why: '表示高兴读 lè，如“快乐”“乐趣”。' },
    { w: '银行', i: 1, opts: ['háng', 'xíng'], why: '表示行业、店铺、行列读 háng，如“银行”“行业”。' },
    { w: '行走', i: 0, opts: ['xíng', 'háng'], why: '表示走路、做事读 xíng，如“行走”“步行”。' },
    { w: '长大', i: 0, opts: ['zhǎng', 'cháng'], why: '表示生长、年纪大读 zhǎng，如“长大”“成长”。' },
    { w: '长短', i: 0, opts: ['cháng', 'zhǎng'], why: '表示长度读 cháng，如“长短”“很长”。' },
    { w: '重要', i: 0, opts: ['zhòng', 'chóng'], why: '表示分量大、要紧读 zhòng，如“重要”“很重”。' },
    { w: '重复', i: 0, opts: ['chóng', 'zhòng'], why: '表示再一次读 chóng，如“重复”“重新”。' },
    { w: '自传', i: 1, opts: ['zhuàn', 'chuán'], why: '表示记录一个人生平经历的作品读 zhuàn，如“自传”“传记”。' },
    { w: '传说', i: 0, opts: ['chuán', 'zhuàn'], why: '表示传递、流传读 chuán，如“传说”“传球”。' },
    { w: '角色', i: 0, opts: ['jué', 'jiǎo'], why: '和演戏、比赛有关读 jué，如“角色”“主角”。' },
    { w: '角落', i: 0, opts: ['jiǎo', 'jué'], why: '表示物体的角、拐角的地方读 jiǎo，如“角落”“墙角”。' },
    { w: '教书', i: 0, opts: ['jiāo', 'jiào'], why: '“教”单独当动词用、表示传授知识本领时读 jiāo，如“教书”“教我唱歌”。' },
    { w: '教室', i: 0, opts: ['jiào', 'jiāo'], why: '在“教室”“教育”“教师”这些词里读 jiào。' },
    { w: '朝霞', i: 0, opts: ['zhāo', 'cháo'], why: '表示早晨读 zhāo，如“朝霞”“朝气蓬勃”。' },
    { w: '朝代', i: 0, opts: ['cháo', 'zhāo'], why: '表示朝廷、朝代或面向读 cháo，如“朝代”“唐朝”。' },
    { w: '因为', i: 1, opts: ['wèi', 'wéi'], why: '表示原因、目的读 wèi，如“因为”“为了”。' },
    { w: '成为', i: 1, opts: ['wéi', 'wèi'], why: '表示做、当、变成读 wéi，如“成为”“作为”。' },
    { w: '好奇', i: 0, opts: ['hào', 'hǎo'], why: '表示喜欢读 hào，如“好奇”“爱好”。' },
    { w: '好人', i: 0, opts: ['hǎo', 'hào'], why: '表示优点多、令人满意读 hǎo，如“好人”“好看”。' },
    { w: '处理', i: 0, opts: ['chǔ', 'chù'], why: '表示办理、相处读 chǔ，如“处理”“相处”。' },
    { w: '到处', i: 1, opts: ['chù', 'chǔ'], why: '表示地方读 chù，如“到处”“处处”。' },
    { w: '几乎', i: 0, opts: ['jī', 'jǐ'], why: '“几乎”表示差不多，读 jīhū。' },
    { w: '几个', i: 0, opts: ['jǐ', 'jī'], why: '问数量或表示不多的数目读 jǐ，如“几个”“几天”。' },
    // 扩充题：出题和核对由两组人分开做，逐题核对过
    { w: '还书', i: 0, opts: ['huán', 'hái'], why: '表示归还、把东西送回去读 huán，如“还书”“归还”。' },
    { w: '还有', i: 0, opts: ['hái', 'huán'], why: '表示仍然、另外再加上读 hái，如“还有”“还是”。' },
    { w: '种类', i: 0, opts: ['zhǒng', 'zhòng'], why: '表示种子、类别读 zhǒng，如“种类”“品种”。' },
    { w: '种树', i: 0, opts: ['zhòng', 'zhǒng'], why: '表示把种子或树苗埋进土里读 zhòng，如“种树”“种花”。' },
    { w: '背包', i: 0, opts: ['bēi', 'bèi'], why: '表示用背驮着读 bēi，如“背包”“背书包”。' },
    { w: '后背', i: 1, opts: ['bèi', 'bēi'], why: '表示身体后面的部分或用心记住读 bèi，如“后背”“背课文”。' },
    { w: '难题', i: 0, opts: ['nán', 'nàn'], why: '表示不容易、费劲读 nán，如“难题”“很难”。' },
    { w: '灾难', i: 1, opts: ['nàn', 'nán'], why: '表示不幸的遭遇、祸事读 nàn，如“灾难”“遇难”。' },
    { w: '天空', i: 1, opts: ['kōng', 'kòng'], why: '表示天空或里面什么也没有读 kōng，如“天空”“空气”。' },
    { w: '空白', i: 0, opts: ['kòng', 'kōng'], why: '表示空出来、没被占用的地方或时间读 kòng，如“空白”“有空”。' },
    { w: '当然', i: 0, opts: ['dāng', 'dàng'], why: '表示应该、正在那时读 dāng，如“当然”“当时”。' },
    { w: '上当', i: 1, opts: ['dàng', 'dāng'], why: '表示圈套、受骗或合适读 dàng，如“上当”“恰当”。' },
    { w: '感觉', i: 1, opts: ['jué', 'jiào'], why: '表示感到、醒悟读 jué，如“感觉”“觉得”。' },
    { w: '睡觉', i: 1, opts: ['jiào', 'jué'], why: '表示睡眠读 jiào，如“睡觉”“午觉”。' },
    { w: '弹琴', i: 0, opts: ['tán', 'dàn'], why: '表示用手指拨动、弹起读 tán，如“弹琴”“弹跳”。' },
    { w: '子弹', i: 1, opts: ['dàn', 'tán'], why: '表示枪炮里打出去的东西或小圆球读 dàn，如“子弹”“弹弓”。' },
    { w: '调皮', i: 0, opts: ['tiáo', 'diào'], why: '表示调和、调整或顽皮读 tiáo，如“调皮”“空调”。' },
    { w: '声调', i: 1, opts: ['diào', 'tiáo'], why: '表示调动或语音的高低、曲调读 diào，如“声调”“调查”。' },
    { w: '相信', i: 0, opts: ['xiāng', 'xiàng'], why: '表示互相，或者一方对另一方怎么样，读 xiāng，如“相同”“相信”。' },
    { w: '照相', i: 1, opts: ['xiàng', 'xiāng'], why: '表示样子、相片读 xiàng，如“照相”“相貌”。' }
  ];

  var LEVELS = [
    { key: 'zimi', name: '猜字谜', how: '读谜面，从四个字里找出谜底。', seal: 'youxi-zimi', sealName: '字谜小状元', count: 10 },
    { key: 'xingjin', name: '火眼金睛', how: '句子里少了一个字，从长得像的字里挑对的。', seal: 'youxi-xingjin', sealName: '火眼金睛', count: 10 },
    { key: 'pinzi', name: '拼字巧匠', how: '看提示，按顺序点部件，拼出一个字。', seal: 'youxi-pinzi', sealName: '拼字巧匠', count: 10 },
    { key: 'xiehouyu', name: '妙语连珠', how: '给歇后语接上后半句，找出谐音字。', seal: 'youxi-xiehouyu', sealName: '妙语连珠', count: 10 },
    { key: 'duoyin', name: '多音字擂台', how: '加点的字在这里读什么？选出正确读音。', seal: 'youxi-duoyin', sealName: '多音字达人', count: 10 }
  ];
  var NUMS = ['第一关', '第二关', '第三关', '第四关', '第五关'];

  // ---------- 存储 ----------
  function getBest() {
    var b = ZY.store.get('youxi.best', {});
    return (b && typeof b === 'object') ? b : {};
  }
  function saveBest(key, right, total) {
    var b = getBest();
    var old = b[key];
    if (!total) return;
    var oldOk = old && typeof old.right === 'number' && old.total > 0;
    if (!oldOk || right / total > old.right / old.total) {
      b[key] = { right: right, total: total };
      ZY.store.set('youxi.best', b);
    }
  }
  function hasSeal(id) {
    var list = [];
    try { list = ZY.seals.list() || []; } catch (e) { list = []; }
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return true;
    return false;
  }

  // ---------- 渲染 ----------
  var root = null;

  function renderMap() {
    clear(root);
    var best = getBest();
    var got = 0;
    var cards = LEVELS.map(function (lv, idx) {
      var b = best[lv.key];
      if (b && !(typeof b.right === 'number' && b.total > 0)) b = null;
      var sealed = hasSeal(lv.seal);
      if (sealed) got++;
      return h('button', {
        class: 'zy-card zy-card--lift m-youxi__lv' + (sealed ? ' is-on' : ''),
        type: 'button',
        onclick: function () { startLevel(idx); }
      },
        h('span', { class: 'zy-eyebrow' }, NUMS[idx]),
        h('span', { class: 'm-youxi__lvname zy-brush' }, lv.name),
        h('span', { class: 'zy-p m-youxi__lvhow' }, lv.how),
        h('span', { class: 'zy-row m-youxi__lvfoot' },
          h('span', { class: 'zy-muted' }, b ? ('最好成绩：' + b.right + ' / ' + b.total) : '还没挑战过，点这张卡开始 →'),
          sealed ? h('span', { class: 'zy-seal' }, lv.sealName) : h('span', { class: 'zy-tag' }, '印章未得')
        )
      );
    });
    // 补发：五枚都在但总印章缺失时（如旧版本数据）补上
    if (got === LEVELS.length && !hasSeal('youxi-all')) ZY.seals.award('youxi-all', '汉字王国通关');
    root.appendChild(h('div', { class: 'zy-stack zy-stack--lg' },
      h('div', { class: 'zy-stack' },
        h('h2', { class: 'zy-h2' }, '关卡地图'),
        h('p', { class: 'zy-muted' }, '每关答对八成就能拿到一枚印章。五枚印章集齐，就能“汉字王国通关”。已得印章：' + got + ' / 5'),
        h('div', { class: 'zy-progress', 'aria-hidden': 'true' }, h('i', { style: 'width:' + (got * 20) + '%' })),
        hasSeal('youxi-all') ? h('p', { class: 'zy-row' }, h('span', { class: 'zy-seal' }, '汉字王国通关'), h('span', { class: 'zy-muted' }, '你已经通关了，还可以继续刷新纪录。')) : null
      ),
      h('div', { class: 'zy-grid' }, cards)
    ));
  }

  // 生成一关的题目
  function makeQuestions(key, n) {
    var pool;
    if (key === 'zimi') pool = ZIMI;
    else if (key === 'xingjin') pool = XINGJIN;
    else if (key === 'pinzi') pool = PINZI;
    else if (key === 'xiehouyu') pool = XHY;
    else pool = DUOYIN;
    return shuffle(pool).slice(0, Math.min(n, pool.length));
  }

  var state = null;

  function startLevel(idx) {
    var lv = LEVELS[idx];
    state = { idx: idx, lv: lv, qs: makeQuestions(lv.key, lv.count), cur: 0, right: 0 };
    ZY.sfx('page');
    renderQuestion();
  }

  function shell(bodyNodes) {
    clear(root);
    var lv = state.lv, total = state.qs.length;
    var pct = Math.round(state.cur / total * 100);
    var wrap = h('div', { class: 'm-youxi__play zy-stack' },
      h('div', { class: 'zy-row m-youxi__bar' },
        h('button', { class: 'zy-btn zy-btn--ghost zy-btn--sm', type: 'button', onclick: renderMap }, '← 回到关卡地图'),
        h('span', { class: 'zy-eyebrow' }, NUMS[state.idx] + ' · ' + lv.name),
        h('span', { class: 'zy-muted m-youxi__count' }, '第 ' + Math.min(state.cur + 1, total) + ' / ' + total + ' 题 · 答对 ' + state.right)
      ),
      h('div', { class: 'zy-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(state.cur) },
        h('i', { style: 'width:' + pct + '%' })),
      bodyNodes
    );
    root.appendChild(wrap);
    // 换题后如果题目顶部已滚出屏幕（手机上常见），滚回来；52px 是顶栏高度
    try {
      var top = root.getBoundingClientRect().top;
      if (top < 0) window.scrollTo({ top: window.pageYOffset + top - 64, behavior: ZY.reduced ? 'auto' : 'smooth' });
    } catch (e) { /* 忽略 */ }
    return wrap;
  }
  // 刚换题的一小段时间内不接受点击：防止双击“下一题”时第二下落到新题的选项上
  function tooSoon() { return !!(state && state.readyAt && Date.now() < state.readyAt); }

  function noteFor(q) {
    var lv = state.lv;
    return function () {
      var title = '', body = q.why, ch = '';
      if (lv.key === 'zimi') { title = '字谜：' + q.q + '（打一字）'; ch = q.opts[0]; body = '谜底：' + q.opts[0] + '。' + q.why; }
      else if (lv.key === 'xingjin') { title = '形近字：' + q.opts.join(' / '); ch = q.opts[0]; body = q.s.replace('＿', q.opts[0]) + ' ' + q.why; }
      else if (lv.key === 'pinzi') { title = '拼字：' + q.parts.join(' + ') + ' = ' + q.c; ch = q.c; }
      else if (lv.key === 'xiehouyu') { title = '歇后语：' + q.q + '——' + q.a; }
      else { title = '多音字：' + q.w + '（' + q.w.charAt(q.i) + ' ' + q.opts[0] + '）'; ch = q.w.charAt(q.i); }
      return { kind: '发现', title: title, body: body, char: ch, from: 'youxi' };
    };
  }

  // 答题后的反馈区
  function feedback(card, q, ok, extraNode) {
    if (ok) { state.right++; ZY.sfx('ok'); } else { ZY.sfx('bad'); }
    var last = state.cur + 1 >= state.qs.length;
    var went = false; // 防连点：同一题的“下一题”只生效一次
    var next = h('button', {
      class: 'zy-btn zy-btn--primary', type: 'button',
      onclick: function () { if (went) return; went = true; state.cur++; if (state.cur >= state.qs.length) renderEnd(); else renderQuestion(); }
    }, last ? '看看成绩' : '下一题');
    var fb = h('div', { class: 'm-youxi__fb ' + (ok ? 'is-ok' : 'is-bad'), role: 'status' },
      h('p', { class: 'm-youxi__verdict' }, ok ? '答对了' : '没关系，正确答案在这里'),
      extraNode || null,
      h('p', { class: 'zy-p' }, q.why),
      h('div', { class: 'zy-row m-youxi__fbbtns' }, next, ZY.ui.noteBtn(noteFor(q), '收进笔记本'))
    );
    card.appendChild(fb);
    try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); }
    try { fb.scrollIntoView({ block: 'nearest', behavior: ZY.reduced ? 'auto' : 'smooth' }); } catch (e) { /* 忽略 */ }
    // 更新顶部计数
    var cnt = root.querySelector('.m-youxi__count');
    if (cnt) cnt.textContent = '第 ' + (state.cur + 1) + ' / ' + state.qs.length + ' 题 · 答对 ' + state.right;
  }

  // 通用选择题
  function choiceQuestion(promptNodes, opts, correct, q, optClass, onDone) {
    var card = h('div', { class: 'zy-card m-youxi__q' });
    promptNodes.forEach(function (n) { if (n) card.appendChild(n); });
    var btns = [];
    var grid = h('div', { class: 'm-youxi__opts ' + (optClass || '') });
    shuffle(opts).forEach(function (o) {
      var b = h('button', {
        class: 'zy-btn m-youxi__opt', type: 'button',
        onclick: function () {
          if (b.disabled || tooSoon()) return;
          btns.forEach(function (x) {
            x.disabled = true;
            if (x._val === correct) x.classList.add('is-ok');
          });
          var ok = o === correct;
          if (!ok) b.classList.add('is-bad');
          var extra = onDone ? onDone(ok) : null;
          feedback(card, q, ok, extra);
        }
      }, o);
      b._val = o;
      btns.push(b);
      grid.appendChild(b);
    });
    card.appendChild(grid);
    return card;
  }

  function renderQuestion() {
    var q = state.qs[state.cur], key = state.lv.key, card;
    if (key === 'zimi') {
      card = choiceQuestion([
        h('p', { class: 'zy-muted' }, '猜一个字'),
        h('p', { class: 'm-youxi__riddle zy-kai' }, q.q)
      ], q.opts, q.opts[0], q, 'm-youxi__opts--char');
    } else if (key === 'xingjin') {
      var blank = h('span', { class: 'm-youxi__blank' }, '　');
      var parts = q.s.split('＿');
      card = choiceQuestion([
        h('p', { class: 'zy-muted' }, '选一个字填进空里'),
        h('p', { class: 'm-youxi__sent zy-kai' }, parts[0], blank, parts[1] || '')
      ], q.opts, q.opts[0], q, 'm-youxi__opts--char', function () {
        blank.textContent = q.opts[0];
        blank.classList.add('is-filled');
        return null;
      });
    } else if (key === 'xiehouyu') {
      var others = shuffle(XHY.filter(function (x) { return x !== q && !(q.no && q.no.indexOf(x.a) >= 0); })).slice(0, 3).map(function (x) { return x.a; });
      var tail = h('span', { class: 'm-youxi__blank m-youxi__blank--wide' }, '？');
      card = choiceQuestion([
        h('p', { class: 'zy-muted' }, '接上后半句'),
        h('p', { class: 'm-youxi__riddle zy-kai' }, q.q + '——', tail)
      ], [q.a].concat(others), q.a, q, 'm-youxi__opts--text', function () {
        tail.textContent = q.a;
        tail.classList.add('is-filled');
        return null;
      });
    } else if (key === 'duoyin') {
      var word = h('p', { class: 'm-youxi__word zy-kai' });
      for (var i = 0; i < q.w.length; i++) {
        word.appendChild(i === q.i ? h('span', { class: 'm-youxi__dot' }, q.w.charAt(i)) : document.createTextNode(q.w.charAt(i)));
      }
      card = choiceQuestion([
        h('p', { class: 'zy-muted' }, '加点的字读什么？'),
        word
      ], q.opts, q.opts[0], q, 'm-youxi__opts--py');
    } else {
      card = pinziQuestion(q);
    }
    state.readyAt = Date.now() + 300;
    shell(card);
    // 键盘用户：新题出现后，焦点放到第一个选项上（上一题的按钮已被移除）
    var first = card.querySelector('.m-youxi__opt');
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }

  // 第三关：点部件拼字
  function pinziQuestion(q) {
    var card = h('div', { class: 'zy-card m-youxi__q' });
    var picked = [];
    var pool = q.parts.slice();
    // 多余部件不能和正确部件“同源”（如 亻/人、氵/水），否则孩子会觉得选哪个都对
    var SAME = { '亻': '人', '氵': '水', '忄': '心', '扌': '手' };
    var avoid = q.parts.concat(q.parts.map(function (p) { return SAME[p]; })).concat(q.no || []);
    var extras = shuffle(PINZI_EXTRA.filter(function (p) { return avoid.indexOf(p) < 0; }));
    pool.push(extras[0]);
    var slots = q.parts.map(function () { return h('span', { class: 'm-youxi__slot zy-kai' }, ''); });
    var resultBox = h('div', { class: 'm-youxi__made zy-kai', 'aria-live': 'polite' }, '？');
    var btns = [];
    var resetBtn = h('button', { class: 'zy-btn zy-btn--ghost zy-btn--sm', type: 'button', onclick: reset }, '清空重拼');

    function reset() {
      picked = [];
      slots.forEach(function (s) { s.textContent = ''; s.classList.remove('is-on'); });
      btns.forEach(function (b) { b.disabled = false; b._pos = -1; });
    }
    function check() {
      var ok = true;
      for (var i = 0; i < q.parts.length; i++) if (picked[i] !== q.parts[i]) ok = false;
      btns.forEach(function (b) {
        b.disabled = true;
        // 拼错时，把放错位置的部件标红（和选择题一样：错的红、对的绿）
        if (!ok && b._pos >= 0 && q.parts[b._pos] !== b._val) b.classList.add('is-bad');
      });
      resetBtn.disabled = true;
      // 格子里换成正确部件，所以一律用“正确”的绿色，免得红色让孩子以为正确答案是错的
      slots.forEach(function (s, i) {
        s.textContent = q.parts[i];
        s.classList.add('is-ok');
      });
      clear(resultBox);
      resultBox.classList.add('is-done');
      var tianEl = ZY.ui.tian(q.c, { size: 120, animate: true });
      feedback(card, q, ok, h('div', { class: 'zy-row m-youxi__tianrow' },
        tianEl,
        h('p', { class: 'zy-p' }, q.parts.join(' + ') + ' = ' + q.c + (ok ? '' : '（你拼的是：' + picked.join(' + ') + '）'))
      ));
      resultBox.textContent = q.c;
    }

    var partRow = h('div', { class: 'm-youxi__opts m-youxi__opts--char m-youxi__opts--parts' });
    shuffle(pool).forEach(function (p) {
      var b = h('button', {
        class: 'zy-btn m-youxi__opt m-youxi__part', type: 'button', 'aria-label': '部件 ' + p,
        onclick: function () {
          if (b.disabled || tooSoon() || picked.length >= q.parts.length) return;
          picked.push(p);
          b._pos = picked.length - 1;
          b.disabled = true;
          var s = slots[picked.length - 1];
          s.textContent = p; s.classList.add('is-on');
          ZY.sfx('pluck');
          if (picked.length === q.parts.length) check();
        }
      }, p);
      b._val = p; b._pos = -1;
      btns.push(b);
      partRow.appendChild(b);
    });

    var eq = [];
    slots.forEach(function (s, i) { if (i) eq.push(h('span', { class: 'm-youxi__plus' }, '+')); eq.push(s); });
    eq.push(h('span', { class: 'm-youxi__plus' }, '='));
    eq.push(resultBox);

    card.appendChild(h('p', { class: 'zy-muted' }, '提示'));
    card.appendChild(h('p', { class: 'm-youxi__riddle zy-kai' }, q.hint));
    card.appendChild(h('div', { class: 'm-youxi__eq' }, eq));
    card.appendChild(h('p', { class: 'zy-fine' }, '按书写顺序点部件：先左后右，先上后下。有一个部件是多余的。'));
    card.appendChild(partRow);
    card.appendChild(h('div', { class: 'zy-row m-youxi__center' }, resetBtn));
    return card;
  }

  function renderEnd() {
    var lv = state.lv, total = state.qs.length, right = state.right;
    saveBest(lv.key, right, total);
    var pass = right / total >= 0.8;
    var newSeal = false;
    if (pass) {
      newSeal = ZY.seals.award(lv.seal, lv.sealName);
      if (!newSeal) ZY.sfx('stamp'); // 新印章时 award() 已经响过一次
      var all = LEVELS.every(function (l) { return hasSeal(l.seal); });
      if (all) ZY.seals.award('youxi-all', '汉字王国通关');
    }
    state.cur = total;
    var again = h('button', { class: 'zy-btn zy-btn--primary', type: 'button', onclick: function () { startLevel(state.idx); } }, '再来一次');
    var msg = pass
      ? (newSeal ? '太棒了，你得到了“' + lv.sealName + '”印章。' : '闯关成功，这枚印章已经在你的笔记本里了。')
      : '答对 ' + Math.ceil(total * 0.8) + ' 题就能拿到印章，再来一次吧。';
    var card = h('div', { class: 'zy-card m-youxi__q m-youxi__end' },
      h('p', { class: 'zy-eyebrow' }, NUMS[state.idx] + ' · ' + lv.name + ' · 闯关结束'),
      h('p', { class: 'm-youxi__score zy-brush' }, right + ' / ' + total),
      h('p', { class: 'zy-p' }, '一共 ' + total + ' 题，你答对了 ' + right + ' 题。'),
      pass ? h('p', {}, h('span', { class: 'zy-seal' }, lv.sealName)) : null,
      h('p', { class: 'zy-muted' }, msg),
      h('div', { class: 'zy-row m-youxi__center' },
        again,
        h('button', { class: 'zy-btn', type: 'button', onclick: renderMap }, '回到关卡地图'),
        h('button', { class: 'zy-btn zy-btn--ghost', type: 'button', onclick: function () { ZY.go('biji'); } }, '去笔记本看看')
      )
    );
    shell(card);
    try { again.focus({ preventScroll: true }); } catch (e) { again.focus(); }
  }

  ZY.register({
    id: 'youxi',
    mount: function (el) {
      root = h('div', { class: 'm-youxi__root' });
      el.appendChild(root);
      renderMap();
    },
    show: function () {
      // 回到本模块时，如果在地图页就刷新印章和成绩
      if (root && (!state || root.querySelector('.m-youxi__lv'))) renderMap();
    },
    hide: function () {}
  });
})();
