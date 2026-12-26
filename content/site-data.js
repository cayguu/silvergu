window.EF_CONTENT = {
  "site": {
    "host": "GH PAGES",
    "updated": "2026.12.16",
    "defaultGalleryDate": "2026.12.04"
  },
  "analytics": {
    "umami": {
      "enabled": true,
      "scriptUrl": "https://cloud.umami.is/script.js",
      "websiteId": "b5052d04-d67f-4457-acfe-d7648eae0625",
      "domains": "cayguu.github.io"
    }
  },
  "ocCards": [
    {
      "no": "OC.01",
      "cat": "造物",
      "title": "悬灯",
      "subtitle": "只有一节的传递链",
      "text": "内含蓝白色发光物的金属+玻璃造物。"
    },
    {
      "no": "OC.02",
      "cat": "人物",
      "title": "角色A",
      "subtitle": "达拉崩吧斑得贝迪卜多比鲁翁",
      "text": "没什么战斗能力，但是是个好辅助。"
    },
    {
      "no": "OC.03",
      "cat": "档案",
      "title": "第七号档案",
      "subtitle": "最难解的线索",
      "text": "七层档案柜里只有第七层塞满了文件，但没人能解出七号线索的含义。"
    },
    {
      "no": "OC.04",
      "cat": "人物",
      "title": "角色B",
      "subtitle": "昆图库塔卡提考特苏瓦西拉松",
      "text": "独行的刀。战力高，负责解决交界地\"不该出现的东西\"。"
    },
    {
      "no": "OC.05",
      "cat": "武器",
      "title": "传递链",
      "subtitle": "尾型-叁",
      "text": "传递链由三枚独立的造物组成，每一枚造物称为一“节”。"
    }
  ],
  "posts": [
    {
      "id": "AI lession 00.07",
      "title": "AI开发中的Docker_手搓代码00.07",
      "date": "2026.12.25",
      "category": "笔记",
      "readTime": "约 18 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "用 Dockerfile 构建带 CUDA 与 PyTorch 的 AI 镜像，配置 NVIDIA Container Toolkit 与数据卷，再用 Docker Compose 编排推理服务与向量数据库。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "> 镜像是可复现的环境，容器是一次性的运行：把配方写进 Dockerfile，把状态留在卷里。\n\n## 学习目标\n\n- 从一个 Dockerfile 构建带 CUDA、PyTorch 和各种 AI 库的 GPU 镜像\n- 把宿主机目录挂载为卷（volume），让模型、数据集和代码在容器重建后依然保留\n- 配置 NVIDIA Container Toolkit，把 GPU 暴露进容器\n- 用 Docker Compose 编排多服务 AI 应用（推理服务器 + 向量数据库）\n\n## 问题背景：\n\n你在自己的笔记本上用 PyTorch 2.3、CUDA 12.4、Python 3.12 训练了一个模型。你同事用的是 PyTorch 2.1、CUDA 11.8、Python 3.10。你的模型在他机器上崩了。但你的 Dockerfile 在两边都能跑。\n\nAI 项目是依赖噩梦。一个典型的技术栈包括 Python、PyTorch、CUDA 驱动、cuDNN、系统级 C 库，还有像 flash-attn 这种需要精确编译器版本的特殊包。Docker 把这一切打包成一个镜像，在哪都跑得一模一样。\n\n## 理论学习\n### 为什么AI项目更需要Docker？\n\nDocker 把代码、运行时、库和系统工具包进一个叫**容器（container）** 的隔离单元。AI 项目尤其需要它，有三个原因：\n\n1. **GPU 驱动很脆弱**：CUDA 12.4 的代码跑不动 CUDA 11.8。Docker 把 CUDA 工具包隔离在容器内部，同时通过 NVIDIA Container Toolkit 共享宿主机的 GPU 驱动。\n2. **模型权重很大**：7B 模型在 fp16 下就是 14 GB，不想每次重建都重下。Docker 卷让你从宿主机挂载 `models` 目录。\n3. **多服务架构很常见**：真实 AI 应用不只是一个 Python 脚本，而是推理服务器 + 给 RAG 用的向量数据库 + 可能的 Web 前端。Compose 一条命令全部编排起来。\n\n![Docker的作用](assets/posts/00.07-docker-1.png)\n\n### 容器 vs. 虚拟机\n\n|     | 容器                        | 虚拟机                     |\n| --- | ------------------------- | ----------------------- |\n| 内核  | **共享宿主机内核**，只隔离进程、文件系统、网络 | 每个 VM 跑完整客户机 OS + 自己的内核 |\n| 启动  | 秒级                        | 分钟级                     |\n| 体积  | 镜像几百 MB ~ 几 GB            | 几 GB ~ 几十 GB            |\n\n### 五个核心概念\n\n这五个词**不是平级排开的五样东西**，而是「一条时间线 + 两个配件」：\n- **时间线**：`Dockerfile`（输入） →（build）→ `Image`（产物） →（run）→ `Container`（运行态）\n- **两个配件**：`Layer` 是 Image 的内部结构；`Volume` 是 Container 运行时外接的存储\n\n| 词                 | 是什么                            | 类比                 |\n| ----------------- | ------------------------------ | ------------------ |\n| **Dockerfile**    | 文本文件，逐行写「装什么」。每条指令都会创建一个可缓存的层。 | 配方                 |\n| **Image（镜像）**     | 按配方做好的**只读成品**，静态、可复制          | 封好的预制菜盒 / 安装包      |\n| **Container（容器）** | Image 跑起来的**一个实例**，可写、可删       | 拆盒端上桌的那盘菜 / 运行中的程序 |\n| **Layer（层）**      | Image 由多条指令生成的层叠成，未变的层复用缓存     | 菜盒里分格封装的工序         |\n| **Volume / 挂载**   | 把宿主机目录映射进容器，容器删了数据还在           | 外接硬盘               |\n\n![镜像的概念](assets/posts/00.07-docker-2.png)\n\n**三组最容易混的区分**\n1. **Dockerfile ≠ Image**：前者是配方文本，后者是执行配方得到的成品。改了 Dockerfile **不会**自动改变已有 Image，必须重新 `docker build`。同一份 Dockerfile 可以 build 出多个不同标签的 Image。\n2. **Image ≠ Container**：Image 是静态只读模板，Container 是动态运行实例。同一个 Image 可以 `docker run` 三次，得到三个互不干扰的容器；`docker rm` 删掉容器，Image 还在。如果写过 Python：**Image 相当于「类」，Container 相当于「对象」**。\n3. **Layer 和 Volume 不在主链上**：Layer 解释「Image 内部怎么拼、为什么二次构建快」；Volume 解释「容器里的数据怎么活过容器删除」。\n\n> **Layer 缓存的实际意义**：改了 Dockerfile 第 3 行，第 1、2 行对应的层直接复用缓存，只重跑第 3 行之后——所以「把不常变的依赖放前面、常改的代码放后面」是加快构建的关键。\n\n### 宿主机、挂载与权限\n\n**「宿主机」** 是相对「容器」而言的，指**容器外面那台真实运行 Docker 的环境**（英文 host，宿主的宿）；「宿主机目录」就是容器外面你真实能看到的文件夹。\n对应到你的环境：\n\n| 说法                 | 实际路径                                                   |\n| ------------------ | ------------------------------------------------------ |\n| 宿主机目录 `~/models`   | WSL Ubuntu 里的 `/home/你的用户名/models`                     |\n| 宿主机目录 `$(pwd)`     | 当前所在的课程仓库 `/home/你的用户名/ai-engineering-from-scratch-zh` |\n| 宿主机目录（Windows C 盘） | WSL 里是 `/mnt/c/...`                                    |\n| 容器内部目录             | `/workspace`、`/models`（容器自己的临时文件系统）                    |\n\n> `-v 宿主机目录:容器目录` 就是把「外面的文件夹」接进「容器里的某个位置」，两边看到的是同一份文件；容器重建或删除，外面的文件依然在。\n### 为什么学完 `.venv` 还要学 Docker？\n\n| 层                | 隔离什么                                                    | 你的现状              |\n| ---------------- | ------------------------------------------------------- | ----------------- |\n| `.venv`（第 1、6 课） | 只隔离 **Python 包**；系统库、Python 版本、CUDA 都还是宿主机的             | 已在用，阶段 0 够用       |\n| **Docker（本课）**   | 隔离 **整个用户态**：Ubuntu 版本、系统 C 库、Python 版本、CUDA、PyTorch、代码 | 要把环境交给别人 / 上服务器时用 |\n**不是替代关系**：容器里照样可以有 `.venv`，只是通常没必要（镜像本身已经是隔离环境了）。你之前在 WSL 里遇到的 `No module named pip`、`torch cu124` 装不上等问题，在 Docker 里是用「选对基础镜像 + 写进 Dockerfile」来解决的。\n### AI 里常见的容器模式\n- 开发容器（Dev Container） \n\t- 完整工具链。编辑器支持。Jupyter。调试工具。 \n\t- 用于开发和实验阶段。 \n- 训练容器（Training Container） \n\t- 极简。只有训练脚本和依赖。 \n\t- 跑在 GPU 集群上。没有编辑器，没有 Jupyter。 \n- 推理容器（Inference Container） \n\t- 为服务而优化。镜像小。冷启动快。 \n\t- 生产环境里跑在负载均衡器后面。\n### 基础镜像怎么选？\n\n基础镜像就是 Dockerfile 第一行 `FROM` 的起点，决定容器里预装了什么：\n\n| 镜像                                              | 包含什么                     | 大小      | 适合谁                                       |\n| ----------------------------------------------- | ------------------------ | ------- | ----------------------------------------- |\n| `nvidia/cuda:12.4.1-devel-ubuntu22.04`          | 完整 CUDA 工具包 + `nvcc` 编译器 | ~4 GB   | 要从源码编译 flash-attn、bitsandbytes（**原教程选的**） |\n| `nvidia/cuda:12.4.1-runtime-ubuntu22.04`        | 只有 CUDA 运行时，无编译器         | ~1.5 GB | 只跑预编译好的模型                                 |\n| `pytorch/pytorch:2.6.0-cuda12.4-cudnn9-runtime` | CUDA 之上预装 PyTorch        | ~6 GB   | 想跳过装 PyTorch                              |\n| `python:3.12-slim`                              | 纯 CPU，无 CUDA             | ~150 MB | **你**：CPU 推理、轻量工具                         |\n`devel` 和 `runtime` 的差别就是「带不带编译器」；`slim` 为瘦身不带 `curl`、`wget` 等系统工具，所以后面验证 Qdrant 时不能用 `curl`，要用 Python 自带库。\n## 动手构建：CPU版\n本笔记没有整理原教程中GPU版的操作。\n![路线图总览](assets/posts/00.07-docker-4.png)\n### 1. 安装 Docker\n#### WSL2用户\n在 WSL2 里，官方推荐走 **Docker Desktop + WSL2 后端**，而且**装之前不要在 WSL 里单独装 Docker Engine / CLI，会冲突**。\n1. Windows 侧下载 [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop/)（AMD64，即x86_64 版）并安装；安装界面选 **Per-user**（默认，不用管理员权限），后端选 **Use WSL 2 instead of Hyper-V**（默认）。首次启动需接受许可协议（个人/小企业免费）。\n2. 启动 Docker Desktop → Settings → Resources → WSL Integration：勾上 Enable integration with my default WSL distro，并把 Ubuntu 的开关也打开。\n3. **回到 WSL Ubuntu 终端**验证：\n```bash\ndocker --version        # 看版本\ndocker run hello-world  # 拉一个极小的测试镜像跑起来，能打印欢迎信息说明 Docker 引擎工作正常。\n```\n`docker run hello-world` 的完整流程是：先查本地有没有这个镜像 → 没有就自动去 Docker Hub 下载 （需要魔法）→ 下载完启动容器。\n所以第一次运行这条命令的时候会显示`Unable to find image 'hello-world:latest' locally`。等几秒到几十秒让它拉完（hello-world 只有十几 KB，通常很快），接下来应该出现：\n```text\nlatest: Pulling from library/hello-world\n... Pull complete\nHello from Docker!\n...\n```\n> 为什么这么绕：Docker Desktop 本体在 Windows 上跑，但通过 WSL2 集成把 `docker` 命令接进了你的 Ubuntu 发行版。所以你**安装点在 Windows，命令仍在 WSL 里敲**——和第一课 NVIDIA 驱动装 Windows、WSL 里跑 `nvidia-smi` 完全同构。 \n> 若 `docker: command not found`：先确认 Docker Desktop 已启动，再检查 WSL Integration 开关；装完 Docker Desktop 时若 WSL 已在运行，执行一次 `wsl --shutdown`（Windows PowerShell）再重开 Ubuntu。\n\n#### VS Code 插件\nMicrosoft 官方的 Container Tools 扩展（ms-azuretools.vscode-containers），作用是给 VS Code 加 Dockerfile 语法高亮、补全和左侧的镜像/容器管理面板，方便编辑 Dockerfile.cpu 和查看构建好的镜像。\n但它不是本课的必需项。\n\n### 2. 安装 NVIDIA Container Toolkit（带 NVIDIA GPU 的 Linux）\n这段是给**原生 Linux + NVIDIA 显卡**机器装「Docker 的 GPU 桥」的。==macOS 和 Windows（WSL2）用户可以跳过==；Docker Desktop 在这些平台上用不同的方式处理 GPU 透传。==只有CPU也是整步跳过==，没有 GPU 可暴露给容器，装 NVIDIA Container Toolkit 没有意义。\n```bash\ndistribution=$(. /etc/os-release;echo $ID$VERSION_ID)\ncurl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | sudo gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg\ncurl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \\\n    sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \\\n    sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list\n\nsudo apt-get update\nsudo apt-get install -y nvidia-container-toolkit\nsudo nvidia-ctk runtime configure --runtime=docker\nsudo systemctl restart docker\n```\n测试容器内的 GPU 访问：\n```bash\ndocker run --rm --gpus all nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi\n```\n如果你看到了自己的 GPU 信息，说明 toolkit 正常工作。\n### 3. 理解基础镜像（详见“理论学习”）\n### 4. 为AI开发写 Dockerfile、构建并运行\n\n本步骤是以 python:3.12-slim 这个现成的基础镜像为起点，用自己写的 Dockerfile.cpu 往上加层（装 CPU 版 PyTorch、装 AI 库、设工作目录和启动命令），用 docker build 产出属于你自己的 ai-dev-cpu 镜像。\n\n因为课程仓库里现成的 `phases/00-setup-and-tooling/07-docker-for-ai/code/Dockerfile`是CUDA 版，不适用于CPU机器，所以需要在 `~/ai-engineering-from-scratch-zh/` 下新建 `Dockerfile.cpu`（放在仓库根目录即可，方便挂载代码）。\n\n#### （1）创建Dockerfile\n创建文件或复制课程文件并修改：\n- **VS Code（推荐，已连 WSL）**：左侧资源管理器里在仓库根目录右键 → 新建文件 → 命名 `Dockerfile.cpu` → 粘贴下面代码 → `Ctrl+S` 保存。\n- **WSL 终端**：`cd ~/ai-engineering-from-scratch-zh && nano Dockerfile.cpu` → 粘贴 → `Ctrl+O` 回车保存 → `Ctrl+X` 退出。\n```dockerfile\nFROM python:3.12-slim\n\nENV PYTHONUNBUFFERED=1\nENV PIP_NO_CACHE_DIR=1\n\nRUN python -m pip install --no-cache-dir \\\n    torch torchvision torchaudio \\\n    --index-url https://download.pytorch.org/whl/cpu\n\nRUN python -m pip install --no-cache-dir \\\n    numpy pandas scikit-learn matplotlib jupyter \\\n    transformers datasets accelerate safetensors\n\nWORKDIR /workspace\nEXPOSE 8888\nCMD [\"python\"]\n```\n和原教程的对应关系：\n\n| 原版（CUDA）                           | CPU 版                           | 原因                                               |\n| ---------------------------------- | ------------------------------- | ------------------------------------------------ |\n| `nvidia/cuda:12.4.1-devel` (~4 GB) | `python:3.12-slim` (~150 MB)    | 没 GPU，不需要 CUDA 和编译器                              |\n| apt + deadsnakes + get-pip 三大段     | 全删                              | 官方 Python 镜像自带 Python 3.12 和 pip                 |\n| `torch==2.6.0+cu124` + cu124 源     | `torch ... --index-url .../cpu` | 和 00.01 课 CPU 机器装 PyTorch 同一条；不误下几 GB CUDA wheel |\n| `VOLUME [...]`                     | 省略                              | 靠 `-v` 显式挂载更清楚，见第5步                              |\n\n**为什么dockerfile里的包没带版本号？**\n\nDockerfile 的核心工作确实是下载并安装包，但它的完整职责是「**声明一个完整环境**」：选操作系统底座 → 装依赖 → 设工作目录、端口和默认启动命令。`docker build` 一次得到镜像，之后 `docker run` 就能秒起一个一模一样的环境。\n\n不写版本号表示每次 build 装「当前最新兼容版」：写法简单，但**不保证可复现**。原教程只对 `torch==2.6.0+cu124` 钉了版本，因为 CUDA 版 torch 必须和基础镜像的 CUDA 12.4 精确匹配，不能乱装；其余库它为了简洁也没钉。CPU 版不需要 `+cu124` 后缀，所以索性都没写。\n\n| 阶段           | 版本是否确定                               |\n| ------------ | ------------------------------------ |\n| build 那一刻    | 不钉版本 → pip 解析「当前最新兼容版」               |\n| build 完成后的镜像 | 装进去了什么版本就冻结了，运行时不会变，把这个镜像发给别人也是同一套版本 |\n#### （2）`docker build` 构建镜像\n构建（在仓库根目录执行，需要魔法）：\n```bash\ncd ~/ai-engineering-from-scratch-zh\ndocker build -t ai-dev-cpu -f Dockerfile.cpu .\n```\n`-f Dockerfile.cpu` 告诉 Docker 读哪个文件；`.` 是构建上下文（把当前目录传给 Docker）；`-t ai-dev-cpu` 给产出的镜像起名字。\n首次会下载基础镜像和 PyTorch CPU 版，需要几分钟；**以后只改代码的层会命中缓存，很快**。\n\n> 构建成功后，你得到的是一个**只读镜像**（`docker images ai-dev-cpu` 能看到它），还没跑起来。\n\n#### （3） 一次性验证：镜像能不能用\n\n先建目录，再启动容器验证（**注意去掉 `--gpus all`**）：\n```bash\nmkdir -p ~/models ~/datasets\ndocker run --rm -it \\\n    -v $(pwd):/workspace \\\n    -v ~/models:/models \\\n    ai-dev-cpu python -c \"import torch; print(f'PyTorch {torch.__version__}, CUDA: {torch.cuda.is_available()}')\"\n```\n\n| 片段                     | 在干嘛                                    |\n| ---------------------- | -------------------------------------- |\n| `docker run`           | 用镜像启动一个容器（第一次从 Image 变成 Container）     |\n| `--rm`                 | 容器退出后自动删除，适合一次性验证，不留垃圾                 |\n| `-it`                  | 交互式终端，能实时看到输出                          |\n| `-v $(pwd):/workspace` | 把当前仓库目录挂进容器 `/workspace`，容器里能读到你的代码    |\n| `-v ~/models:/models`  | 把宿主机 `~/models` 挂进容器 `/models`，以后放模型权重 |\n| `ai-dev-cpu`           | 用哪个镜像启动                                |\n| `python -c \"...\"`      | 覆盖镜像默认的 `CMD [\"python\"]`，只执行这一句检查代码后退出 |\n预期输出 `PyTorch 2.x.x, CUDA: False`——CPU 机器的正确结果。原教程那句 `docker run --rm -it --gpus all ...` 在你机器上会报 `could not select device driver \"\" with capabilities: [[gpu]]`，原因就是没有 GPU。\n\n**先建目录的原因：**\n> 先分别创建存放模型权重和数据集的两个路径，然后把宿主机目录挂载进容器中。如果目录不存在，Docker 会**以 root 身份自动创建**它，你之后用普通用户往里放模型就可能 `Permission denied`。\n\nLinux 里每个文件/目录都有「属主」和权限位。mkdir 由谁执行，新目录的属主就是谁。你在 WSL 终端里是普通用户（uid 1000），自己 mkdir ~/models，属主就是 username，你自然能读写。\n\ndocker run -v ~/models:/models 时，如果宿主机上 ~/models 不存在，Docker 的后台服务（daemon）会先替你把它建出来。而 daemon 是 root 身份运行的，于是新建的目录属主就是 root:root，权限通常是 755\n**含义是**：root 能写，其他人只能读和进入，不能写。你在 WSL 里是普通用户，往里放模型文件（或让容器里的程序下载权重到这个目录）就会被拒 → Permission denied。\n#### （4）长期运行：在容器里跑 Jupyter\n\n上一条是「跑一句就退出」，这一条是**启动一个长期运行的 Jupyter 服务**，让你在 Windows 浏览器里写 notebook，但代码实际在**容器内部**执行（用镜像里的 Python/PyTorch，而非 WSL 的 `.venv`）。notebook 文件仍通过 `-v` 存在宿主机仓库里，容器关掉文件不丢。\n```bash\ndocker run --rm -it \\\n    -v $(pwd):/workspace \\\n    -v ~/models:/models \\\n    -p 8888:8888 \\\n    ai-dev-cpu jupyter notebook --ip=0.0.0.0 --port=8888 --no-browser --allow-root\n```\n- `jupyter notebook ...`：覆盖镜像默认 `CMD [\"python\"]`，改为启动 Jupyter 服务并保持运行（终端会一直停在这里，不是卡住）。\n- `--ip=0.0.0.0`：监听容器内所有网卡；只写 `127.0.0.1` 的话宿主机连不进来。\n- `-p 8888:8888`：把宿主机 8888 端口转发到容器 8888，浏览器才能访问。\n- `--no-browser`：容器里没有浏览器，别尝试自己打开。\n- `--allow-root`：容器默认以 root 运行，Jupyter 默认拒绝 root，故加此参数。\n- 终端会打印带 `token=...` 的 URL（如 `http://127.0.0.1:8888/tree?token=...`），复制到 **Windows 浏览器**打开即可；左侧文件列表里的 `/workspace` 就是你的课程仓库。\n- 用完在 WSL 终端按 `Ctrl+C` 停掉服务，因为带 `--rm`，容器随之自动删除，宿主机上的 notebook 文件仍在。\n\n和第 5 课的关系：notebook 文件还是同一个 `.ipynb`，只是**执行内核换了位置**——\n\n|                | 第 5 课（VS Code + `.venv`） | 这里（容器里跑 Jupyter）          |\n| -------------- | ------------------------ | ------------------------- |\n| notebook 文件存在哪 | WSL 课程仓库                 | 同一个 WSL 课程仓库（挂载进容器）       |\n| 代码由谁执行         | WSL `.venv` 的 Python     | 容器 `ai-dev-cpu` 里的 Python |\n| 好处             | 和你已有环境无缝衔接               | 环境由镜像固化，换机器/给队友一模一样       |\n\n### 5. 给数据和模型挂载卷\n卷挂载对 AI 工作至关重要。没有它，你那 14 GB 的模型下载会在容器停止时消失得无影无踪。\n-v 不是独立命令，它是 docker run 的一个参数，必须和 docker run 在同一条命令里。\n```bash\n# 挂载你的代码\n-v $(pwd):/workspace\n\n# 挂载一个共享的 models 目录\n-v ~/models:/models\n\n# 挂载数据集\n-v ~/datasets:/data\n```\n两种卷（原教程把它们统称为 volume，但你在终端排查路径时要分得清）：\n\n| 写法                      | 名称                | 特点                                             |\n| ----------------------- | ----------------- | ---------------------------------------------- |\n| `-v 宿主机路径:容器路径`         | bind mount（绑定挂载）  | 直接映射宿主机某个真实目录（上方三条）                            |\n| `volumes: qdrant_data:` | named volume（命名卷） | Docker 自己管理的存储区，不对应你看得见的目录；Compose 里 Qdrant 用它 |\n容器里读模型：\n```python\nfrom transformers import AutoModel\nmodel = AutoModel.from_pretrained(\"/models/llama-7b\")\n```\n`/models/llama-7b` 其实是宿主机 `~/models/llama-7b`。模型存在你宿主机的文件系统上，你想重建多少次容器都行，不用重新下载。\n\n**WSL 路径细节**：`~` 在 WSL 里指 `/home/你的用户名`，**不是 Windows 的 `C:\\Users\\你的用户名`**。想从 Windows 侧放模型进去，可用资源管理器地址栏 `\\\\wsl$\\Ubuntu\\home\\你的用户名\\models`，或从 WSL 里复制到 `/mnt/c/...`。建议先 `mkdir -p ~/models ~/datasets`，避免 Docker 自动创建成 root 所有、后续写入受限。\n### 6. 用 Docker Compose 跑多服务AI应用\n![compose作用](assets/posts/00.07-docker-5.png)\n**整体作用：从「一个容器」升级到「一套多服务应用」。** 第 4 步只造了一个 `ai-dev` 容器；真实 AI 应用（如 RAG）需要多个服务协同——开发/推理容器 + 向量数据库（+ 可能的 Web 前端）。Compose 把所有服务写进一个 YAML，一条 `up -d` 全部启动，一条 `down` 全部停止。\n\n它额外做三件事：\n1. **自动建共享网络**：容器间直接用**服务名**当主机名互访（`http://qdrant:6333`）。容器里的 `localhost` 只指自己，跨容器访问必须用服务名。\n2. **统一管理端口和卷**：`ports` 映射端口给浏览器，`volumes` 让数据跨重建存活。\n3. **复用第 4 步成果**：`ai-dev` 用 `image: ai-dev-cpu` 直接复用已构建好的镜像，和 `qdrant` 编排到一起。\n\n新建文件`~/ai-engineering-from-scratch-zh/docker-compose.cpu.yml`：\n```yaml\nservices:\n  ai-dev:\n    image: ai-dev-cpu  # 直接复用第 4 步已构建好的镜像，不再重新 build\n    volumes:\n      - .:/workspace\n      - ${HOME}/models:/models\n      - ${HOME}/datasets:/data\n    ports:\n      - \"8888:8888\"\n    stdin_open: true\n    tty: true\n    command: jupyter notebook --ip=0.0.0.0 --port=8888 --no-browser --allow-root\n\n  qdrant:\n    image: qdrant/qdrant:v1.12.5\n    ports:\n      - \"6333:6333\"\n      - \"6334:6334\"\n    volumes:\n      - qdrant_data:/qdrant/storage\n\nvolumes:\n  qdrant_data:\n```\n相比原版改了三处：删掉整个 `deploy` GPU 块、`Dockerfile` 指向 `Dockerfile.cpu`、修好两条挂载路径。\n\n> **为什么用 `image:` 不用 `build:`**：只写 `build:` 时 Compose 会另起镜像名重新构建，即使 `ai-dev-cpu` 已存在也不复用，且 BuildKit 解析 `FROM` 清单可能绕过镜像加速导致 `DeadlineExceeded`。等以后改了 `Dockerfile.cpu` 想让 Compose 重建，再改回 `build: { context: ., dockerfile: Dockerfile.cpu }`。\n\n在终端启动：\n```bash\ncd ~/ai-engineering-from-scratch-zh\ndocker compose -f docker-compose.cpu.yml up -d\n```\n- `-f docker-compose.cpu.yml`：指定配置文件（因为不叫默认的 docker-compose.yml）；\n- `-d`：后台运行；\n- 一次拉起两个容器：ai-dev（用第 4 步的 Dockerfile.cpu 构建，会命中缓存）和 qdrant（从 Docker Hub 拉 `qdrant/qdrant:v1.12.5`，仍需魔法）。\n\n验证与停止：\n```bash\ndocker compose -f docker-compose.cpu.yml ps                    # 看两个服务是否都在跑\ndocker compose -f docker-compose.cpu.yml exec ai-dev bash      # 进入 ai-dev 容器\npython -c \"import urllib.request; print(urllib.request.urlopen('http://qdrant:6333/collections').read().decode())\" # 看到 JSON 即成功\nexit\n\ndocker compose -f docker-compose.cpu.yml down      # 停止并删容器，但保留 qdrant_data 卷\ndocker compose -f docker-compose.cpu.yml down -v   # ⚠ 连 qdrant_data 卷一起删，数据清空\n```\n**为什么是 `http://qdrant:6333` 而不是 `localhost:6333`**：Compose 自动为所有服务建一个共享网络，每个服务名就是该网络里的主机名。容器里 `localhost` 指它自己，访问另一个容器要用服务名 `qdrant`。宿主机浏览器访问 Qdrant 则用 `http://localhost:6333`（靠 `ports` 映射）。\n\n### 7. AI工作里好用的 Docker 命令\n|   |   |   |\n|---|---|---|\n|命令|作用|注意|\n|`docker --version`|看版本|装完先跑|\n|`docker run hello-world`|验证引擎可用|首次会打印 `Unable to find image...`，正常|\n|`docker info \\| grep -A 5 \"Registry Mirrors\"`|查镜像加速是否生效|配完 `registry-mirrors` 后验证|\n|`docker images` / `docker images ai-dev-cpu`|列出镜像及大小|看镜像体积|\n|`docker ps`|列出运行中的容器|加 `-a` 含已停止的|\n|`docker run --rm -it ...`|用镜像启动容器|`--rm` 退出即删，`-it` 交互终端|\n|`docker exec -it <id> bash`|进入运行中容器|有 GPU 时可在里面 `nvidia-smi`|\n|`docker compose -f <file> up -d`|后台启动整套服务|`-f` 指定 YAML，`-d` 后台|\n|`docker compose -f <file> ps`|看各服务状态|—|\n|`docker compose -f <file> exec <服务名> bash`|进入某个服务容器|如 `exec ai-dev bash`|\n|`docker compose -f <file> down`|停并删容器，保留数据卷|`down -v` 会连卷一起删|\n|`docker logs -f <id>`|实时看容器日志|`Ctrl+C` 退出|\n|`docker cp <id>:/workspace/results.csv ./results.csv`|容器 → 宿主机拷文件|反向拷把两个路径对调|\n|`docker builder prune -f`|清悬空构建缓存|安全，不动已建好的镜像|\n|`docker system prune -a`|删除所有未使用镜像/缓存|⚠ 会删掉当前无容器的 `ai-dev-cpu`，慎用|\n\n## 实际使用\n你现在有了一个可复现的 AI 开发环境。本课程接下来：\n\n- 用 `docker compose up` 同时启动你的开发环境和向量数据库\n- 把代码、模型和数据挂载为卷，重建之间什么都不丢\n- 当某节课需要一个新的 Python 包时，把它加进 Dockerfile 再重建\n- 把你的 Dockerfile 分享给队友。他们拿到的是一模一样的环境。\n\n阶段00.07完成 ✓\n\n进度 7/542"
    },
    {
      "id": "AI lession 00.06",
      "title": "Python环境_手搓代码00.06",
      "date": "2026.12.24",
      "category": "笔记",
      "readTime": "约 12 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "用 uv、venv 或 conda 创建隔离的虚拟环境，写 pyproject.toml 与 lockfile，避开全局安装、依赖混用与 CUDA 版本不匹配。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "> 依赖地狱是真实存在的。虚拟环境就是解药。\n\n## 学习目标\n\n- 用 `uv`、`venv` 或 `conda` 创建隔离的虚拟环境\n- 写一个带可选依赖组的 `pyproject.toml`，并生成 lockfile 保证可复现\n- 诊断并修复常见陷阱：全局安装、pip/conda 混用、CUDA 版本不匹配\n- 为有依赖冲突的项目实施一套按阶段划分的环境策略\n\n## 问题背景\n\n你为一个微调项目装了 PyTorch 2.4。下周，另一个项目需要 PyTorch 2.1，因为它的 CUDA 构建被钉死了。你全局升级，第一个项目崩了。你降级，第二个又崩了。\n\n这就是依赖地狱。它在 AI/ML 工作里时时刻刻都在发生，因为：\n\n- PyTorch、JAX、TensorFlow 各自带着自己的 CUDA 绑定\n- 模型库会钉死特定的框架版本\n- 一次全局 `pip install` 会覆盖之前装的东西\n- CUDA 11.8 的构建跑不动 CUDA 12.x 的驱动（反之亦然）\n\n解法：每个项目都有自己隔离的环境，装自己的包。\n![虚拟环境](assets/posts/00.06-Python-venv.png)\n\n## 理论学习\n\n==本节课将学习两件事情：**虚拟环境**和**复用环境的方式**。==\n### 三种建环境方式\n\n| 方案                | 命令                                      | 适合谁                                                  |\n| ----------------- | --------------------------------------- | ---------------------------------------------------- |\n| **uv venv**（推荐）   | `uv venv` + `uv pip install`            | 你。最快（比 pip 快 10–100 倍），一个工具管环境、Python 版本、依赖          |\n| `python3 -m venv` | 内置 venv + `pip install`                 | 机器上装不了 uv 时的保底方案                                     |\n| conda             | `conda create -n myproject python=3.12` | 需要**非 Python 依赖**（特定 CUDA Toolkit、cuDNN、C 库）或共享集群时才用 |\n> **conda 的唯一铁律**：一个 conda 环境里**所有包都用 conda 装**，别混 `pip install`。因为 pip 绕过 conda 的依赖求解器，conda 就不知道环境里真实装了什么，之后会出极难排查的冲突。\n\n### 三个新概念：pyproject.toml、lockfile、传递依赖\n\n| 概念                          | 是什么                                                                            | 类比               |\n| --------------------------- | ------------------------------------------------------------------------------ | ---------------- |\n| **pyproject.toml**          | 标准的项目配置文件，声明项目名称、Python 版本、依赖；取代 `setup.py` / `setup.cfg` / `requirements.txt` | 购物清单（要买什么）       |\n| **lockfile 锁文件**（`uv.lock`） | 锁文件记录每个包的精确版本（包括传递依赖），这样任何人据此安装都会得到完全相同的包，从而确保**可复现性**。                        | 购物小票（实际买了哪个具体版本） |\n| **传递依赖**                    | \"依赖的依赖\"：装 A → A 依赖 B → B 依赖 C，C 就是传递依赖                                         | 买电脑顺带要买电源线和鼠标    |\n把 `pyproject.toml` 和 `uv.lock` 提交进 git，但**不要提交 `.venv/`**。\n## 为本课程创建环境\n你可以为整门课建一个环境。别这么干。不同阶段需要不同的（有时还相互冲突的）依赖。\n\n策略：\n```text\nai-engineering-from-scratch/\n├── .venv/                    <-- 阶段 0-3 共享的轻量环境\n├── phases/\n│   ├── 04-neural-networks/\n│   │   └── .venv/            <-- PyTorch 环境\n│   ├── 05-cnns/\n│   │   └── .venv/            <-- 同一个 PyTorch 环境（软链接或共享）\n│   ├── 08-transformers/\n│   │   └── .venv/            <-- 可能需要不同的 transformer 版本\n│   └── 11-llm-apis/\n│       └── .venv/            <-- API SDK，不需要 torch\n```\n`code/env_setup.sh` 里的脚本会为本课程创建基础环境。\n\n> 该步骤不会创建配置文件（详细内容见下方“动手构建 .toml 和 uv.lock”）。\n> 要不要补？现阶段不用。等你自己起新项目、需要交给别人复现时，再 uv init + uv add 生成那两个文件即可。\n## 动手构建虚拟环境\n### 跑本课程的官方脚本（推荐先做）\n00.01课已经创建过虚拟环境了，所以这课不是从零开始，而是：**把\"为什么这么做\"讲透 + 补上 pyproject.toml / lockfile / 多环境策略**。\n\n原教程\"实际使用\"部分给了一个脚本。它安全且有用：检测到已有 `.venv` 会直接复用（不会删掉重建），并用 `uv pip install` 装上 `numpy matplotlib jupyter scikit-learn pandas`，然后逐项验证。正好把00.05课缺的 `pandas` 补上。\n```bash\ncd ~/ai-engineering-from-scratch-zh\nbash phases/00-setup-and-tooling/06-python-environments/code/env_setup.sh\n```\n**脚本内部做了什么：**\n1. 自动定位仓库根目录（`phases/00-setup-and-tooling/06-python-environments/code/` 往上 4 层）\n2. 检查 `uv` 和 Python ≥ 3.11 是否可用\n3. 若 `.venv` 已存在 → 复用；否则 `uv venv` 新建\n4. `source .venv/bin/activate` 激活，并核对 `which python` 确实指向 `.venv`\n5. `uv pip install numpy matplotlib jupyter scikit-learn pandas`\n6. 逐项 `import` 验证，再跑一次矩阵乘法，最后检查 PyTorch 是否已装（没装只提示，不报错）\n\n**预期输出**：一堆 `[PASS]`，末尾 `All checks passed`。以后新开终端，自己 `source .venv/bin/activate` 即可，不用重跑脚本。\n\n### 方案一：uv venv（推荐）\n#### 用法A：手动建环境（00.01课已做过）\n```bash\ncurl -LsSf https://astral.sh/uv/install.sh | sh\n\nuv python install 3.12\n\ncd your-project\nuv venv\nsource .venv/bin/activate\n```\n安装包：\n```bash\nuv pip install torch numpy\n```\n逐行解释：\n\n| 命令                                                 | 在干嘛                                                                        | 你的状态                                                           |\n| -------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------- |\n| `curl -LsSf https://astral.sh/uv/install.sh \\| sh` | 下载并执行 uv 官方安装脚本，把 `uv` 命令装到系统里                                             | ✅ 第 1 课已装，不用重跑                                                 |\n| `uv python install 3.12`                           | 让 uv 下载一份 Python 3.12 解释器（不需要系统自带）                                         | ✅ 第 1 课已装                                                      |\n| `cd your-project`                                  | 进入你的项目目录（`your-project` 是占位符，换成真实路径，你是 `~/ai-engineering-from-scratch-zh`） | 每次按实际目录改                                                       |\n| `uv venv`                                          | 在当前目录建一个 `.venv` 文件夹，里面是独立的 Python 环境                                      | ✅ 第 1 课已建                                                      |\n| `source .venv/bin/activate`                        | **激活**：把当前终端的 `python` 临时指向 `.venv/bin/python`，提示符出现 `(.venv)`             | 每个新终端都要重新执行一次                                                  |\n| `uv pip install torch numpy`                       | 往**当前激活的环境**里装 torch 和 numpy                                               | 第 1 课装的是 numpy/matplotlib/jupyter；torch 按需装（你是 CPU，用 `/cpu` 源） |\n> **最容易忘的一步是激活**：`source .venv/bin/activate` 只对**当前终端窗口**有效，关掉终端或新开一个窗口就失效了，必须重新 `source`。\n\n==通过该方法创建的仓库里，没有 pyproject.toml 和 lockfile。==\n#### 用法B：项目级管理\n一步创建一个带 `pyproject.toml` 的项目：\n```bash\nuv init my-ai-project\ncd my-ai-project\nuv add torch numpy matplotlib\n```\n逐行解释：\n\n| 命令                              | 在干嘛                                                   |\n| ------------------------------- | ----------------------------------------------------- |\n| `uv init my-ai-project`         | 新建项目文件夹，并自动生成 `pyproject.toml`（项目配置文件）                |\n| `cd my-ai-project`              | 进入这个项目                                                |\n| `uv add torch numpy matplotlib` | 把这三个包**写进** **`pyproject.toml`**，同时安装它们，并生成 `uv.lock` |\n#### 两种方法的选择\n**用法B和用法 A 的本质区别**：\n- 用法 A 是「我手动建空环境，然后一条条装包」——**不生成任何配置文件**，别人不知道你装了什么。\n- 用法 B 是「让 uv 管整个项目」——`pyproject.toml` 记需求，`uv.lock` 记精确版本，别人克隆后 `uv sync` 就能装出一模一样的环境。\n\n**该用哪个**：现阶段跟着课程走，用法 A 就够（课程已经有现成仓库）。等你以后自己起新项目、要给别人复现时，再用法 B。\n\n### 方案二：VENV（内置）\n如果你没法装 `uv`，Python 自带 `venv`：\n```bash\npython3 -m venv .venv          # 用 Python 自带的 venv 模块建 .venv\nsource .venv/bin/activate      # Linux/macOS 激活\n.venv\\Scripts\\activate         # Windows 激活（你不用，你在 WSL 里）\npip install torch numpy        # 用 pip 装包（这种 .venv 自带 pip）\n```\n比 `uv` 慢，但凡是装了 Python 的地方都能用。\n### 方案三：CONDA（在你需要它的时候）\n```bash\n# 安装 miniconda（不是完整版 Anaconda）\ncurl -LsSf https://repo.anaconda.com/miniconda/Miniconda3-latest-Linux-x86_64.sh -o miniconda.sh\nbash miniconda.sh -b           # 安装 Miniconda，-b = 静默安装不交互\n\nconda create -n myproject python=3.12    # 建名为 myproject 的环境\nconda activate myproject                 # 激活\nconda install pytorch torchvision torchaudio pytorch-cuda=12.4 -c pytorch -c nvidia\n```\n## 动手构建 .toml 和 uv.lock\n\n**这节在解决什么问题？**\n先想一个场景：你写了个训练脚本，朋友要把**他的电脑**上跑起来。前面解决的都是「**我自己这台机器**怎么建环境」；但 `.venv` 不能打包发给他（几百 MB、路径写死、不跨机器）。那怎么告诉他该装什么？\n\n**分两步走，就是这两节**：\n- **pyproject.toml 基础** → 写一个「我这个项目需要哪些包」的**清单**给他\n- **Lockfile** → 再写一张「精确到每个版本」的**小票**，保证他装到的和你一模一样\n### pyproject.toml 基础\n\n**从「手动一条条装」升级到「写清单」：**\n00.01课是手动敲命令：`uv pip install numpy matplotlib jupyter`。问题是这串命令只存在于你的终端历史里，没写进项目，别人看不见，过几个月你自己也忘了。\n`pyproject.toml` 就是把它**写进项目文件**里。\n\n每个 Python 项目都该有一个 `pyproject.toml`。它一个文件就取代了 `setup.py`、`setup.cfg` 和 `requirements.txt`。\n```toml\n[project]\nname = \"ai-engineering-from-scratch\"\nversion = \"0.1.0\"\nrequires-python = \">=3.11\"\ndependencies = [\n    \"numpy>=1.26\",\n    \"matplotlib>=3.8\",\n    \"jupyter>=1.0\",\n    \"scikit-learn>=1.4\",\n]\n\n[project.optional-dependencies]\ntorch = [\"torch>=2.3\", \"torchvision>=0.18\"]\nllm = [\"anthropic>=0.39\", \"openai>=1.50\"]\n```\n然后安装：\n```bash\nuv pip install -e \".[torch]\"       # 装：基础依赖 + torch 组\nuv pip install -e \".[llm]\"         # 装：基础依赖 + llm 组\nuv pip install -e \".[torch,llm]\"   # 装：基础依赖 + 两组全要\n```\n\n逐行解释：\n\n| 片段                                | 含义                                        |\n| --------------------------------- | ----------------------------------------- |\n| `[project]`                       | 项目基本信息（名字、版本、要求的 Python 版本）               |\n| `dependencies = [...]`            | **基础依赖**：不管谁装、怎么装，这几个包都要有                 |\n| `[project.optional-dependencies]` | **可选依赖组**：把包按用途分组，按需挑，不是每次全装              |\n| `torch = [...]`、`llm = [...]`     | 两个组名，分别对应「做深度学习」和「调 API」两种场景              |\n| `.[...]`                          | `.` 指「当前目录这个项目」；`[torch]` 指「额外带上 torch 组」 |\n| `-e`                              | 可编辑安装：把项目自身也装进环境，改代码不用反复重装                |\n**为什么要有可选组**：比如你只用 API、不需要 torch，装 torch 白白多占几个 GB。有了分组就能只装 `.[llm]`。.\n\n> **为什么你不能直接照抄**：课程仓库根目录**没有 `pyproject.toml`**（只有 `requirements.txt`），所以这三条命令要在你自己新建的项目目录里跑（或先 `uv init` 生成该文件）。\n### Lockfile\n\n`pyproject.toml` 写的是「大致范围」（如 `numpy>=1.26`），lockfile 写的是「精确版本」（如 `numpy==1.26.4`，连同它依赖的所有包）。这样任何人按 lockfile 装，得到的环境完全一致，叫**可复现**。\n```bash\n# 用 uv add 时，uv 会自动生成 uv.lock\nuv add numpy\n\n# pip-tools 的做法\nuv pip compile pyproject.toml -o requirements.lock\nuv pip install -r requirements.lock\n```\n把 lockfile 提交进 git。别人克隆仓库后，从 lockfile 安装，拿到完全一致的版本。\n\n逐行解释：\n\n| 命令                                                   | 在干嘛                                                |\n| ---------------------------------------------------- | -------------------------------------------------- |\n| `uv add numpy`                                       | 加依赖的同时**自动生成/更新** **`uv.lock`**                    |\n| `uv pip compile pyproject.toml -o requirements.lock` | 从 `pyproject.toml` 求解出精确版本，导出成 `requirements.lock` |\n| `uv pip install -r requirements.lock`                | 按 lockfile 精确安装                                    |\n==注意这三条不是先后步骤==：`uv add` 属于「uv 原生项目流——用法B」（配 `uv.lock`），后两条属于「手写清单 + 手动生成锁文件流」（配 `requirements.lock`）。原教程把两套做法并列展示，都是为了让环境可复现，选一套用即可。\n### 串联这节内容\n**两张表的关系（最重要的记忆点）：**\n```text\npyproject.toml（购物清单）   →  写「我要买 numpy 1.26 以上」\n        │  uv add / uv pip compile（求解）\n        ▼\nuv.lock / requirements.lock（购物小票） → 写「实际买的是 numpy==1.26.4，外加 scipy==1.13.1 …」\n        │  uv sync / uv pip install -r（照单安装）\n        ▼\n.venv/（菜已经买回家放进冰箱）→ 本地的，不提交\n```\n\n**查看：**\n```bash\nmkdir ~/uv-lock-demo && cd ~/uv-lock-demo\nuv init\nuv add numpy\nls                 # 会看到 pyproject.toml 和 uv.lock 两个文件\ncat pyproject.toml # 范围：numpy>=...\ngrep -A2 'name = \"numpy\"' uv.lock   # 小票：精确到 numpy==x.y.z\n```\n## 常见错误\n\n### 1. 装到全局\n```bash\npip install torch  # 差：装进了系统 Python\n\nsource .venv/bin/activate\npip install torch  # 好：装进了虚拟环境\n```\n检查你的包装到哪去了：\n```bash\nwhich python       # 应该显示 .venv/bin/python，而不是 /usr/bin/python\nwhich pip           # 应该显示 .venv/bin/pip\n```\n### 2. pip 和 conda 混用\n```bash\nconda create -n myenv python=3.12\nconda activate myenv\nconda install pytorch -c pytorch\npip install some-other-package   # 差：可能破坏 conda 的依赖追踪\nconda install some-other-package # 好：让 conda 管所有东西\n```\n如果你非得在 conda 里用 pip（有些包只有 pip 版），先装完所有 conda 包，最后再装 pip 包。\n### 3. 忘记激活\n```bash\npython train.py           # 用的是系统 Python，缺包\nsource .venv/bin/activate\npython train.py           # 用的是项目 Python，包都找得到\n```\n你的 shell 提示符应该显示环境名：\n```text\n(.venv) $ python train.py\n```\n### 4. 把 .venv 提交进 git\n```bash\necho \".venv/\" >> .gitignore\n```\n虚拟环境有 200MB-2GB。它们是本地的，不能在机器之间移植。提交 `pyproject.toml` 和 lockfile 就行。\n### 5. CUDA 版本不匹配\n```bash\nnvidia-smi                # 显示驱动的 CUDA 版本（比如 12.4）\npython -c \"import torch; print(torch.version.cuda)\"  # 显示 PyTorch 的 CUDA 版本\n\n# 这两者必须兼容。\n# PyTorch 的 CUDA 版本必须 <= 驱动的 CUDA 版本。\n```\n\n阶段00.06完成 ✓\n\n进度 6/542"
    },
    {
      "id": "AI lession 00.05",
      "title": "Jupyter Notebook_手搓代码00.05",
      "date": "2026.12.23",
      "category": "笔记",
      "readTime": "约 8 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "安装并启动 Jupyter，用魔法命令与内联输出做交互式探索，分清 notebook 与脚本的分工并避开常见坑。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "> notebook 是草稿纸，不是交付物：在单元格里探索，用脚本交付。\n\n## 学习目标\n\n- 安装并启动 JupyterLab、Jupyter Notebook，或装了 Jupyter 扩展的 VS Code\n- 用魔法命令（`%timeit`、`%%time`、`%matplotlib inline`）做基准测试和内联可视化\n- 分清什么时候用 notebook、什么时候用脚本，并践行「在 notebook 里探索，用脚本交付」的工作流\n- 识别并避开 notebook 的常见坑：乱序执行、隐藏状态、内存泄漏\n\n## 问题背景\n\n每一篇 AI 论文、每一份教程、每一场 Kaggle 比赛都在用 Jupyter notebook。它让你分块跑代码、内联看输出、把代码和讲解混在一起、快速迭代。学 AI 却不用 notebook，就像做数学作业不打草稿。\n\n但 notebook 有实打实的坑。人们什么都拿它来干，包括那些它根本不擅长的事。知道什么时候该用 notebook、什么时候该用脚本，能帮你日后省下无数调试噩梦。\n\n## 理论学习\nJupyter notebook（.ipynb）是一个交互式环境，你可以在单元格中编写并执行代码、内联查看输出，并将代码与带格式的文字说明混合在一起。\n\n一个 notebook 就是一串单元格（cell）。每个 cell 要么是代码，要么是文本。\n\nJupyter 内核（kernel）是一个在后台运行的 Python 进程。\n你运行一个 cell，它把代码发给 kernel，kernel 执行后把结果发回来。所有 cell 共享同一个 kernel，所以变量在 cell 之间是保留的。\n![Jupyter Notebook 工作原理](assets/posts/00.05-Jupyter-1.png)\n\nCell 从上到下运行；重跑上方单元格会破坏下方状态一致性。\n\n单元格左侧的方括号内的数字记录单元格何时运行，而非它在文件中的位置。重跑单元格 2 会把 `[2]` 改为 `[4]`，但单元格 3 仍保留旧顺序得到的结果，这种隐藏状态在磁盘文件中看不出来。当运行序号不再从上到下递增时，重启并运行全部单元格才是可靠检查。\n\n魔法命令：`%` 或 `%%` 开头的特殊命令，不是 Python，是 Jupyter 专属的环境控制命令。\n`.ipynb`：notebook 文件格式，本质是个 JSON 文件，存着 cell、输出和元数据。\n\n## 动手构建\n\n### 1. 选你的界面\n三种选择，一种格式：\n\n| 界面               | 安装                                           | 适合                      |\n| ---------------- | -------------------------------------------- | ----------------------- |\n| JupyterLab       | `pip install jupyterlab` 然后 `jupyter lab`    | 完整 IDE 体验，多标签页、文件浏览器、终端 |\n| Jupyter Notebook | `pip install notebook` 然后 `jupyter notebook` | 简单、轻量，一次开一个 notebook    |\n| VS Code          | 安装 \"Jupyter\" 扩展                              | 就在你的编辑器里，git 集成、调试      |\n==这里只展开介绍第三种选择（VS Code）==\n\n> Jupyter 扩展**本身不是内核**。它只是让 VS Code 能打开和运行 `.ipynb` 的\"界面 + 桥梁\"；真正执行代码的内核，来自你 Python 环境里装的 Jupyter 包。所以扩展装完后，还得在 WSL 的 `.venv` 里装内核包。\n\n| 层              | 是什么                                                | 装在哪                       | 谁装                               |\n| -------------- | -------------------------------------------------- | ------------------------- | -------------------------------- |\n| **解释器**        | 真正执行 Python 代码的程序                                  | `.venv/bin/python`（WSL 里） | 第一课 `uv python install 3.12`     |\n| **jupyter 包**  | 内核 + JupyterLab 服务器，让 Python 环境具备\"被 Jupyter 运行\"的能力 | 同一个 `.venv` 里             | 第一课 `uv pip install ... jupyter` |\n| **VS Code 扩展** | VS Code 插件，让它能打开 `.ipynb`、显示运行按钮、跟内核通信             | VS Code 里（本地 + WSL 远程）    | 扩展市场                             |\n**首先，确认：Jupyter 包第一课已经装过了**\n\n第一课你执行过 `uv pip install numpy matplotlib jupyter`。这里的 `jupyter` 是**全家桶元包**，它已经顺带装好了 `jupyterlab`、`notebook`、`ipykernel`。所以这三个包不用再装一遍。不确定的话检查一次：\n```bash\ncd ~/ai-engineering-from-scratch-zh\nsource .venv/bin/activate\npython -c \"import jupyterlab, notebook, ipykernel; print('Jupyter 相关包都在')\"\n```\n能打印出这句话就齐了；如果报 `ModuleNotFoundError: No module named 'xxx'`，只补缺的那个即可：\n```bash\nuv pip install <缺的包名>\n```\n\n**其次，安装对应的拓展：**\n\n1. VS Code 进入 WSL 后，在插件市场安装 Microsoft 发布的两个插件：Jupyter 和 Python\n2. 在 WSL 的 `.venv` 里装 Jupyter 包和内核\n```bash\ncd ~/ai-engineering-from-scratch-zh\nsource .venv/bin/activate\nuv pip install jupyterlab notebook ipykernel\n```\n\n**最后，打开 notebook，选对内核：**\n\n1. `Ctrl+Shift+P` → `Jupyter: Create New Jupyter Notebook` 新建，或直接打开仓库里的 `.ipynb`。\n2. 点右上角 kernel picker（或命令面板 `Notebook: Select Notebook Kernel`），选 `.venv` 对应的 Python。\n3. 在第一个 cell 里验证：\n```jupyter\nimport sys\nprint(sys.executable)\n\n# 输出要含 .venv/bin/python；若是 /usr/bin/python3，就是内核选错了，回去重选。\n```\n\n### 2. 真正重要的快捷键\n\n**两种模式**：按 `Escape` 进**命令模式**（左侧蓝色竖条），按 `Enter` 进**编辑模式**（绿色竖条）。\n\n**命令模式**：\n\n| 按键             | 作用                    |\n| -------------- | --------------------- |\n| `Shift+Enter`  | 运行当前 cell，移到下一个（最常用）  |\n| `A` / `B`      | 在上方 / 下方插入 cell       |\n| `DD`           | 删除 cell（连按两次 D）       |\n| `M` / `Y`      | 转为 Markdown / 代码 cell |\n| `Z`            | 撤销 cell 操作            |\n| `Ctrl+Shift+H` | 显示所有快捷键               |\n\n**编辑模式**：\n\n|按键|操作|\n|---|---|\n|`Tab`|自动补全|\n|`Shift+Tab`|显示函数签名|\n|`Ctrl+/`|注释切换|\n### 3. CELL类型\n- **代码 cell**：写 Python，跑完显示输出。例如 `data.mean(), data.std()` 输出 `(0.0032, 0.9987)`。\n- **Markdown cell**：写格式化文字，支持标题、粗体、斜体、LaTeX 公式（`$E = mc^2$`）、表格、图片。用它记录\"我在做什么、为什么这么做\"——这是 notebook 比纯脚本强的地方。\n\n### 4. 魔法命令\n这些不是 Python。它们是 Jupyter 专属命令，以 `%` 开头（行魔法）或 `%%` 开头（cell 魔法）。\n\n**给代码计时：**\n```python\n%timeit np.random.randn(10000)\n```\n把代码**跑很多遍取平均**，输出 `45.2 us +/- 1.3 us per loop`。适合微基准测试（很快的小操作）。\n```python\n%%time\nmodel.fit(X_train, y_train, epochs=10)\n```\n**只跑一遍**，输出 `Wall time: 2.34 s`。适合慢任务（训练）。\n\n**开启内联绘图：**\n```python\n%matplotlib inline\n```\n现在每次 `plt.plot()` 或 `plt.show()` 都会直接渲染在 notebook 里。\n\n**不离开 notebook 就装包：**\n```python\n!pip install scikit-learn\n```\n`!` 前缀运行任何 shell 命令——不离开 notebook 就能装包。注意：装到的是**当前内核对应的 Python 环境**，和你在终端 `uv pip install` 是同一个环境（前提内核选对了）。\n\n**查看环境变量：**\n```python\n%env CUDA_VISIBLE_DEVICES\n```\n\n### 5. 内联展示富输出\nNotebook 会自动显示一个 cell 里的最后一个表达式。但你可以控制它：\n```python\n# 先安装pandas\n!uv pip install pandas\n# 为什么多了个uv？因为uv venv创建的虚拟环境默认不安装pip，它自己就是包管理器。\n\n# 然后执行下述案例\nimport pandas as pd\n\ndf = pd.DataFrame({\n    \"model\": [\"Linear\", \"Random Forest\", \"Neural Net\"],\n    \"accuracy\": [0.72, 0.89, 0.94],\n    \"training_time\": [0.1, 2.3, 45.6]\n})\ndf\n```\n这会渲染成一个格式化的 HTML 表格，而不是一坨文本。绘图也一样：\n```python\nimport matplotlib.pyplot as plt\n\nplt.figure(figsize=(8, 4))\nplt.plot([1, 2, 3, 4], [1, 4, 2, 3])\nplt.title(\"Inline Plot\")\nplt.show()\n```\n图会出现在 cell 正下方。这正是 notebook 在 AI 工作里独占鳌头的原因：数据、图和代码你能一起看到。\n\n显示图片：\n```python\nfrom IPython.display import Image, display\ndisplay(Image(filename=\"architecture.png\"))\n```\n\n### 6. GOOGLE COLAB\nColab 是云端免费的 Jupyter notebook。它给你一块 GPU、预装好的库，还能跟 Google Drive 集成。零配置。\n1. 打开 [colab.research.google.com](https://colab.research.google.com/)\n2. 创建并编辑任意内容的 `.ipynb` 文件（可以复制上述举例代码）\n3. Runtime > Change runtime type > T4 GPU（免费）\n\nColab 和本地 Jupyter 的区别：\n- 文件不在会话之间保留（存到 Drive 或下载下来）\n- 预装：numpy、pandas、matplotlib、torch、tensorflow、sklearn\n- `from google.colab import files` 用来上传/下载文件\n- `from google.colab import drive; drive.mount('/content/drive')` 用来持久化存储\n- 闲置 90 分钟后会话超时（免费版）\n\n## Notebook vs. 脚本\n\n|用 notebook 干|用脚本干|\n|---|---|\n|探索数据集|训练流水线|\n|给模型做原型|可复用的工具函数|\n|可视化结果|任何带 `if __name__` 的东西|\n|讲解你的工作|定时运行的代码|\n|快速实验|生产代码|\n|课程练习|包和库|\n铁律：**在 notebook 里探索，用脚本交付**。\n\nAI 里一个常见工作流：\n1. 在 notebook 里探索数据\n2. 在 notebook 里给模型做原型\n3. 一旦跑通，把代码搬到 `.py` 文件里\n4. 把这些 `.py` 文件再 import 回 notebook，继续做实验\n\n### 常见的坑\n- **乱序执行。** 你跑了 cell 5，再跑 cell 2，又跑 cell 7。notebook 在你机器上能跑，但别人从头到尾跑就崩了。修法：分享前先 Kernel > Restart & Run All。\n- **隐藏状态。** 你删了一个 cell，但它创建的变量还在内存里。notebook 看着干净，实际却依赖一个幽灵 cell。修法：定期重启 kernel。\n- **内存泄漏。** 加载一个 4GB 数据集，训练一个模型，再加载另一个数据集。什么都没被释放。修法：`del variable_name` 加 `gc.collect()`，或者重启 kernel。\n\n**这三个坑的共同根源**：内核状态在内存里、看不见、和文件不一致。**记住\"运行序号不连续就不可信\"**，不确定就 Restart & Run All。\n\n## 本课可运行文件\n```bash\ncd ~/ai-engineering-from-scratch-zh\nsource .venv/bin/activate\npython phases/00-setup-and-tooling/05-jupyter-notebooks/code/notebook_tips.py\n```\n\n阶段00.05完成 ✓\n\n进度 5/542"
    },
    {
      "id": "AI lession 00.04",
      "title": "API与密钥_手搓代码00.04",
      "date": "2026.12.22",
      "category": "笔记",
      "readTime": "约 8 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "用环境变量安全存放 API 密钥，对比 SDK 与原始 HTTP 调用，并识别常见 API 错误。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "> 所有 AI API 的工作方式都一样：发请求，收响应。细节会变，套路不变。\n\n## 学习目标\n- 用环境变量和 `.env` 文件安全地存放 API 密钥\n- 分别用 Anthropic Python SDK 和原始 HTTP 发起一次 LLM API 调用\n- 对比 SDK 和原始 HTTP 的请求/响应格式，方便调试\n- 识别并处理常见的 API 错误，包括鉴权失败和限流\n## 理论学习\n### API工作原理\nAPI 密钥是一串唯一字符串，用于标识你的账户、授权你的请求，并让服务商能够追踪用量和计费。\n绝不应该把 API 密钥直接硬编码在源代码里，因为它们可能被意外提交到 git 并被公开泄露。\n![API工作原理](assets/posts/00.04-API-1.png)\n每一次 API 调用都包含：\n1. 一个端点（URL）\n2. 一个 API 密钥（鉴权）\n3. 一个请求体（你想要什么）\n4. 一个响应体（你拿回什么）\n\n![API的调用](assets/posts/00.04-API-2.png)\n提交的代码仅引用变量名；值保存在 Git 忽略的 .env 文件中，运行时注入进程环境，再通过 Authorization 请求头发送。若密钥出现在源码中，每次克隆仓库都会带走它，泄漏后的调用费用则由你的账户承担。\n### 术语表\n\n| 名词                 | 是什么          | 白话理解                                                |\n| ------------------ | ------------ | --------------------------------------------------- |\n| **API**            | 程序之间对话的接口    | 你发一段请求，服务器回一段结果                                     |\n| **API key（密钥）**    | 一串唯一字符串      | \"API 的密码\"，标识你的账号、授权请求、用于计费                          |\n| **端点（endpoint）**   | 一个 URL       | 发送请求的目标地址，如 `https://api.anthropic.com/v1/messages` |\n| **SDK**            | 软件开发工具包      | 厂商封装好的库，帮你少写底层 HTTP 代码                              |\n| **Token**          | 计费单位         | 大致等于\"词\"，输入 token 和输出 token 分开计费                     |\n| **Rate limit（限流）** | 每分钟/小时的最大请求数 | 超了返回 HTTP 429，要等待重试                                 |\n| **Streaming（流式）**  | 一个词一个词地返回    | 不用干等整段生成完                                           |\n## 动手构建\n### 1. 安全存放 API 密钥\n绝不要把 API 密钥写进代码。用环境变量。\n```bash\n# 方式A：临时（当前终端有效，关掉就没）\nexport ANTHROPIC_API_KEY=\"sk-ant-...\"\nexport OPENAI_API_KEY=\"sk-...\"\n```\n或者用 `.env` 文件（记得加进 `.gitignore`，即在仓库根目录的 `.gitignore` 里加一行：`.env`，然后 `git status` 确认`.env` 不再出现在待提交列表里。）：\n```text\n# 方式B：.env 文件（推荐，持久）\nANTHROPIC_API_KEY=sk-ant-...\nOPENAI_API_KEY=sk-...\n```\n如果密钥已经不小心提交过一次，改代码没用——要去密钥平台撤销旧密钥、重新生成，因为 git 历史里还留着。\n\n**`.env` 文件怎么被代码读到？** 写进 `.env` 不等于自动变成环境变量，需要一步\"加载\"：\n- **方式 1（SDK 自动读）**：Anthropic/OpenAI SDK 会自动找当前目录的 `.env` 读取——前提是装了 `python-dotenv`。若没装，补一句 `uv pip install python-dotenv`，并在代码开头加 `from dotenv import load_dotenv; load_dotenv()`。\n- **方式 2（手动 export）**：不依赖 `.env`，直接在 WSL 终端 `export ANTHROPIC_API_KEY=\"sk-ant-...\"`，再运行脚本（必须在**同一个终端**里）。\n- **方式 3（Colab）**：Colab 里没有 `.env` 自动加载，用左侧钥匙图标（Secrets）存密钥，或在单元格里 `os.environ[\"ANTHROPIC_API_KEY\"] = \"...\"`。\n\n### 2. 第一个 API 调用（Python）\n```python\nimport os\nimport anthropic\n\nclient = anthropic.Anthropic()\nMODEL = os.environ.get(\"LLM_MODEL\", \"claude-sonnet-5\")\nresponse = client.messages.create(\n    model=MODEL,\n    max_tokens=256,\n    messages=[{\"role\": \"user\", \"content\": \"What is a neural network in one sentence?\"}]\n)\n\nprint(response.content[0].text)\n```\n逐行关键点：\n- `anthropic.Anthropic()`：创建客户端，自动读环境变量里的 `ANTHROPIC_API_KEY`。\n- `LLM_MODEL` 用环境变量指定模型、默认 `claude-sonnet-5`。想换模型就 `export LLM_MODEL=...`，不用改代码。\n  > LLM_MODEL 用于选择 Anthropic 模型 ID，默认使用不带日期的 Sonnet 别名。OpenAI、Google 等其他提供方也采用密钥加模型 ID 的方式，但各自使用不同的 SDK、端点及请求与响应结构。\n- `max_tokens=256`：限制回复长度，防止超长账单。\n- `messages=[{\"role\": \"user\", \"content\": ...}]`：聊天格式的请求体，`role` 标明是用户说的话。\n- `response.content[0].text`：SDK 把 JSON 响应转成了对象，用 `.content[0].text` 取第一段正文。\n\n运行方式（WSL环境）：\n```bash\ncd ~/ai-engineering-from-scratch-zh\nsource .venv/bin/activate\nuv pip install anthropic              # 装 SDK（还没装的话）\nexport ANTHROPIC_API_KEY=\"sk-ant-...\"  # 或用 .env + python-dotenv\npython3 phases/00-setup-and-tooling/04-apis-and-keys/code/first_api_call.py\n```\n> **注意**：这课要**真花钱**了（虽然注册送 $5 额度）。现在只是学套路，如果还没申请密钥，可以先看、用教程的演练场在浏览器里跑，等学到阶段 11 再正式申请——教程\"实际使用\"也说了\"现在不用全都准备好，哪节课要用就去配哪个\"。\n\n### 3. 第一个 API 调用（TyperScript）\n```typescript\nimport Anthropic from \"@anthropic-ai/sdk\";\n\nconst client = new Anthropic();                            // 自动读环境变量\nconst MODEL = process.env.LLM_MODEL ?? \"claude-sonnet-5\";  // ?? 是\"空则用\"\nconst response = await client.messages.create({\n  model: MODEL,\n  max_tokens: 256,\n  messages: [{ role: \"user\", content: \"What is a neural network in one sentence?\" }],\n});\n\nconsole.log(response.content[0].text);\n```\n和 Python 版几乎一一对应，只是语法不同：\n- `process.env.LLM_MODEL ?? \"...\"` 对应 Python 的 `os.environ.get(...)`；\n- `await` 表示异步等待 API 返回。\n- 用 pnpm：`pnpm add @anthropic-ai/sdk`，再 `npx tsx 文件.ts` 运行。\n现阶段了解即可，重点在 Python 版。\n### 4. 原始 HTTP（不用SDK）\n#### 先补概念\n\n| 概念         | 含义                                 |\n| ---------- | ---------------------------------- |\n| HTTP       | 程序与服务器对话的协议，一问一答                   |\n| POST       | 请求方法之一，表示\"我要提交数据\"（GET 是\"我要拿数据\"）    |\n| JSON       | 数据格式，长成 `{\"key\": \"value\"}`，程序间传数据用 |\n| 请求头 header | 附带的说明信息（\"我发的是 JSON\"\"这是我的密钥\"）       |\n| 请求体 body   | 真正要发送的数据内容                         |\n**一个 HTTP 请求 = 寄一封信**：请求行（方法 + URL = 收件地址）+ 请求头（信封上的说明）+ 请求体（信纸内容）。服务器按同样结构返回响应（HTTP 状态码 + 响应头 + 响应体 JSON）。\n#### 回到课程\n\n```python\nimport os\nimport urllib.request\nimport json\n\nurl = \"https://api.anthropic.com/v1/messages\"\nheaders = {\n    \"Content-Type\": \"application/json\",\n    \"x-api-key\": os.environ[\"ANTHROPIC_API_KEY\"],\n    \"anthropic-version\": \"2023-06-01\",\n}\nbody = json.dumps({\n    \"model\": os.environ.get(\"LLM_MODEL\", \"claude-sonnet-5\"),\n    \"max_tokens\": 256,\n    \"messages\": [{\"role\": \"user\", \"content\": \"What is a neural network in one sentence?\"}],\n}).encode()\n\nreq = urllib.request.Request(url, data=body, headers=headers, method=\"POST\")\nwith urllib.request.urlopen(req) as resp:\n    result = json.loads(resp.read())\n    print(result[\"content\"][0][\"text\"])\n```\n> SDK 底层干的就是这件事——把请求包装好发出去、把 JSON 响应转成对象。看懂原始 HTTP，调试时能直接看服务器返回了什么，不被 SDK 的封装挡住。\n#### 逐行拆解\nimport 行导入三个库：`os` 读环境变量、`urllib.request` 发 HTTP 请求（Python 自带，不用装）、`json` 处理 JSON 格式。\nurl 行定义目标地址（端点）——信寄到哪。\nheader 行：\n```python\n# 信封上的三行说明\nheaders = {\n    \"Content-Type\": \"application/json\",            # 说明书：我发的是 JSON\n    \"x-api-key\": os.environ[\"ANTHROPIC_API_KEY\"],  # 密钥：证明我是谁\n    \"anthropic-version\": \"2023-06-01\",             # API 版本，固定值\n}\n```\nbody 行：信纸内容。`json.dumps({...})` 把 Python 字典转成 JSON 字符串；`.encode()` 转成字节（网络传输要求字节）。这三行就是 SDK 版 `client.messages.create(...)` 帮你自动打包的东西。\nreq 行：把上面三样（地址、说明、内容）装进一个\"请求对象\"，准备发送。\n`rlopen(req)`：寄出请求，等服务器回信。\n`resp.read()`：读回信原始字节；`json.loads(...)`：把 JSON 字符串转回 Python 字典。\n`result[\"content\"][0][\"text\"]`：从回信里逐层挖出文字——`result` 是整体 → `[\"content\"]` 是内容列表 → `[0]` 第一段 → `[\"text\"]` 文字。对应 SDK 版的 `response.content[0].text`。\n\n#### HTTP 与 SDK 对比\n\n|      | SDK 版                            | 原始 HTTP 版                           |\n| ---- | -------------------------------- | ----------------------------------- |\n| 打包请求 | `client.messages.create(...)` 一行 | 手写 headers、body、json.dumps          |\n| 密钥   | SDK 自动读环境变量                      | 手动放 `x-api-key` 头                   |\n| 取回复  | `response.content[0].text`（对象属性） | `result[\"content\"][0][\"text\"]`（字典键） |\n| 错误处理 | SDK 自动抛异常                        | 要自己判断状态码                            |\n**原始 HTTP 的价值**：调试时能看到服务器**真正返回了什么**。SDK 把这些藏起来了，出错反而不好查。这课让你看它是为了理解 SDK 底层干了什么，不是让你以后都手写。\n## 常见问题\n### 常见 API 错误\n\n| HTTP 状态码    | 含义           | 怎么办                                          |\n| ----------- | ------------ | -------------------------------------------- |\n| **401**     | 认证失败（密钥错/没设） | 检查 `ANTHROPIC_API_KEY` 是否正确、是否 export 在同一个终端 |\n| **429**     | 限流（请求太多）     | 等待后重试，通常用指数退避（等 1s、2s、4s...）                 |\n| **400**     | 请求体格式错       | 检查 model 名、messages 结构                       |\n| **500/529** | 服务器错误/过载     | 稍后重试                                         |\n| 超时          | 网络问题         | 检查代理/网络；国内访问 Anthropic 可能需要代理                |\n### 常见坑速查表\n\n| 现象                                     | 原因                         | 解决                                                       |\n| -------------------------------------- | -------------------------- | -------------------------------------------------------- |\n| SDK 报找不到密钥                             | `.env` 没被加载 / export 的终端不对 | 装 `python-dotenv` 并 `load_dotenv()`，或在同一终端 export        |\n| 密钥写进 `.env` 还是泄露了                      | `.env` 被 git 提交了           | 加进 `.gitignore`；已提交则撤销旧密钥重新生成                            |\n| 401 认证失败                               | 密钥错/假/过期                   | 核对密钥，练习 3 故意测过                                           |\n| 429 请求过多                               | 超速率限制                      | 等待重试 + 指数退避                                              |\n| Anthropic 用 `Authorization: Bearer` 报错 | 它家要用 `x-api-key` 头         | 见第 4 节                                                   |\n| 运行脚本提示 `No module named anthropic`     | 没装 SDK                     | `source .venv/bin/activate` 后 `uv pip install anthropic` |\n| Colab 里读不到 `.env`                      | Colab 不自动加载                | 用左侧 Secrets 钥匙图标，或 `os.environ[...] = \"...\"`             |\n## 本课可运行文件\n```bash\npython3 phases/00-setup-and-tooling/04-apis-and-keys/code/first_api_call.py\nnpx tsx phases/00-setup-and-tooling/04-apis-and-keys/code/first_api_call.ts\n```\n\n阶段00.04完成 ✓\n\n进度 4/542"
    },
    {
      "id": "AI lession 00.03",
      "title": "GPU配置_手搓代码00.03",
      "date": "2026.12.21",
      "category": "笔记",
      "readTime": "约 5 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "在本课程后期，CPU可能不再适合，故需要配置本地或云端GPU。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "## 学习目标\n- 用 `nvidia-smi` 和 PyTorch 的 CUDA API 验证本地 GPU 是否可用\n- 配置带 T4 GPU 的 Google Colab，免费在云端做实验\n- 对比 CPU 与 GPU 上的矩阵乘法，测出加速比\n- 用 fp16 经验法则估算你的显存能装下多大的模型\n\n## 理论学习\n### 概念学习\n**fp16（半精度）** 是一种数字存储格式：计算机里小数用浮点格式存，fp32 用 32 位（4 字节），fp16 用 16 位（2 字节）。位数减半 → 每个数占的显存减半、精度损失对深度学习很小。好处是同样显存能装更大模型、传输计算更快。\n```text\n经验法则：fp16 下每个参数占 2 字节，所以能装下的参数量 ≈ 显存字节数 ÷ 2。换算：\n24 GB 显存 ÷ 2 字节 = 120 亿参数（12B）\n\n但这是理论上限，实际要留余量给激活值、梯度和优化器状态。所以 24 GB 卡实际能舒服训练的模型通常在 7B 左右。\n```\n查显存的代码：\n```bash\ntorch.cuda.get_device_properties(0).total_memory / 1e9\n```\n\n**Tensor Core（矩阵加速硬件）**：是 GPU 里的专用硬件。普通 CUDA 核心是\"通用工人\"什么都能算，Tensor Core 是\"专精工人\"只做矩阵乘法，但快 4–8 倍。深度学习核心运算就是矩阵乘法，所以它对训练加速很关键。\n### CPU与GPU的选择\n阶段 1-3 的大多数课程在 CPU 上跑得挺好。但一旦你开始训练 CNN、transformer 或 LLM（阶段 4 往后），就需要 GPU 加速。同一个训练任务，CPU 要跑 8 小时，GPU 只要 10 分钟。因为**GPU 拥有数千个为并行计算优化的核心**，非常适合在神经网络训练中占主导地位的矩阵乘法。\n**VRAM（显存）是 GPU 上的专用内存**，独立于系统主内存。它限制了你在训练时能使用的模型大小和批大小。\n\n**你有三个选择：本地 GPU、云端 GPU，或者 Google Colab（免费）。**\n```text\n1. 本地 NVIDIA GPU\n   成本：$0（假设你已经有了）\n   配置：安装 CUDA + cuDNN\n   适合：日常使用、大数据集\n\n2. Google Colab（免费档）\n   成本：$0\n   配置：无\n   适合：快速实验、家里没有 GPU\n\n3. 云端 GPU（Lambda、RunPod、Vast.ai）\n   成本：$0.20-2.00/小时\n   配置：SSH + 安装\n   适合：正经训练、大模型\n```\n\n> 没有过GPU时，推荐的选择：现阶段走 Colab——免费、不用装任何东西、浏览器里就能用 T4 GPU。等以后要跑长时间的大模型训练，再考虑租云端。第 00.01 课装的 CPU 版 PyTorch 继续留着，大多数课程在 CPU 上就够。\n\n## 动手构建\n### 选项一：本地 NVIDIA GPU\n先确认你有没有显卡和驱动，在Win或Linux端跑如下命令都可以（原理见00.01课）：\n```bash\nnvidia-smi\n```\n- 能输出表格 = 显卡和驱动都正常。表格里能看到：GPU 型号、驱动版本、CUDA 版本、显存占用、正在占用显存的进程。\n- 提示 `command not found` = 没装 NVIDIA 驱动或没有 NVIDIA 卡。\n\n验证 PyTorch 认出了 GPU：\n```python\npython # 进入python交互环境，退出用 exit()\nimport torch\n\nprint(f\"CUDA available: {torch.cuda.is_available()}\")\nprint(f\"CUDA version: {torch.version.cuda}\")\nif torch.cuda.is_available():\n    print(f\"GPU: {torch.cuda.get_device_name(0)}\")\n    print(f\"Memory: {torch.cuda.get_device_properties(0).total_memory / 1e9:.1f} GB\")\n```\n- `CUDA available: True` = PyTorch 能调用 GPU 了；False = 驱动或版本有问题。\n- `CUDA version` = PyTorch 编译时用的 CUDA 版本，不是驱动版本——两者不必完全一致，但要兼容。\n- `get_device_name(0)` = 第 0 块 GPU 的型号（多卡时编号 0、1、2...）。\n- `total_memory / 1e9` = 显存 GB 数，用来估算能装多大的模型。\n### 选项二：Google Colab\n1. 打开 [colab.research.google.com](https://colab.research.google.com/)，用谷歌账号登录。\n2. 新建笔记本，菜单中选择”修改” > “笔记本设置” > “代码执行程序” > “硬件加速器” 选 “T4 GPU” > “保存”\n3. 在一个代码单元格里跑 `!nvidia-smi`（注意前面有感叹号，表示在 Colab 里执行 shell 命令）。必须看到 GPU 名称（如 Tesla T4），后面的基准测试才有意义。\n4. 把本课程的 notebook（`.ipynb`）直接上传到 Colab 就能跑；或者把代码粘进单元格。\n\n> Colab 注意事项：\n> - 免费档 GPU 有时长限制，长时间不用会断连；断连后环境重置，装过的包要重装。\n> - 文件存在 Colab 云端，不是你本地；要拿回本地得下载。\n> - Colab 里的 Python 已经预装 PyTorch，通常不用再装。\n\n### 选项三：云端GPU\n租 Lambda / RunPod / Vast.ai 的机器后，通过 SSH 登录远程 Linux 服务器操作——流程和你在本地 WSL 里干活类似，只是机器在云端、按小时计费。\n```bash\nssh user@your-gpu-instance\n\npip install torch torchvision torchaudio\npython -c \"import torch; print(torch.cuda.get_device_name(0))\"\n```\n\n### 没有GPU？没问题\n大多数课程在 CPU 上就能跑。需要 GPU 的课程会明确标注，并附上 Colab 链接。\n```python\ndevice = torch.device(\"cuda\" if torch.cuda.is_available() else \"cpu\")\nprint(f\"Using: {device}\")\n```\n这行是**设备自适应**的通用写法：有 GPU 就用 `cuda`，没有就退回 `cpu`。以后课程代码里到处都是这种写法，看到就明白——它让同一份代码在有无 GPU 的机器上都能跑。\n\n有什么用：你的机器因为没有GPU所以 `device` 会是 `\"cpu\"`，代码照常跑只是慢；在 Colab 或有卡的机器上会自动变成 `\"cuda\"` 走 GPU。同一段代码适用于两种情况。\n\n## GPU与CPU性能对比\n先放完整代码，下方逐行解释：\n```python\nimport torch\nimport time\n\nsize = 5000\n\na_cpu = torch.randn(size, size)\nb_cpu = torch.randn(size, size)\n\nstart = time.time()\nc_cpu = a_cpu @ b_cpu\ncpu_time = time.time() - start\nprint(f\"CPU: {cpu_time:.3f}s\")\n\nif torch.cuda.is_available():\n    a_gpu = a_cpu.to(\"cuda\")\n    b_gpu = b_cpu.to(\"cuda\")\n\n    torch.cuda.synchronize()\n    start = time.time()\n    c_gpu = a_gpu @ b_gpu\n    torch.cuda.synchronize()\n    gpu_time = time.time() - start\n    print(f\"GPU: {gpu_time:.3f}s\")\n    print(f\"Speedup: {cpu_time / gpu_time:.0f}x\")\n```\n先补基础概念：\n- torch：PyTorch库`import torch` 后用它造数、算矩阵\n- time：Python 自带计时库，`time.time()` 返回当前时间戳（秒）\n- 张量（tensor）：PyTorch 装数字的多维数组，可以理解成\"一张数字表格\"\n- `torch.randn(size, size)`：造一个 `size × size` 随机矩阵（5000×5000 约 2500 万个随机数）\n- @：矩阵乘法运算符，`a @ b` 等价于 `torch.matmul(a, b)`\n- `f\"...\"`：f-string，把变量值嵌进字符串，如 `f\"CPU: {cpu_time:.3f}s\"`\n\n> 上方代码整体在干什么：造两个超大数字表格，让 CPU 和 GPU 各乘一遍、分别计时，最后算\"GPU 快多少倍\"。分四步：① 准备数据 → ② CPU 计时 → ③ GPU 计时 → ④ 算加速比。\n\n### 逐块解析\n#### 准备数据\n```python\nimport torch, time                    # 导入两个库\nsize = 5000                           # 矩阵边长 5000×5000\na_cpu = torch.randn(size, size)       # 造随机矩阵 a，_cpu 后缀表示\"在内存里\"\nb_cpu = torch.randn(size, size)       # 造随机矩阵 b\n\n# 为什么用这么大的矩阵：矩阵乘法越大规模，GPU 并行优势越明显；小矩阵看不出差别，甚至 GPU 更慢。\n```\n#### CPU计时（掐表三段式）\n```python\nstart = time.time()                   # 记下开始时间\nc_cpu = a_cpu @ b_cpu                 # 让 CPU 算矩阵乘法\ncpu_time = time.time() - start        # 结束 - 开始 = 耗时\nprint(f\"CPU: {cpu_time:.3f}s\")        # 打印，:.3f 保留 3 位小数\n\n# 计时就是\"掐表\"：开始记一次、结束记一次，相减得耗时。CPU 是同步的——`a_cpu @ b_cpu` 会等算完才往下走，所以这个时间准。\n```\n#### GPU计时（多了搬运和同步）\n```python\nif torch.cuda.is_available():         # 有 GPU 才执行\n    a_gpu = a_cpu.to(\"cuda\")          # 把 a 从内存搬到显存\n    b_gpu = b_cpu.to(\"cuda\")          # 把 b 搬到显存\n\n    torch.cuda.synchronize()          # 等 GPU 干完手头的活（清场）\n    start = time.time()               # 开始计时\n    c_gpu = a_gpu @ b_gpu             # 让 GPU 算乘法\n    torch.cuda.synchronize()          # 等 GPU 真的算完（关键！）\n    gpu_time = time.time() - start    # 得耗时\n    print(f\"GPU: {gpu_time:.3f}s\")\n    print(f\"Speedup: {cpu_time / gpu_time:.0f}x\")   # 加速比，:.0f 取整\n```\n三处新增动作：\n- `.to(\"cuda\")` 搬运：GPU 只能在显存上算，得先把数据从内存搬过去。放在计时之前，搬运时间不计入——测的是纯计算速度。\n- `synchronize()` 同步：GPU 是异步的，Python 发完任务就往下走、不等算完。乘法那行瞬间返回，直接记结束时间会测到接近 0。`synchronize()` 就是\"等 GPU 干完活再继续\"，计时前后各一次才准。CPU 是同步的，所以”CPU计时“步骤不需要。\n- `Speedup` 加速比：`cpu_time / gpu_time`，比如 CPU 5 秒、GPU 0.1 秒 = 50x。\n#### 跑两次取第二次\n第一次 GPU 运算要初始化 CUDA 环境（启动开销）会偏慢。所以跑两遍，看第二遍的数字。\n输出显示：\n```text\nCPU: 4.821s\nGPU: 0.093s\nSpeedup: 52x\n```\n我的机器没 GPU，`if` 块会跳过、只打印 CPU 那行——正常，代码没坏。想看 GPU 对比就去 Colab 跑。另外 `size=5000` 的乘法在 CPU 上也要几秒，别以为卡住了。\n\n## 本课可运行文件\n```bash\npython3 phases/00-setup-and-tooling/03-gpu-setup-and-cloud/code/gpu_check.py\n```\n需在仓库根目录执行（就是第 00.02 课处理好的那个目录）。这个脚本会检查 GPU 可用性并打印设备信息；你没有 GPU 的话它也能跑，会显示使用 CPU，正好验证\"没有 GPU 不影响学习\"。\n\n阶段00.03完成 ✓\n\n进度 3/542"
    },
    {
      "id": "AI lession 00.02",
      "title": "Git与协作_手搓代码00.02",
      "date": "2026.12.14",
      "category": "笔记",
      "readTime": "约 9 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "一个 AI 工程环境有四层，我们自底向上安装：系统底座 → 包管理器 → 语言运行时 → AI 库。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "## 核心概念\n![Git原理示意图](assets/posts/00.02-git-1.png)\n\n| 名词         | 是什么                        | 理解                     |\n| ---------- | -------------------------- | ---------------------- |\n| Git        | 版本控制工具，装在电脑本地              | 一个能记录文件每次改动的“时光机”，离线可用 |\n| GitHub     | 托管Git仓库的网站（云端）             | 存代码的网盘，带完整历史           |\n| Reposition | 被Git追踪的目录+他的完整变更历史         | 一个“带历史记录”的项目文件夹        |\n| commit     | 对某一时刻整个项目的一次快照             | 游戏存档                   |\n| branch     | 指向某次提交的指针，随你的提交不断前移        | 从直线分出的一条平行工作线          |\n| fork       | 在GitHub上把别人的仓库复制一份到自己账号下   | 复制一份到自己的网盘             |\n| clone      | 把远端仓库下载到本地                 | 从网盘下载到电脑               |\n| origin     | clone时Git自动给“你克隆的那个远端”起的名字 | 默认远端的绰号                |\n| remote（远端） | 托管在别处的仓库副本                 | 云端那份                   |\n\n记住三件事：\n1. 经常保存（`git commit`）\n2. 推到远端（`git push`）\n3. 为实验开分支（`git checkout -b experiment`）\n![Git分支示意图](assets/posts/00.02-git-2.png)\n\n## 手动构建\n### 配置Git身份\n在上一节课的”安装基础开发工具“已经在WSL里完成Git的安装。注意Windows和WSL里的Git程序不是同一个，配置也是各自一套。\n```bash\ngit config --global user.name \"Your Name\"\ngit config --global user.email \"you@example.com\"\n```\n- 在WSL终端里执行，不是Windows PoweShell。`--global`写在WSL的`~/.gitconfig`，只对WSL里的git生效；Windows上的Git时另一套配置，互不影响。\n- name/email用你GitHub的用户名和注册邮箱，这样提交记录能对应到账号。\n- 验证：`git config --global --list`。\n### 日常工作流\n```bash\ngit status\ngit add file.py\ngit commit -m \"Add perceptron implementation\"\ngit push origin main\n```\n逐条解释：\n1. 随时用，看改了哪些问价/哪些已暂存。动手前先看一眼是好习惯。\n2. 把文件放进暂存区。可跟多个文件名，后`git add .`（当前目录全部），但别无脑 `add .`，先 status 确认没有不该提交的东西。\n3. 后面是提交说明，写清楚\"这次改了啥\"。用动词开头（`Add`/`Fix`/`Update`/`Remove`），别写 `update` 这种没信息的。\n4. `origin` 是远端名（clone 时自动设的），`main` 是分支名。合起来是\"把本地 main 推到 origin 的 main\"。\n### 为实验开分支\n```bash\ngit checkout -b experiment/new-optimizer\n\n# ……改代码，提交……\n\ngit checkout main\ngit merge experiment/new-optimizer\n```\n- `git checkout -b 名字` = 创建新分支并立刻切换过去（`-b` = branch）。新版本 Git 的等价写法 `git switch -c 名字`。\n- 在分支上改代码、commit，不会影响 main——这就是\"做实验不破坏主线\"。\n- `git checkout main` 切回 main。\n- `git merge 分支名` 把那个分支的改动合并进来。\n### 在本课程仓库里干活\n你不能直接推送到课程仓库，只有维护者拥有写入权限。先在 GitHub 上 fork（右上角的 Fork 按钮），你账号下就多了一份副本。\n执行下方命令前先`cd ~`确保在home目录下。\n```bash\n# 原教程没有但推荐增加一句命令：\n# 以后课程更新，用 `git fetch upstream` + `git merge upstream/main` 就能同步到你的 fork。\ngit remote add upstream https://github.com/fancyboi999/ai-engineering-from-scratch-zh.git\n\n# 接着原教程内容继续\ngit clone https://github.com/YOUR-USERNAME/ai-engineering-from-scratch-zh.git\n# 注意，在00.01阶段的时候已经clone过一次课程文件了，这一步就不需要了，但是需要把这个目录的origin从课程仓库改成你自己的fork：\ncd ai-engineering-from-scratch\ngit remote -v   # 先看现在指向哪，应该是 fancyboi999\ngit remote set-url origin https://github.com/YOURNAME/ai-engineering-from-scratch-zh.git\ngit remote -v   # 再确认，应该变成你的 GitHub 用户名了\n\n# 然后接着教程：\ngit checkout -b my-progress\n# 这部分是需要跟着课程做的工作，完成之后用下方命令提交你的代码\ngit push origin my-progress\n```\n逐行解释：\n1. 把你 fork 到 GitHub 的副本完整下载到 WSL 本地（文件 + 提交历史 + 分支）。`YOUR-USERNAME` 换成你的 GitHub 用户名。执行后在当前目录会生成 `ai-engineering-from-scratch-zh/` 文件夹，并自动把 `origin` 设为这个地址。以后更新用 `git pull`，不用再 clone。\n2. 进入刚下载的目录。之后所有 git 命令都在这里跑。git 靠目录里的 `.git` 隐藏文件夹认出这是仓库。\n3. 创建并切换到新分支 `my-progress`，用 `git branch --show-current` 确认当前分支。\n4. 把本地 `my-progress` 的提交上传到远端（origin = 你的 GitHub 副本）。\n\n阶段00.02完成 ✓\n\n进度 2/542"
    },
    {
      "id": "AI lession 00.01",
      "title": "环境配置_手搓代码00.01",
      "date": "2026.12.13",
      "category": "笔记",
      "readTime": "约 5 分钟阅读",
      "tags": [
        "代码",
        "学习"
      ],
      "summary": "这套课的目标是\"全栈 AI 工程师\"。​完整的 AI 工程链是：数学基础 → 模型训练 → 应用开发 → 性能调优，这套课程将逐一拆解。",
      "plateClass": "plate--tri",
      "plateLabel": "",
      "markdown": "偶然发现一套从零到 AI 全栈的课程——对立志古法手搓代码、早晚要当代码仙人的我来说，这属于命中注定要点进去的东西。\n课程本身够基础、够详细。我又把自己踩过的坑一个个填进去，重新细化了一遍，主打一个把坑提前踩完。\n所以《古法代码》系列是写给也想修成伟大 AI 全栈工程师的你的，别再从零开始撞墙了。\n> 原课程链接：从第一性原理走向生产 AI。( [https://aieng-zh.cn/prereqs.html](https://aieng-zh.cn/prereqs.html) )\n> \n> 附上工作条件：Windows 11 + WSL + VS Code\n## 理论学习\n**基本概念：**\n- **WSL（Windows Subsystem for Linux）** 的核心作用是：让你在 Windows 系统上，直接运行一个完整的 Linux 环境，而不需要安装虚拟机或搞双系统启动。\n- **虚拟环境**为每个项目隔离包版本。没有它们，为一个项目升级 PyTorch 可能会破坏另一个依赖旧版本的项目。\n\n**一个 AI 工程环境有四层**，我们自底向上安装。每一层都依赖它下面的那一层。\n```text\n4 AI/ML 库：PyTorch、JAX、transformers 等\n3 语言运行时：Python 3.11+、Node 20+、Rust、Julia\n2 包管理器：uv、pnpm、cargo、juliaup\n1 系统基础：操作系统、shell、git、编辑器、GPU 驱动\n\n安装顺序（自下而上）：系统底座 → 包管理器 → 语言运行时 → AI 库\n排错顺序（自上而下）：AI 库报错时，往下层找根因\n```\n这套课的目标是\"**全栈 AI 工程师**\"。\n​完整的 AI 工程链是：数学基础 → 模型训练 → 应用开发 → 性能调优，四个环节各自有最顺手的语言。\n- Python：其生态统治了机器学习（PyTorch、numpy、transformers），所以它是主线\n- Nodes：但 Agent、MCP 服务器、Web 应用这些应用层用 TypeScript 更合适\n- Rust：推理引擎等性能关键部分用 Rust\n- JULIA：数学基础课用 Julia 表达最自然\n\n| 语言                    | 本质              | 干什么用                 | 工具                 |\n| --------------------- | --------------- | -------------------- | ------------------ |\n| Python                | AI/ML 主力语言，生态最大 | 训练模型、处理数据、脚本实验       | uv、numpy、PyTorch   |\n| Nodes.js / TypeScript | 应用层与工具链         | Agent、MCP 服务器、Web 界面 | fnm、pnpm、npx       |\n| Rust                  | 性能与安全优先的系统语言    | 推理引擎、高性能服务           | rustup、rustc、cargo |\n| Julia                 | 科学计算专用，数学友好     | 线性代数、数值模拟、数学基础       | julia、Pkg          |\n\n\n## 环境配置\n### 1. 系统基础+课程仓库\n#### 1.1 安装 WSL2 和 Ubuntu\n1. 按 `Win + R`，运行 `optionalfeatures.exe`，确认勾选了 \"Windows 子系统 Linux 版\" 和 \"虚拟机平台\" 两项。\n2. 以管理员身份运行 PowerShell。\n3. 执行一键安装命令（实测需要挂梯子）：\n\t```bash\n\twsl --install\n\t```\n\t装完后重启电脑（Win11 实测不需要重启；Win10 需要）。\n4. 初始化 Ubuntu：重启后 Ubuntu 一般会自动启动，按提示创建 Linux 用户名和密码即可。\n\n> 原教程用的是 `wsl --install -d Ubuntu-24.04`，`-d` 用来指定发行版版本。一键命令装的是默认 Ubuntu，对课程完全够用；想精确装 24.04 可用原教程那条命令，先 `wsl --list --online` 看有哪些可选发行版。\n#### 1.2 在 VS Code 中连接 WSL\n让 VS Code 在 Ubuntu 环境里工作，需要装一个扩展（VS Code 本体仍装在 Windows 上，不要装进 WSL）：\n1. 打开 Windows 上的 VS Code。\n2. 按 `Ctrl+Shift+X` 打开扩展商店，搜索 \"WSL\"，安装发布者为 Microsoft 的那个扩展。\n3. 安装后，点击 VS Code 左下角的远程窗口指示器（绿色/蓝色图标），选择 \"Connect to WSL\"，随后vscode会自动下载服务器。\n4. 连接成功后，左下角会显示 \"WSL: Ubuntu\"，表示你现在处于 Linux 环境中。\n\n从这里打开集成终端（`Ctrl + ,`），==后面步骤的所有命令都在WSL终端里敲==。\n#### 1.3 安装基础开发工具（从这里开始在WSL 里执行）\n```bash\nsudo apt update && sudo apt install -y build-essential git curl wget unzip\n```\n命令拆解：\n- sudo apt update：更新软件包索引（不是安装）。相当于刷新\"软件商店的目录\"，让系统知道有哪些包、哪个版本最新。\n- sudo apt install -y ... ：安装后面列的包。\n安装了五个包：\n\n| 包               | 作用                   | 为什么这门课需要                                   |\n| --------------- | -------------------- | ------------------------------------------ |\n| build-essential | 编译工具链（gcc/g++/make等） | 有些python包需要现场编译，没它会装失败                     |\n| git             | 版本控制                 | 克隆课程仓库/提交代码                                |\n| curl            | 从网址下载文件              | 后面装uv/fnm/rust/julia全靠`curl ... \\| sh`这种命令 |\n| wget            | 另一个下载工具              | 备用，有些脚本用它                                  |\n| unzip           | 解压 .zip              | fnm安装器会检查它，缺了直接退出                          |\n\n#### 1.4 拉取课程仓库\n```bash\n# 先确认所在路径是 /home/你的用户名\ncd ~          # 进入你的 home 目录\npwd           # 打印当前完整路径\necho $HOME    # 直接显示 home 目录路径\n#随后将仓库克隆到 /home/你的用户名\ngit clone https://github.com/fancyboi999/ai-engineering-from-scratch-zh.git \ncd ai-engineering-from-scratch-zh \nls # 能看到 README.md 和 phases/ 就对了\n```\n- 仓库不要放在 `/mnt/c/...` 那是 Windows 磁盘的挂载点。跨文件系统不仅慢，还会带来权限和换行符问题。\n- 已经克隆过就 `cd` 过去，不要重复克隆。后面所有 `python3 phases/.../verify.py` 都必须在这个目录里执行，否则会报\"找不到文件\"。\n\n每节课对应一个目录，例如 `phases/01-math-foundations/01-linear-algebra-intuition/`。其中包含 `docs/zh.md`（课程正文）、`code/`（要构建和运行的程序）、`outputs/`（课程产物）和 `quiz.json`。\n\n**本课中的命令都要从仓库根目录执行**，也就是同时包含 `README.md` 和 `phases/` 的目录。预检只检查你准备开始的路线；默认跳过后面课程才会用到的工具，避免刚入门时被一墙 warning 淹没。\n### 2. 包管理器+语言运行时\n#### 2.1 用 uv 配置 Python\n```bash\ncurl -LsSf https://astral.sh/uv/install.sh | sh\n# 安装后重开终端（或 `source ~/.bashrc`），然后：\nuv python install 3.12\nuv venv\nsource .venv/bin/activate\nuv pip install numpy matplotlib jupyter\n```\n- 思路解释：安装uv，使用uv下载python，然后再创建venv环境，最后切换到该虚拟环境工作。\n- `curl -LsSf ... | sh`：下载脚本并直接执行。`-L` 跟随重定向，`-s` 静默，`-S` 出错仍显示，`-f` HTTP 失败时返回非零。不想用 `curl | sh` 可换 `pip install uv`\n- `source .venv/bin/activate`：把当前终端切换到这个虚拟环境。关掉终端就失效，下次要重新执行；激活后命令提示符通常会出现 `(.venv)`。\n- **`uv pip install ...`：必须在激活后执行**，uv 才知道要装进 `.venv`。uv 是用 Rust 写的 Python 包管理器，比 pip 快 10–100 倍，并且自动管理虚拟环境。\n\n> 下载的三个包的解释：\n> - numpy — 算数。Python 数值计算的基石，核心是多维数组 ndarray。后面机器学习的数据基本都以 numpy 数组形式流转。\n> - matplotlib — 画图。\n> - jupyter — 交互式笔记本。在浏览器里把代码分成一格一格运行，立刻看到输出和图表，非常适合学习和做实验；启动用 jupyter lab 或 jupyter notebook。\n\n验证：\n- 敲 `python` 进入交互模式逐行输入（退出用 `exit()`）。若提示 `python: command not found`，用 `python3` 代替。\n- 把下方 Python 代码直接在终端里逐行输入：\n```python\nimport sys\nprint(f\"Python {sys.version}\")\n\nimport numpy as np\nprint(f\"NumPy {np.__version__}\")\na = np.array([1, 2, 3])\nprint(f\"Vector: {a}, dot product with itself: {np.dot(a, a)}\")\n```\n显示如下内容表示正常（代码里 `np.dot(a, a)` 的结果是 1²+2²+3² = 14）：\n```text\nPython 3.12.16 (main, Nov 24 2026, 16:58:06) [Clang 23.1.3 ]\nNumPy 2.5.5\nVector: [1 2 3], dot product with itself: 14\n```\n#### 2.2 用 fnm + pnpm 配置 Node.js\n**Node.js 是什么**：让 JavaScript 跑在浏览器之外的运行时（基于 Chrome 的 V8 引擎）。原本 JS 只能写在网页里，有了 Node.js 才能在命令行和服务器上运行，读写文件、发网络请求、启动服务。\n\n**为什么 AI 课程要学它**：\nPython 负责模型、训练、数据处理（课程阶段 1–12）；\nNode.js + TypeScript 负责 Agent、MCP 服务器、Web 应用和工具链（阶段 13–17）。这些应用层领域里 TypeScript 的类型系统和 npm 生态更有优势，两者是互补而非替代。\n\n使用镜像脚本安装fnm：\n```bash\ncurl -fsSL https://www.fnmnode.com/install.sh | bash\n# 安装后重开终端\nfnm install 22\nfnm use 22\nnpm install -g pnpm\nnode -e \"console.log('Node', process.version)\"\n```\n> - **fnm**（Fast Node Manager）是 Node 的**版本管理器**，管\"用哪个 Node 版本\"——`install 22` 下载 Node 22，`use 22` 切换到该版本下。对应 Python 世界里的 uv（uv 管 Python 版本）。类似工具还有 nvm，fnm 用 Rust 编写、更快。\n> - **pnpm**（performant npm）是**包管理器**，管\"项目里装哪些库\"——对应 Python 世界里的 `uv pip` / pip。`npm install -g pnpm` 是用 Node 自带的 npm 把 pnpm 装成全局命令；之后用 `pnpm install 包名` 装项目依赖，比 npm 快且用硬链接复用包、省磁盘。\n> - **npx 是 npm 自带的\"临时执行命令\"工具**。与 npm/pnpm 用来安装包不同，`npx` 是**直接运行**某个包里的命令：本地有就用本地的，没有就临时下载到缓存再运行，不会把包装进你的项目依赖。`npx tsx hello.ts` 就是临时调用 tsx 来运行 TypeScript 文件；下载过的包会留在缓存里，下次更快。\n\n- fnm 安装器会先检查 `unzip`，缺少时直接报 `Not installing fnm due to missing dependencies.` 并退出。准备阶段已经装好；如果跳过了，补跑 `sudo apt install -y unzip`。\n- 后续课程里 TypeScript 文件用 `npx tsx xxx.ts` 运行——Node 本身不能直接执行 `.ts`。\n#### 2.3 Rust\n用于性能关键的课程（推理、系统）。\n```bash\ncurl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh\n# 安装后重开终端\nrustc --version\ncargo --version\n```\n- **Rust** 是一门强调性能与内存安全的系统级语言（没有垃圾回收，速度接近 C/C++），课程里用于推理、系统等性能关键部分。安装脚本 `rustup` 是 Rust 的版本管理器（类似 Node 的 fnm），它会装上下面两个工具：\n\t- **rustc**：Rust 的**编译器**，把 `.rs` 源码编译成可执行程序。\n\t- **cargo**：Rust 的**包管理器 + 构建工具**，负责下载依赖、编译、测试和运行项目（`cargo run`）。地位类似 Python 的 uv、Node 的 pnpm。\n#### 2.4 JULIA\n用于 Julia 大放异彩的数学密集型课程。\n```bash\ncurl -fsSL https://install.julialang.org | sh\n# 安装后重开终端\njulia -e 'println(\"Julia \", VERSION)'\n```\n- **Julia** 专为科学计算和数学优化，写起来像 Python 一样顺手，速度却接近 C。课程里只用于第 1 阶段的数学基础课，可以等到用的时候再装。\n\t- 用 `curl -fsSL https://install.julialang.org | sh` 安装，`julia -e 'println(\"Julia \", VERSION)'` 验证；\n\t- 它的包管理器叫 **Pkg**，运行器就是 `julia` 命令。\n### 3. GPU 配置\n- CUDA 是 NVIDIA 专属的并行计算平台，让你能在数千个 GPU 核心上同时运行矩阵运算。PyTorch 和 TensorFlow 在底层都使用它。\n- 为什么要装CUDA：Windows 平时自动装的是基础显示驱动，只负责把画面显示出来。但 AI 训练需要的是 GPU 的通用并行计算能力（CUDA）​，这个能力只有 NVIDIA 官方完整驱动才开放。\n#### 判断电脑中是否有GPU以及是不是NVIDIA\n1. **Windows 任务管理器**：`Ctrl+Shift+Esc` → 「性能」→ 「GPU」，左侧会列出 GPU 0 / GPU 1，点开看名称：\n    - 含 NVIDIA / GeForce / RTX / Quadro → 有 NVIDIA 独显，可以用 CUDA，继续下面的 CUDA 安装。\n    - 只有 Intel / AMD / Radeon / UHD / Iris → 是核显或 AMD 卡，没有 CUDA，跳过 CUDA 安装，直接用 CPU 版。\n2. **WSL 终端二次验证**：跑 `nvidia-smi`。能输出一张显卡信息表格就说明驱动和 WSL 都通了；报 `command not found` 或找不到驱动，说明没有 NVIDIA 卡或驱动没配好——此时直接用 CPU 即可。（`nvidia-smi` 只证明驱动和显卡在，不代表 PyTorch 能用 CUDA；最终判据是 `torch.cuda.is_available()`。）\n3. **PowerShell 备选**：`Get-CimInstance Win32_VideoController | Select-Object Name` 也能列出显卡名。\n\n==本机无独立 NVIDIA 显卡，故后续使用 CPU 版。\n没有 GPU 完全不影响学习：绝大多数课程在 CPU 上就能跑，只有训练密集型章节才需要 GPU，那时用 Google Colab 或云端 GPU 即可。\n下面同时提供GPU版的教程。==\n#### 安装显卡驱动\n1. 去 NVIDIA 官网驱动下载页 [https://www.nvidia.com/Download/index.aspx](https://www.nvidia.com/Download/index.aspx) （中文 WSL 专页：[https://www.nvidia.com/zh-cn/geforce/drivers/wsl](https://www.nvidia.com/zh-cn/geforce/drivers/wsl) ）\n2. 选显卡型号，系统选 Windows 11 64-bit，类型选 Game Ready Driver 或 Studio Driver 都行（都含 WSL 组件）\n3. 安装时选「自定义安装」→ 勾「执行清洁安装」（清掉旧驱动，避免残留冲突）→ 完成 → 重启\n4. 验证：PowerShell 和 WSL 里各跑一次 nvidia-smi，都出表格就通了\n\n注意：WSL2 不是一台独立电脑，它是跑在 Windows 里的子系统；显卡是插在主板上的物理硬件，由 Windows 直接管理。所以 NVIDIA 驱动只装在 Windows 侧，装一次 Windows 和 WSL 就能共用——不要在 WSL 的 Ubuntu 里再用 apt 装一遍 Linux 版驱动。\n### 4. AI/ML 库\n#### 安装PyTorch\nPyTorch 是一个深度学习框架（Python 库），装在 `.venv` 里。PyTorch 可以通过CUDA调用 GPU，而 CUDA 能力由官方驱动提供。依赖链：`PyTorch → CUDA → NVIDIA 驱动 → 物理显卡`。\n\nNVIDIA（WSL2 / Linux / Windows）：\n```bash\n# 装 PyTorch 前确认 GPU 可用（CPU版略过）\nnvidia-smi\n# 以下命令在 WSL 的 Ubuntu 终端里、激活 `.venv` 之后执行\n# GPU版：安装带 CUDA 的 PyTorch\nuv pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124\n# CPU版：安装 CPU 版的 PyTorch\nuv pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cpu\n```\n- 很容易混的一点：\n\t- cu124 wheel 自带的是 CUDA 运行时库（runtime）​：比如 cudnn、cublas 这些库，PyTorch 靠它们做运算。自带这些，意味着你不用另装 CUDA Toolkit。\n\t- wheel 不含 NVIDIA 显卡驱动（driver）​：驱动是跟硬件对话的底层软件，没办法打进 Python wheel 里。\n- 类比：wheel 自带的是\"工具箱\"（运行时库），驱动是\"桥梁\"——没有桥，工具箱根本调不到显卡。\n```python\n# 验证\nimport torch\nprint(f\"CUDA available: {torch.cuda.is_available()}\")           # macOS 上为 False，符合预期\nprint(f\"MPS available:  {torch.backends.mps.is_available()}\")   # Apple Silicon 上为 True\nif torch.cuda.is_available():\n    print(f\"GPU: {torch.cuda.get_device_name(0)}\")\n    \n# 两个都 False = 在用 CPU\n```\n## 开始课程第一步（验证环境）\n```bash\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route beginner\n```\n也可以只检查你要走的路线：\n```bash\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route ml-foundations\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route llm-engineering\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route agents\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route mcp\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route agent-skills\npython3 phases/00-setup-and-tooling/01-dev-environment/code/verify.py --route certification\n```\n- `--route` 指定你即将走的路线，`beginner` 是从头开始的完整新手序列；其他可选值见原教程列表（`ml-foundations`、`llm-engineering`、`agents`、`mcp`、`agent-skills`、`certification`）。\n- 脚本只检查当前路线的必需工具，不会用后续课程的警告淹没你；想一并看可选依赖加 `--show-later`。\n- 失败时会给出探测到的路径或 import 错误 + 准确的修复命令——一次只修第一条，修完重跑。\n- Agent Skills / certification 路线还有人工检查项：脚本无法证明 AI host 已发现某个 skill。\n- 通过后输出 `Ready to start Beginner course.` 和下一节课命令。\n\n新手路线预检通过后，会直接打印第一节可运行的课：\n```text\nReady to start Beginner course. \nNext: python3 phases/01-math-foundations/01-linear-algebra-intuition/code/vectors.py\n```\n\n阶段00.01完成 ✓\n\n进度 1/542"
    },
    {
      "id": "book PM 01",
      "title": "产品经理的“职业病”，其实是一种思维超能力",
      "date": "2026.06.04",
      "category": "阅读",
      "readTime": "约 3 分钟阅读",
      "tags": [
        "产品",
        "思维"
      ],
      "summary": "《人人都是产品经理》读书笔记——作为产品经理最重要的也是最与众不同的一点思维方式便是：遇见事情第一反应是进行抛开事物的表面现象，发掘现象背后的本质，进行需求的采集。",
      "plateClass": "plate--grid",
      "plateLabel": "",
      "markdown": "> 读《人人都是产品经理》笔记 part1：产品经理的思维方式，本质上是训练一种对复杂系统进行结构化拆解的能力。\n\n### 一、思维方式的底层逻辑：从\"看见\"到\"看穿\"\n\n“一看到问题，马上就想答案，这是典型的“学生”思维，因为我们所受的学校训练，绝大多数都是针对“经过简化的问题”​：有确定的目标、完备的信息，有刚刚学过的解法，有标准答案……”\n\n产品经理与普通决策者的一个核心分野，在于遇见问题时，产品经理的直觉是追问\"这背后的需求是什么\"。\n\n抛开现象看本质，发掘现象背后的本质也就是进行需求的采集。采集到真正的需求之后，往往也就能获得更多的选择路径，有更多的价值判断的方案。\n### 二、决策原则：先定义问题，再求解\n我非常喜欢本书的一句话是：“只做一次的事情找可行解，反复做的事情求最优解。”\n\n这句话实际上划分了两类决策的底层逻辑：\n- **可行解思维**：对应一次性、低试错成本的情境。此时过度追求最优是一种认知资源的浪费，\"足够好\"即是合理终点。\n- **最优解思维**：对应高频、反复发生的操作。微小的效率提升在长期尺度下将产生显著的复利效应，值得投入更多设计成本。\n\n产品经理的做事原则是：先搞清楚问题，后选择方法。本质上是对决策顺序的严格约束。在问题定义不清晰之前，任何方案讨论都是低效的。\n\n### 三、性格特质的结构性价值\n\n书中提到的几项性格特质，并非泛泛的职场鸡汤，而是与产品经理的工作性质存在内在耦合：\n\n| 特质        | 功能定位                            |\n| --------- | ------------------------------- |\n| 好奇心与热爱生活  | 保持对前沿信息的敏感度，防止认知僵化              |\n| 理想主义+大局观  | 在短期交付压力与长期产品愿景之间维持张力平衡          |\n| 沟通能力与团队精神 | 众人拾柴火焰高                         |\n| 抗压与情绪调节   | 产品决策天然伴随不确定性与多方博弈，情绪稳定性是持续输出的前提 |\n\n值得注意的是，这些特质并非要求个体天生具备，而是指向一套可通过刻意练习内化的行为模式。\n\n### 四、一点个人反思\n\n将产品经理的思维方式迁移到个人成长领域，会发现一个有趣的同构性：**人生诸多困境，同样源于混淆了\"方案\"与\"目标\"**。我们常常执着于某一条路径（考研、考公、进入某家公司），却未曾认真追问这条路径背后真正想满足的需求是什么。\n\n从这个角度看，产品经理的\"职业病\"——那种凡事追问本质、区分手段与目的、在不确定性中做有限理性决策的习惯——不仅适用于职场，也适用于对自我生活的设计。\n\n> **关于本书**\n> \n> 本文内容基于苏杰《人人都是产品经理》的读书笔记与个人思考整理。该书以较为体系化的方式梳理了产品从需求分析到项目落地的全流程方法论，适合对产品设计、项目管理或系统性决策感兴趣的读者参考。\n\n*个人观点，仅供参考。*"
    },
    {
      "id": "deep learning",
      "title": "深度学习_人工智能领域",
      "date": "2025.11.12",
      "category": "原创",
      "readTime": "约 7 分钟阅读",
      "tags": [
        "AI",
        "记录"
      ],
      "summary": "关于深度学习的概念与模型介绍。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "深度学习是一种让计算机自己“学会看世界”的方法——它模仿人脑处理信息的方式，通过多层“过滤器”自动从原始数据（比如图片、声音）中提取有用特征，最终完成识别、分类等任务。典型的深度学习模型包括卷积神经网络(CNN)、循环神经网络(RNN)和Transformer等。\n## 模型介绍\n### 卷积神经网络（图像识别）\n==卷积神经网络 (Convolutional Neural Networks, CNN)==在处理图像时，不是直接分析整个图像，而是先提取局部特征（如边缘、纹理或特定部件），然后逐步组合这些特征进行对象识别，例如判断图像中是否有指定对象。\n\n**工作原理**：\n- 卷积层：像用放大镜看图片的局部区域，提取边缘、颜色等特征\n- 池化层：把图片\"压缩\"一下，保留重要特征，减少计算量\n- 全连接层：最后把所有特征组合起来，判断图片内容\n\n**为什么厉害**：\n- 专门处理有空间结构的数据，比如图像\n- 可以自动学习哪些特征重要（比如识别猫时关注\"尖耳朵\"）\n- 现在的图像识别准确率能达到95%以上\n\n**应用场景**：\n- 手机相册自动分类照片（\"猫\"、\"狗\"、\"风景\"）\n- 自动驾驶中的车辆识别\n- 人脸识别解锁手机\n- 医疗影像分析（比如X光片识别病变）\n\n### 循环神经网络（序列数据处理）\n==循环神经网络 (Recurrent Neural Networks)==在处理序列数据时，能够利用历史信息来理解当前内容，例如在文本中通过前文信息来解析代词的指代对象。\n\n**工作原理**：\n\n- RNN有一个\"记忆\"（隐藏状态），会记住之前的信息\n- 每个时间步的输入不仅包括当前数据，还包括之前的\"记忆\"\n- 通过不断更新\"记忆\"，来处理序列数据\n\n**为什么厉害**：\n\n- 专门处理有顺序的数据，如文本、语音、时间序列\n- 能理解上下文关系\n\n**局限性**：\n\n- 处理长序列时容易\"忘记\"前面的信息（梯度消失问题）\n- 为了解决这个问题，发展出了LSTM和GRU等改进版\n\n**应用场景**：\n\n- 语音识别（把语音转成文字）\n- 机器翻译（把中文翻译成英文）\n- 文本生成（写故事、写诗）\n- 股票价格预测\n\n### Transformer（语言处理革新）\n==变换器 (Transformer)==模型通过自注意力机制能够同时处理序列中的所有元素，综合全局信息进行计算，而不是按顺序逐个处理，从而更高效地捕捉长距离依赖关系。\n\n**工作原理**：\n\n- 自注意力机制：让每个词都能关注到句子中其他相关的词（例如\"他\"会关注到前面提到的\"小明\"）\n- 并行处理：不像RNN那样一个一个处理，可以同时处理整个句子\n- 编码器-解码器结构：编码器理解输入，解码器生成输出\n\n**为什么厉害**：\n\n- 处理长句子更有效，不会\"忘记\"前面的内容\n- 计算速度快（可以并行处理）\n- 成为当前自然语言处理的主流架构\n\n**应用场景**：\n\n- 机器翻译（Google翻译、DeepL等）\n- 生成式AI（如ChatGPT、文心一言）\n- 文本摘要（把长文章压缩成短摘要）\n- 问答系统（像Siri、小爱同学的智能问答）\n\n## 模型对比\n| 特点         | CNN        | RNN         | Transformer |\n| ---------- | ---------- | ----------- | ----------- |\n| 主要处理数据 | 图像、视频等空间数据 | 序列数据（文本、语音） | 序列数据（尤其长序列） |\n| 核心机制   | 卷积操作提取局部特征 | 记忆历史信息      | 自注意力机制      |\n| 处理顺序   | 从局部到整体     | 顺序处理        | 并行处理        |\n| 典型应用   | 图像识别、人脸识别  | 语音识别、文本生成   | 机器翻译、文本生成   |\n| 速度     | 中等         | 较慢（顺序处理）    | 快（并行处理）     |"
    },
    {
      "id": "learning model in AI",
      "title": "学习范式与迁移学习_人工智能领域",
      "date": "2025.11.12",
      "category": "原创",
      "readTime": "约 11 分钟阅读",
      "tags": [
        "AI",
        "记录"
      ],
      "summary": "整理了几种学习范式的概念辨析和基本原理。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "## 几种学习范式\n### 监督学习\n[监督学习](https://www.ibm.com/think/topics/supervised-learning)是一种机器学习方法，其特点是使用带标签的数据集。这些数据集旨在训练或“监督”算法，使其能够准确地对数据进行分类或预测结果。通过使用带标签的输入和输出，模型可以衡量其准确性并随着时间的推移不断学习。\n\n在[数据挖掘](https://www.ibm.com/think/topics/data-mining)中，监督学习可以分为两类问题：分类和回归\n- **分类**问题使用算法将测试数据**准确地分配到特定类别中**，例如区分苹果和橘子。或者，在现实世界中，监督学习算法可用于将垃圾邮件分类到单独的文件夹中，而不是收件箱。线性分类器、支持向量机、决策树和[随机森林](https://www.ibm.com/think/topics/random-forest)都是常见的分类算法。\n- **回归**是另一种监督学习方法，它使用算法来**理解因变量和自变量之间的关系**。回归模型有助于根据不同的数据点预测数值，例如预测特定企业的销售收入。一些常用的回归算法包括线性回归、逻辑回归和多项式回归。\n\n### 半监督学习\n**半监督学习**是一种折衷方案，它使用包含标记数据和未标记数据的训练数据集。当难以从数据中提取相关特征，以及数据量庞大时，半监督学习尤其有用。\n\n监督学习可以分为两类问题：**分类**和**回归**（效果较监督学习更好）。\n\n无标签数据虽然不知道答案，但它能告诉我们数据大概是怎么分布的。模型可以学会“决策边界应该避开数据密集的区域”，从而得到更合理的分类边界。\n- 半监督学习非常适合**医学图像**，因为少量训练数据就能显著提高准确率。例如，放射科医生可以对一小部分 CT 扫描图像进行肿瘤或疾病标记，以便机器能够更准确地预测哪些患者可能需要进一步的医疗护理。\n- 你要识别猫狗图片，但只手工标注了100张。同时你还有10万张未标注的猫狗图片。半监督学习会同时使用这100张标注和10万张未标注图片来训练一个分类器，其效果远好于只使用那100张图片。\n\n### 无监督学习\n[无监督学习](https://www.ibm.com/think/topics/unsupervised-learning)利用机器学习算法来分析和聚类未标记的数据集。这些算法无需人工干预即可发现数据中隐藏的模式（因此，它们是“无监督的”）。只需要少量带标签数据 + 大量无标签数据、\n\n无监督学习模型主要用于三个任务：聚类、关联和降维：\n- **聚类**是一种数据挖掘技术，用于**根据未标记数据的相似性或差异性对其进行分组**。例如，K 均值聚类算法将相似的数据点分配到不同的组中，其中 K 值代表分组的大小和粒度。该技术可用于市场细分、图像压缩等领域。\n- **关联学习**是另一种无监督学习方法，**它使用不同的规则来发现给定数据集中的变量之间的关系**。这些方法常用于购物篮分析和推荐引擎，例如“购买此商品的顾客还购买了”之类的推荐。\n- **降维**是一种学习技术，用于**处理数据集中特征（或维度）过多的情况**。它将数据输入数量减少到可管理的规模，同时保持数据的完整性。通常，这种技术用于数据预处理阶段，例如，当自编码器去除视觉数据中的噪声以提高图像质量时。\n#### 自监督学习\n这是无监督学习的一个强大子集。它的核心技巧是：**从数据自身自动生成标签**，从而把一个问题转化为一个监督学习问题。 不是为了直接解决某个具体任务，而是为了从一个巨大的无标签数据集中**学习到一个高质量、通用的数据表示**。这个“表示”可以很好地服务于**后续的众多任务**。\n\n大语言模型（如ChatGPT的预训练）：这是最典型的例子。训练时，模型会拿到一段文本，然后**随机遮盖掉一些词**。它的任务就是根据上下文来预测被遮盖的词是什么。在这个过程中，**输入是遮盖后的句子，标签就是被遮盖的词本身**。通过在海量文本上做这个“完形填空”游戏，模型学会了语法、语义和世界知识，而所有这些都**不需要任何人工标注**。\n\n自监督学习模型主要用于两个任务：**表示学习**，**预训练**。\n\n- 如何工作：它通过设计一个 pretext task”，让模型从数据自身中学习。\n    - **Pretext Task**：一个辅助任务，其标签可以从输入数据中自动生成，无需人工。\n    - 最经典的例子就是**掩码语言模型**：把一句话里的词遮住，让模型预测被遮住的词。通过这个“完形填空”游戏，模型学会了语法、语义和知识。\n- 核心逻辑：能够完成这种“ pretext task”的模型，必然对数据的内在结构有深刻的理解。训练完成后，这个模型就成为一个强大的**特征提取器**\n- 例子：RNA-FM——通过“预测被掩码的核苷酸”这个pretext task，学会了RNA的进化规律和结构倾向。\n\n### 强化学习\n\n强化学习（Reinforcement Learning）类似于监督学习，但未使用样本数据进行训练，是是通过不断试错进行学习的模式。\n\n在强化学习中，有两个可以进行交互的对象：智能体（Agnet）和环境（Environment），还有四个核心要素：策略（Policy）、回报函数（收益信号，Reward Function）、价值函数（Value Function）和环境模型（Environment Model），其中环境模型是可选的。\n\n强化学习常用于机器人避障、棋牌类游戏、广告和推荐等应用场景中\n\n## 几种学习模式的横向比较\n\n| 模型    | 主要区别   | 目标                    | 应用领域           | 学习目标                              |\n| ----- | ------ | --------------------- | -------------- | --------------------------------- |\n| 监督学习  | 有人工标注  | 预测新数据的结果              | 情感分析、天气预报、价格预测 | 学习从输入到预定义输出的**映射关系**。             |\n| 半监督学习 | 部分人工标注 | 监督学习的加强版              | 医学影像（小样本量）     | 利用**无标签数据**的分布来**增强**从少量标签中学到的模式。 |\n| 无监督学习 | 无人工标注  | 从数据中获取洞见              | 异常检测、客户画像、医学影像 | 发现数据内在的**结构、分组或简化表示**。            |\n| 自监督学习 | 无人工标注  | 从数据本身生成标签，然后像监督学习一样训练 | 预训练            | 学习数据自身丰富的**通用表示**。                |\n\n- 缺点对比\n\t- 监督学习：模型训练耗时较长，且输入和输出变量的标签需要专业知识\n\t- 无监督学习：除非人工干预验证输出变量，否则无监督学习方法可能会产生严重偏差的结果\n\n半监督与自监督\n\n- **半监督**：通常是一个一步到位的过程。模型在训练时同时看到有标签和无标签数据，并输出一个可以直接使用的分类器。\n- **自监督**：通常是一个**两阶段**的过程：\n\t- 阶段一（预训练）：在海量无标签数据上通过pretext task进行自监督学习，得到一个基础模型。\n\t- 阶段二（微调）：将这个基础模型在一个小的、有标签的特定任务数据集上进行监督学习微调，使其适应具体任务（如情感分析、蛋白质功能预测）。\n\n\n> 总而言之\n> - **监督学习**：直接教你解特定的题。\n> - **无监督学习**：给你一堆东西，让你自己找规律。\n> - 半监督学习：通过小样本量的标注，提高模型输出结果准确度。\n> - **自监督学习**：给你一堆东西，然后让你自己出题自己答，通过这个过程彻底理解这些东西的内在规律，从而成为一个博学的“专家”，为后续解决各种具体问题打下坚实基础。这正是RNA-FM和当今众多大模型成功的关键。\n\n![学习范式](assets/posts/AI-in-Biotechnology-3.png)\n## 协同作用\n\n**自监督预训练 + 半监督/监督微调**\n\n- 先用**自监督学习**在超大规模无标签数据上训练一个基础模型（如RNA-FM），让它学到通用知识。\n- 然后，你可以用**半监督学习**的思路，用这个基础模型和“少量标注数据+大量未标注数据”去解决一个非常具体的下游任务。\n\n## 迁移学习框架\n迁移学习是一种[机器学习](https://www.ibm.com/cn-zh/topics/machine-learning)技术，利用在一个任务或数据集上获得的知识来提高另一个相关任务和/或不同数据集上的模型性能。也就是说，迁移学习利用在一个场景中学习到的知识来提高在另一个场景中的泛化性。\n![迁移学习框架-1](assets/posts/transfer-learning-1.png)\n![迁移学习框架-2](assets/posts/transfer-learning-2.png)\n\n\n> 参考资料: \n> 1. [https://www.ibm.com/cn-zh/think/topics/transfer-learning](https://www.ibm.com/cn-zh/think/topics/transfer-learning)\n> 2. [https://www.eet-china.com/mp/a375992.html](https://www.eet-china.com/mp/a375992.html)"
    },
    {
      "id": "AI in Biotechnology",
      "title": "人工智能在生命科学领域的应用",
      "date": "2025.11.09",
      "category": "原创",
      "readTime": "约 11 分钟阅读",
      "tags": [
        "AI",
        "生物"
      ],
      "summary": "探讨AI在生命科学领域的地位和应用方式，本文重点调研了转录组相关的大模型信息。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": ">我的调研将会关注以下几个方面：\n>1. AI在生命科学领域应用的必要性\n>2. 转录组相关模型定位于应用\n>3. 多模态模型的前瞻性地位\n>4. AI在生命科学领域的应用趋势\n\n## 人工智能在生命科学领域的应用\n### 背景介绍\n在生命科学领域，高通量技术正驱动数据呈“爆发式”增长，传统技术（如常规统计分析、手动数据比对和小型数据库查询）已无法应对此海量、高维度的数据挑战。对于一维的自然语言处理，只需要亿级token；对于二维图像和三维视频而言，需要十亿级token；而对于生命科学来讲，从1D到5D，需要万亿级token。\n![维度与token级别](assets/posts/AI-in-Biotechnology-1.png)\n而新兴技术（如机器学习、人工智能及其相关计算框架） 正成为破译生命密码的核心引擎，通过从数据中挖掘复杂模式，驱动着从新药研发到精准医疗的全面革新。\n\n### 应用的技术\n#### 人工智能的各层概念\n我们常说的AI其实是个非常宽泛的概念，它涵盖了所有使机器能够模拟人类智能行为的技术与研究。其中包含的机器学习ML才是通常理解中的”机器可以自主学习“的技术。更上一层的深度学习已经在生命科学领域有着广泛的应用。深度学习的灵感来自于人脑的神经网络系统，它使用包含多个层次（即“深度”）的神经网络模型来学习数据的复杂模式。在生命科学领域常用的三种模型是卷积神经网络CNN，循环神经网络RNN，转换器Transformer。预训练模型顾名思义就是指在一个大规模通用数据集上预先训练好的模型，它已经学习到了该领域的一些通用特征和知识。然后通过”迁移学习框架“将这些已经掌握的知识，迁移到其他模型中，在自己特定的任务上进行微调，从而节省大量训练时间和数据并减低成本。\n![AI相关的概念](assets/posts/AI-in-Biotechnology-2.png)\n今天我要介绍的几个与转录组相关的模型都是属于深度学习模型或预训练模型。\n\n由于今天将要介绍的模型是基于深度学习模型Transformer的，所以我先简单讲一下这个模型的工作方式：\nCNN是图像处理，RNN是序列处理，Transformer就是RNN的升级版，高级序列处理。RNN对序列的处理方式是顺序阅读，以开会为比喻，RNN就是圆桌周围的人逐一发表想法，算法依次记录这些信息，联系前后文从而分析归纳这个会议的内容。但是RNN有个问题是在长序列的研究上，表现不佳，会出现忘记前文的情况。Transformer则是一种基于 “自注意力机制” 的神经网络架构，类比会议就是大家在会议分小组讨论、头脑风暴，每个组专门去分析理解一个语义，这样就不需要顺序读取序列，而是对序列进行分段理解，同时把握序列总体的含义。\n\n#### 组学领域如何使用AI\n- 通过**深度学习**实现图像化处理和三维建模。\n- 利用**迁移学习框架**提升模型在小样本量场景下的性能。\n- 选择能够自主提取特征的**学习范式**，以减少人工标注。\n\n#### 学习范式\n我们都知道，训练一个模型就是让模型学习一类特定的知识，然后转化成指定的输出内容。这个学习的过程分为几个大类：监督学习、半监督学习、无监督学习以及其下的自监督学习。简单介绍下，监督学习就是给模型投喂的数据都是经过人工标注的，这种学习方式一般用于分类和回归（如图像分类、房价预测）；无监督学习就是投喂的数据未经标注，一般是用于聚类和降维（如客户分群、数据可视化）；半监督学习就是投喂少量标注数据和大量未标注数据，是监督学习的增强版；自监督学习是今天介绍模型会涉及到的一种学习方式，一般用于表示学习和与训练（如大语言模型、图像表示学习）。\n![学习范式](assets/posts/AI-in-Biotechnology-3.png)\n- 监督学习：完成特定任务（分类、回归）（如图像分类、房价预测）；\n- 半监督学习：完成特定任务（分类、回归），完成得更好；\n- 无监督学习：发现数据内在的结构、分组或简化表示（聚类、降维）（如客户分群、数据可视化）；\n- 自监督学习：学习数据自身丰富的通用表示（表示学习、预训练）（如大语言模型、图像表示学习）。\n\n### AI在转录组学中的应用\n#### 为什么要在转录组学中使用AI\n- 转录组学的重要性\n\t- RNA-seq帮助大家对RNA生物学的理解会越来越全面：从转录本在何时何地转录到RNA折叠以及分子互作发挥功能等。除了作为转录信息的载体外，RNA 还具有多种生物学相关功能，包括催化生化反应、调控转录、信号传导、 以及与其他分子结合。与靶分子结合的 RNA 适体可以抑制病毒复制、促进生物分子检测以及产生荧光 。\n- 为什么RNA结构难以被预测？\n\t- **分子特性复杂：** RNA骨架比蛋白质更灵活，结构动态多变，且缺乏蛋白质中多样的化学相互作用（如酸碱作用），主要依赖碱基配对和金属离子，使得预测更困难。\n\t- **信息密度低：** RNA仅由4种碱基组成，而蛋白质有20种氨基酸，每个RNA碱基携带的信息量较少，使得从序列中识别模式更具挑战性。\n\t- **数据稀缺：** 已知的RNA三维结构数据（如蛋白质数据库中的不足2000个）远少于蛋白质结构（近20万个），限制了AI模型的训练。\n\t- **历史关注度低：** 长期以来，RNA生物学未受到与蛋白质同等的重视。\n- 转录组需要关注的问题\n\t- **RNA结构是功能的核心基础**：RNA的三维结构直接决定其催化、调控等生物学功能，缺乏准确结构解析将阻碍对转录组生物学机制的全面理解，是转录组研究的基石。  \n\t- **AI是突破结构预测瓶颈的关键**：RNA结构预测因分子动态性强、数据稀缺（已知结构不足2000个）而困难，AI模型能高效整合有限数据，提供高精度预测，为转录组分析提供必要工具。  \n\t- **结构解析驱动应用转化**：精准的RNA结构信息可加速疾病诊断（如癌症标志物开发）和治疗策略设计，是连接基础研究与临床应用的关键桥梁，凸显其在转录组学中的根本重要性。\n\n#### 部分模型介绍\n- 全自动AI工具\n    - **trRosettaRNA：** 结合深度学习和物理模型，先预测二级结构，再构建三级结构。\n    - **RhoFold+（2024）**利用大型语言模型从序列中直接推断三维结构，并集成到生成式AI工具RhoDesign（2024）中，用于设计具有特定功能的新RNA序列（如荧光适体）。\n- 其他创新应用\n    - **RfamGen：** 生成式AI，用于创建功能更强的核酶。\n    - **原子智能的ATOM-1：** 结合化学探测数据来预测结构，用于疗法设计。\n    - **Eterna平台：** 通过众包游戏生成大量RNA设计数据（Ribonanza数据集），并由此开发了预测二级结构的模型RibonanzaNet。\n- 单细胞转录组\n\t- **Geneformer（2023）** 是一种基于注意力机制的上下文感知深度学习模型，它在大规模单细胞转录组数据集上进行预训练，能够在网络生物学数据有限的情况下进行上下文相关的预测。\n\t- **GET（2025）：** 针对细胞类型特异性的转录现象，通用表达转换器 （General Expression Transformer, GET）可以准确预测各类人体细胞中的RNA转录模式。\n- RNA结构预测\n    - **深度学习模型（如UFold、E2Efold）** 能够直接从序列数据中学习，显著提升了二级结构预测的准确性。\n    - **RNA大语言模型（如RNA-FM、Uni-RNA）** 通过自监督学习在大量序列上预训练，能够捕捉进化和结构约束，在无需明确结构数据的情况下生成蕴含结构信息的序列表示，甚至实现零样本（zero-shot）结构预测。\n- RNA亚细胞定位预测\n    - 机器学习模型（如mRNALoc, DeepLncLoc）能够整合序列特征和已知的定位信号，高精度地预测不同RNA的亚细胞定位。\n- RNA-蛋白质相互作用（RPI）预测\n    - **序列/结构模型**：利用CNN、RNN或Transformer处理RNA序列和蛋白质序列，预测结合位点。\n    - **图神经网络（GNN）模型**：将RNA和蛋白质表示为图（节点为核苷酸/氨基酸，边为空间或序列邻近关系），能有效整合结构信息，预测RPI。\n    - **知识增强模型**：将生物网络（如蛋白质相互作用网络）等先验知识融入模型，可以提升预测的鲁棒性和生物学合理性。\n\n因为RNA结构是研究转录组学的重要一步，所以我今天主要介绍的是两个预测RNA结构和序列的模型，以及这两个模型上游的预训练模型。\n\n#### RhoFold+（2024）\n> 这个模型是由香港中文大学的李煜团队牵头，联合了哈佛大学、麻省理工学院、复旦大学、亚利桑那州立大学等多个世界顶级研究机构以及产业界的科学家共同开发的。\n\nRhoFold+将深度学习与语言模型相结合，能够以极高的准略率预测RNA三维结构。它利用来自多序列比对的进化信息，并结合基于物理学的改进方法，提供从序列到结构的完整流程。\n该模型着重关注的是单链RNA的结构。\n\n##### RhoFold+模型的上游预训练模型 RNA-FM\n**RNA-FM（RNA Foundation Model）** 是一个通过自监督学习在海量RNA序列上预训练得到的基础模型。它成功地将生物学知识编码到了其参数中，能够将任何RNA序列转化为富含信息的嵌入向量。这些向量极大地推动了诸如RNA结构预测等下游任务的发展，使得像 RhoFold+ 这样的工具能够实现快速、准确且不严重依赖同源序列的预测。\n\n##### RhoFold+ 的解决方案\n- 首先，使用大型 RNA 语言模型 RNA-FM 对序列进行转换，以提取具有进化和结构信息的embedder。\n- 同时，通过搜索广泛的序列数据库生成多序列比对 (MSA)。\n- 最后，将嵌入和 MSA 特征输入到 Transformer 网络 Rhoformer 中，并迭代优化十个循环。\n- 随后，结构模块采用了一种几何感知注意力机制和不变点注意力（IPA）模块，以优化 RNA 骨架中关键原子的局部坐标和扭转角。在重建全原子坐标后，我们应用了结构约束，例如二级结构和碱基配对.\n![RhoFold+ 工作原理](assets/posts/AI-in-Biotechnology-4.png)\n\n#### RhoDesign（2024）\nRhoDesign 与 RhoFolder+ 是同一个开发团队，RhoDesign 使用了 RhoFolder+ 的功能。\nRhoDesign 是一个从结构预测RNA序列的深度学习模型。它利用几何向量感知器（Geometric Vector Perceptrons, GVP）编码和 Transformer 来捕获结构细节并生成有意义的 RNA 序列。用给定目标结构的三维点云解决逆问题，即生成一组候选 RNA 序列，这些序列的结构预测值与输入结构近似匹配。\n1. **生成候选序列**  \n    利用训练好的生成模型（基于 RhoFold 预测结构和 PDB 中的真实 RNA 结构），自动产生大量可能折叠成目标结构的 RNA 序列。\n2. **筛选新颖且结构匹配的序列**  \n    剔除与已知天然序列相似的候选者，只保留**全新的序列**，并确保它们预测出的结构与目标高度一致。\n3. **聚类与优化**  \n    将结构相似的序列归为一类（聚类），并对每类中的代表序列进行优化，提升其功能潜力（如荧光强度或结合能力）。\n4. **实验验证**  \n    在实验室中合成最优序列，测试其是否真能正确折叠并实现预期功能（比如发出强荧光）。成功通过验证的序列，就是最终设计成果。\n![RhoDesign工作原理](assets/posts/AI-in-Biotechnology-5.png)\n\n### 发展趋势\n#### 前沿与未来方向\n1. **RNA大语言模型（RNA LLMs）前沿**：通过在大量RNA序列上预训练，RNA LLMs能够理解RNA的“语法”和“语义”，作为通用基础模型应用于多种下游任务，但面临解释性和生物学约束整合的挑战。\n2. **多模态与知识融合趋势**：未来的AI模型将整合包括RNA结构探测、表观基因组、蛋白质结构等多种数据形式，并嵌入如基因本体等生物知识图谱，以学习更符合生物学原理的表示。\n3. **转化医学应用**：利用AI解析疾病机制，识别可成药的非编码RNA或RBP靶点，并设计优化RNA疗法，例如反义寡核苷酸和mRNA疫苗，以及进行药物设计和疗法优化。\n4. **数字孪生**：对于个体级别的数字孪生有两个重要挑战，一个是复杂多变的环境对细胞和人体的影响，另一个是需要一套能够实时监控人体状态的穿戴设备，这与133111i的“一套穿戴设备”的观点不谋而合。另外在细胞层面，也有数字孪生的概念。\n5. **技术发展趋势和应用前景**：面向转录组学的基础模型开发、多模态信息整合及提高AI模型的可解释性；应用场景涵盖精准医疗、RNA疗法设计、药物研发和合成生物学。\n6. **产业化机遇**：AI制药公司专注于“AI+蛋白质/RNA”领域的发展，开发用户友好的AI驱动分析平台，以及采用联邦学习技术在保护数据隐私的同时实现多中心协作。\n\n#### 挑战与展望\n1. **数据质量与偏差处理**：强调提高训练数据的质量和减少偏差的重要性，以提升模型性能。需要构建高质量、多模态及多样化的数据集，并进行标准化、独立的基准测试来评估模型。\n2. **增强模型可解释性**：面对深度学习模型“黑箱”特性，需发展新技术理解其决策背后的生物学原理，从而产生有价值的生物学假设和洞见。\n3. **动态环境建模**：为了捕捉细胞状态在不同环境下的动态变化，特别是RNA相互作用的变化，开发能够适应特定细胞环境、时间点和病理条件的模型是未来的重要方向。\n4. **实验验证与反馈机制**：建立一个从AI预测到实验验证再到反馈优化模型的闭环系统，确保AI预测能在湿实验室中得到严格验证，并通过反馈不断优化模型。\n5. **关注AI安全与伦理问题**：必须重视训练数据中的多样性偏差和数据隐私保护，确保AI技术的应用公平性和安全性，特别是在基因组和转录组学的基础模型开发中。同时，探索计算效率更高的模型和训练方法，降低资源门槛。整合多种数据模态并开发基础模型也是未来的重点研究方向。\n\n### 参考文献\n1. [为什么RNA结构难以被预测？](https://www.nature.com/articles/d41586-025-00920-8)\n2. [GET](https://doi.org/10.1038/s41586-024-08391-z)\n3. [RhoFold+](https://doi.org/10.1038/s41592-024-02487-0)\n4. [RhoDesign](https://doi.org/10.1038/s43588-024-00720-6)\n5. [利用人工智能解码非编码 RNA 的相互作用和功能](https://www.nature.com/articles/s41580-025-00857-w)\n6. [RNA 结构实验测定和计算建模的进展与机遇](https://www.nature.com/articles/s41592-022-01623-y?fromPaywallRec=false#citeas)\n7. [https://www.ibm.com/cn-zh/think/topics/transfer-learning](https://www.ibm.com/cn-zh/think/topics/transfer-learning)"
    },
    {
      "id": "bill app",
      "title": "简洁明了的记账软件",
      "date": "2024.01.07",
      "category": "原创",
      "readTime": "约 3 分钟阅读",
      "tags": [
        "方法论",
        "记录"
      ],
      "summary": "几款常见的记账软件使用体验：小星记账、一木记账、钱迹。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "随着数字化生活的深入，记账软件已经成为我们管理个人财务的重要工具。市面上的记账软件琳琅满目，为了选择一款性价比高、使用体验好的软件尝试过非常多的记账软件。我的需求除了日常记账以外，还需要报销管理和应付应收管理，并且需要软件启动要足够快捷，界面精简干净。经过筛选，满足这些需求的软件里我深度体验过其中的三款，分别是钱迹、小星记账和一木记账。\n\n## 钱迹 \n钱迹是非常优秀的一款记账软件，我已经连续使用好多年，在2023年突然发现其他软件有“自动记账”的功能才停止使用钱迹。但是除开“自动记账”功能，其他软件的操作流畅度、使用手感以及界面简洁度都达不到钱迹的水准。钱迹免费版功能即可满足日常需求，包括日常账本、账户管理、数据统计、报销款管理等。无广告、无后台，采用多重加密技术和安全传输协议，保障用户数据的安全性。令我惊喜的是钱迹做到了真正的全平台同步，方便随时随地进行记账，也方便了数据导出备份和统计管理。\n\n总之，钱迹是一款简单、高效、安全的记账软件，如果你对“自动记账”功能没有特别的需求的话，不妨试试钱迹。\n\n![钱迹](assets/posts/bill-app-1.png)\n\n## 小星记账\n小星记账是一款高质量的本地记账应用，无需注册，即开即用。支持WebDev数据备份，存储至个人网盘，安全可靠。同样地，小星记账也无广告，无推销，体积小巧而功能强大，操作流畅。唯一一点美中不足的是记账界面UI，以及选择消费类别的部分略有繁琐。但审美是一件很主观的事情，仁者见仁智者见智。\n\n小星记账的最大亮点是“自动记账”功能。自动记账，即开启软件的“无障碍”权限后，软件即可自动读取支付页面里的信息，常见的消费途径（如：微信、支付宝）的支付页面都能准确识别。此外，让小星记账与众不同的点是，它的自动记账功能包括短信识别，这样银行卡动账信息（往往没有支付页面，只有短信提示）就能够被捕捉到。目前我尝试过的众多软件里，只有小星记账有短信识别的功能。\n\n![小星记账](assets/posts/bill-app-2.png)\n\n## 一木记账\n一木记账同样也是一款具有自动记账功能的软件。其基础功能和自动记账功能与上述两款软件相似，这里就不再赘述。与小星记账相比只是缺少了一个短信识别的功能，二者自动识别支付界面的准确度不相上下。我体验一木记账的主要原因还是因为好看的界面。但随着体验时间的增长，逐渐感到这种极简的UI有事反而会降低操作效率。自动记账的“精简”窗口中所有参数与按钮的风格都是统一的，虽然非常好看，但是这导致每次弹出窗口时都需要更多的时间核对金额、内容、账户、标签等信息，反而降低了使用效率。一木记账的主页面内容非常丰富，但是这种“大而全”的设计不太符合我“简洁高效”的使用需求。但不可否认一木记账也是一款功能强大并且界面简洁优美的软件，推荐给有需要的人。\n\n![一木记账](assets/posts/bill-app-3.png)\n\n## 小结\n总体来说，由于的自身对记账软件需求较高，所以以上体验的三款软件基础功能都非常丰富但也十分相似。小星记账和一木记账的自动记账功能不相上下，但是小星记账多了一个短信识别功能，而一木记账的主界面内容更加全面丰富并且UI好看一些。\n\n如果你对“自动记账”的功能没有需求，那钱迹绝对是最棒的选择。如果你是记账软件重度使用用户，那小星记账的功能更加符合你的需求。"
    },
    {
      "id": "GTD method",
      "title": "探索GTD方法在滴答清单中的应用",
      "date": "2023.12.30",
      "category": "原创",
      "readTime": "约 9 分钟阅读",
      "tags": [
        "方法论",
        "效率"
      ],
      "summary": "GTD是一种时间管理方法，滴答清单是一个好用的时间管理软件，我尝试探索二者有机的结合。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "> 无论方法如何，执行才是最终目标，符合自己的习惯的就是最好的。\n\n## GTD方法\n\nGTD(Get Things Done)是David Allen提出的一种时间管理和任务处理方法。核心理念是通过无压的方式记录下来要做的事情，然后整理安排并一一执行。David Allen在《Getting Things Done: The Art of Stress-Free Productivity》一书中对GTD这一时间管理的方法做了系统阐述。GTD强调将任务从头脑中清理出来，将其整理成清晰的系统，以减轻压力、提高生产力。这种方法广泛应用于生活和工作的各个方面，帮助人们更有条理地管理时间，提高效率。\n\nGTD的五个核心原则是：收集、整理、组织、回顾和执行。首先，收集所有任务、想法、承诺、信息等，然后将每个收集到的任务逐一进行处理，如果任务可以在两分钟内完成，就立即执行；否则，考虑分配给他人（委托）、推迟处理、或储存在适当的文件夹或项目列表中。\n\n有许多时间管理软件是按照GTD的理念设计的，IOS生态里有大名鼎鼎的OmniFocus，安卓和win生态里也有硬核的MyLifeOrganized。本人是安卓+win但不想负担MLO昂贵的年费，所以把目光转向价格较为亲民的滴答清单。虽然滴答清单的设计理念不是GTD，但经过探索，滴答清单是可以实现GTD需求的，并且具有较高的性价比。以下是我在滴答清单中探索实现GTD方法的工作流。\n### 第一步 收集\n- 使用滴答清单自带的“收集箱”收集任务、信息和想法等。（设置滴答清单新建的任务默认参数是：新建进“收集箱”、低优先级、无时间。）\n- 链接滴答与微信，快速将聊天信息作为任务添加进收集箱。\n- 由于我的工作主要依赖电脑完成，那么微信中的文章可以通过滴答小助手方便地收集，然后在电脑上通过浏览器插件进行阅读标注并导入笔记软件里，免去为微信分享到笔记软件而额外配置插件的麻烦。\n### 第二步 清理\n- 收集箱只是作为临时储存信息的地方，每天闲暇或零碎的时间可以来清空收集箱。\n- 收集箱里的信息分为两个部分来处理，一部分是不需要采取行动的事项清理起来比较简单，另一部分“需要采取行动的事情”需要进行组织整理。\n#### 设置滴答清单的“收集箱”内部视图\n- 切换“看板视图”，方便任务在不同类别之间拖拽移动。“未分类”更名为“Inbox”，添加第二个看板“Important”。\n- 对于一般的信息都默认放入“Inbox”里面，对于重要的事项放入“Important”里面。在清理收集箱时，优先处理“Important”下的内容。\n#### 不需要采取行动的事项\n1. 删除。\n2. 将来/也许：对于一些未来可能会执行的事情（如：去某地旅游、学一项技能等），我的习惯是放进手机自带的便签，当然也可以选择在滴答清单里面建立一个名为“将来”的清单，用来收集这些内容。将这个清单设置为“不在智能清单中显示”就可以避免打扰视线，当有需要的时候（如准备一场假期旅行）就可以打开来看看。\n3. 参考资料：处理方法同上，但我会选择将这些内容整理进我的笔记系统里。\n### 第三步 组织整理（需要采取行动的事项）\n组织的核心思想是：用优先级来划重点，用标签（tag）区分执行时间，用清单（list）区分任务类别。\n#### 任务分类并设置优先级\n1. 首先将任务设定优先级。将重要的事情设置为中优先级，其他的都是低优先级，日程则设置为无优先级。 \n2. 然后将事项简单的分类为“Work”和“Life”两个清单。如果没有特殊需求，建议分类越简单越好。\n3. 特别说明，对于日程类事项（如：会议、活动等）由于其不存在“规划与安排”的需求，只要在会议开始前提醒自己去参会即可，所以我选择不添加标签和优先级，并存放于“Schedule”清单。如果会议需要提前准备，可以设置多个提醒时间，提前几天提醒自己开始准备。\n4. 给设定好执行时间的任务添加“In Plan”标签，一般精确到“天”。有明确时间段的任务一般归类为“Schedule”，我不会给任务设置具体时间，因为一般都无法准确按照计划时间进行，所以我更关注任务的优先级。\n5. 对于执行时间不明确的任务，但是有明确的截止时间（如：提交文件、等待别人回复、本月大扫除等），可以设置好截止日期，然后添加“Someday”标签。\n#### 配置过滤器\n虽然滴答自带“今天”、“明天”、“近7天”等视图，但是这些视图只是简单地依据时间而划分，我的需求是打开一个列表后能够直观地聚焦到今日重点，避免不必要的干扰。所以我将默认的视图全部关闭，只保留了“收集箱”和“摘要”。清单列表也折叠起来，将“过滤器”列表展示在显眼的位置。我使用过滤器设置了以下几个清单（具体使用方法见“第五步 执行”）：\n1. Today（今日任务）：{“In Plan” or “Someday”} 或 {Schedule} 且 {“已过期”or“今天”}，分组 {标签}，排序 {优先级}。\n2. Next 3 Days（近3日任务）：{“In Plan” or “Someday”} 或 {Schedule} 且 {“今天”or“往后2天”}，分组 {标签}，排序 {优先级}。\n3. Weekly（本周内完成，但具体时间不明确的任务）：普通模式选择标签“Someday”，日期选择“本周”，其他全部默认，视图设置根据自己习惯就好。\n4. No Date（可选，方便寻找时间被误删的任务）：{“无日期”} 且 {不包括(“收集箱”,“Notes”)}。\n最后将Today、Weekly、以及清单中的Schedule置顶。需要注意的点是，滴答清单的逻辑运算是按照从左到右的顺序依次进行，所以上述逻辑不建议修改顺序。\n#### 其他清单与科研任务的管理\n上文提到了Work、Life和Schedule这三个清单，前两者就是用来堆放日常任务的地方，后者主要是用于会议提醒和记录。这三个清单的内容需要使用GTD方法进行安排，其他清单不需要使用GTD方法，所以列举在这里仅作参考。目前正在使用的清单有：Work, Life, Notes, Schedule, Rhodes Island Bulletin, Project01, Project02.\n- Notes是笔记清单，用于收集读书或文章时产生的的摘录和想法。\n- Rhodes Island Bulletin（罗德岛公告板），正如名字所讲，就是用来添加游戏公告的地方，防止自己错过一些重要活动和奖励。将这个清单设置为“不在智能清单中显示”，可以避免在工作的时候被娱乐类信息干扰。\n- Project01，Project02，这是两个我正在做的科研项目。目前我用于管理科研任务的主力是Notion，但是为了更好的时间安排，具体的任务会从Notion同步到滴答清单里面。所以这两个清单里面收集的任务都是已经经过规划整理的，所以不需要重复进行上述步骤。\n- 除了时间和任务安排，Project01，Project02清单也会收集实验过程中的突发状况、临时安排或者灵感等，作为临时笔记本记录内容。从做实验到写论文发论文的过程中，会有大量追溯以前信息的需求，并且任务和笔记之间有很强的关联性，所以滴答清单能够将任务和笔记混搭进同一个清单正好能满足这个需求。\n### 第四步 回顾\n- 滴答清单的“延期”功能，可以将过期任务显示在“今天”。在上述过滤器的设置中也考虑到了过期任务。\n- 滴答清单具有“摘要”功能，可以方便的回顾总结。但是目前“摘要”还不支持总结打卡任务。\n### 第五步 执行\n- 无论方法如何，执行才是最终目标，符合自己的习惯的就是最好的。\n#### 安排与执行\n1. 每天早上打开Today，检查今天需要完成的所有事项，挑出其中最重要的1~2件事情升级为高优先级。高优先级任务应当是十分紧急的或需要花费较多时间精力的事情。\n2. 预估完成今日任务需要的时间，如果剩余时间富足，可以将Someday里的一些任务移到Today。选择任务时请留意：优先检查Weekly的任务，将有顺手/顺路可以做的事项添加进来。或者根据剩余时间和今日精神状态，选择合适难度的任务添加进Today。\n3. 如果感到精神不佳，则可以只完成高优先级的任务，所以高优先级不要设置太多从而造成不必要的心理压力。\n4. 零碎时间打开收集箱，对今天收集到的信息或任务进行分类处理。这一步也可以在晚上做每日回顾时处理。\n5. 晚上进行每日回顾，总结今天任务完成情况并检查是否有未完成或者需要调整的计划。查看Next 3 Days，根据今天的任务完成情况对明天和后天的事情做出预判，判断时间安排是否合理，是否需要调整等。\n\n插个题外话，每日回顾时我会记录下今天发生的三件开心的事（3 Happy Things）。人们更容易在记忆中留存负面信息，但其实生活的主旋律还是开心的积极的，只是在人生低谷的时候容易忽略到那些正面的信息，这时候回看3 Happy Things会非常受到鼓舞。\n\n另外，对于Someday的任务，我会将截止日期设定为“我计划将这件事完成的日期”，而将真正的“截止日期”放在任务描述里面。提前完成任务增加容错率。\n#### 专注与记录\n- 在执行前点击任务选择“开始专注”，点击“正计时”即可开始计时，或选择“番茄钟”提醒自己每25分钟站起来活动一下。\n- 如果没有选择任务，直接在“专注”页面开始计时，也可以将这条专注记录手动关联到制定任务。如果忘记计时也可以在“专注”页面手动添加记录。\n- 任务、打卡还有专注本身都可以通过滴答清单的“专注”功能计时，配合日历视图就能够直观的看到自己把时间都花在哪里了，也能帮助自己对之后的任务耗时做出更好的预估。\n## 阅读工作流\n使用滴答清单的专注正计时模式，即可方便的记录一本书的阅读时间：\n1. 新建专注内容（一般用书名做专注内容），然后在手机桌面添加小组件“常用专注”，当我开始阅读时点击小组件的“开始”即可计时。\n2. 读完一本书之后，通过专注记录即可查看读这本书用了多久，将这个专注内容归档后新建下一本书即可。\n3. 读书笔记可以临时记录在“Notes”清单里面，读完之后再统一整理到笔记软件中。\n## 日程管理的感想\n我曾经也尝试过用Notion实现按照PARA的方法管理生活，但是现实是每天都会有很多不重要的琐事在等着我，而我需要将这些琐事全都归类进入我的PARA体系里面，反而额外增加了许多工作量。后来我尝试退回Microsoft Todo和Todo List这些较为轻量级的任务管理软件，但又发现过于轻量级导致我无法清楚一些事件的连贯性。\n\n最终决定使用滴答清单，即不像Notion、MyLifeOrganised如此重型，但又比普通待办类软件功能更强大，通过一些设置可以实现我的需求。我可以选择简单使用，像Microsoft Todo一样只执行“添加任务”和“完成任务”两个步骤。我也可以自定义过滤器和清单，完成复杂项目的安排，团队协作的功能也能提高沟通和任务协作的效率。 \n\n*参考文献：[https://sspai.com/post/82233](https://sspai.com/post/82233)*"
    },
    {
      "id": "latex",
      "title": "快速入门 LaTeX 公式编辑",
      "date": "2023.12.23",
      "category": "原创",
      "readTime": "约 5 分钟阅读",
      "tags": [
        "技术",
        "记录"
      ],
      "summary": "如果你和我一样只有轻度使用数学表达式的需求，那么希望这篇文章可以帮你更轻松快捷地编辑公式。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "相信写过论文的朋友们对LaTeX格式都很熟悉，就算没有用过也至少在期刊投稿的“作者须知”里面见到过LaTeX、PDF和DOCX三足鼎立的场面。LaTeX具有强大的格式控制能力，不仅能实现复杂的数学公式、图表和文章排版等，也能保证在数据迁移后格式统一。当然，LaTeX复杂的命令格式对入门使用者来讲确实是很不友好。但如果你和我一样只有 **轻度使用数学表达式的需求**，那么希望这篇文章可以帮你更轻松快捷地编辑公式。常见的文档编辑器都支持插入LaTeX格式，只需几条命令就能在自己的文章中添加下图这样的优美表达式，也能给审稿人留下认真专业的印象。  \n\n在我学习LaTeX公式的时候发现网络上的教程往往十分零散，大多数都只是在“授人以鱼”。所以本文会系统并浅显地讲解LaTeX编辑表达式的逻辑，熟悉了编写逻辑之后再结合网络上总结的命令表，使用LaTeX写表达式就和自然语言一样简单直接了。\n---\n在LaTeX中，编辑表达式可以分为两个部分：**需要呈现的内容** 和 **用于控制格式的命令**。对于键盘上有的字符往往直接输入即可，但对于键盘上没有的特殊符号如希腊字母、特殊运算符等则需要依赖 **命令** 进行输入。此外，命令也可用于精确的格式控制，如上下角标、分数以及其他复杂格式。  \n\n### 需要呈现的内容\n\n对于键盘上已有的字符（如：数字、英文字母和部分符号等）可以直接输入。如下图所示：\n\n![左侧输入，右侧输出](assets/posts/latex-1.png)\n\n对于键盘上没有的内容（如：希腊字母和特殊运算符等），可以使用命令输入。如下如所示：\n\n![左侧输入，右侧输出](assets/posts/latex-2.png)\n\n### 用于格式控制的命令\n\n从上述例子中已经能看到，在输入特殊符号的时候需要在单词前加上特殊符号“反斜杠（\\）”，这便是格式控制的一种命令。这里列出一些表达式常用的**特殊符号**：\n\n- 反斜杠 \\：是命令的起始符号，同时也可作为转义字符将其他特殊符号转作文本输出。\n    \n- 大括号 { }：将多个字符合并为一个整体，对这个整体进行格式控制。\n    \n- 下滑线 _ ：将后面的字符变成下角标。\n    \n- 上箭头符号 ^ ：将后面的字符变成上角标。\n    \n\n特殊符号与一些单词组合，共同形成控制格式的命令。里列出一些表达式常用的**命令**：\n\n![左侧输入，右侧输出](assets/posts/latex-3.png)\n\n可以看到，每条命令均由反斜杠开头。“\\begin{split} ...\\\\...\\\\... \\end{split}”是换行语法，在begin和end之间的双反斜杠 (\\\\) 作为换行符使用。“&（和号）”是对齐符号，图中每个冒号后面添加一个“&”，则代表每行的冒号上下对齐。\n\n除此之外，“\\begin{} ... \\end{}”格式也可以用于实现矩阵等需要换行的格式。\n\n大括号将字符串组合成一个整体，如果不使用大括号则命令只对第一个字符生效（见“上下角标”的三个例子）。积分符号的上下界和上下角标一样，使用下划线和上三角符号。\n\nLaTeX表达式对空格不敏感，字符串中的空格均不会被显示出来，输入空格需要使用“\\quad”或者使用反斜杠进行转义“\\ ”，二者输出空格的间距不同。\n\n总的来说，LaTeX表达式遵循 **“从左到右，从上到下，从外到里”** 的顺序进行书写，每个部分被大括号整合成一个整体，大括号内部可以**层层嵌套**，命令大多是**“反斜杠+单词缩写”**，熟悉之后编写LaTeX公式就像在使用自然语言一样流畅。"
    },
    {
      "id": "make a website",
      "title": "搭建网站你需要知道点什么",
      "date": "2023.01.14",
      "category": "原创",
      "readTime": "约 4 分钟阅读",
      "tags": [
        "技术",
        "记录"
      ],
      "summary": "老实说，我也没想到自己有一天会心血来潮开始搭建网站。",
      "plateClass": "plate--stripe",
      "plateLabel": "",
      "markdown": "> 记录一下学习搭建网站的历程和心得，本文只做思路分享，具体的教程或操作指南在互联网上已经非常丰富了，本文就不过多赘述。\n\n一切起源于某一天下午被课题组的文档轰炸折磨之后，突然想到为什么2023年了我们还在用这种低效的方式传输文件和发通知？转念又一想，为什么明明已经建立了云文档但是大家都不用呢，是不会吗，还是没有相关软件？好像只有网页可以解决这个问题了，不仅能比较好的汇集信息，并且对于用户端没有任何要求，能上网就能用。一边想着一边打开浏览器搜索“如何搭建网页”，于是就有了下面的内容……\n## 网页是什么\n### 网页的组成\n想要搭建网页至少得了解HTML、CSS和JavaScript是什么。HTML、CSS和JavaScript是构建网页的三种基础语言，其中HTML和CSS主要用于布局和样式化网页，而JavaScript则用于添加交互性和动态效果。\n1. HTML（HyperText Markup Language）：超文本标记语言，是网页内容的载体，用于搭建基础网页，展示页面的内容。HTML由标签组成，如`<html>`, `<head>`, `<body>`等。\n2. CSS（Cascading Style Sheets）：层叠样式表，用于美化页面，布局页面。CSS可以定义元素的颜色、字体、大小、间距等样式，如`color`, `font-size`, `margin`, `padding`等属性。\n3. JavaScript：是一种编程语言，主要用于实现网页上的特效效果和控制页面的元素，让页面有一些动态的效果。例如，鼠标滑过弹出下拉菜单、鼠标滑过表格的背景颜色改变、焦点新闻（新闻图片）的轮换等。\n简单地讲，网页本质上就是用html格式语言编写出来的纯文本文件，图片等附件通过特定的“标记”连接到纯文本文件里。然后再编写CSS指定这份文本文件以何种方式呈现出来，排版、布局、颜色等几乎所有效果都可以用CSS来控制。最后添加一些JavaScritpt来实现复杂效果。\n### 网页是如何生成的\n经过上述三种文件控制后的文本文件（html格式）经过渲染就能呈现出想要的网页效果。此时这个网页是一个“静态网页”，即这些CSS和JavaScript只修饰这一个页面。与之对应的是“动态网页”，即先编写好一些模板，当有新文章的时候只需要将文章（数据库）套用指定的模板，即可生成需要的网页。举个例子：维基百科每个页面结构基本相同，所以只需要设置几个常用模板，搜索时其数据库里的信息套用模板即可呈现在用户面前。\n\n那么在我们自己搭建网页时这些数据库和模板又在哪里呢？\n\n有几个选择，1. 购买服务器和IP，将所有的数据放在远程服务器上；2. 在本地搭建好静态网页，然后在github.io上发布；3. 搭建在本地服务器，由于我们是课题组内部使用，所以我选择使用自己的本地服务器，这样只有同一个局域网内的用户才能查看。\n\n如果对于搭建网页没有高要求的话，其实知道这些已经足够了，因为有很多成熟的零代码或低代码平台可以辅助搭建。这些平台通常有大量的模板可供选用，玩熟这些模板之后再去自己研究CSS和Java也不迟。\n## 网页从哪来\n在编辑模板的时候需要了解一些html语言的特点。我们都只知道一篇文章由很多段落组成，段落将文章分成不同区块一样，每一块有自己的主要内容。html语言也是如此，一篇html的“文章”拥有许多container即“段落”，container里面包含了我们想要展示出来的内容。html的内容被container划分成许多区块后，能够更加方便控制页面内容的分布，比如设置垂直分栏、页眉页脚、导航栏等。\n\n加下来就是搭建模板了。低代码搭建网页的平台有很多，我使用的是用户规模最大的WordPress。平台上有很多免费的模板和插件可以使用。WordPress就是一个格式化工厂，先设置好主题插件等模板，然后用户输入文章进去，WP生产出对应的网页。所以WordPress安装在服务器上十分方便。\n\n简单介绍一下WP的控制台：\n1. 文章：即上文所说的“数据库”，这里是文章内容，当需要发布时会被当前选中的主题渲染，然后生成一个网页页面。文章主要用于发布博客帖子、新闻文章等经常更新的内容，通常按照时间顺序排列，并具有分类和标签以帮助组织和检索内容。\n2. 媒体：网页中所有用到的多媒体文件都要先上传媒体库才能使用。\n3. 页面：即上文提到的“静态网页”，页面也可以被主题渲染，但渲染规则和文章有所不同，具体规则可以查看主题的说明文档。页面主要会设置：关于我们、联系我们、服务页面或隐私政策等，通常不包含发布日期，也不具有分类或标签。\n4. 评论：WP每一个发布的网页都可以设置评论区，这些评论会被汇总在这里。\n5. 外观 -- 主题：这里有许多免费的主题可以选择，下载安装即可。点击主题上的“自定义”按钮，可以将主题编辑成自己需要的样子。\n6. 其他功能与进阶需求有关，本文不做讲解。\n\n确保你已经明白上述内容了就可以开始下一步了，编辑模板并发布页面。\n## 网页到哪去\n模板通常包含几个部分：主页、页面、文章。对于不同部分对应的模板会有一些差别。有些模板也会包含一些设计好的区块，如：页眉页脚、侧边栏、作者详情、内容分类和导航栏等。\n- 主页模板一般就是主题介绍里的那张示例图片，主页是随主题附带的，不需要我们自己额外创建页面。点击主题的“实时预览”就能查看主页，左侧编辑栏位可以对主页模板进行修改，修改完成后点击右上角发布或保存即可。\n- 页面和文章需要自己先创建无格式版本并编辑，保存并发布（或者预览）就能看到套用模板之后的最终效果了。如果需要修改文章内容可以点击左上角“编辑页面”，进入到文章/页面的无格式编辑面板进行内容修改。如果觉得不满意页面布局可以点击左上角“自定义”进入模板编辑页，注意这里是编辑模板，模板修改后其他所有的页面/文章的输出格式都会一起改变。\n编辑的过程中可以多试试不同的块类型，WP提供了非常丰富的预设块类型如：标题、段落、文章摘要、作者名称等。去插件市场逛逛也能发现很多有用的工具，如在页面上添加自动播放的幻灯片等。更多具体的信息可以自己尝试发掘一下。\n## 小结\n就个人经验而言，从零基础到摸出来第一个静态网页用了三天的时间，然后发现了WordPress这个平台后更新迭代的速度大大提升，一周多的时间迭代三次，摸出来一套比较合适的课题组工作流，最后又花了几天时间录入课题组的部分数据并且配置好本地服务器，赶在学期最后一次线下组会前把网页成功发布。万事开头难，但有了像WordPress这些平台的辅助下，搭建网页是一个上限高但下限也低的事情，个人网页建议慢慢来搭，先学个大概后摸出来一套自己的网页，后续随着需求越来越多样化就可以边学边更新。\n\n> （2026.12.16 编：AI时代建站只需一小时，省下的时间可以更好地对页面进行打磨，不断优化视觉设计、交付方式和操作逻辑等方面。）"
    }
  ],
  "gallery": [
    {
      "date": "2026.12.04",
      "kind": "官图",
      "title": "景燃",
      "caption": "NO.063 / 鸣潮-景燃 · 2026.12.04",
      "description": "“你看他，微笑不说话...裹金身还是裹泥巴？...”",
      "tags": [
        "鸣潮",
        "插画"
      ],
      "image": "assets/gallery/2026.12.04-01.jpg",
      "thumb": "assets/gallery/thumbs/2026.12.04-01.webp",
      "alt": "鸣潮-景燃",
      "plateLabel": "景燃 / 鸣潮",
      "no": "NO.063"
    },
    {
      "date": "2026.12.04",
      "kind": "官图",
      "title": "景燃",
      "caption": "NO.064 / 鸣潮-景燃 · 2026.12.04",
      "description": "景燃的设定有一部分非常像《盗墓笔记》中的张起灵这一角色，盗墓即行走在阴阳两界，穿过那道（青铜）门便是另一个不可惊扰的世界。",
      "tags": [
        "鸣潮",
        "插画"
      ],
      "image": "assets/gallery/2026.12.04-02.jpg",
      "thumb": "assets/gallery/thumbs/2026.12.04-02.webp",
      "alt": "鸣潮-景燃",
      "plateLabel": "景燃 / 鸣潮",
      "no": "NO.064"
    },
    {
      "date": "2026.12.04",
      "kind": "网图",
      "title": "景燃",
      "caption": "NO.065 / 鸣潮-景燃 · 2026.12.04",
      "description": "利落的收刀。战斗的每一帧不是帅就是在帅的路上，每个停下的pose都恰到好处地戳在我心巴上。",
      "tags": [
        "鸣潮",
        "实机"
      ],
      "image": "assets/gallery/2026.12.04-03.jpg",
      "thumb": "assets/gallery/thumbs/2026.12.04-03.webp",
      "alt": "鸣潮-景燃",
      "plateLabel": "景燃 / 鸣潮",
      "no": "NO.065"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "香肩",
      "caption": "NO.054 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-01.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-01.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.054"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "祀",
      "caption": "NO.055 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-02.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-02.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.055"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "祀",
      "caption": "NO.056 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-03.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-03.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.056"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "祀",
      "caption": "NO.057 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-04.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-04.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.057"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "祀",
      "caption": "NO.058 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-05.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-05.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.058"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "祀",
      "caption": "NO.059 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-06.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-06.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.059"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "画境亦真亦假",
      "caption": "NO.060 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-07.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-07.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.060"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "画境亦真亦假",
      "caption": "NO.061 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-08.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-08.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.061"
    },
    {
      "date": "2026.10.18",
      "kind": "摄影",
      "title": "客栈",
      "caption": "NO.062 / 祀 · 2026.10.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.10.18-09.png",
      "thumb": "assets/gallery/thumbs/2026.10.18-09.webp",
      "alt": "祀的画",
      "plateLabel": "祀的画 / 终末地",
      "no": "NO.062"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "雪松林",
      "caption": "NO.048 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-01.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-01.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.048"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "雪松林",
      "caption": "NO.049 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-02.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-02.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.049"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "抓住我。",
      "caption": "NO.050 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-03.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-03.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.050"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "雪松林",
      "caption": "NO.051 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-04.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-04.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.051"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "雪松林",
      "caption": "NO.052 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-05.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-05.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.052"
    },
    {
      "date": "2026.09.06",
      "kind": "摄影",
      "title": "『剧终』",
      "caption": "NO.053 / 雪松林 · 2026.09.06",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.09.06-06.png",
      "thumb": "assets/gallery/thumbs/2026.09.06-06.webp",
      "alt": "雪松林",
      "plateLabel": "雪松林 / 摄影",
      "no": "NO.053"
    },
    {
      "date": "2026.07.01",
      "kind": "摄影",
      "title": "卡缪",
      "caption": "NO.046 / 卡缪 · 2026.07.01",
      "description": "我的血与你同在。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.07.01-01.png",
      "thumb": "assets/gallery/thumbs/2026.07.01-01.webp",
      "alt": "卡缪",
      "plateLabel": "卡缪 / 终末地",
      "no": "NO.046"
    },
    {
      "date": "2026.07.01",
      "kind": "摄影",
      "title": "卡缪",
      "caption": "NO.047 / 卡缪 · 2026.07.01",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.07.01-02.png",
      "thumb": "assets/gallery/thumbs/2026.07.01-02.webp",
      "alt": "卡缪",
      "plateLabel": "卡缪 / 终末地",
      "no": "NO.047"
    },
    {
      "date": "2026.04.25",
      "kind": "摄影",
      "title": "林间剪影",
      "caption": "NO.043 / 林间剪影 · 2026.04.25",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.25-01.png",
      "thumb": "assets/gallery/thumbs/2026.04.25-01.webp",
      "alt": "林间剪影",
      "plateLabel": "林间剪影 / 摄影",
      "no": "NO.043"
    },
    {
      "date": "2026.04.25",
      "kind": "摄影",
      "title": "林间剪影",
      "caption": "NO.044 / 林间剪影 · 2026.04.25",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.25-02.png",
      "thumb": "assets/gallery/thumbs/2026.04.25-02.webp",
      "alt": "林间剪影",
      "plateLabel": "林间剪影 / 摄影",
      "no": "NO.044"
    },
    {
      "date": "2026.04.25",
      "kind": "摄影",
      "title": "林间剪影",
      "caption": "NO.045 / 林间剪影 · 2026.04.25",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.25-03.png",
      "thumb": "assets/gallery/thumbs/2026.04.25-03.webp",
      "alt": "林间剪影",
      "plateLabel": "林间剪影 / 摄影",
      "no": "NO.045"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "请。",
      "caption": "NO.036 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-01.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-01.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.036"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "失礼了。",
      "caption": "NO.037 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-02.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-02.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.037"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "追随",
      "caption": "NO.038 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-03.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-03.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.038"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "误入的秘境",
      "caption": "NO.039 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-04.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-04.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.039"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "庄总办公室",
      "caption": "NO.040 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-05.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-05.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.040"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "领域展开",
      "caption": "NO.041 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-06.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-06.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.041"
    },
    {
      "date": "2026.04.23",
      "kind": "摄影",
      "title": "武陵城",
      "caption": "NO.042 / 首墩 · 2026.04.23",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.23-07.png",
      "thumb": "assets/gallery/thumbs/2026.04.23-07.webp",
      "alt": "庄方宜在首墩",
      "plateLabel": "首墩 / 摄影",
      "no": "NO.042"
    },
    {
      "date": "2026.04.18",
      "kind": "摄影",
      "title": "记忆殿堂",
      "caption": "NO.033 / 记忆殿堂 · 2026.04.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.18-01.png",
      "thumb": "assets/gallery/thumbs/2026.04.18-01.webp",
      "alt": "管理员的记忆殿堂",
      "plateLabel": "记忆殿堂 / 摄影",
      "no": "NO.033"
    },
    {
      "date": "2026.04.18",
      "kind": "摄影",
      "title": "记忆殿堂",
      "caption": "NO.034 / 记忆殿堂 · 2026.04.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.18-02.png",
      "thumb": "assets/gallery/thumbs/2026.04.18-02.webp",
      "alt": "管理员的记忆殿堂",
      "plateLabel": "记忆殿堂 / 摄影",
      "no": "NO.034"
    },
    {
      "date": "2026.04.18",
      "kind": "摄影",
      "title": "记忆殿堂",
      "caption": "NO.035 / 记忆殿堂 · 2026.04.18",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.04.18-03.png",
      "thumb": "assets/gallery/thumbs/2026.04.18-03.webp",
      "alt": "管理员的记忆殿堂",
      "plateLabel": "记忆殿堂 / 摄影",
      "no": "NO.035"
    },
    {
      "date": "2026.02.28",
      "kind": "摄影",
      "title": "『终末地工业』电力系统",
      "caption": "NO.028 / 电力系统 · 2026.02.28",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.28-01.png",
      "thumb": "assets/gallery/thumbs/2026.02.28-01.webp",
      "alt": "终末地工业电力系统",
      "plateLabel": "电力系统 / 摄影",
      "no": "NO.028"
    },
    {
      "date": "2026.02.28",
      "kind": "摄影",
      "title": "『终末地工业』电力系统",
      "caption": "NO.029 / 电力系统 · 2026.02.28",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.28-02.png",
      "thumb": "assets/gallery/thumbs/2026.02.28-02.webp",
      "alt": "终末地工业电力系统",
      "plateLabel": "电力系统 / 摄影",
      "no": "NO.029"
    },
    {
      "date": "2026.02.28",
      "kind": "摄影",
      "title": "『终末地工业』电力系统",
      "caption": "NO.030 / 电力系统 · 2026.02.28",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.28-03.png",
      "thumb": "assets/gallery/thumbs/2026.02.28-03.webp",
      "alt": "终末地工业电力系统",
      "plateLabel": "电力系统 / 摄影",
      "no": "NO.030"
    },
    {
      "date": "2026.02.28",
      "kind": "摄影",
      "title": "『终末地工业』电力系统",
      "caption": "NO.031 / 电力系统 · 2026.02.28",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.28-04.png",
      "thumb": "assets/gallery/thumbs/2026.02.28-04.webp",
      "alt": "终末地工业电力系统",
      "plateLabel": "电力系统 / 摄影",
      "no": "NO.031"
    },
    {
      "date": "2026.02.28",
      "kind": "摄影",
      "title": "『终末地工业』电力系统",
      "caption": "NO.032 / 电力系统 · 2026.02.28",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.28-05.png",
      "thumb": "assets/gallery/thumbs/2026.02.28-05.webp",
      "alt": "终末地工业电力系统",
      "plateLabel": "电力系统 / 摄影",
      "no": "NO.032"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.019 / 武陵印象 · 2026.02.27",
      "description": "无论是四号谷地的信号塔，还是武陵的探测器，其设计都惊艳到我了。兼顾科技感与机能感，同时又非常具有地方特色，让人感到这个设备就是用在这个地方的。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-01.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-01.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.019"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.020 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-02.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-02.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.020"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.021 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-03.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-03.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.021"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "飞檐",
      "caption": "NO.022 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-04.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-04.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.022"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "龙珠",
      "caption": "NO.023 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-05.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-05.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.023"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "天师桩·守护",
      "caption": "NO.024 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-06.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-06.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.024"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.025 / 武陵印象 · 2026.02.27",
      "description": "在实机中见到的漂亮的丁达尔效应。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-07.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-07.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.025"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.026 / 武陵印象 · 2026.02.27",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-08.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-08.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.026"
    },
    {
      "date": "2026.02.27",
      "kind": "摄影",
      "title": "『武陵印象』",
      "caption": "NO.027 / 武陵印象 · 2026.02.27",
      "description": "落寞的红叶，独自在石缝间落下的阳光中伸展。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.27-09.png",
      "thumb": "assets/gallery/thumbs/2026.02.27-09.webp",
      "alt": "武陵印象",
      "plateLabel": "武陵印象 / 摄影",
      "no": "NO.027"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "终末地工业·地面建筑",
      "caption": "NO.012 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-01.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-01.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.012"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "终末地工业·地面建筑",
      "caption": "NO.013 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "这个信号塔的设计属实是惊艳我了，未来感、科技感、工业感和废土感浑然一体。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-02.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-02.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.013"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "终末地工业·地面建筑",
      "caption": "NO.014 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "即便是废土当中，也有一片蓝色的花田，莹莹的蝴蝶翻飞其中。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-03.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-03.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.014"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "莱万汀的梦境",
      "caption": "NO.015 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-04.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-04.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.015"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "莱万汀的梦境",
      "caption": "NO.016 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "阳光透过花房半透的墙壁变得朦胧，黄色的花束透过你的眼睛变得明媚。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-05.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-05.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.016"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "莱万汀的梦境",
      "caption": "NO.017 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "花藤下是你逝去的记忆...",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-06.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-06.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.017"
    },
    {
      "date": "2026.02.24",
      "kind": "摄影",
      "title": "莱万汀的梦境",
      "caption": "NO.018 / 四号谷底摄影小合集 · 2026.02.24",
      "description": "...抚平衣角，从花藤下启程。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.24-07.png",
      "thumb": "assets/gallery/thumbs/2026.02.24-07.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地实机",
      "no": "NO.018"
    },
    {
      "date": "2026.02.22",
      "kind": "摄影",
      "title": "鹤",
      "caption": "NO.009 / 终末地摄影 · 2026.02.22",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.22-01.png",
      "thumb": "assets/gallery/thumbs/2026.02.22-01.webp",
      "alt": "终末地摄影",
      "plateLabel": "终末地实机 / 摄影",
      "no": "NO.009"
    },
    {
      "date": "2026.02.22",
      "kind": "摄影",
      "title": "树",
      "caption": "NO.010 / 终末地摄影 · 2026.02.22",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.22-02.png",
      "thumb": "assets/gallery/thumbs/2026.02.22-02.webp",
      "alt": "终末地摄影",
      "plateLabel": "终末地实机 / 摄影",
      "no": "NO.010"
    },
    {
      "date": "2026.02.22",
      "kind": "摄影",
      "title": "狼",
      "caption": "NO.011 / 终末地摄影 · 2026.02.22",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.22-03.png",
      "thumb": "assets/gallery/thumbs/2026.02.22-03.webp",
      "alt": "终末地摄影",
      "plateLabel": "终末地实机 / 摄影",
      "no": "NO.011"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.001 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "不需要色彩，只要一些块面和一些线条，就能撑起整个画面的工业感。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-01.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-01.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.001"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.002 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "网的那边，是敌人。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-02.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-02.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.002"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.003 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "斑驳的油漆文字，交织的金属网格，灰扑的重型机车，在冷灰色的斜阳下展现出废土工业感。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-03.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-03.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.003"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.004 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-04.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-04.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.004"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.005 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "缠绕的电线垂落到大型多面体构造物上，其内孕育着未知的希望。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-05.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-05.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.005"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.006 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-06.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-06.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.006"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.007 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-07.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-07.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.007"
    },
    {
      "date": "2026.02.18",
      "kind": "摄影",
      "title": "『四号谷地』摄影小合集",
      "caption": "NO.008 / 四号谷底摄影小合集 · 2026.12.08",
      "description": "希望的树苗，存续的源石。",
      "tags": [
        "终末地",
        "实机"
      ],
      "image": "assets/gallery/2026.02.18-08.png",
      "thumb": "assets/gallery/thumbs/2026.02.18-08.webp",
      "alt": "四号谷底摄影小合集",
      "plateLabel": "四号谷地 / 终末地工业",
      "no": "NO.008"
    }
  ],
  "timeline": [
    {
      "date": "2026.12.04",
      "weekday": "FRI",
      "items": [
        "NO.063",
        "NO.064",
        "NO.065"
      ]
    },
    {
      "date": "2026.10.18",
      "weekday": "SUN",
      "items": [
        "NO.054",
        "NO.055",
        "NO.056",
        "NO.057",
        "NO.058",
        "NO.059",
        "NO.060",
        "NO.061",
        "NO.062"
      ]
    },
    {
      "date": "2026.09.06",
      "weekday": "SUN",
      "items": [
        "NO.048",
        "NO.049",
        "NO.050",
        "NO.051",
        "NO.052",
        "NO.053"
      ]
    },
    {
      "date": "2026.07.01",
      "weekday": "WED",
      "items": [
        "NO.046",
        "NO.047"
      ]
    },
    {
      "date": "2026.04.25",
      "weekday": "SAT",
      "items": [
        "NO.043",
        "NO.044",
        "NO.045"
      ]
    },
    {
      "date": "2026.04.23",
      "weekday": "THU",
      "items": [
        "NO.036",
        "NO.037",
        "NO.038",
        "NO.039",
        "NO.040",
        "NO.041",
        "NO.042"
      ]
    },
    {
      "date": "2026.04.18",
      "weekday": "SAT",
      "items": [
        "NO.033",
        "NO.034",
        "NO.035"
      ]
    },
    {
      "date": "2026.02.28",
      "weekday": "SAT",
      "items": [
        "NO.028",
        "NO.029",
        "NO.030",
        "NO.031",
        "NO.032"
      ]
    },
    {
      "date": "2026.02.27",
      "weekday": "FRI",
      "items": [
        "NO.019",
        "NO.020",
        "NO.021",
        "NO.022",
        "NO.023",
        "NO.024",
        "NO.025",
        "NO.026",
        "NO.027"
      ]
    },
    {
      "date": "2026.02.24",
      "weekday": "TUE",
      "items": [
        "NO.012",
        "NO.013",
        "NO.014",
        "NO.015",
        "NO.016",
        "NO.017",
        "NO.018"
      ]
    },
    {
      "date": "2026.02.22",
      "weekday": "SUN",
      "items": [
        "NO.009",
        "NO.010",
        "NO.011"
      ]
    },
    {
      "date": "2026.02.18",
      "weekday": "WED",
      "items": [
        "NO.001",
        "NO.002",
        "NO.003",
        "NO.004",
        "NO.005",
        "NO.006",
        "NO.007",
        "NO.008"
      ]
    }
  ],
  "gallerySummaries": {
    "2026.12.04": "不爱玩鸣潮，但爱玩此男。讲真景燃的动作模组是真的帅啊，可惜剧情少了点。",
    "2026.10.18": "谁能拒绝一个血族呢？",
    "2026.09.06": "谁能拒绝一个血族呢？",
    "2026.07.01": "谁能拒绝一个血族呢？",
    "2026.04.23": "首墩摄影之——全都是小庄。",
    "2026.04.18": "管理员的来时路。",
    "2026.02.28": "终末地工业的设计语言每一个都戳到我心巴上了！",
    "2026.02.27": "武陵地图是真的好拍啊，一步一景。",
    "2026.02.24": "『四号谷地摄影师』个人感觉四号谷底的大场面不太震撼，但是小景还是挺有终末地工业的感觉。",
    "2026.02.18": "『四号谷地摄影师』个人感觉四号谷底的大场面不太震撼，但是小景还是挺有终末地工业的感觉。"
  },
  "ocDocs": [
    {
      "title": "角色A",
      "markdown": "姓名：达拉崩吧斑得贝迪卜多比鲁翁\n\n性别：男\n\n年龄：26岁\n\n身份：近战型、辅助型术士\n\n定位：没什么战斗能力，但是是个好辅助。\n\n武器：传递链\n\n武器型号：尾型传递链-叁节组（简称：尾型-叁）\n\n型号解析：尾型（跟随型）传递链（小型悬浮机械造物）三节组（该传递链由三枚独立的造物组成，每一枚造物称为一“节”）\n\n武器功能：定向引导能量流动。能量分两种释放方式：\n>（1）进攻-大功率高爆发：越靠近节能量越强，所以是近战术士，而且得是很近的距离。\n\n>（2）增益-缓流或疾流：强化非活物的结构简单的物品的自身属性，不需要很强的能量，所以可及范围较大。（比如很快的刀，很重的锤）也可以强化结构复杂的物品，但不能强化人体，否则会破坏稳态造成内脏衰竭。（比如增强复杂机械/电子产品的性能，还能用尸体造阴兵[科技与玄幻哈哈哈]）\n\n>（3）不正经用法：照明、悬浮托盘/抓手（只能放轻的物品）。\n\n---",
      "nav": [],
      "id": "oc-01",
      "groupNo": "01",
      "groupTitle": "人物",
      "groupLabel": "01 / 人物"
    },
    {
      "title": "角色B",
      "markdown": "姓名：昆图库塔卡提考特苏瓦西拉松\n\n性别：男\n\n年龄：22岁\n\n身份：边界行者，刀客。\n\n定位：独行的刀。战力高，负责解决交界地\"不该出现的东西\"。\n\n武器：长刃\n\n武器型号：悬灯长刀\n\n型号解析：悬灯（只有一节的传递链，内含蓝白色发光物的金属+玻璃造物，能够悬浮在长刀附近一米以内的空中）长刀（等身长度的大刀）\n\n武器功能：长刀能造成物理伤害。悬灯能够释放磁场，感应并定位看不见的东西，在交界地是重要的引路工具（照明+指南针）；同时也可以通过磁力吸附在刀柄上，给刀身周围施加磁场，让物理的刀也能斩杀交界地不干净的东西。",
      "nav": [],
      "id": "oc-02",
      "groupNo": "01",
      "groupTitle": "人物",
      "groupLabel": "01 / 人物"
    },
    {
      "title": "第七号档案",
      "markdown": "档案柜一共有七层。前六层都编好了目录，只有第七层没有。第七号档案是被人手动塞进去的，封面上没有标题。\n\n### 被塞满的第七层\n\n七层档案柜里只有第七层塞满了文件，文件上布满反复被翻阅的痕迹。有些纸张边角微卷着，也有些陈旧得变了色。这些文件冥冥中都指向一条线索——第七号线索，然而没人能解出第七号线索到底意味着什么。\n\n\n### 页边批注\n\n在档案柜的第七层，一张不起眼的文稿歪斜地塞在夹缝里，边缘有一行铅笔写的文字：“",
      "nav": [
        {
          "text": "被塞满的第七层",
          "id": "oc-03-1"
        },
        {
          "text": "页边批注",
          "id": "oc-03-2"
        }
      ],
      "id": "oc-03",
      "groupNo": "02",
      "groupTitle": "档案",
      "groupLabel": "02 / 档案"
    },
    {
      "title": "边境观测站",
      "markdown": "观测站建在等高线最密的一段山脊上。它没有名字，地图上只标着一段编号。站里的人轮流守夜，记录风、温度和远处偶尔亮起的光。\n\n![观测站周围的等高线|FIG.01 / 观测站周边地形，等高距 20m](assets/posts/oc-01.png)\n\n### 位置与气候\n\n山脊常年刮侧风，纸张会被吹得哗哗响。冬天来得早，第一场雪之后通往下面的路就断了，补给只能靠环线列车。\n\n### 站内的灯\n\n站内只留一盏黄灯。它不照明，只用来标记「这里有人在」。守夜的人说，看见那盏灯，就知道今晚不会有人迷路。\n\n> 废墟上的第一盏灯，照的不是路，是仍然有人在这里这件事。",
      "nav": [
        {
          "text": "位置与气候",
          "id": "oc-04-1"
        },
        {
          "text": "站内的灯",
          "id": "oc-04-2"
        }
      ],
      "id": "oc-04",
      "groupNo": "03",
      "groupTitle": "地理与交通",
      "groupLabel": "03 / 地理与交通"
    },
    {
      "title": "环线列车",
      "markdown": "列车沿着等高线走，不爬坡，也不直穿山谷。它更像一条缝在地形上的线：慢、稳、永远准时。\n\n![环线列车的路线示意|FIG.02 / 环线走向，斜线段为无人区](assets/posts/oc-02.svg)\n\n### 路线\n\n整条环线没有终点站。上车的人只要找到空位坐下，车会在该停的地方停。所谓「该停」，由车上那本手写时刻表决定。\n\n### 车厢\n\n第三节车厢永远空着一半。有人说是留给还没上车的人，也有人说那只是因为窗子坏了，没人愿意坐。\n\n:::notes\n跑行周期 | 14 天一轮，不因天气调整。\n停靠规则 | 有人在站台举灯，才停。\n:::",
      "nav": [
        {
          "text": "路线",
          "id": "oc-05-1"
        },
        {
          "text": "车厢",
          "id": "oc-05-2"
        }
      ],
      "id": "oc-05",
      "groupNo": "03",
      "groupTitle": "地理与交通",
      "groupLabel": "03 / 地理与交通"
    }
  ]
};
