# Tank Trouble · 坦克动荡（复刻版）

网页版坦克对战游戏：一辆坦克、一颗子弹、最多八个对手，子弹会在迷宫中反弹——包括朝你自己。

基于 [mystic-qaq/tank-trouble-rl](https://github.com/mystic-qaq/tank-trouble-rl)（MIT 协议）二次开发。

## 新增特性

- 📱 手机触屏操作：横屏下左下角虚拟摇杆（前进/后退/转向）+ 右下角开火按钮，支持多点触控；桌面浏览器不显示控件
- 🎯 AI 三档难度：简单 / 普通 / 困难，对战设置中一键切换，选择会被记住
- ⌨️ 桌面键盘：WASD / 方向键移动转向，空格开火；支持 2 人同屏对战
- 🤖 纯 AI 观战模式：看 8 辆坦克混战

## 在线游玩

https://adress556.github.io/tank-trouble/

## 本地运行

零依赖，无需构建。任选其一：

```bash
# 方式一：Python
python -m http.server 8080 --bind 127.0.0.1
# 方式二：直接双击 index.html
```

浏览器打开 http://127.0.0.1:8080/ 即可游玩。

## 操作说明

- 电脑：WASD 或方向键移动/转向，空格或 F 开火，Esc 暂停，M 静音
- 手机：横屏打开，左下摇杆驾驶，右下按钮开火

## 许可

MIT License。上游版权归属 Tank Trouble RL Contributors，详见 LICENSE 文件。本项目改动部分亦以 MIT 协议发布。

## 致谢

感谢上游项目 [mystic-qaq/tank-trouble-rl](https://github.com/mystic-qaq/tank-trouble-rl) 提供的游戏本体与 AI 实现。
