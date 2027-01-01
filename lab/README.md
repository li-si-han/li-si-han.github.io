# 浏览器中的数字识别和低秩微调

[手写实验](https://li-si-han.github.io/digits.html) · [微调实验](https://li-si-han.github.io/adapt.html) · [实验手记](https://li-si-han.github.io/forgetting.html)

## 不重新训练，直接复核

在仓库根目录运行以下命令。推荐 Node.js 22 或更高版本，页面构建使用 Python 3.10 或更高版本。

```sh
node lab/publish.mjs --check
python3 build.py --check
python3 -m http.server 8000
```

检查脚本用网页的推理实现逐一重算展示样本，核对模型分类及概率、封面图、旧样本与错例的分离、两组训练记录和对照集曲线。网页和 Worker 通过同源 HTTP 加载，运行时无需安装机器学习框架，也没有推理 API。笔迹只在当前页面内存里使用。

## 用完整测试集复核模型

数据出自 Y. LeCun, C. Cortes, C. J. C. Burges 的 MNIST handwritten digit database。使用 [Keras MNIST](https://keras.io/api/datasets/mnist/) 原始划分。像素和标签保持原值。仓库里只保留了用于教学的样本子集，采用 Base64 和零值游程编码，数字封面由单张样本和它的卷积层响应生成。

在 Python 环境中安装 NumPy，将数据保存在仓库之外。下面的命令会在系统临时目录里创建一次性文件，运行结束自动清理。

```sh
python3 -m pip install numpy==2.3.5
curl -fL https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz -o ../mnist.npz
python3 - <<'PY'
import hashlib, pathlib, subprocess, tempfile, numpy as np
from lab.train import DIGEST
src = pathlib.Path('../mnist.npz')
assert hashlib.sha256(src.read_bytes()).hexdigest() == DIGEST
with tempfile.TemporaryDirectory() as tmp, np.load(src, allow_pickle=False) as data:
    x, y = (pathlib.Path(tmp)/key for key in ['x','y'])
    data['x_test'].tofile(x)
    data['y_test'].tofile(y)
    subprocess.run(['node','lab/publish.mjs',str(x),str(y),'--check'],check=True)
PY
```

## 从头训练

用 Python 3.12、NumPy 2.3.5、单线程 BLAS 和种子 701 训练 12 轮。每轮洗牌，随机做平移增强。两层有效卷积接 2 × 2 最大池化，最后的全连接层只接收 400 个特征。权重按层对称量化到 int8，偏置保留浮点数。分类概率在最大分数平移后用 softmax 计算。测试集只在最后报告一次。

以下命令会替换实验文件和图表。浮点运算的微小差异可能随硬件和 BLAS 实现变化，重新训练后请一并核对实验手记中的数值、错例编号及结论。

```sh
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python3 lab/train.py ../mnist.npz
node lab/publish.mjs
python3 build.py
```

## 实验边界

- 展示图来自独立测试集的混淆矩阵，每个非空格子取编号最小的一张图。遮挡实验固定原先最高概率的数字，测量分别抹去 49 个互不重叠的 4 × 4 区域后，该类别概率的变化。热图只显示降幅，按单张图最大降幅缩放。
- 微调模块使用其中六个错例或每类一个错例。可选择额外混入每个标签一张原本分对的展示样本。对照集用固定种子在其余测试图中无放回抽取 200 张。两组只用于观察更新过程，不能据此报告新的泛化成绩。
- 冻结分类器后，用同一批样本反复进行全批次 Adam 更新。A 的形状为 400 × r，B 为 r × 10。按行优先展平。导出的适配器基于 net.json，缩放因子 α/r 为 1，最终输出为 z + (x A) B，x 是第二次池化后的特征，z 是原始分数。
- 改变学习率、秩或训练样本会从同一初始状态重新跑 32 步。页面上的滑块复查任一步，下载的权重始终是第 32 步的结果。对照曲线仅在其他设置相同的条件下比较。
