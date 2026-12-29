// Only view() crosses the network. All choices are validated against the seat's own options.
export function partyGames({random,seq,need,shuffle}){
 const sizes={redcliff:4,spy:4,five:2,reversi:2};
 const labels={redcliff:'赤壁暗潮',spy:'谁是卧底',five:'五子棋',reversi:'黑白棋'};
 const help={
  redcliff:'四人分属护粮、截粮两营，各两人。每航暗选江道，再侦察一艘敌船的初选路线，可维持原航线或消耗一次改道机会。每人整局可改道两次。江雾下只能排除一条航线，每人可派一次快艇查明。护粮两船均避开截击即运粮成功，若一船被拦则护粮方须发动更多技能，否则截粮方胜。先赢三航的阵营获胜。阵营只对自己可见。',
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
 const routes=['芦苇汊','江心洲','东风渡'];
 const generals=['周瑜','甘宁','黄盖','鲁肃'];
 const skills=['东风 · 航行分路时加一','奇袭 · 两船同路时加一','火计 · 经过江心洲时加一','筹粮 · 经过芦苇汊时加一'];
 const dirs=[-1,0,1].flatMap(x=>[-1,0,1].map(y=>[x,y])).filter(([x,y])=>x||y);
 const people=seq(4);
 function create(g,previous){
  if(g.kind==='spy'){
   g.pool=previous?.pool?.length?previous.pool.slice():shuffle(seq(pairs.length));
   if(g.pool.at(-1)===previous?.pairId)g.pool.unshift(g.pool.pop());
   g.pairId=g.pool.pop();
   const a=pairs[g.pairId],flip=random()<.5?1:0;
   g.spy=Math.floor(random()*4);g.words=[];g.clues=[];g.votes=[];g.talk=[];g.phase='describe';g.pass=1;
   for(const i of people){
    const k=i===g.spy?1-flip:flip;
    g.words.push(a[k]);g.clues.push(shuffle([...a[k+2].split('|'),'我在海边见过','看心情才会注意它']))
   }
  }else if(g.kind==='redcliff'){
   Object.assign(g,{phase:'sail',roles:shuffle([0,0,1,1]),heroes:shuffle(people.slice()),orders:[],scouts:[2,2,2,2],boats:[1,1,1,1],fog:[],intel:[],log:[],wins:[0,0]})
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
  if(g.roles)return g.phase==='recon'&&!g.scouts[s]?[g.orders[s]]:[0,1,2];
  if(g.phase==='vote')return people.filter(i=>i!==s);
  return seq(g.clues[s].length).filter(i=>!g.talk.some(x=>x.seat===s&&x.text===g.clues[s][i]))
 }
 function finish(g,team,reason){
  g.delta=team.map(v=>v?4-team.filter(Boolean).length:-team.filter(Boolean).length);
  g.win=team.indexOf(true);g.reason=reason
 }
 function sail(g,s,k){
  if(g.phase==='recon'&&k!==g.orders[s])g.scouts[s]--;
  g.orders[s]=k;g.turn=(s+1)%4;
  if(g.turn!==g.first)return;
  if(g.phase==='sail'){
   // Freeze reports before any vessel changes course. Each admiral sees one enemy route.
   g.intel=people.map(i=>g.orders[shuffle(people.filter(j=>g.roles[j]!==g.roles[i]))[0]]);
   g.fog=g.intel.map(i=>random()<.4?(i+1+Math.floor(random()*2))%3:null);
   g.phase='recon';return
  }
  g.phase='sail';g.intel=[];g.fog=[];
  const sides=[0,1].map(v=>people.filter(i=>g.roles[i]===v));
  const blocked=sides[0].filter(i=>sides[1].some(j=>g.orders[j]===g.orders[i])).length;
  const bonus=sides.map(([a,b])=>[a,b].filter(i=>[g.orders[a]!==g.orders[b],g.orders[a]===g.orders[b],g.orders[i]===1,g.orders[i]===0][g.heroes[i]]));
  const won=blocked===0||blocked===1&&bonus[0].length>bonus[1].length?0:1;
  g.wins[won]++;
  const word=['护粮','截粮'][won];
  g.log.push(g.orders.map((r,i)=>generals[g.heroes[i]]+'·'+routes[r]+(bonus.flat().includes(i)?'★':'')).join('　')+' → '+word+'胜');
  g.orders=[];if(g.wins[won]===3)finish(g,g.roles.map(x=>x===won),word+'方先赢三航')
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
  if(m.op==='scout'){
   need(g.kind==='redcliff'&&g.phase==='recon'&&g.fog[s]!=null&&g.boats[s]>0);
   g.fog[s]=null;g.boats[s]--;return
  }
  if(m.op==='describe'&&g.kind==='spy'&&g.phase==='describe'){
   const text=typeof m.text==='string'?m.text.normalize('NFKC').trim():'';
   need(/^[\p{Script=Han}a-zA-Z ，。!?,、…]{2,32}$/u.test(text)&&/\p{Script=Han}/u.test(text),'请输入 2 到 32 字中文描述');
   const clean=text.replace(/[^\p{Script=Han}a-zA-Z]/gu,'');
   need(clean.length>=2&&!clean.includes(g.words[s])&&!forbidden.some(x=>clean.toLowerCase().includes(x)),'请不要说出你的词、留联系方式或攻击他人');
   return spy(g,s,text)
  }
  const k=m.value;need(m.op==='choose'&&options(g,s).includes(k));
  if(g.roles)return sail(g,s,k);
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
  const choices=options(g,s),end=g.win!==null;
  if(g.cells)return {cells:g.cells,n:g.n,choices};
  if(g.roles)return {choices,scouts:g.scouts[s],intel:g.fog[s]==null?g.intel[s]:null,excluded:g.fog[s],boat:g.boats[s],own:g.orders[s],orders:g.orders.map(()=>true),role:g.roles[s],heroes:g.heroes,wins:g.wins,log:g.log,reveal:end?g.roles.map(x=>['护粮','截粮'][x]):null};
  return {choices,word:g.words[s],clues:g.clues[s],talk:g.talk,pass:g.pass,reveal:end?g.words:null}
 }
 function bot(g,s){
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
  }else if(g.phase==='recon'){
   if(g.fog[s]!=null&&g.boats[s]&&g.scouts[s])return {op:'scout'};
   const danger=g.fog[s]==null?g.intel[s]:shuffle([0,1,2].filter(i=>i!==g.fog[s]))[0],own=g.orders[s],raider=g.roles[s];
   value=!g.scouts[s]?own:raider?danger:own===danger?a.find(i=>i!==danger):own
  }else if(g.phase==='vote'){
   // Infer a suspicious description using only this seat's own vocabulary.
   value=a.find(i=>g.talk.some(x=>x.seat===i&&!g.clues[s].includes(x.text)))??value
  }
  return {op:'choose',value}
 }
 return {labels,sizes,help,generals,skills,routes,create,act,view,bot}
}
