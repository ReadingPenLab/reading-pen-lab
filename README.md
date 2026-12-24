# Reading Pen Lab · 点读笔实验室

**点读笔兼容性研究｜格式转换、固件分析与音频适配**

v0.5.0 · [PolyForm Noncommercial 1.0.0](LICENSE) · 源码公开，限非商业用途及许可列明的其他用途 · 独立研究，未经厂商背书。

这里记录点读笔如何识别书号、响应点码和播放音频。你可以用虚拟样例复现故障，也可以用内置工具只读检查特定布局的 BNL。仓库不提供绘本音频、成品点读包、固件或刷机工具。

Python 示例使用标准库，Node.js 示例建议使用 Node.js 22 或更高版本。可选的 `--reader` 会在本机执行指定模块的代码，只加载你已审核并信任的模块。

## [先扫目标点读包，再决定是否放宽码位](docs/xiaohou-firmware.md)

把要读的书放在一起。先核对每本书的正文范围，再把整批最大末码与设备能力比较。切书后只接收当前书的有效小码。

```sh
node tools/scan.cjs fixtures/ranges.json
```

上面是虚拟样例。对于本案例写出的 Ver03 双通道 BNL，可直接运行以下命令。单本查看正文和全播，批量扫描还需可信的书号与整包摘要清单。详见[清单格式和适用范围](docs/xiaohou-firmware.md)。工具只出报告，不刷机。

```sh
node tools/bnl-inspector/index.cjs ./books/example.bnl
node tools/scan.cjs --catalog ./catalog.json ./books
```

使用者描述可复现的现象，开发者把它写成测试，其他人再用自己的设备核实。我们把每一步的证据和仍然未知的部分分开记录。

| 你想做什么 | 从这里开始 |
|---|---|
| 解决手里这支笔的问题 | [封面能读，内页没声](docs/reading-guide.md) · [人声带沙沙声](docs/audio-case.md) |
| 让 AI 复现一次排查 | [复制任务说明](AGENTS.md) · [查看虚拟音频参数](fixtures/audio-cases.json) |
| 贡献另一本书的实测 | [如何做对照](CONTRIBUTING.md) · [填写反馈](.github/ISSUE_TEMPLATE/listening.md) |

## 不用点读笔也能做的音质实验

```sh
python3 tools/audio_check.py fixtures/audio-cases.json
```

程序会从 6 条虚构记录中选出 2 条建议试听的记录，并标明缺少信息的样本。它只看参数，不读取音频、不判断真实听感，也不会改动文件。

## [封面能读，翻到里面怎么就没声了？](docs/reading-guide.md)

第一次来，建议先读这篇。我们用《某cat二级》里的一本书，讲清楚为什么 112 个内页位置只用了 57 段正文录音，为什么测完一本还得换一本试。文末有三个拿起笔就能做的小实验，不需要写代码。

## 从这里开始

1. [某cat二级案例](docs/big-cat.md)　从封面能读、内页失效追到开书和切书两个环节。
2. [格式观察与行为约定](docs/model.md)　读懂书号、点码、播放序列与音频引用。
3. [双路线验收](docs/verification.md)　用相同的虚拟书检验两个实现，区分结构、行为与硬件证据。
4. [来源、许可与发布边界](docs/rights.md)　区分项目代码、模板、音频和设备软件的权利。
5. AI 助手先读 [AGENTS.md](AGENTS.md)。

## 五分钟实验

在仓库根目录运行，使用 Python 3.9 或更高版本的标准库，无需联网、设备或真实绘本。

```sh
python3 -m unittest discover -s tests -v
python3 tools/compare.py fixtures/book.json fixtures/equivalent.json
```

第二条命令应显示 `MATCH`。两份样例使用不同的内部资源名，播放顺序相同。把第二份复制到仓库外，交换全播列表的前两项，再比较，程序应报告 `play_all` 差异并返回 1。

本版能复现点码查询、换书、容量边界和播放清单比对。样例只含虚构标识，没有声音。内置检查器已完成[24 本正文回读对照](docs/verification.md)，其他布局可接外部模块。仓库不生成 BNL 或固件。两条独立写出路线的对照和真机完整边界验证仍待完成。用 `node tests/range.test.cjs` 和 `node tests/inspector.test.cjs` 检查范围判断及读取器。

## 致谢与技术参考

感谢以下项目的作者和贡献者。运行本仓库自带的检查器和测试无需安装这些项目。

### 点读包格式与互操作

- [Thregren/reading-pen-converter](https://github.com/Thregren/reading-pen-converter) 的 PIYO 容器与 BNL 读写实现帮助我们核对 Ver03 文件结构。仓库外的私人转换程序使用了 v0.9.1 的 PenCore，本仓库未附带该组件。
- [jindroush/albituzka](https://github.com/jindroush/albituzka) 提供了跨设备研究资料，帮助我们理解 BNL 中点码、播放动作和音频资源之间的关系。

### 芯片架构与固件分析

- [talkingpen-inkwing/inkwing-core](https://github.com/talkingpen-inkwing/inkwing-core) 的指令资料和 CPU 模拟实现帮助我们理解 SONiX 芯片如何执行 S9KE 指令。
- [marian-m12l/s9ke-toolchain](https://github.com/marian-m12l/s9ke-toolchain) 的反汇编和模拟工具帮助我们区分程序指令与数据表，核对固件执行路径。

### 音频兼容性

在[人声沙沙声案例](docs/audio-case.md)中，我们使用 [PyAV](https://github.com/PyAV-Org/PyAV) 和底层的 [FFmpeg](https://github.com/FFmpeg/FFmpeg) 检查音频帧与声道参数，并通过 [lameenc](https://github.com/chrisstaite/lameenc) 调用 [LAME](https://lame.sourceforge.io/) 重新编码部分录音，供真机试听对照。

第三方材料的使用和再分发须分别核对原项目授权。详见[来源、许可与发布边界](docs/rights.md)。

## 贡献与使用

本项目的原创代码、配套文档、测试和虚拟样例统一采用 [PolyForm Noncommercial 1.0.0](LICENSE)。在许可范围内，可以学习、测试、修改和分享。分发时须附许可全文或其网址，并保留以下声明。

Required Notice: Copyright (c) 2026 Reading Pen Lab contributors

一般商业用途（例如将代码集成到收费转换服务）需要另行取得授权。许可对教育机构、慈善机构、公共研究机构等列明的组织另有规定，也包含专利许可、专利抗辩和免责条款。具体以英文许可全文为准。

许可不涵盖第三方代码、绘本、音频、点读包、设备固件或商标。请仅提交有权公开并按本项目许可授权的内容，提交前检查历史和附件。详见[贡献指南](CONTRIBUTING.md)。
