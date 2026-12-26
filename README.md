# Photo Skills · 把照片做成纪念

想记住一座山和水里的倒影，还是猫爪边单独放着的那瓣橘子？选一种做法，带一张自己的照片来试。

| [记忆的针脚 · Stitched Memories](skills/stitched-memories/) | [口袋里的日子 · A Pocketful of Days](skills/pocketful-of-days-skill/) |
| :--- | :--- |
| [![六幅剪纸拼贴，红线沿台阶、经幡和水鸟的尾波穿过画面](previews/stitched-memories.jpg)](previews/stitched-memories.jpg) | [![海边的猫与午饭，从两张照片到三种绣法、写实厚绣和自由版](previews/pocketful-of-days.jpg)](previews/pocketful-of-days.jpg) |
| **把一段旅程串起来。** 从照片里剪出风景，用留白和红线连成图集。可做合景封面和月历。 | **把日常的小事绣在一起。** 用厚实的针脚留下毛色、咬痕和磨损。可选布面散绣、镂空绣片或布口袋。 |

## 先试一张

选能读照片、能生成图片的工具。点开上方的作品名可以看详细用法。预览图仅供参考，使用时只需自己的照片。

- **记忆的针脚**　[复制免安装口令](skills/stitched-memories/README.md#先试一张)，和照片一起发到聊天框。
- **口袋里的日子**　把 [SKILL.md](skills/pocketful-of-days-skill/SKILL.md) 和照片一起上传，告诉它「用雾蓝色的布，留住猫并拢的白爪」。

## 安装喜欢的那一个

[下载仓库 ZIP](https://github.com/IrisLiiii/photo-skills/archive/refs/heads/main.zip)，解压后打开 `skills/`。选 **`stitched-memories`** 或 **`pocketful-of-days-skill`**，把选中的整个文件夹导入工具。如果工具只收 ZIP，就单独压缩这个文件夹再上传。

在 Codex 项目中，也可以把选中的文件夹放入项目的 `.agents/skills/`。喜欢用命令行的话，在项目目录里任选一条执行。

```sh
npx skills add IrisLiiii/photo-skills --skill stitched-memories -a codex
```

```sh
npx skills add IrisLiiii/photo-skills --skill pocketful-of-days-skill -a codex
```

上传照片后，可以这样说。

> 用 $stitched-memories 按上传顺序横向串联。雪山和倒影要对齐，最后做一张写着 2026 的封面。

> 用 $pocketful-of-days-skill 把这一周的早餐绣在一块布上。周五那颗咬了一口的桃子，请留着。

只有精确合成和检查跨页接缝时才需要 [Node.js 和 sharp](skills/stitched-memories/README.md#精确对齐红线)。两个 Skill 可以独立使用。
