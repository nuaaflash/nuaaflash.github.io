# Shelhan 的博客

直接打开 index.html 预览。HTML 和 RSS 已生成，GitHub Pages 可直接托管。无需安装依赖。

## 发布文章

在 posts 中新增一个以小写英文和短横线命名的 .md 文件，文件名就是页面路径。请避开 index、archive、about 和已有文件名。图片、视频都放在 assets 目录。文件开头连续四行分别写日期、标题、封面文件名和摘要，空一行后写正文。

    2026-12-26
    我的新文章
    cover.jpg
    一句话介绍文章内容。

    第一段正文。

    ## 小标题

    下一段正文。

生成器仅支持空行分段、二级标题和单独成段的视频引用。录屏文件在摘要后紧接两行，分别写 MP4 文件名和显示时长，即可发布独立录屏。再加一行视频封面文件名，并在正文中另起一段写 [video]，就能将录屏合并进文章，参考 posts/s65.md。圣诞游戏入口和详情页见 posts/santa.md 与 santa/。

## 生成和检查

运行 node build.mjs 后打开 index.html，检查桌面和手机布局。修改文件名或删除内容时，一并删除对应的旧 HTML。发布时将源文件、素材和生成的 HTML、feed.xml 一同提交。默认使用 nuaaflash.github.io，自定义域名读取自 CNAME，更换域名后请重新生成。

个人资料及页面模板在 build.mjs，样式在 style.css，搜索和筛选在 app.js。游戏资源和第三方声明都在 santa 目录内。
