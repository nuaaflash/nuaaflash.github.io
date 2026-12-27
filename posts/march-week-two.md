2018-03-16T13:51:36+08:00
3 月第二周工作日总结
march.jpg
博客终于搭好了。接下来几天，我在 Android Studio 和 PyCharm 之间来回切换，一边和返回键较劲，一边让抽样算法跑起来。

## 星期天，博客终于搭好了

[上次说要搭博客](android-first-app.html)。我一开始用 `gem install jekyll` 安装 Jekyll，一直报错。花了一整天，能想到的办法都试了一遍，还是没装上。

星期天照着 [Hanuman 模板](https://github.com/samanyougarg/hanuman)作者写在 README 里的步骤做了一遍，Jekyll 和模板居然一起装好了。

## 周一，给博客挂上中文域名

注册了一个中文域名，想把它指向我的 GitHub Pages。我直接把中文域名写进 `CNAME` 文件，没成功。后来才知道，得先用 [Punycode 转换工具](http://www.webmasterhome.cn/tool/punycode.asp)把域名转成 ASCII 形式。

我照着[当时找到的教程](http://0xng.com/2016/06/13/将中文域名解析到gitHubPages/)，又把域名的 A 记录指向了 `192.30.252.153`。

> 旧文整理注：这里的 IP 是 2018 年的配置记录，请勿照抄。

## 周二，按返回键怎么又回到了首页？

今天把「互联网+」比赛项目的安卓 App 前端整体布局搭好了。底下是类似微信、QQ、支付宝的切换栏，用了 [LuseenBottomNavigation](https://github.com/armcha/LuseenBottomNavigation)。顶部的搜索栏用了 [MaterialSearchBar](https://github.com/mancj/MaterialSearchBar)，中间的列表直接用 `ListView`。

点底部的按钮，几个主页面都能切换。可切换完再按返回键，本来想退回手机桌面，结果又回到了刚才点过的那个主页面。

这个问题困扰了我一下午。我恶补了一遍 Activity 的跳转和各种标志位，Bug 还是没修好。

晚上报名参加了学长公司的内推。投好简历，填完信息，就去看科创项目的参考论文了。

## 周三，例会上领到了抽样任务

今天有课，剩下的时间继续读论文，给晚上的例会做准备。

导师把「不确定性传播」模块的实现工作分给了我们。这周先把一种抽样算法做出来，作为「抽样方法」子模块的例子。选定的是[拉丁超立方抽样（LHS）](https://www.zhihu.com/question/24187158)。

另外还得做两个子模块。用户在「试验设计」里选择抽样方法，拿到抽样结果后，再由「试验方案生成」把结果输出成一份试验方案。生成方案这一步也归「试验设计」管理。

晚上还报了华为的网络技术大赛，想借这个机会学点云计算。

## 周四，换个编辑器，接着解决前天的问题

早上找到了一份 [LHS 算法的 Python 实现](https://blog.csdn.net/xiaosebi1111/article/details/48653675)。打开 PyCharm → 新建项目 → 复制粘贴 → 运行 → 报错，一气呵成。

仔细一看，原来是没装 NumPy。打开命令提示符，敲了 `pip install numpy`，装完再运行，还是一模一样的报错。

在伟大的搜索引擎的帮助下，我才发现，命令行里装好的包，PyCharm 项目用的虚拟环境里却没有。照着[这篇文章](https://www.linuxidc.com/Linux/2018-03/151117.htm)处理好依赖，又提示缺 Matplotlib。

这回在命令行里用 pip 装、在 PyCharm 里装，我都没装成。找了一下午解决办法，一无所获。

于是我又打开了 Android Studio。

上次试过的 `Intent.FLAG_ACTIVITY_TASK_ON_HOME` 没能解决问题，这回找到了一个[响应返回键退回桌面的办法](https://blog.csdn.net/woshizisezise/article/details/47423057)。

接着把长得一模一样的主页面和法律条文页面合并了，调了配色，又给具体的条文和案例加上详情页。现在点列表里的某一项，就把它在列表中的位置当作参数传给下一个页面。

## 周五，终于跑起来了

今天上完课，我又回来装 Matplotlib。伟大的搜索引擎终于给我带来了一位手持火种的普罗米修斯——[《Matplotlib 及其依赖的包安装方法》](https://blog.csdn.net/luminganan/article/details/51322234)。

装好以后，照着昨天那篇讲 PyCharm 虚拟环境的文章，又解决了后续的报错。周四早上找到的 LHS 代码终于跑起来了。我又把它改成了面向对象的写法。

之后的时间，我写下了这篇工作学习总结。

补记：推送这篇日志的时候又发现一个问题。如果没把时区设成 `+08:00`，明明把发布时间填成了现在，刚写好的文章却发不出来。
