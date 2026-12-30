/* 婚丧嫁娶：说亲、大婚、子女、岳家、丁忧、和离、送终。写法同 story.js，另有：
 * due 条件成立就一定发生；fx(s) 直接改动人生（丧偶、丢官、守制……）；bond 是夫妻恩情 0–100。 */
(function (root) {
  const D = root.DATA, { E, O, mk, ago, has, on, F, k, by, cl } = D.H;
  // 五种姻缘，g 为每年带来的变化
  const SP = {
    yan: { f: '周砚秋', m: '周砚秋', x: '知心人，每年长学识', g: { learn: 1, body: 1 } },
    he: { f: '何青禾', m: '何大川', x: '苦出身，每年养体魄、省用度', g: { body: 3, money: 1 } },
    rich: { f: '钱宝珠', m: '钱进宝', x: '商家出身，每年添银两', g: { money: s => 4 + 2 * s.rank } },
    gao: { f: '宋令仪', m: '宋怀瑾', x: '高门出身，升迁更易', g: { social: 1, fame: 1, money: -2 } },
    lu: { f: '陆娇娘', m: '陆承业', x: '强结的亲，每年伤体魄', g: { money: 3, body: -3 } },
  };
  const M = s => SP[s.f.sp || 'yan'][F(s) ? 'm' : 'f'], ta = s => F(s) ? '他' : '她', role = s => F(s) ? '丈夫' : '妻子';
  const mar = s => has(s, 'married'), free = s => !has(s, 'bonded') && !has(s, 'noreg'), out = s => !on(s, 'palace', 'eunuch') && !has(s, 'eunuch'), offi = s => on(s, 'exam', 'army');
  const R = (t, x, d, fx, e = {}) => { const o = O(t, x, d, e); if (fx) o.ok.fx = fx; if (e.nofx) o.no.fx = e.nofx; return o; };
  const wed = (who, bond) => s => { Object.assign(s.f, { married: s.turn + 1, sp: who, wedding: 1, divorced: 0 }); s.bond = bond; };
  const part = key => s => { Object.assign(s.f, { married: 0, love: 0, [key]: s.turn + 1 }); s.bond = 0; };
  const spdie = s => { part('widow')(s); s.f.spdead = 1; }, kiddie = s => { Object.assign(s.f, { child: 0, daughter: 0, kidlost: s.turn + 1 }); };
  const demote = n => s => { if (s.track) { s.rank = Math.max(1, s.rank - n); s.since = s.turn; } };
  const promote = s => { if (s.track && s.rank < D.TRACKS[s.track].ranks.length - 1) { s.rank++; s.since = s.turn; } };
  const all = (...a) => s => a.forEach(f => f(s));
  const mourn = n => s => { s.f.mourn = n; };

  const FAM = [
    // ── 嫁娶 ──
    E('marry', ['street', 'day', 'elder', 'petal'], '说亲', s => has(s, 'widow') ? `媒婆在门口张望：「${F(s) ? '娘子' : '官人'}，日子还长，总得有个伴。」她手里又有几张庚帖。` : `媒婆进门就笑，袖子里掏出几张庚帖：「${F(s) ? '女子过了二十，官府要罚钱的' : '成了家，才算立业'}。你挑一个。」`, [
      R('周家砚秋：读过书，性子倔', s => `你们隔着一张茶桌。${ta(s)}第一句话问：「你读过什么书？」你忽然觉得，这一世也许没有那么孤单。`, { body: 3 }, wed('yan', 55)),
      R('何家：同是苦出身，能吃苦', s => `${ta(s)}没有嫁妆聘礼，只带来一把用惯的锄头，和一句：「我饭量大，但我能干。」`, { body: 5 }, wed('he', 50), { if: s => s.rank < 3 }),
      R('宋家：官宦高门', s => `宋家肯低头，是看中你的前程。庚帖换过之后，衙门里的人见了你，笑容都深了三分。`, { social: 9, fame: 4 }, wed('gao', 35), { if: s => s.rank >= 3, cost: s => 6 * k(s) }),
      R('钱家：富商独苗', s => `钱家的陪送抬了半条街。${ta(s)}掀帘看了你一眼：「还行，比账本好看。」`, { money: s => 22 + 8 * k(s) }, wed('rich', 40), { if: s => s.money >= 12 || s.rank > 0 }),
      O('不成家', '媒婆一路走一路摇头。你关上门，觉得屋里很清静。', { skill: 5, social: -3 }, { f: mk('asked') })],
      { once: 0, w: 4, if: s => !mar(s) && out(s) && free(s) && !has(s, 'chaste') && !has(s, 'spdead') && s.age >= 18 && s.age < 41 && (!has(s, 'asked') || ago(s, 'asked', 4)) && (!has(s, 'widow') || ago(s, 'widow', 3)) && (!has(s, 'divorced') || ago(s, 'divorced', 3)) }),
    E('force', ['village', 'dusk', 'lord'], '强聘', s => `陆家抬着聘礼堵了你的门：「我家${F(s) ? '少爷' : '小姐'}看上你了，三日后来抬人。」管事把刀压在礼单上。`, [
      O('连夜翻墙逃走', '你丢下大半家当，在山里躲了一个冬天。陆家等不及，另抬了别人。', { body: -9, money: s => -Math.round(Math.max(0, s.money) * .5) }),
      O('去衙门击鼓', '县令正愁抓不到陆家的把柄。聘礼充了公，刀做了呈堂证供。', { fame: 10, social: 3 }, { p: by('learn', 24), no: ['县令姓陆。你挨了二十板，亲事作罢，因为他们嫌你被打瘸了。', { body: -19 }] }),
      O('请沈砚冒充未婚夫妻的媒人', '他红着脸写了一张日期提前三年的婚书，墨还没干。陆家竟信了。', { social: 5, doubt: 4 }, { if: s => has(s, 'shen') }),
      R('点头，进陆家的门', '红盖头底下，你数着自己的呼吸。钱是真多，巴掌也是真的疼。', { money: 60, body: -6 }, wed('lu', 8))], { w: 2, if: s => !mar(s) && out(s) && free(s) && s.turn >= 2 && s.age < 26 && s.rank < 3 && !has(s, 'chaste') }),
    E('wed', ['street', 'dusk', 'bride', 'petal', 'wed'], '拜堂', s => `红烛高烧。${M(s)}站在你对面，手心全是汗。司仪拖长了声音：「一拜天地——」`, [
      O('大宴全城', '流水席摆了三天，连城门口的叫花子都分到了喜糕。人人都记住了你。', { social: 11, fame: 7, bond: 6 }, { cost: s => 10 * k(s) }),
      O('两桌薄酒，请真正的朋友', '酒很淡，没有一个人提前离席。', { social: 4, bond: 9 }),
      O('依前世的规矩，说一段誓词', '「无论贫穷富贵，健康疾病。」满堂宾客面面相觑，对面的人却哭了。', { bond: 20, doubt: 5 })], { due: 1, if: s => mar(s) && has(s, 'wedding') }),
    E('stolen', ['street', 'night', 'maid', 'firefly'], '旧日婚约', '你占的这副身子，原来早有婚约。那人拿着半块木梳找来：「我等了你六年。你怎么像不认识我？」', [
      O('说出实情：那个人已经不在了', '对方坐了很久，把木梳埋在了树下：「那你替我，好好用这副身子。」', { body: 7, doubt: 6 }),
      O('谎称摔坏了脑子', '对方信了，还送来一篮鸡蛋。你吃着，觉得每一个都很咸。', { body: 3, social: -2 }),
      O('履行婚约', '你欠的这笔债，不是你借的。但你想还。', { social: 4 }, { if: s => !mar(s) && s.age < 32, f: () => ({ stolenwed: 1 }) })], { if: s => !mar(s) && out(s) && free(s) && s.turn >= 2 && s.age < 32 }),

    // ── 子女 ──
    E('child', ['home', 'night', 'elder'], '临盆', s => `${F(s) ? '你疼了一天一夜' : M(s) + '疼了一天一夜'}，稳婆的手上还沾着灶灰，低声说：「胎位不正。」在这里，生孩子就是过鬼门关。`, [
      O('逼稳婆用沸水和烈酒洗手', '稳婆骂你疯了，还是照做了。天亮时屋里传来哭声，是个女儿，大小平安。', { doubt: 5, bond: 10, body: s => F(s) ? -7 : 0 }, { p: s => s.talent === 'med' || on(s, 'medic') ? .97 : .85, f: mk('child'), no: ['大人保住了，孩子没有。你们给她起了名字，只叫过一次。', { body: s => F(s) ? -20 : -8, bond: -4 }, { f: mk('lost') }] }),
      O('花重金请名医', '折腾到天亮，大小都保住了。是个女儿，手指很长。', { bond: 8, body: s => F(s) ? -9 : 0 }, { cost: s => 8 * k(s), p: .92, f: mk('child'), no: ['名医摇了摇头。那只小棺材，你自己钉的。', { body: s => F(s) ? -20 : -8, bond: -4 }, { f: mk('lost') }] }),
      R('听稳婆的', '老天爷开了恩，是个女儿。', { bond: 4, body: s => F(s) ? -11 : 0 }, null, { p: .55, f: mk('child'), no: [s => F(s) ? '孩子没有留住，你也烧了整整一个月，头发掉了一半。' : '一盆一盆的血水端出来。最后稳婆出来，跪下了。孩子活着，大人没有。', { body: s => F(s) ? -30 : -14 }], nofx: s => { if (F(s)) s.f.lost = s.turn + 1; else { s.f.child = s.turn + 1; spdie(s); } } })], { w: 6, if: s => mar(s) && !has(s, 'child') && s.age < 41 && ago(s, 'married', 1) }),
    E('found', ['temple', 'snow', 'elder', 'snow'], '门前的襁褓', '雪夜，有人叩门。打开来没有人，只有一个襁褓，里面塞着半块玉和一张纸：「求好人家。是女孩，对不住。」', [
      O('抱进来，当亲生的养', '她攥住你的手指，怎么也不松开。从此你有了一个女儿。', { body: 6, fame: 3 }, { f: mk('child', 'adopt') }),
      O('送去慈幼局，每月送米', '嬷嬷说她最爱笑。她见你来，总要把米缸里的糖分你一颗。', { social: 5, fame: 4 }, { cost: 4 }),
      O('敲开邻居的门', '邻居夫妻求子多年，抱着孩子朝你磕头。', { social: 8 })], { if: s => !has(s, 'child') && out(s) && free(s) && s.age >= 22 && s.age < 42 }),
    E('zhua', ['home', 'day', 'girl', 'petal'], '抓周', '女儿满周岁，席子上摆了算盘、毛笔、木剑和胭脂。满屋子的人都屏住气。她爬得很慢，在每样东西前都停一停。', [
      O('悄悄把毛笔推近', '她抓起笔，在宾客脸上画了一道。后来她写的字，比你好。', { learn: 4, bond: 4 }, { f: mk('dpen') }),
      O('悄悄把木剑推近', '她一剑敲在舅公头上，全场喝彩。三岁起，巷子里没有男孩敢惹她。', { body: 5, fame: 3 }, { f: mk('dsword') }),
      O('什么都不推', '她哪样也没拿，爬过来抱住了你的腿。', { body: 11, bond: 7 })], { w: 3, if: s => has(s, 'child') && ago(s, 'child', 1) && !ago(s, 'child', 4) }),
    E('kidill', ['home', 'ill', 'girl'], '高热', '女儿烧了三天，浑身滚烫，已经不认得人了，嘴里只喊冷。大夫收起药箱，说：「准备后事吧。」', [
      R('用你记得的法子：补盐糖水，温水擦身', '你守了四天四夜。第五天清晨，她睁开眼睛说：「我想吃饼。」你跑出门去买，边跑边哭。', { body: -7, bond: 9 }, null, { p: s => cl(.62 + (s.talent === 'med' ? .25 : 0) + (on(s, 'medic') ? .2 : 0)), no: ['天亮时，她不喊冷了。你把那件没做完的小袄，盖在她身上。', { body: -22, bond: -14 }], nofx: kiddie }),
      R('倾尽家财，求太医', '太医开了三副药，热退了。你把谢礼抬去时，才发现家里只剩四面墙。', { bond: 7 }, null, { cost: s => Math.max(15, Math.round(s.money * .6)), p: .82, no: ['太医来了，看了一眼，把银子退还给你。', { body: -20, bond: -10 }], nofx: kiddie }),
      R('去庙里磕一千个头', '磕到第九百个，家里人跑来，说热退了。你跪在那里，不知道该谢谁。', { body: -9 }, null, { p: .42, no: ['你额头上的血还没干，他们就来报信了。', { body: -24, bond: -17 }], nofx: kiddie })], { w: 3, if: s => has(s, 'child') && ago(s, 'child', 2) && !ago(s, 'child', 9) }),
    E('son', ['home', 'dusk', 'elder', 'petal'], '再添一口', s => `${F(s) ? '你' : M(s)}又有了身孕。上回的凶险还历历在目，族里的老人却说：「总得有个儿子。」`, [
      R('生下来', '是个儿子，哭声大得把瓦上的猫都吓跑了。女儿凑过来，说他丑。', { bond: 6, body: s => F(s) ? -11 : 0 }, null, { p: s => s.talent === 'med' || on(s, 'medic') ? .9 : .75, f: mk('son'), no: [s => F(s) ? '孩子没有保住。你躺了半年，从此畏寒。' : '孩子活了，她没有。临终前她让你别怪孩子。', { body: s => F(s) ? -27 : -14 }], nofx: s => { if (!F(s)) { s.f.son = s.turn + 1; spdie(s); } } }),
      O('不要，命要紧', s => `你把老人们请了出去。${M(s)}在灯下握着你的手，很久没说话。`, { bond: 14, social: -5 })], { w: 2, if: s => mar(s) && has(s, 'child') && ago(s, 'child', 3) && s.age < 40 }),
    E('dwed', ['street', 'day', 'girl', 'petal'], '女儿的婚事', '女儿到了年纪。王府来提亲，聘礼排到了街口；她却红着脸说，喜欢巷尾修钟的那个后生。', [
      O('许给王府', '花轿抬走那天，她没有回头。你的门前从此车马不绝。', { money: s => 50 * k(s), social: 14, fame: 6, bond: -10 }, { f: mk('dgao') }),
      O('让她嫁给喜欢的人', '后生送来的聘礼是一座自己做的钟，每到整点，会跳出一只小鸟。', { body: 13, bond: 9 }, { f: mk('dfree') }),
      O('问她：要不要不嫁，接我的班？', '她愣了一下，眼睛慢慢亮了起来：「可以吗？」', { fame: 7, doubt: 5, skill: 6 }, { f: mk('dheir') })], { w: 5, if: s => has(s, 'child') && ago(s, 'child', 13) }),
    E('dback', ['home', 'night', 'girl', 'rain'], '回娘家', '雨夜，女儿一个人从王府走了回来，袖子底下全是青紫。她说：「我就住一晚，明天就回去。」', [
      O('不回去了。这里就是你家', '你把王府来接人的轿子砸在了门口。官场上的朋友少了一半，桌上多了一副碗筷。', { social: -14, body: 9, bond: 16, fame: 6 }, { f: mk('dsafe') }),
      O('抬着状纸上王府', '你在王府门前念了一个时辰，念得满街都是人。王爷丢不起这个脸，写了放妻书。', { fame: 15, social: -6, bond: 12 }, { p: by('fame', 50), f: mk('dsafe'), no: ['状纸被撕了。你被革去一级，但人，你抢回来了。', { fame: 4, body: -10 }, { f: mk('dsafe') }], nofx: demote(1) }),
      R('劝她忍一忍', '她点点头，说好。来年春天，王府送来一口很体面的棺材。', { body: -28, bond: -32 }, kiddie, { f: mk('dlost') })], { due: 1, if: s => has(s, 'child') && ago(s, 'dgao', 2) }),
    E('sonbad', ['street', 'night', 'officer'], '败家子', '赌坊的人扛着刀上门：你儿子一夜输掉了三间铺子的钱。他躲在门后，不敢看你。', [
      O('替他还清', '他哭着发誓再也不赌。你听着，觉得这话很耳熟。', { money: s => -Math.round(Math.max(20, s.money * .45)), bond: -4 }),
      O('让他自己去码头扛包还债', '他扛了三年，肩膀宽了，话少了。还清那天，他给你打了一壶酒。', { fame: 5, body: 5 }, { f: mk('songood') }),
      O('送去边关当兵', '他走时没有回头。你站在城楼上，数到看不见为止。', { body: -6 }, { f: mk('sonwar') })], { w: 3, if: s => has(s, 'son') && ago(s, 'son', 9) }),
    E('sonback', ['fort', 'snow', 'general', 'snow'], '边关来信', '边关来了一封信，封口沾着泥。送信人说，那一仗，你儿子的营只回来了十一个人。', [
      O('立刻动身，去边关找', '你在死人堆里翻了两天，在伤兵棚里听见有人喊爹喊娘。你把他背了回来。', { body: -14, bond: 12, fame: 5 }, { p: .6, f: mk('songood'), no: ['你只找到一只鞋，是他娘那年纳的。', { body: -26, bond: -8 }, { f: mk('sonlost') }] }),
      O('拆信', '「爹娘勿念。儿升了小旗。」你把那九个字，看了一整夜。', { body: 7, fame: 5 }, { p: .5, f: mk('songood'), no: ['信是同袍代写的。里面夹着一颗骰子，已经磨平了。', { body: -20 }, { f: mk('sonlost') }] })], { due: 1, if: s => ago(s, 'sonwar', 3) }),

    // ── 夫妻 ──
    E('gao1', ['palace', 'day', 'lord'], '岳家的荐书', s => `岳父把一封荐书推到你面前：「${s.track ? '上头正缺一个人。' : '你也该有个正经前程。'}你点头，明天就能上任。」他没有说，要你拿什么还。`, [
      R('收下荐书', '你连升一级，旧同僚的贺礼堆满了屋子。没有一个人，再跟你说真话。', { fame: -4, social: 6 }, promote, { f: mk('owe') }),
      O('谢绝，凭自己来', s => `岳父冷笑一声。${M(s)}送你出门时，却第一次挽住了你的胳膊。`, { fame: 9, bond: 19 })], { w: 4, if: s => mar(s) && s.f.sp === 'gao' && !!s.track && ago(s, 'married', 2) }),
    E('gao2', ['palace', 'war', 'officer', 'ember'], '宋家抄了', s => `一夜之间，宋家被抄。罪名是结党，株连姻亲。${M(s)}坐在灯下，已经替你写好了休书，只等你按手印。`, [
      R('撕掉休书，一起扛', s => `你被连降两级，家产抄没大半。${M(s)}从此学会了生火做饭，头一锅是糊的，你们都吃完了。`, { bond: 48, fame: 10, money: s => -Math.round(Math.max(0, s.money) * .6), body: -6 }, demote(2)),
      R('按下手印', s => `你保住了一切。${M(s)}走时只带了一个包袱，在门口朝你行了个礼。`, { fame: -14, body: -8 }, part('divorced'), { f: mk('cruel') }),
      R('四处奔走，替宋家翻案', '你把这些年攒下的人情一次用尽。半年后，案子翻了过来。', { bond: 38, fame: 17, social: -14 }, null, { p: by('social', 62, .5), no: ['没有人敢开门。你被牵连下狱，出来时头发白了一片。', { body: -20, bond: 32, money: s => -Math.round(Math.max(0, s.money) * .7) }], nofx: demote(2) })], { w: 4, if: s => mar(s) && s.f.sp === 'gao' && ago(s, 'married', 5) && s.turn >= 9 }),
    E('rich1', ['street', 'dusk', 'lord'], '岳家的窟窿', s => `钱家的船沉了七条，债主堵了岳家的门。${M(s)}把首饰一件件摆在桌上，抬头看你：「不够。」`, [
      O('把全部家当推过去', s => `你们穷了三年。第四年钱家翻了身，${M(s)}把账本摔在你面前：「连本带利，都是你的。」`, { money: s => 25 * k(s), bond: 30, body: -7, social: 8 }, { p: .7, no: ['银子填进去，连个响都没有。你们搬回了漏雨的旧屋，挤在一处，倒也暖和。', { money: s => -Math.max(0, s.money), bond: 34 }] }),
      O('出一半', '话说得很周全，人也没有怪你。只是从那以后，家里各记各的账。', { money: s => -Math.round(Math.max(0, s.money) * .4), bond: -8 }),
      O('装作手头也紧', '首饰一件件收了回去。那天夜里，屋里没有点灯。', { bond: -34 })], { w: 4, if: s => mar(s) && s.f.sp === 'rich' && ago(s, 'married', 4) }),
    E('he1', ['street', 'day', 'gu'], '糟糠', s => `你如今也算有头有脸。上司拍着你的肩：「${F(s) ? '你那口子大字不识' : '尊夫人大字不识'}，带出去不像样。宋家正有意……」`, [
      O('「我饿肚子时，那半个饼是谁给的？」', s => `话传回家，${M(s)}什么也没说，只是把饭给你盛得冒了尖。`, { bond: 28, fame: 9, social: -5 }),
      R('写下休书，改结宋家', s => `${M(s)}不识字，问你纸上写的什么。你说不出口，请人念的。`, { social: 14, fame: -12, body: -6 }, wed('gao', 25), { f: mk('cruel') }),
      O('教枕边人识字', '头一个学会写的是你的名字，歪歪扭扭，写满了半面墙。', { bond: 21, learn: 4 })], { due: 1, if: s => mar(s) && s.f.sp === 'he' && s.rank >= 3 && ago(s, 'married', 3) }),
    E('lu1', ['home', 'night', 'maid', 'rain'], '陆家的夜', s => `${M(s)}又喝醉了，砸了一地的碗。你摸着脸上的伤，听见更夫敲过三更。后门的钥匙，今晚就挂在墙上。`, [
      R('拿上钥匙和银票，走', '你跑过七条街，天亮时坐在渡船上，发现自己在哼歌。', { money: s => 20 * k(s), body: 12 }, part('divorced'), { p: .75, no: ['狗叫了。你被拖回来，三个月没有下床。', { body: -22 }] }),
      R('告官，求判和离', '你把三年来的伤，一条条念给满堂听。临川城从此有了第一张女男都可引用的和离判例。', { fame: 17, body: 8 }, part('divorced'), { p: by('learn', 28, .6), no: ['「清官难断家务事。」惊堂木响了一声，你又回到了那扇门里。', { body: -14 }] }),
      O('忍', '你学会了听脚步声，学会了把刀藏在针线筐里。', { body: -12, skill: 4 })], { w: 7, if: s => mar(s) && s.f.sp === 'lu' && ago(s, 'married', 1) }),
    E('nazhe', ['home', 'dusk', 'maid'], '后院', s => F(s) ? `婆家送来一个怯生生的姑娘：「你忙外头的事，总得有人替你伺候${M(s)}。」她跪在那里，最多十九岁。` : `上司送来一个怯生生的女子，说是贺礼。她跪在地上，最多十九岁。${M(s)}站在廊下，看着你。`, [
      O('还她身契，送她盘缠回家', '她走到街口，又跑回来磕了个头。那晚的汤里，多了两个荷包蛋。', { bond: 21, fame: 6, social: -5 }, { cost: 5 }),
      O('留下', '后院从此有了两盏灯，两套说辞，和一扇总是关着的门。', { social: 9, bond: -38 }, { f: mk('nazhe2') }),
      O('留她在铺子里学一门手艺', '三年后她自己开了间绣坊，逢年过节，总送来两份礼，一样重。', { bond: 8, fame: 8, money: 9 }, { if: s => s.rank >= 3 || s.social >= 40 })], { w: 2, if: s => mar(s) && s.rank >= 3 && ago(s, 'married', 4) }),
    E('cold2', ['home', 'snow', 'spouse', 'snow'], '放妻书', s => `${M(s)}把一张纸放在桌上：「解怨释结，更莫相憎。一别两宽，各生欢喜。」墨迹很稳，看来写了很多遍。`, [
      O('把纸折起来，求再给一年', '你推掉了所有应酬。春天的时候，那张纸被拿去垫了桌脚。', { bond: 40, social: -7 }, { p: s => cl(.4 + s.bond / 60), nofx: 0, no: ['「你去年也是这么说的。」', { body: -8 }, { f: mk('cold3') }] }),
      R('签字，家产分一半', '两个人在路口分手，一个往东，一个往西。都没有回头，也都走得很慢。', { money: s => -Math.round(Math.max(0, s.money) * .5), body: -5 }, part('divorced')),
      O('不签，也不改', '从此一座宅子，两本历书。', { bond: -10, body: -7, social: -4 }, { f: mk('cold3') })], { due: 1, if: s => mar(s) && s.f.sp !== 'lu' && ago(s, 'married', 3) && s.bond < 20 }),
    E('spill', ['home', 'snow', 'spouse', 'snow'], '病榻', s => `${M(s)}咳了一冬，帕子上见了血。大夫说：要么用一味千金的药，要么就好好陪着，过一天是一天。`, [
      R('砸锅卖铁也要那味药', '药很苦，喝了整整一年。开春时，院子里又有了骂你乱放鞋的声音。', { bond: 21 }, null, { cost: s => Math.max(20, Math.round(s.money * .55)), p: .8, no: ['药吃完了，人也走了。最后一句话是：「太贵了，下回别买。」', { body: -18 }], nofx: spdie }),
      R('放下所有事，亲自照料', '你推掉了一切。两个人看完了一整个春天，病竟慢慢退了。', { bond: 29, skill: -6, fame: -3 }, null, { p: s => cl(.45 + (on(s, 'medic') ? .35 : 0) + (s.talent === 'med' ? .15 : 0)), no: ['最后那天阳光很好。你讲着前世的事，讲到一半，发现只剩你自己在听。', { body: -14 }], nofx: spdie }),
      O('辞了一切，带人去看海', '两个人雇了一辆车，一路往东。', {}, { if: s => s.bond >= 72, end: 'seaside' }),
      R('留下银子，继续忙', '公务实在走不开。报信的人找到你时，你正在开会。', { money: s => 6 * k(s), skill: 5, body: -10 }, spdie, { f: mk('absent') })], { w: 2, if: s => mar(s) && s.f.sp !== 'lu' && ago(s, 'married', 7) && s.age >= 30 }),
    E('tree', ['village', 'dusk', 'spouse', 'leaf'], '二十年', s => `成亲二十年了。${M(s)}翻出当年的红盖头，褪了色，还有一个虫洞。「你那时候，」${ta(s)}笑，「紧张得踩了我三脚。」`, [
      O('一起在院里种棵树', '树苗只有筷子那么高。两个人打赌，谁先看不到它开花，谁就输。', { bond: 21, body: 10 }, { f: mk('tree2') }),
      O('补一场热闹的酒席', '这回谁也没踩谁。女儿说两个人老不正经。', { bond: 14, social: 9, fame: 3 }, { cost: s => 5 * k(s) })], { w: 4, if: s => mar(s) && ago(s, 'married', 18) && s.bond >= 45 }),

    // ── 丧 ──
    E('spfun', ['temple', 'snow', 'monk', 'snow', 'white'], '送终', s => `灵堂里只点了一盏灯。${M(s)}的鞋还摆在床边，一只正，一只歪，和平常一样。来吊唁的人都等着你说句话。`, [
      R('厚葬，全城戴孝', '纸钱飘了三条街。人散之后，你才发现不知道该回哪里去。', { fame: 7, social: 6, body: -6 }, all(mourn(1), s => { s.f.spdead = 0; }), { cost: s => 12 * k(s) }),
      R('亲手刻一块碑', '你刻了又磨，磨了又刻，最后只留下四个字：等我一等。', { body: -9, learn: 5 }, all(mourn(1), s => { s.f.spdead = 0; }), { f: mk('stele') }),
      R('第二天照常出门做事', '人人夸你坚强。三个月后，你在街上看见一个相似的背影，跟着走了五里路。', { skill: 8, body: -14 }, s => { s.f.spdead = 0; })], { due: 1, if: s => has(s, 'spdead') }),
    E('arch', ['street', 'day', 'lord'], '贞节牌坊', '族长带着人来，说要给你立一座贞节牌坊，赏银百两，只要你画个押，此生不再嫁。石料都已经运到了村口。', [
      O('画押', '牌坊立得很高，影子正好压在你的窗上。', { fame: 21, money: 100, body: -12 }, { f: mk('chaste') }),
      O('用那堆石料修了口井', '族长气得病了一场。全村的女人，都来这口井打水。', { fame: 8, social: 8, doubt: 7, body: 7 }, { f: mk('well') }),
      O('问他：男子丧妻，怎么不立？', '他张了张嘴，没有答上来。这句话在茶馆里传了三年。', { fame: 11, doubt: 5 })], { w: 9, if: s => F(s) && ago(s, 'widow', 1) && !mar(s) }),
    E('kin1', ['home', 'snow', 'elder', 'snow'], '隔壁陈婆', '隔壁的陈婆没了儿子，把那孩子的旧棉衣改小了，塞给你：「别嫌弃。你要是不来，它也没人穿了。」', [
      O('改口，叫一声娘', '她应了一声，转身去灶台，切了很久的葱。从此你在这世上，有了家。', { body: 9, social: 4 }, { f: mk('kin') }),
      O('穿上棉衣，常去帮她挑水', '她逢人便说，隔壁的孩子比亲生的还好。', { body: 6, social: 4 }, { f: mk('kin') }),
      O('给她钱', '她把钱推了回来，把棉衣留下了。', { body: 4 })], { w: 3, if: s => s.o !== 'farm' && s.turn >= 1 && s.turn < 9 }),
    E('kin2', ['village', 'snow', null, 'snow', 'white'], '丁忧', s => `${s.o === 'farm' ? '母亲' : '陈婆'}走了，针线筐里还压着给你纳了一半的鞋。${offi(s) ? '按大晟的规矩，父母之丧，须辞官守制三年。你正在要紧的关口上。' : '乡里都看着，你这个做孩子的，怎么送她。'}`, [
      R('回乡守三年', '你在坟边搭了间草棚。三年里你学会了种菜、修屋顶，和怎样安静地想念一个人。', { fame: 15, body: 14, learn: 5 }, mourn(3), { f: mk('filial') }),
      O('请旨夺情，留任办差', '你穿着孝服坐堂。弹劾你的折子，比吊唁的帖子先到。', { skill: 11, fame: -15, social: -5 }, { if: s => offi(s) && s.rank >= 3, f: mk('duoqing') }),
      R('匿丧不报', '你在夜里，朝着家的方向磕了三个头。没有人知道。', { skill: 5, body: -7 }, null, { if: offi, p: .5, no: ['有人告发了你。「不孝」两个字，刻进了你的履历。', { fame: -21, body: -8 }], nofx: demote(2) }),
      R('厚葬，守满百日', '你按她说过的样子办：不要吹打，要多放糖。', { fame: 5, body: 3 }, mourn(1), { if: s => !offi(s), cost: s => 5 * k(s) }),
      O('托人代办', '你后来路过那座坟，草比人高。', { body: -10, fame: -5 }, { if: s => !offi(s) })], { w: 5, if: s => s.o === 'farm' ? has(s, 'mother') && ago(s, 'mother', 1) && s.turn >= 10 : ago(s, 'kin', 9) }),
    E('sellself', ['street', 'snow', 'girl', 'snow'], '卖身葬父', '街角跪着一个头插草标的女孩，身后一张草席。围着的人里，有几个在打听她会不会笑。', [
      O('葬了她父亲，不要她', '她追出来问你姓名，你没说。多年后，有个女掌柜在你名下记了一笔：欠，一口棺材。', { fame: 7, body: 4 }, { cost: 5, f: mk('coffin') }),
      O('把那几个打听的人骂走', '骂是骂走了，草席还在。最后是满街的人一人一文，凑齐了棺材。', { social: 8, fame: 5 }, { p: by('social', 25, .6), no: ['他们比你人多。', { body: -11 }] }),
      O('走过去', '你走得很快。那根草标，在你梦里插了好几年。', { body: -5 })], { if: s => out(s) && s.turn >= 1 }),
    E('coffin2', ['street', 'day', 'gu', 'petal'], '一口棺材', '一位女掌柜拦下你的轿子，身后跟着十辆大车。「当年您替我葬了父亲。我说过要还的。」', [
      O('收下', '她长长松了一口气，像是放下了背了多年的草席。', { money: s => 40 * k(s), social: 7 }),
      O('请她把车赶去慈幼局', '那年冬天，慈幼局的孩子头一回人人有新棉衣，背后都绣着一根小小的草。', { fame: 10, body: 8 })], { w: 4, if: s => ago(s, 'coffin', 9) }),
    E('ghostwed', ['village', 'night', 'ghost', 'firefly', 'white'], '冥婚', '村里的大户死了儿子，买来一个活生生的姑娘，要她今夜和棺材拜堂。唢呐吹得喜气洋洋。你听见轿子里有人在撞头。', [
      O('扮成鬼差，去喜堂勾魂', '你涂白了脸，喝一声「此女阳寿未尽」。大户当场跪下，姑娘当夜出城。', { fame: 9, social: 5, doubt: 6 }, { p: .7, no: ['粉掉了。你被绑在棺材旁边，听了一夜唢呐。', { body: -17 }] }),
      O('带官差来，念律条', '「以活人殉葬者，绞。」唢呐停了。', { fame: 12 }, { if: s => s.rank >= 2 || s.learn >= 34 }),
      O('远远站着', '唢呐吹到了天亮。第二天，坟头多了一双绣鞋。', { body: -12 })], { if: s => out(s) && free(s) && s.turn >= 2 }),
    E('xmwed', ['street', 'dusk', 'man', 'petal', 'wed'], '小满成亲', '小满要成亲了。他把两把椅子摆在高堂的位置，搓着手说：「我没有爹娘。您……能不能坐这儿？」', [
      O('坐上去', '他跪下磕头，磕得很响。你从怀里摸红包，摸了三次才摸到。', { body: 14, social: 6 }, { cost: s => 3 * k(s), f: mk('gaotang') }),
      O('坐上去，另一把椅子放上那只猫的木牌', '他先是愣住，然后哭得像当年桥洞下的孩子。', { body: 17 }, { f: mk('gaotang') })], { w: 4, if: s => has(s, 'xiaoman') && s.turn >= 13 }),
    E('pout', ['palace', 'day', 'eunuch', 'petal'], '放归', '新年恩典，宫中放一批年长宫人出宫。总管念到你的名字，抬眼问：「走，还是留？走了，这些年的品级可就都没了。」', [
      R('走', '宫门在身后合上。你站在街口，被一声「让一让」吓了一跳，然后笑了起来。你自由了。', { money: s => 25 * k(s), body: 18, social: 5 }, s => { s.track = null; s.rank = 0; s.skill = Math.round(s.skill * .4); s.since = s.turn; }, { f: mk('released') }),
      O('留', '你把名字从册子上划掉，划得很慢。', { skill: 12, fame: 4 }),
      O('把名额让给翠儿', '她在宫门外朝你磕了三个头，每年托人送来一双鞋。', { fame: 9, social: 8, body: 4 }, { f: mk('cui') })], { w: 5, if: s => on(s, 'palace') && s.age >= 25 && s.age < 37 && s.rank < 5 }),
    E('will', ['study', 'dusk', null, 'leaf'], '立遗嘱', '你磨好了墨。写到「身后」两个字时，窗外正好有鸟飞过。这些家当，这些年，要留给谁？', [
      O('留给家里人，写得清清楚楚', '免得他们日后为一只花瓶打起来。你最后加了一句：花瓶是假的。', { body: 7, bond: 9 }, { if: s => mar(s) || has(s, 'child') }),
      O('全部散给穷人', '管家的手在抖。第二天，城里多了三座粥棚、两间学堂。', { fame: 23, bond: -9, money: s => -Math.round(Math.max(0, s.money) * .85) }, { if: s => s.money >= 60, f: mk('alms') }),
      O('先给自己选块墓地', '你选了个向阳的坡，躺下试了试，睡着了。', { body: 10 })], { w: 3, if: s => s.age >= 41 && free(s) }),
  ];
  // 履行旧婚约，娶嫁的也是苦出身的何家人
  FAM.find(e => e.id === 'stolen').opts[2].ok.fx = wed('he', 45);
  FAM.find(e => e.id === 'wed').opts.forEach(o => { o.ok.fx = s => { s.f.wedding = 0; }; });
  // 旧的单线剧情由上面取代；「灯下」只属于砚秋
  D.EVENTS = D.EVENTS.filter(e => !['marry', 'child'].includes(e.id));
  const lamp = D.EVENTS.find(e => e.id === 'spouse'); lamp.if = s => mar(s) && (s.f.sp || 'yan') === 'yan' && s.turn > 8; lamp.opts[0].ok.d.bond = 14; lamp.opts[1].ok.d.bond = 5;
  const mi = D.QI.find(e => e.id === 'mi3'); mi.text = s => `今夜月全食，也许是这辈子最后一次。镜子大亮，像一扇门。${mar(s) ? M(s) + '站在你身后，没有拦你。' : '身后是你活了半生的世界。'}`;

  /* ═══ 结局 ═══ */
  const tier = s => s.track ? s.rank / D.TRACKS[s.track].ranks.length : 0, N = (id, name, x, cond, b = 0) => ({ id, name, x, if: cond, b });
  const put = (before, ...l) => D.ENDINGS.splice(D.ENDINGS.findIndex(e => e.id === before), 0, ...l), at = id => D.ENDINGS.find(e => e.id === id);
  put('witch', { id: 'seaside', name: '看海去', x: '你们走了四十天，看到了海。那人靠着你的肩，说：「原来真的没有边。」又过了三个春天，你们把一间小屋，住成了家。', fin: 1, b: 36 });
  put('t_exam_bad',
    N('cruel', '负心人', '戏班把你的事编成了戏，唱遍七省。你坐在台下听完，跟着众人一起骂了那个负心人，声音比谁都大。', s => has(s, 'cruel') && !has(s, 'love'), -14),
    N('chaste', '牌坊之下', '牌坊比你的命长。三百年后，导游指着它讲你的忠贞，没有人问过，你愿不愿意。', s => has(s, 'chaste')),
    N('tomb', '一门孤冢', '你把他们都送走了。清明那天，你一个人摆了一桌子碗筷，给每只碗都夹了菜。', s => !mar(s) && has(s, 'widow') && (has(s, 'kidlost') || has(s, 'sonlost'))));
  put('stay',
    N('dheir', '后来者居上', '女儿接过了你的担子，做得比你好。世人提起你，都说：「哦，就是她家那位。」你听了，得意得多吃了一碗饭。', s => has(s, 'dheir') && has(s, 'child'), 14),
    N('white', '白首同归', s => `院里那棵树终于开了花。你和${M(s)}坐在树下，谁也没有赢，谁也没有输。`, s => mar(s) && s.bond >= 75, 16),
    N('full', '儿孙满堂', '除夕夜，屋里吵得听不见爆竹声。你数了数人头，又数了一遍，觉得这辈子算是没有白来。', s => mar(s) && has(s, 'child') && has(s, 'son') && !has(s, 'sonlost'), 11),
    N('sonlost', '衣冠冢', '坟里只有一只鞋。你每年给它换一双新的，尺码一年比一年大，好像他还在长。', s => has(s, 'sonlost'), 4),
    N('alms', '散尽千金', '你走的时候，屋里只剩一张床。送葬的队伍却排了十里，大半是你不认识的人。', s => has(s, 'alms'), 12),
    N('released', '宫墙之外', '你在城南开了间点心铺，用的是宫里的方子。有客人问你从前做什么，你说：「看月亮的。」', s => has(s, 'released'), 10),
    N('filial', '孝感一方', '乡里给你立了碑。你觉得碑文写得太好了，那三年里，你其实大半时间都在发呆，想她。', s => has(s, 'filial') && tier(s) < .75, 8));
  put('mid', N('apart', '一别两宽', '很多年后，你们在一座桥上遇见，互相让了让路。都老了，都过得不错。', s => has(s, 'divorced') && !mar(s), 5));
  at('d_loved').x = s => `${M(s)}握着你的手。你说：「我那边，也有这样的月亮。」${ta(s)}说：「我知道，你说过了。」`;
  at('fam').x = s => `没有传记，没有碑。只有${M(s)}、女儿，和一盏每晚都亮着的灯。你觉得，这就是答案。`;
  D.MORE.unshift(['dlost', '王府送回的遗物里，有一座会跳出小鸟的钟。原来她一直带着。'], ['absent', '你后来再也没有错过任何人的最后一面，因为已经没有人了。'], ['stele', '那块「等我一等」的碑旁，留着一个空位。'], ['dsafe', '女儿在娘家住了一辈子，把你的菜园子管得井井有条。'], ['dfree', '修钟后生做的那座钟，至今还准。'], ['songood', '儿子不再碰骰子，偶尔会替你打一壶酒。'], ['gaotang', '小满的孩子，管你叫祖辈。'], ['tree2', '院里那棵树，后来长得比屋顶还高。'], ['well', '用牌坊石料修的那口井，从来没有干过。'], ['duoqing', '史书在你的传末添了四个字：「夺情，非礼。」'], ['cui', '翠儿每年送来的鞋，你一双也没舍得穿。'], ['nazhe2', '后院那两盏灯，先后都灭了。']);

  /* 结局总览：分类与线索 */
  const HINT = {
    home: '月全食那夜，镜子会亮', canteen: '老乡想家了，陪他去', firearms: '别烧那张图纸', fox: '雪夜放走它，别求回报', chess: '山中一局，不要急着走', marquis: '羊皮、石龟，然后献上去', emperor: '有天命，也要有兵', rebel: '举旗的人，不一定能进城', jianghu: '雨夜，给他开门', lamp: '鬼市的账，早晚要还', potato: '胡商的土疙瘩', newworld: '在大鱼的位置画一条岸', drown: '海不讲道理', novelist: '石头里蹦出一只猴子', cat: '猫去哪，你去哪', houmen: '颈后的胎记', kingfriend: '替少年付一碗茶钱', peach: '第二次找到那个洞口', elope: '窗外石阶上的花', seaside: '病榻前，放下一切',
    witch: '疑心太重', d_plague: '大疫之年', d_purge: '宫变之夜', d_war: '死在边关', d_young: '太早了', d_poor: '没有钱，也没有路', d_great: '倒在高位上', d_loved: '有人握着你的手', d_mid: '死在半路',
    t_exam_bad: '位极人臣，手却不干净', t_exam_r: '站在新政一边，还赢了', t_exam: '科举走到顶', t_army_bad: '奉命，然后登顶', t_army_good: '封刀，然后登顶', t_army: '从军走到顶', t_trade_bad: '踩着对门发家', t_trade_good: '富有，且人人敬你', t_trade: '经商走到顶', t_medic_bad: '照抓那张方子', t_medic_pox: '先种在自己身上', t_medic: '行医走到顶', t_pal_prince: '照看冷宫里的孩子', t_pal_bad: '大火那夜，站着不动', t_palace: '入宫走到顶', high: '离顶只差一点', mid: '走到半山腰',
    cruel: '休掉那个人', chaste: '画押', tomb: '送走所有人', dheir: '问女儿一句话', white: '恩情深厚，相守到老', full: '有儿有女有老伴', sonlost: '边关来信', released: '离开宫门', filial: '守三年', apart: '签下那张纸', fam: '有爱人，有孩子，没有功名', alone: '一直一个人',
    school: '让女孩们也读书', saved: '救下改姓的孩子', remon: '说真话的奏疏', nextone: '钥匙和锁孔', majiang: '玉玺的另一种用法', pupil: '收下跪在门外的人', bridge: '渡口缺一座桥', cat2: '猫选了你', stay: '砸了镜子', alms: '散尽家财', bond: '始终没有赎身', memoir: '写下小人物', common: '什么都没发生',
  };
  const FAMILY = 'cruel chaste tomb dheir white full sonlost released filial apart fam alone seaside elope d_loved'.split(' ');
  for (const e of D.ENDINGS) { e.h = HINT[e.id] || '？'; e.c = FAMILY.includes(e.id) ? 1 : e.fin ? 0 : /^t_|^high$|^mid$/.test(e.id) ? 2 : /^d_|^witch$/.test(e.id) ? 4 : 3; }
  Object.assign(D, { FAM, SP, CATS: ['奇遇', '家事', '功业', '百态', '早逝'] });
})(typeof window === 'undefined' ? globalThis : window);
