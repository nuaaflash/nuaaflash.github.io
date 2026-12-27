2018-03-09T17:42:32+00:00
重新入门 Android 开发
android.jpg
翻出一部尘封了一年的旧手机，跑通了第一个 Android 应用。写着写着，又决定给自己搭个博客。

假期里我试过写安卓应用。那时候在 GitHub 上找了个开源通讯录，改了改，企图做个记账 App。结果只做出了新增和查找，就搁置了。

现在参加了一个比赛，需要做个 App，正好借这个机会督促自己系统地学一遍 Android 开发。我找来的教材是 [《Android 官方培训课程中文版》v0.9.7](http://hukai.me/android-training-course-in-chinese/index.html)。

## 第一个 App，先遇到第一个 Bug

今天学第一章「建立第一个 App」。刚创建项目，控制台就给了我这么一句话。

`Error:com.android.tools.aapt2.Aapt2Exception: AAPT2 error: check logs for details`

照着 [Treehouse 社区里的办法](https://teamtreehouse.com/community/errorcomandroidtoolsaapt2aapt2exception-aapt2-error-check-logs-for-details)，我在 `gradle.properties` 里加了一行。

`android.enableAapt2=false`

这下项目总算建好了。

> 旧文整理注：这行配置记录的是 2018 年那次构建的临时处理办法，仅供回顾。

## 密码忘了，还好能用指纹

接着我翻出了那部办电信入网时送的安卓手机。尘封了一年，密码早忘了，还好能用指纹解锁。

上学期为了跑「跳一跳」的 Python 脚本，我已经装好了 ADB。假期里借爸妈的手机做测试时，其他东西也装得差不多了。

我照着教程写好 Hello World，又加了一个文本框和一个按钮，跟着改了几个 XML 和 Java 文件。

按我今天的理解，布局 XML 管界面长什么样，创建 Activity 时生成的 Java 文件管点了按钮以后做什么。界面上要显示的文字还要单独放进 `strings.xml`。教程说，这样以后改起来方便，做本地化也省事。

## 把一句话送到第二个页面

接下来要用 Intent 打开一个新页面，把刚才在文本框里输入的消息带过去。偏偏到了新建 Activity 这一步，我的 Android Studio 和教程里长得不一样。

找不到教程里的 Blank Activity，我先选了 Basic Activity。一运行，崩了。

后来查到应该选 Empty Activity。跟着教程改完，Java 文件里又找不到布局中 `@+id/content` 对应的 `R.id.content`。我还以为是编译器出了问题，重启了一下 Android Studio，居然就好了。

总算写出了 My First App！

## 博客明天再建

写完以后特别想把这件事记下来。忽然想起平时看过的一些博客，还有好朋友的博客。我决定从今天开始，也用博客记下每天的学习和工作。以后翻起来，应该会很有成就感吧。

我在腾讯云的域名因为没备案，解析被停了，所以打算把个人博客搭在 GitHub 上。

今天已经做了不少事情，待会儿约了朋友出去玩，博客明天再建。

今天的日志就先写在本地的 Markdown 文件里吧。说实话，我对 Markdown 还不太熟，但已经觉得它用起来很舒服。比 Word 舒服多少倍呢？大概就是两个文件名的长度相除那么多倍。

接着读 [3 月第二周工作日总结](march-week-two.html)
