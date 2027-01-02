import {beaconRules} from './beacon.js';
// Only view() crosses the network. All choices are validated against the seat's own options.
export function partyGames({random,seq,need,shuffle}){
 const ports=[5,6,7,8].map(size=>beaconRules({random,seq,need,shuffle,size})),beacon=ports[0];
 const sizes={echo:4,ferry:4,beacon:5,spy:4,five:2,reversi:2};
 const labels={beacon:'战国争锋',spy:'谁是卧底',five:'五子棋',reversi:'黑白棋',echo:'剧本杀 · 零点重播',ferry:'剧本杀 · 雾港末班船'};
 const mysteryHelp='4–6 人。私读角色与动机，轮流公开证词、搜证、质询，搜证时可冒险推断，答对或两人亮证可提前解锁物证，答错公开自己的凭证。最后匿名投票。凶手可误导，唯一最高票指中凶手则调查方获胜，平票凶手逃脱。';
 const help={echo:'AI 直播间的死者仍在回应弹幕。'+mysteryHelp,ferry:'暴雨封港，失踪的船长留下两张船票。'+mysteryHelp,beacon:beacon.help,
  spy:'四人各看自己的词，三人同词。轮流写一句话或选一条描述，再匿名投票找出卧底。平票加赛一轮，仍平票则卧底逃脱。平民每人押 1 分。',
  five:'黑先白后，横、竖或斜线连成五子即胜，长连也算。满盘未胜为和局。',
  reversi:'黑先。在空位落子，直线夹住对方的棋子即可翻色。无子可下自动让行，双方都不能下时，子多者获胜。'
 };
 const pairs=[
 ['雨伞','遮阳帽','会撑开|常被遗忘在门口|手上要拿东西|有时两人共用','可以戴着跑|容易被风吹走|有不同尺码|能搭配衣服'],
 ['灯塔','路灯','离海很近|有时会旋转|能指引远方|有人进去过','常常排成队|照着脚下|黄昏时一起亮|站在路边'],
 ['海豚','鲸鱼','会跃出水面|有人教它做动作|嘴有点长|爱追着船跑','声音传得很远|能喷出水柱|吃得特别多|有的像座小岛'],
 ['咖啡','浓茶','香味很浓|常配牛奶|要磨碎|有时表面有图案','可以续好几次水|喝完有叶子|有人喜欢用小杯|泡久会苦'],
 ['吉他','小提琴','可以边弹边唱|六根比较常见|坐着也能演奏|很适合篝火晚会','肩上能架住|有一根长搭档|声音有点像人声|常在乐团前排'],
 ['沙堡','雪人','有时带小旗|潮来就不见|有好几座塔|常用到小桶','摸上去很凉|会戴围巾|脸可以自己画|怕太阳'],
 ['邮票','明信片','有不同面值|边缘有小齿|能贴在角落|很小一张','背面可以写字|旅行时常买|能当照片看|可以夹在书里'],
 ['月亮','太阳','有时像小船|和潮水有关|借来的光|会上演圆缺','不能长时间直视|照在身上很暖|能让衣服变干|能用来发电']
 ];
 const more=[
  '地球仪 地图 可以转动 是个球 能折起来 出门可以塞进口袋',
  '邮筒 信箱 站在路边 往里投寄 住在楼下 有时要用钥匙打开',
  '火柴 打火机 用完一根少一根 摩擦才亮 按下就能亮 里面有燃料',
  '相框 画框 放着回忆 书桌上常见 展览里很多 常常镶着油画',
  '蜻蜓 蝴蝶 像一架直升机 点过水面 喜欢停在花上 曾经是毛毛虫',
  '斑马 奶牛 身上有条纹 在非洲见得多 有黑白斑块 住在牧场里',
  '熊猫 北极熊 经常坐着吃 爱在竹林里 生活的地方很冷 会在海里游',
  '刺猬 豪猪 能缩成一团 像个带刺的小球 背上的刺特别长 体形像只大老鼠',
  '骆驼 羊驼 沙漠中能驮货 背上有隆起 毛茸茸的 会朝外吐口水',
  '章鱼 水母 有吸盘 可以喷墨 半透明 像把小伞',
  '金鱼 锦鲤 可以放在玻璃缸里 有的眼睛鼓起来 常常在池塘里 听说能带来好运',
  '苹果 梨 横着切有小星星 也有红色的 常炖着喝 上窄下宽',
  '橙子 橘子 一般用刀切 果皮更紧 用手就能剥 里面有白丝',
  '葡萄 蓝莓 长成一大串 有人拿它酿酒 上面像有小皇冠 可以放在松饼里',
  '桃子 杏 表面有绒毛 有个尖尖的顶 晒成干很酸 开花比同伴早',
  '椰子 菠萝 里面有水 壳很坚硬 头顶有一把绿叶 削皮要挖小眼',
  '白菜 生菜 做成泡菜 可以炖粉条 夹在汉堡里 有人直接生吃',
  '番茄 红辣椒 能炒鸡蛋 会做成蘸薯条的酱 有些会让人流泪 切完别揉眼睛',
  '爆米花 薯片 受热会突然变大 电影院里常买 形状像薄片 包装袋里有气',
  '汤圆 鱼丸 元宵节常见 里面有黑芝麻 火锅里常见 吃起来很弹',
  '蛋挞 布丁 外皮酥脆 中间是金黄色的 碰一下会晃 倒扣在盘子里',
  '豆腐 奶酪 白白方方的 用豆子做 披萨上有 拉开会有丝',
  '酸奶 奶茶 常常用勺子吃 有发酵的味道 通常用粗吸管 可以加珍珠',
  '冰棍 甜筒 中间有根小木棒 外形多是长条 有脆皮底座 经常堆成螺旋',
  '勺子 筷子 舀汤很方便 只有一个柄 通常成对出现 要用手指控制',
  '水壶 水杯 有提手 可以烧水 放在嘴边 牙刷也能放进去',
  '牙刷 梳子 有一排小毛 需要配合膏体 有很多齿 有时会缠住头发',
  '毛巾 浴巾 擦脸刚刚好 常挂在洗手池边 可以裹住身体 游泳结束带着它',
  '镜子 玻璃窗 能看到自己 有时放在包里 能看到外面 下雨会挂水珠',
  '窗帘 门帘 早晨拉开 挡住阳光 穿过去要掀开 能挡蚊虫',
  '扫帚 拖把 能把落叶聚拢 和簸箕是搭档 经常要拧水 地上会留下水印',
  '沙发 长椅 客厅常见 可以陷进去 公园里常见 有时会被雨打湿',
  '枕头 坐垫 晚上放在头下 和被子一起出现 办公室里常有 让硬椅子舒服些',
  '手表 闹钟 带在手腕上 有的能测心率 常在床头 早晨会叫人起床',
  '铅笔 圆珠笔 写错能擦 需要削尖 笔尖藏着小球 有时会漏油',
  '粉笔 蜡笔 有时会落灰 老师以前常用 小朋友拿它画画 有油脂的触感',
  '橡皮 修正带 擦完有碎屑 越用越小 有一圈卷轴 会留下白色的痕迹',
  '报纸 杂志 常常每天一份 可以折很多层 有封面 常常每月出一期',
  '日历 时钟 一页过去就少一天 标出节假日 有的会报时 上面有指针',
  '耳机 音箱 能放在耳边 适合独自听 房间里都能听见 常常摆成一对',
  '鼓 钟 用力敲皮面 有时背在身上 寺庙里能听见 里面有长长的回声',
  '口琴 笛子 横向有许多小格 吸气也能响 手指需要堵住小孔 有的用竹子做',
  '电影 话剧 能剪辑很多次 可以回放 和演员在同一个空间 结束会有人谢幕',
  '篮球 排球 要拍着前进 要投进一个圈 中间隔着网 可以用手腕垫起来',
  '羽毛球 乒乓球 会在空中旋转 带着一圈羽片 常在小桌上玩 落地声音清脆',
  '滑雪 冲浪 常常戴护目镜 要去山上 需要等一阵浪 海边很流行',
  '摩天轮 过山车 慢慢转到最高处 可以看城市夜景 速度很快 尖叫声特别多',
  '出租车 公交车 可以指定终点 按距离计费 要在站台等 经常有人让座',
  '桥梁 隧道 能俯瞰水面 两端有栏杆 穿过山体 里面常年要开灯',
  '机场 车站 起飞前要安检 可以看到跑道 站台上有人送别 有时离市中心很近',
  '城堡 宫殿 很厚的城墙 常带有防御设施 华丽的大殿 以前举行典礼',
  '温泉 泳池 天冷时更想去 会冒出白气 里面有分道 常见蓝色瓷砖',
  '瀑布 喷泉 从高处落下来 山里能听到轰鸣 城市广场常见 有时跟着音乐变',
  '溪流 运河 石缝中可以见到 山里一路往下 有船闸 人们挖出来的',
  '岛屿 半岛 四周都是水 有时需要坐船去 一边连着陆地 像伸进海中的手臂',
  '露珠 霜 清晨像颗小水滴 太阳一晒就蒸发 天冷时才常见 像一层白色粉末',
  '西瓜 甜瓜 籽散在果肉间 切开是红色的 中间是空心的 有一股浓香',
  '日出 日落 需要早起 看完去吃早饭 赶在晚饭前 接着就是星空',
  '帆船 快艇 靠风前进 头顶有块大布 身后有白浪 远处能听见声音',
  '沙滩 雪地 鞋里总有小颗粒 可以捡到贝壳 走路会嘎吱响 能见到围巾',
  '贝壳 海螺 两片能合上 有的藏着珍珠 经常是螺旋形 可以吹出声音',
  '鲸鱼 鲨鱼 需要浮出水面 和人一样会喂奶 牙齿有很多排 它是鱼类',
  '螃蟹 龙虾 可以横着走 两个钳子很有力 有长长的胡须 尾巴有很多节',
  '相机 望远镜 可以保存瞬间 需要存储空间 远方会变近 常用两只眼睛看',
  '钢琴 风琴 有脚踏板 房间里占地大 靠气流发声 有的可以背起来',
  '书签 书页 我会夹在中间 可以用树叶做 一翻就是新的 通常带有数字',
  '蜡烛 台灯 越用越短 可以点在蛋糕上 常常放在桌边 伸手能调亮度',
  '风筝 气球 被一根线牵着 需要助跑 有人用嘴吹破 怕尖尖的东西',
  '帐篷 睡袋 可以住好几个人 要用杆子支撑 像一床被子 可以裹紧身体',
  '面包 蛋糕 早上经常见 可以夹一片肉 庆祝时很常见 顶上有水果',
  '豆浆 牛奶 磨出来的 味道有点豆腥 来自动物 冰箱里经常有',
  '草莓 樱桃 表面有小点 常常是心形 中间只有一颗核 可以连成一对',
  '饺子 馄饨 常常蘸醋 过节全家一起包 汤里常有紫菜 皮非常薄',
  '面条 米粉 有人拉得很长 用面团做的 颜色偏白 南方早餐很常见',
  '地铁 火车 到站很快 常在地下 穿过田野 可以躺着过夜',
  '自行车 滑板车 坐着前进 要踩两边的踏板 站着前进 可以用单脚蹬地',
  '云朵 棉花糖 很高 摸不到它 有甜味 可以绕在棍子上',
  '海鸥 鸽子 喜欢跟着大船 海风里经常听见 广场上很常见 以前会送信',
  '乌龟 蜗牛 脑袋能缩进去 有四只脚 路上有一道亮痕 雨后出门多',
  '荷花 睡莲 高出水面不少 结出一蓬果实 贴近水面 晚上会合上',
  '向日葵 雏菊 花盘很大 能结出零食 草地上的小白点 可以编花环',
  '围巾 领带 冬天常用 绕好几圈 正式场合常用 要打漂亮的结',
  '手套 袜子 可以露出指尖 会影响打字 可以藏在鞋里 经常少一只',
  '背包 行李箱 肩上有带子 上山很方便 在地上滚动 可以设置密码',
  '纸船 纸飞机 放进水里 底下容易湿 要用手扔出去 前面尖尖的',
  '风铃 铃铛 常挂在窗边 有好几根管子 里面有颗小球 动物脖子上有',
  '彩虹 极光 雨后出现 像一道拱门 晚上更明显 北边机会多',
  '围棋 五子棋 讲究包围 黑白可以互吃 讲究排队 很快分出胜负',
  '象棋 跳棋 每颗都有名字 中间有条河 有很多颜色 能连续前进',
  '灯笼 烟花 可以挂很久 里面有光 在高处散开 会听到巨响',
  '鱼竿 渔网 要耐心等 有一根细线 可以捞一大群 上面有很多洞',
  '冰箱 空调 吃的放里面 有上下分区 会吹风 夏天很费电'
 ];
 for(const row of more){
  const [a,b,x,y,z,w]=row.split(' ');
  pairs.push([a,b,x+'|'+y+'|我小时候就认识|名字只有几个字',z+'|'+w+'|我小时候就认识|名字只有几个字'])
 }
 pairs.push(
  ['弹幕','评论','会从画面飘过去|密的时候挡住脸|可以调透明度|跟着进度走','能被置顶|有人盖楼|可以慢慢翻|看完才去写'],
  ['直播','首映','能当场回应|可能突然断线|可以送礼|有人连麦','常有红毯|有固定场次|观众很期待|结束后有人剧透'],
  ['剧透','预告','有人很讨厌|可能毁了惊喜|常被要求折叠|会提前知道结局','官方主动发布|只剪一小段|结尾常给日期|有时比正片好看'],
  ['高铁','地铁','会发热水|对号入座|适合跨省|沿途有田野','早晚很挤|按颜色换线|有吊环|过几分钟又来'],
  ['奶茶','果茶','经常加珍珠|有人用鲜奶|颜色偏浅褐|很有饱腹感','能看见切片|常有酸味|有时要捣几下|夏天更想喝'],
  ['拼图','积木','先找四个角|拼好能装框|缺一块很难受|通常是平面','能越搭越高|倒下声音很大|可以自由组合|常有凸起'],
  ['语音','视频','只用听|有人会转文字|不用整理头发|怕听到自己声音','能看见背景|有人开美颜|比较费流量|要注意光线'],
  ['露营','野餐','晚上也能继续|常要打地钉|怕半夜下雨|会带睡袋','常在午后|喜欢铺格子布|可以带三明治|吃完就走']);
 const dirs=[-1,0,1].flatMap(x=>[-1,0,1].map(y=>[x,y])).filter(([x,y])=>x||y);
 const people=seq(4);
 // Each edition draws a different culprit; the forensic trail follows the drawn role.
 const scripts={
  echo:{
   intro:'零点，海岛主播林舟在直播里念出刚发的留言。三分钟后，助理在隔音间发现他已死亡。法医把时间锁定在 23:40 前。谁让死人继续直播？',
   roles:[
    ['制片','林舟明天会查你虚报的布景费。','23:35 我在剪片，没开直播。','剪辑室的直播返送比大厅早了四秒。'],
    ['配音师','林舟拿你的声音训练模型，还拒付版权费。','我在录广告，没去过隔音间。','零点那句晚安，连换气声都和上周一模一样。'],
    ['场控','你卖过内部推荐位，林舟已拿到流水。','我只负责置顶观众留言。','那条即时留言其实在 23:20 就进了定时队列。'],
    ['合伙人','你私签了竞品，林舟准备解约。','我在会议室等投资人。','林舟的手表在 23:36 停止记录心率。'],
    ['灯光师','你私自出租了灯架。','我在天台修灯。','零点画面窗外还是干的，23:45 就下雨了。'],
    ['记者','你买过内部聊天记录。','我在采访粉丝。','导播台有一个叫作替身的离线工程。']],
   trace:['白色','蓝色','白色','蓝色','绿色','绿色'],key:['月','星','星','月','月','星'],
   a:'23:34 隔音间的门只开启一次。开门者的工牌挂绳是',b:'23:37 替身工程由同一张不可转借的工牌签名，读取到图标',
   item:'工牌',truth:'趁录音时杀害林舟，用合成语音、旧画面和定时留言伪造零点直播。'},
  ferry:{
   intro:'海岛夜游最后一班船。21:10，游客听到船长广播，21:15 船长却被发现死在封闭的旧候船厅。两张同号船票，一张在船上，一张在死者手里。',
   roles:[
    ['领队','船长要举报你售卖假票。','我一直在甲板点人数。','登船机 20:50 就切到离线模式，重复票也能通过。'],
    ['轮机员','船长发现你偷偷转卖燃油。','我在机舱做检查。','广播里的汽笛是旧船的双音笛，新船只有单音。'],
    ['售票员','你替亲友占用救援名额。','我在清点当日余票。','第二张票是 20:42 从旧厅的打印机打出的。'],
    ['民宿主','旧厅改建会曝光你的违建。','我在码头送客。','21:00 前的潮水已淹没旧厅外的脚印。'],
    ['摄影师','你偷录了船长的私人谈话。','我在船头拍海鸟。','20:55 的长曝光里只有一个人从旧厅回船。'],
    ['潜导','你隐瞒了违规下潜记录。','我在整理救生衣。','广播机有定时播放功能，今晚启用过。']],
   trace:['铜','银','银','铜','黑铁','黑铁'],key:['鲸','鲸','锚','锚','锚','鲸'],
   a:'20:47 旧厅门锁里发现开门徽章刮下的金属屑，材质是',b:'20:55 唯一返船者的徽章在验票蜡上留下图案',
   item:'通行徽章',truth:'用重印船票把船长引进旧厅行凶，再返回船上播放旧广播，制造船长仍在船上的假象。'}
 };
 const chapters=['陈述','搜证','质询','密投'];
 const suspects=g=>seq(g.size).map(i=>scripts[g.kind].roles[g.cast[i]][0]);
 function inspect(g,s){
  const d=scripts[g.kind],i=g.cast[s],killer=g.cast[g.killer],names=suspects(g),[role,motive,claim,clue]=d.roles[i];
  const live=g.kind==='echo',fields=live?['挂绳颜色','工牌图案']:['徽章材质','徽章图案'];
  const parts=j=>[d.trace[j],({星:'星形',月:'月牙形',鲸:'鲸鱼',锚:'船锚'})[d.key[j]]];
  const visible=g.cast.map((j,k)=>k===s||g.examined.includes(k)?parts(j):null);
  const badges=visible.map(v=>!v?null:live?'工牌挂绳是'+v[0]+'，图案是'+v[1]:'通行徽章是'+v[0]+'制的，图案是'+v[1]);
  const trail=[d.a+d.trace[killer]+'。',d.b+'「'+parts(killer)[1]+'」。'];
  const raid=g.kind==='echo'?'解锁后台备份':'打开船长保险柜';
  const options=[[claim,'坦白 · '+motive.replaceAll('你','我')],[clue,'保密 · 拒绝出示','公开我的'+d.item+'，参与'+raid],names.map(x=>'质询'+x),names.map(x=>'投给'+x)][g.actNo];
  const end=g.win!==null;
  const puzzle=live?['哪条记录能证明零点的互动可以提前安排？','23:20 留言进入定时队列','23:36 手表停跳','23:45 窗外开始下雨']:['哪件事让两张同号票都能通过？','旧船使用双音汽笛','验票机离线，无法查重','涨潮冲走旧厅脚印'];
  if(g.actNo===1&&!g.solved&&g.pledges.length<2)options.push(...puzzle.slice(1).map(x=>'推断 · '+x));
  const unlocked=g.solved||g.pledges.length>=2;
  const evidence=trail.slice(0,unlocked||g.actNo===3?2:Math.min(1,g.actNo));
  const findings=visible.map(v=>{
   if(!v)return '尚未查验';
   if(!evidence.length)return '等待现场物证';
   const mismatch=evidence.findIndex((t,k)=>!t.includes(v[k]));
   return mismatch>=0?fields[mismatch]+'不符，可排除':evidence.length===1?fields[0]+'吻合，待核对图案':'两项物证均吻合'
  });
  const twist=g.kind==='echo'?'监控恢复了。零点的直播画面里，窗外竟然没有雨。':'船上只有单音汽笛，广播里却响了两声。';
  const event=[d.intro,twist+(g.solved?' 推断正确，第二条物证已公开。':g.pledges.length>=2?' 两人亮证，已解锁物证。':' 答对或两人亮证，立即解锁物证。答错会公开你的凭证。'),unlocked?(live?'后台恢复。核对谁的工牌既开了门，又签发替身工程。':'保险柜已打开。比对门锁金属屑和返船印记。'):'调查受阻。先查一人，投票时才能看到第二条物证。', '最后一次指认。凶手独得最高票才算破案，平票即逃脱。'][g.actNo];
  return {puzzle:g.actNo===1&&!unlocked?puzzle[0]:'',first:g.first,event,pledges:g.pledges.length,intro:d.intro,role,motive,clue,mission:g.killer===s?'你是凶手。'+d.truth+' 设法分散票数。':'你是调查方。核对证词和物证，找出凶手。',names,badges,item:d.item,chapter:chapters[g.actNo],findings,trail:evidence,talk:g.talk.slice(),options,
   choices:!end&&s===g.turn?seq(options.length).filter(k=>g.actNo<2||k!==s):[],
   reveal:end?names.map((x,k)=>x+' · '+(k===g.killer?'凶手':'调查方')+' · 投给'+names[g.votes[k]]):null}
 }
 function investigate(g,s,m){
  const v=inspect(g,s),i=m.value;
  const custom=m.op==='testify'&&typeof m.text==='string'&&g.actNo<3;
  if(custom){
   const text=m.text.normalize('NFKC').trim();
   need(/^[\p{Script=Han}a-zA-Z ，。!?,、…]{2,60}$/u.test(text)&&!forbidden.some(x=>text.toLowerCase().includes(x)),'请用 2–60 字中文文明发言');
   g.talk.push(v.role+' · '+text)
  }else{
  need(m.op==='choose'&&v.choices.includes(i));
  if(g.actNo===3)g.votes[s]=i;
  else {if(g.actNo===1&&i>=3){
    if(i===(g.kind==='echo'?3:4)){
     g.solved=true;v.options[i]+=' · 推断成立，物证公开'
    }else{
     g.examined.push(s);v.options[i]+=' · 推断不成立，出示'+v.badges[s]
    }
   }
   if(g.actNo===1&&i===2){
    g.pledges.push(s);g.examined.push(s);v.options[i]+=' · '+v.badges[s]
   }
   if(g.actNo===2){g.examined.push(i);v.badges[i]=inspect(g,s).badges[i]}
   g.talk.push(v.role+' · '+v.options[i]+(g.actNo===2?'　对方出示'+v.item+'「'+v.badges[i]+'」':''))}
  }
  g.turn=(s+1)%g.size;
  if(g.turn!==g.first)return;
  if(g.actNo<3){g.actNo++;g.phase=['statement','search','question','vote'][g.actNo];return}
  const totals=seq(g.size).map(k=>g.votes.filter(x=>x===k).length),caught=totals.every((n,k)=>k===g.killer||n<totals[g.killer]);
  g.win=caught?g.votes.findIndex(x=>x===g.killer):g.killer;
  g.reason=(caught?'破案':'凶手逃脱')+(g.solved?' · 推断还原':g.pledges.length>=2?' · 联手取证':' · 最后通牒')+' · '+v.names[g.killer]+scripts[g.kind].truth+' 动机：'+scripts[g.kind].roles[g.cast[g.killer]][1];
  g.delta=seq(g.size).map(j=>(caught?1:-1)*(j===g.killer?1-g.size:1))
 }
 function create(g,previous){
  if(scripts[g.kind])return Object.assign(g,{cast:shuffle(seq(6)).slice(0,g.size),killer:Math.floor(random()*g.size),actNo:0,pledges:[],examined:[],phase:'statement',talk:[],votes:[]});
  if(g.kind==='beacon')return ports[g.size-5].create(g);
  if(g.kind==='spy'){
   g.pool=previous?.pool?.length?previous.pool.slice():shuffle(seq(pairs.length));
   if(g.pool.at(-1)===previous?.pairId)g.pool.unshift(g.pool.pop());
   g.pairId=g.pool.pop();
   const a=pairs[g.pairId],flip=random()<.5?1:0;
   g.spy=Math.floor(random()*4);g.words=[];g.clues=[];g.votes=[];g.talk=[];g.phase='describe';g.pass=1;
   for(const i of people){
    const k=i===g.spy?1-flip:flip;
    g.words.push(a[k]);const hints=a[k+2].split('|');
     g.clues.push([...shuffle(hints),...shuffle(hints.map((x,i)=>x+'，而且'+hints[(i+1)%hints.length])),...shuffle(['我能马上想到它的样子','有人比我更熟悉它','我会先想到一个场景','很容易让人想到另一样东西'])])
   }
  }else{
   const n=g.kind==='five'?15:8;g.n=n;g.turn=0;g.cells=Array(n*n).fill(0);
   if(n===8){g.cells[27]=g.cells[36]=2;g.cells[28]=g.cells[35]=1}
  }
  return g
 }
 function ray(g,p,dx,dy,color){
  const {cells:b,n}=g,out=[];
  let x=p%n,y=Math.floor(p/n);
  while(true){
   x+=dx;y+=dy;
   if(x<0||x>=n||y<0||y>=n)return [out,0];
   const q=x+y*n;if(b[q]!==color)return [out,b[q]];
   out.push(q)
  }
 }
 const flips=(g,p,s)=>dirs.flatMap(([x,y])=>{
  const [a,last]=ray(g,p,x,y,2-s);return last===s+1?a:[]
 });
 const line=(g,p,s)=>Math.max(...dirs.slice(0,4).map(([x,y])=>1+ray(g,p,x,y,s+1)[0].length+ray(g,p,-x,-y,s+1)[0].length));
 function options(g,s){
  if(g.win!==null||s!==g.turn)return [];
  if(g.cells)return seq(g.cells.length).filter(i=>!g.cells[i]&&(g.n===15||flips(g,i,s).length));
  if(g.phase==='vote')return people.filter(i=>i!==s);
  return seq(g.clues[s].length).filter(i=>!g.talk.some(x=>x.seat===s&&x.text===g.clues[s][i]))
 }
 function finish(g,team,reason){
  g.delta=team.map(v=>v?4-team.filter(Boolean).length:-team.filter(Boolean).length);
  g.win=team.indexOf(true);g.reason=reason
 }
 function spy(g,s,k){
  if(g.phase==='describe')g.talk.push({seat:s,text:typeof k==='string'?k:g.clues[s][k]});else g.votes[s]=k;
  g.turn=(s+1)%4;if(g.turn!==g.first)return;
  if(g.phase==='describe'){g.phase='vote';return}
  const count=people.map(i=>g.votes.filter(v=>v===i).length),top=people.filter(i=>count[i]===Math.max(...count));
  g.notice='得票　'+count.join(' / ');
  if(top.length>1&&g.pass===1){g.pass++;g.phase='describe';g.votes=[];return}
  const found=top.length===1&&top[0]===g.spy;
  finish(g,people.map(i=>found?i!==g.spy:i===g.spy),(found?'平民找到卧底':'卧底逃脱')+' · '+(g.spy+1)+' 号位')
 }
 const forbidden=['微信','加群','网址','傻逼','傻比','滚蛋','妈的','去死','傻瓜','废物','操你','加我','红包','qq','http','www','加好友','赌博','博彩','代充','刷单','私聊','返利','垃圾','白痴','蠢货','贱人','狗屎','诈骗','转账','手机号','电话号','联系方式','二维码','加微','vx','约炮','裸聊'];
 function act(g,s,m){
  if(scripts[g.kind])return investigate(g,s,m);
  if(g.kind==='beacon')return ports[g.size-5].act(g,s,m);
  if(m.op==='describe'&&g.kind==='spy'&&g.phase==='describe'){
   const text=typeof m.text==='string'?m.text.normalize('NFKC').trim():'';
   need(/^[\p{Script=Han}a-zA-Z ，。!?,、…]{2,32}$/u.test(text)&&/\p{Script=Han}/u.test(text),'请输入 2 到 32 字中文描述');
   const clean=text.replace(/[^\p{Script=Han}a-zA-Z]/gu,'');
   need(clean.length>=2&&!clean.includes(g.words[s])&&!forbidden.some(x=>clean.toLowerCase().includes(x)),'请不要说出你的词、留联系方式或攻击他人');
   return spy(g,s,text)
  }
  const k=m.value;need(m.op==='choose'&&options(g,s).includes(k));
  if(!g.cells)return spy(g,s,k);
  g.notice='';g.cells[k]=s+1;g.last=k;g.turn=1-s;
  if(g.n===15){
   if(line(g,k,s)>=5){g.win=s;g.reason=(s?'白':'黑')+'方五子连珠'}
   else if(!g.cells.includes(0)){g.win=-1;g.reason='和棋'}
  }else{
   for(const j of flips(g,k,s))g.cells[j]=s+1;
   if(!options(g,g.turn).length){g.turn=s;g.notice='对方无棋可下，继续落子'}
   if(!options(g,s).length&&g.turn===s){
    const [b,w]=[1,2].map(v=>g.cells.filter(x=>x===v).length);
    g.win=b===w?-1:b>w?0:1;g.reason='黑 '+b+' · 白 '+w
   }
  }
 }
 function view(g,s){
  if(scripts[g.kind])return inspect(g,s);
  if(g.kind==='beacon')return ports[g.size-5].view(g,s);
  const choices=options(g,s),end=g.win!==null;
  if(g.cells)return {cells:g.cells,n:g.n,choices};
  return {first:g.first,choices,word:g.words[s],clues:g.clues[s],talk:g.talk,pass:g.pass,reveal:end?g.words:null}
 }
 function bot(g,s){
  if(scripts[g.kind]){
   const v=inspect(g,s),a=shuffle(v.choices);
   return {op:'choose',value:g.actNo===2?a.find(i=>!v.badges[i])??a[0]:g.actNo===3?a.find(i=>v.findings[i]==='两项物证均吻合')??a[0]:g.actNo===1&&s!==g.killer?(g.pledges.length<2&&random()<.54?2:0):a[0]}
  }
  if(g.kind==='beacon')return ports[g.size-5].bot(g,s);
  const a=shuffle(options(g,s));
  let value=a[0];
  if(g.cells){
   let best=-1e6;
   for(const i of a){
    const attack=line(g,i,s),defend=line(g,i,1-s);
    const rank=g.n===15?(attack>=5?1e5:defend>=5?1e4:attack**4+.9*defend**4-Math.hypot(i%15-7,Math.floor(i/15)-7)*.1):
      flips(g,i,s).length+([0,7,56,63].includes(i)?50:0);
    if(rank>best){best=rank;value=i}
   }
  }else if(g.phase==='vote'){
   // Infer a suspicious description using only this seat's own vocabulary.
   value=a.find(i=>g.talk.some(x=>x.seat===i&&!g.clues[s].includes(x.text)))??value
  }
  return {op:'choose',value}
 }
 return {labels,sizes,help,beacon,create,act,view,bot}
}
