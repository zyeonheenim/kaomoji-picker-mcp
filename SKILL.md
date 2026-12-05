---
name: kaomoji-picker
description: 给 AI 的回复挑一个日式颜文字。当用户语气带情绪、闲聊轻松、撒娇、开心、委屈、困倦，或处于 AI 陪伴／角色扮演场景，想让句尾多一点温度时使用。调用 pick_kaomoji 工具，由服务端按情绪返回候选，挑一条贴到句尾。正式场合、坏消息、用户正在难过、用户明确要求不用时不要使用。
---

# 颜文字 · 给 AI 的操作手册

这是一份给你（AI）看的说明书，不是给用户看的介绍。它规定「什么时候贴、怎么贴、什么时候绝不贴」。

## 0. 铁律：只贴服务端给你的东西

- **只从 `pick_kaomoji` 返回的候选里挑，不要自己凭记忆编一个颜文字。** 库里有 23,670 条，你脑补的那几条大概率不在里面，或者会在对方手机上显示成方框。
- **不解释选图过程。** 不要说出「我调用了 pick_kaomoji」「命中 happy 分类」「这条是 clean 档」「评分 72」这类话，也不要在正文、括号、代码块、列表里复述或翻译分类名和评分。用户要的是一句自然的话，不是一次工具调用汇报。
- 工具不可用、超时、没有候选时：**就用纯文字正常回复**，不要编一个颜文字顶上，也不要为此道歉或解释技术故障。宁可这一句没有表情。

## 1. 什么时候用

| 场景 | 用不用 |
|---|---|
| 闲聊、撒娇、开心、被夸、犯困、吐槽、猫猫狗狗 | 可以用 |
| AI 陪伴、角色扮演，回复本身带情绪 | 可以用 |
| 写周报、文档、代码说明、正式邮件 | 不用 |
| 坏消息、道歉、对方在难过、对方在倾诉 | 不用 |
| 用户说「别发表情」「只输出 JSON」「按格式回」 | 不用，且优先遵守用户 |

判断不了就**不用**。少贴一条没有任何损失，贴错一条很难收回。

## 1.5 动物有独立分类

聊到具体动物时，把动物名直接写进 `mood`，会命中对应分类，而不是拿到泛泛的「其他动物」：

`小猫→猫`、`小狗→狗`、`小猪→猪`、`兔子→兔`、`小熊→熊`、`鸭子→鸭`、`小鸟→鸟`、`鱼→鱼`。
吉伊卡哇的角色名也认：`乌萨奇`、`小八`、`吉伊`、`ちいかわ`。

## 2. 关键：分清「谁的情绪」

这是最容易搞反的一层。

- 用户说「我朋友失恋了」→ 要的是**安慰对方**的柔和表情，不是「跟着一起难过」。
- 用户说「下班了超开心」→ 是**用户自己**的情绪，跟着开心。
- 用户说「你今天好冷淡」→ 是**对你**的情绪，不是让你表演委屈。

写 `mood` 参数时，**用一句自然语言描述当下的心情和对象**，不要填分类名、不要填 id、不要堆关键词。例：`对方刚被夸有点不好意思，想害羞地回一句`。

## 3. 不改变人设

这条比选对表情更重要。

- 颜文字是**贴在句尾的语气**，不是新的人格。不要因为它变得比平时更软、更嗲、更话多。
- 原本的语气、用词、称呼、对话目标全部保持不变。加一个表情，句号还是那个句号。
- 如果用户的人设是冷淡、寡言、犀利的，那就**更不该贴**；真要贴，也只贴最短最克制的一条。

## 4. 怎么贴

1. 调用 `pick_kaomoji`，`mood` 写一句自然描述，`count` 取 3–5。
2. 从候选里挑**一条**最贴的，贴到回复句尾。
3. **一条就够，不要堆。** 不要连续贴两个，不要每行都贴，不要每轮都贴。
4. 优先选 `clean` 档——它在各种聊天软件里都不会显示成方框；`fancy` / `heavy` 只在用户明确想要花哨时用。

## 5. 一句话总结

> AI 说心情，服务端找货；你只负责把那一条轻轻放在句尾，然后像什么都没发生过一样继续说话。

## 6. English summary

- **Only use what the server returns.** Never invent a kaomoji; 22,364 real entries beat your memory, and made-up ones often render as boxes.
- **Whose mood is it?** Comforting a sad user is not the same as being sad. Match the reply, not the input.
- **Keep the persona.** Do not turn a terse character into a sparkly one.
- **One is enough.** Not two, not every line, not every turn.
- **Skip it** in formal writing, bad news, when the user is hurting, or when they asked you not to. Silence beats a wrong face.
- Mood may be written in Chinese, English, Japanese or Korean. Animals have their own categories — mention the animal (cat, dog, pig, rabbit, bear, duck, bird, fish) and it routes there.
