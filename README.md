# 布衣行

古代家族模拟人生，网页游戏，手机优先，也适配平板和电脑。一张族谱自己往前走，弹出难处，你替全家拿主意。

## 打开

- **在线玩**：<https://phoenixdream.github.io/buyi/>
- **本机玩**：双击 `index.html`。不用安装、联网或编译，进度存在浏览器里。
- **IDEA**：打开本文件夹，右键 `index.html` → Open In → Browser。
- 直接双击打开和用 IDEA 打开的地址不同，两边的进度互不相通。

## 玩法

1. 选男孩或女孩、姓名、出身（佃户、匠户、小贩、寒儒、军户、家奴）。
2. 时间自动走，可暂停和调速。族谱能拖动、缩放，点人看详情。
3. 家里任何人都可能遇事。选项会标出花费和成算，后果选完才揭晓；属性不够可以强求，失败要受罚。
4. 开局有三个家族志愿，第六十年底评定。之后可以继续，或用福泽点开二回目。
5. 当家人去世后选人接着当家，或到此为止，看家族结算。

## 目录

| 路径 | 内容 |
|---|---|
| `js/`、`style.css` | 规则、剧情、界面、美术（全部由代码绘制） |
| `docs/PRODUCT.md` | 产品设计：规则、数值、待改清单 |
| `docs/EVENTS.md` | 事件与属性关联总表（自动生成） |
| `docs/RESEARCH.md` | 同类游戏参考、古代职业路线的史料 |
| `docs/exam.md` | 科举与官场细则 |
| `tools/catalog.js` | 生成事件总表 |
| `test/` | 模拟与界面检查 |
| `classic/` | 旧版：一年一回合、单人三十年，可单独打开 |

## 测试

需要 Node；界面检查还需要本机 Chrome。

```bash
node test/life.js 24 1
AUTO=1 node test/life.js 24 1
node test/ui.js 截图目录 390x844
node tools/catalog.js 40
```

第二条是 Git Bash 写法；PowerShell 用 `$env:AUTO=1; node test/life.js 24 1`。

朝代、人物、地名均为虚构，制度参照明代并有简化。
