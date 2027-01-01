# 相关游戏武器 DPS 区间调研

> 外部参考文档，不是本项目的实现说明。用于对照「本作武器 DPS 放在同类游戏里是什么水平」。
> 口径：对单目标、不计物品/天赋/暴击、按面板伤害 × 射速计算；不同游戏对「DPS」的定义与数值尺度不同，已在各节注明。
> 调研时间：2026-12。

## 0. 结论先行

| 游戏 | 起始武器 DPS | 常见中档 DPS | 顶级 / 异类 DPS | 备注 |
| --- | --- | --- | --- | --- |
| 元气骑士 | 9～13 | 20～40 | 80～120 | 手枪/步枪/冲锋枪；最高为加特林 80、八分饱 120 |
| 挺进地牢（Enter the Gungeon） | 12.5～21 | 20～45 | 45～105，异类 160 | 数值来自官方 wiki 的 DPS 列 |
| 核子王座（Nuclear Throne） | 15 | 18～40 | 50～100+ | 初始左轮 15；迷你机枪约 100 |
| 以撒的结合 | 约 9.5 | 20～40（中后期） | 40～100+，极端 1000+ | 靠物品乘法成长，不是固定武器 DPS |
| 霓虹深渊 | 无公开数值 | — | — | 社区按强度分级，不公布面板 DPS |
| 枪火重生 | 约 400～1000（裸武器） | — | — | 敌人血量也高出量级，不能直接横向比较 |

**横向规律**：

1. **起始武器普遍 10～20 DPS**，中档武器集中在 **20～45 DPS**，顶级武器 **80～160 DPS**，顶级约为中档的 3～4 倍。
2. 单把武器的「纸面 DPS」在这些游戏里都不是很高，手感差异更多来自**弹道、偏移、蓝耗/弹药、暴击与机制**；高 DPS 往往伴随高消耗、短射程或大偏移（如挺进地牢的 Alien Engine 160 DPS 只能贴脸、核子王座的高射速机枪有后坐力）。
3. 数值会受**物品/天赋/强化**放大，以撒、枪火重生、霓虹深渊的后期 DPS 能远超面板，所以只看裸武器区间会低估实际输出。

## 1. 元气骑士

数据见同目录 [soul-knight-numerics.md](soul-knight-numerics.md)，此处只摘 DPS 口径：

- 起始手枪约 9～13 DPS（破旧手枪 3×3=9、崭新手枪 4×3.3≈13.2）。
- 中档步枪/冲锋枪/机枪约 18～40 DPS（AK-47 20.2、M4 24、冲锋枪四代 60）。
- 顶级：加特林 2×4×10=80、八分饱加特林 3×4×10=120；手枪异类地下水 8.5 发/秒 × 3 ≈ 25.5。
- 蓝耗是硬约束，200 蓝约支撑 10～25 秒持续输出；面板 DPS 高不代表能一直打。

来源：[元气骑士中文维基](https://yqqs.huijiwiki.com/)、[武器 DPS 精算](https://yqqs.huijiwiki.com/p/25121)。

## 2. 挺进地牢

官方 wiki 的枪械表直接给 DPS 列：

- 初始武器：飞行员 Rogue Special 12.5、猎人生锈手枪 15.0、士兵制式手枪 14.45、囚犯 Sawed-Off 25.9、子弹人 Blasphemy 等除外；其余初始枪约 12.5～21。
- 中档：AK-47 44.7、AKEY-47 44.7、Machine Pistol 约 30；多数自动武器在 20～45。
- 高 DPS 异类：Bubble Blaster 105.3、Alien Engine 160.4（只能贴脸，后坐力极强）。
- 敌人基础血量约 15～40，并按楼层 ×1～2.1 缩放；初始枪打 15 血小怪约 1～1.2 秒，中档枪约 0.3～0.7 秒。

来源：[Enter the Gungeon Wiki - Guns](https://enterthegungeon.fandom.com/wiki/Guns)、[Alien Engine](https://enterthegungeon.fandom.com/wiki/Alien_Engine)、[Cult of the Gundead](https://enterthegungeon.fandom.com/wiki/Cult_of_the_Gundead)、[全部 243 把枪 DPS 表](https://bloxodes.com/wiki/enter-the-gungeon/guns)。

## 3. 核子王座

按 wiki 的「单发伤害 / 射击间隔」换算：

- 左轮 3 伤 / 0.20 秒 = 15 DPS（初始武器）。
- 机枪 3 伤 / 0.17 秒 ≈ 17.6 DPS；SMG 3 伤 / 0.10 秒 = 30 DPS。
- 突击步枪三连发 3×3 / 0.37 秒 ≈ 24.3 DPS。
- 迷你机枪 3 伤 / 0.03 秒 = 100 DPS；激光类为多段判定（单束最多命中 5 次），纸面按段折算会更高。
- 整体区间约 15～100+，高射速武器伴随后坐力、弹药消耗与低精度。

来源：[Nuclear Throne Wiki - Weapons](https://nuclear-throne.fandom.com/wiki/Weapons)、[Nuclear Throne Wiki（日文）武器表](https://wikiwiki.jp/throne/%E6%AD%A6%E5%99%A8)。

## 4. 以撒的结合

以撒没有「武器面板」，DPS 由伤害、射速、泪弹数量实时计算：

- 基础：伤害 3.5、射击延迟 10 帧，实际射速 30/(10+1)≈2.73 发/秒，**基础 DPS ≈ 9.5**。
- 社区常用区间：前期（1～3 层）12～20 DPS，中期（4～6 层）20～40 DPS，后期（7 层+）40～100+ DPS；高于 60 往往能速杀 Boss。
- 强 build 通过乘法叠加可到数百甚至上千，但 Boss 有伤害衰减（armor）机制，纸面 DPS 会被削减。

来源：[Binding of Isaac Wiki - Tears](https://bindingofisaacrebirth.fandom.com/wiki/Tears)、[Damage Scaling（armor）](https://www.gamemall.org/zh/games/wiki-library/the-binding-of-isaac-rebirth/damage-scaling-1ea2e9541005)、[DPS 分布估算](https://everycalculators.com/dps-calculator-binding-of-isaac-afterbirth.html)。

## 5. 霓虹深渊

- 官方 wiki 的武器页只给射速/伤害的定性描述（Low/Medium/High），没有统一 DPS 表。
- 社区强度分级以「能否速杀 Boss」衡量，顶级武器（黄金精神等）可让 Boss 15 秒内倒下，但具体数值受纪念品倍率影响很大（有帖子统计套装可叠出 1900%+ 基础伤害加成）。

来源：[Neon Abyss Wiki - Weapons](https://neonabyss.fandom.com/wiki/Weapons)、[霓虹深渊：无限最强枪械排行](https://game.zol.com.cn/1174/11746034.html)、[套装/角色伤害倍率统计](https://www.9game.cn/news/11550593.html)。

## 6. 枪火重生（数值尺度不同，仅作参考）

- 裸武器伤害 × 射速：骑兵步枪 128×3=384、彩虹弓步枪 100×10=1000、熔炉 145×3=435。
- 这些数字远高于上面几款，是因为敌人血量、等级与秘卷加成同样按另一个尺度设计；**不能直接和 20～45 DPS 的游戏比大小**，只能看「高射速/高单发/蓄力」的武器分化。

来源：[Gunfire Reborn Wiki - Weapons](https://gunfirereborn.wiki.fextralife.com/Weapons)、[熔炉基础武器图鉴](https://www.9game.cn/news/4640401.html)。

## 7. 与本作的对照

本作当前武器对单 DPS（详见 [ttk.md](ttk.md)）：

| 档位 | 本作 DPS | 同类常见区间 | 判断 |
| --- | --- | --- | --- |
| 低（跳弹、雷区、冲击、蜂巢） | 5～10 | 起始 10～20 | 低于同类起始线，但带清群/控场/爆发机制 |
| 主流 | 13～48 | 中档 20～45 | 完全落在同类中档区间 |
| 高（加特林、突击步枪、冲锋枪） | 40～48 | 中档上限～顶级下限 | 接近同类中档天花板 |
| 顶级异类 | 无 | 80～160 | 本作目前没有同类那种「高 DPS 异类」 |

**可参考的结论（观察，不是改动决定）**：

- 主流武器 13～48 DPS 放在同类游戏里属于**完全正常的中档水平**，不需要整体上调。
- 5～10 DPS 的几把枪比同类起始武器还低，这是机制税；若想减少「刮痧感」，可考虑把它们抬到 10～12 左右，或保持现状靠机制补偿。
- 同类顶级武器约为中档上沿的 2～4 倍；本作最高 48，缺少一个 60～100 的「高风险高收益」档位（例如短射程、高耗弹、受击惩罚或减速代价的武器；本作已有玻璃大炮走受击惩罚路线）。
- 同类游戏普遍用「高 DPS + 高代价」（蓝耗、后坐力、短射程、大偏移）制造取舍；本作没有蓝耗，可以让冷却、射程、弹道偏移、受击风险承担同等角色。
