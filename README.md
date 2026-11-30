# Godslayer Layout Studio · 弑神计划车辆布局设计台

一款可以离线使用的中英文车辆布局计算器。以 2010 年东风标致 207 两厢为起点，也可以建立自己的车辆档案。把原车设为 A、改装设为 B，观察换动力布局、加宽轮距或减轻簧下质量后，三维质心、前后轴荷和四轮轮荷如何变化。

**[获取单文件 HTML / Get the standalone HTML](https://github.com/xymooner/godslayer-layout-studio/blob/main/index.html)** · [备用 ZIP / ZIP alternative](https://github.com/xymooner/godslayer-layout-studio/raw/refs/heads/main/downloads/Godslayer-Layout-Studio.zip)

打开 HTML 文件页，在文件工具栏右上角点 **↓ Download raw file**，然后双击下载好的 **index.html**。只需这一个文件。

On the file page, click the **↓ Download raw file** button above the code, then double-click **index.html** in your Downloads folder. No extraction or installation is required.

**第一次使用？** [中文操作指南](docs/USER_GUIDE.zh-CN.md) · [English user guide](docs/USER_GUIDE.en.md)。跟着 207 示例，先试四只轮圈各轻 1 kg，再比较加宽轮眉与增加后轮距。离线页面的工作区标签上方也可以展开快速指南。

### 从一个改动开始

1. 打开本地的 **index.html**。右上角的 **中文 / English** 可以随时切换。
2. 在「车辆档案」录入车型、轴距、前后轮距和已有的称重数据。在「布局对比」选择 A 和 B 的驱动布局，可比较 FF、FR、前置四驱和 MR。
3. 想只试宽体，可以让 A、B 保持相同布局，把 B 的后轮距从 1,430 mm 调到 1,470 mm，再看「制动与轮荷」中的后轴内外轮。轮眉加宽量和轮距是两个独立输入。想试轻轮圈，可在「改装前后」只改簧下质量。
4. 在「布局对比」查看估算参数的敏感性，再用「版本车库」保存方案或导出 JSON。草稿保存在当前浏览器，分享时可主动导出。

### 模型边界

制动与弯道工况给出准静态轮荷估算。动力总成、质心高度和车架等效刚度的输入会影响结果。敏感性分析展示所选估算范围内采样得到的变化，轮荷的变化不能直接换算成圈速。718 参考布置及其他尺寸的资料链接可在相应页面查看。

### English

Compare a stock car and a proposed modification, starting with the Peugeot 207 example or your own vehicle. The studio supports front-engine FWD, front-engine RWD and AWD, and mid-engine RWD. You can change engine orientation and component positions, isolate track width or unsprung mass, and compare center of gravity, axle loads, yaw inertia and quasi-static wheel loads under braking and cornering.

Open the saved HTML file in a browser and select **English** at the top right. The quick guide sits above the workspace tabs. To try one change, keep the same drivetrain in A and B, increase only B’s rear track by 40 mm, and inspect the inner and outer rear wheel loads. Use the sensitivity panel to see which estimated inputs matter. Save a version in the garage or export it as JSON to share.

### 开发 / Development

[下载整个源码仓库 / Download the source archive](https://github.com/xymooner/godslayer-layout-studio/archive/refs/heads/main.zip). The standalone [index.html](index.html) includes its scripts and styles. Edit the modules and template in [src](src/), then use Node.js 18 or later. No package installation is required.

```sh
node build.mjs           # Rebuild index.html and the downloadable offline ZIP
node build.mjs --check   # Check both the standalone HTML and offline ZIP
node --test test/studio.test.cjs
node build.mjs --site    # Generate static pages with direct workspace links in dist/
```

The model files cover component mass properties, drivetrain architecture, wheel loads, tire contact estimates and input sensitivity. Interface translations live in the four `src/en-*.js` dictionaries with `src/i18n.js` handling language switching.
