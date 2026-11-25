# 手势粒子圣诞树

把照片挂上这棵 3D 圣诞树，再用手势控制它。握拳时，暖金色粒子聚成树形。张开手掌，粒子散开，挂在树上的照片也随之展开。

**[打开在线演示](https://yxhhb.github.io/gesture-christmas-tree/)**

## 效果预览

| 握拳聚合 | 张掌散开 |
| --- | --- |
| ![暖金色粒子聚成圣诞树，树顶有一颗发光的星](assets/tree.webp) | ![粒子从树形散开，铺满整个场景](assets/scatter.webp) |

## 交互方式

- **手势控制**　点击「开启摄像头」并允许访问。握拳聚合，张掌散开。保持张掌并移动手，可以旋转场景。对准照片做 OK 手势即可放大查看。
- **添加照片**　点击「添加照片」可从设备选取最多 36 张图片。照片和摄像头画面都在浏览器本地处理，刷新页面会清空本次添加的照片。
- **手动操作**　直接点击「握拳聚合」或「张掌散开」也能切换状态。用鼠标或手指拖动可旋转场景，点击照片可查看大图。

## 技术栈

原生 HTML、CSS 和 JavaScript。Three.js 渲染粒子、灯饰和照片，MediaPipe Hands 识别手部关键点，GSAP 驱动聚合与散开动画。

## 本地运行

应用入口是仓库根目录的 `index.html`，无需构建。安装 Python 3 后，在该目录运行：

```sh
python -m http.server 8000 --bind 127.0.0.1
```

在电脑浏览器打开 [localhost:8000](http://localhost:8000/)。在手机或平板上体验摄像头手势，请打开上方的 HTTPS 在线演示。

## 第三方依赖许可

内嵌依赖沿用各自的许可证：Three.js 使用 MIT，MediaPipe Hands 使用 Apache-2.0，GSAP 使用 [GSAP Standard License](https://gsap.com/standard-license/)。相应声明保留在 `index.html` 中。
