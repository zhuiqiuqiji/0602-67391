## 1. 架构设计

```mermaid
graph TD
    A["浏览器"] --> B["Vue 3 应用层"]
    B --> C["游戏主组件 LongJumpGame.vue"]
    C --> D["Canvas渲染层"]
    C --> E["游戏状态管理 useGameState"]
    C --> F["物理引擎 usePhysics"]
    C --> G["输入控制 useInput"]
    E --> H["LocalStorage (最佳成绩)"]
```

## 2. 技术描述

- **前端框架**: Vue 3 (Composition API) + Vite 5
- **构建工具**: Vite 5
- **样式方案**: CSS3 + CSS Variables，无第三方UI库
- **渲染技术**: HTML5 Canvas 2D API
- **数据存储**: LocalStorage（保存最佳成绩）
- **后端服务**: 无，纯前端游戏

## 3. 项目结构

```
跳远-12/
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.js
│   ├── App.vue
│   ├── style.css
│   ├── components/
│   │   └── LongJumpGame.vue       # 游戏主组件
│   ├── composables/
│   │   ├── useGameState.js        # 游戏状态管理
│   │   ├── usePhysics.js          # 物理引擎（跳跃/重力）
│   │   ├── useInput.js            # 键盘/触控输入处理
│   │   └── useRenderer.js         # Canvas渲染逻辑
│   └── utils/
│       └── constants.js           # 游戏常量配置
```

## 4. 游戏状态定义

| 状态 | 描述 | 触发条件 |
|-------|------|---------|
| idle | 空闲/准备开始 | 游戏初始化或完成一轮后 |
| running | 助跑中 | 按住空格键 |
| jumping | 空中飞行 | 松开空格键起跳 |
| landed | 落地完成 | 接触沙坑 |
| fouled | 犯规 | 踩过踏板线 |

## 5. 核心物理参数

| 参数 | 值 | 说明 |
|------|-----|------|
| 重力加速度 | 0.6 px/frame² | 模拟重力下落 |
| 最大助跑速度 | 14 px/frame | 助跑上限速度 |
| 助跑加速度 | 0.15 px/frame² | 每次按键加速 |
| 起跳角度范围 | 35° - 55° | 最佳角度约45° |
| 空中动作加成 | 1.05 - 1.15倍 | 挺身/走步式距离加成 |
| 像素与米换算 | 1米 = 50px | 距离换算比例 |

## 6. 组件职责

### LongJumpGame.vue
- 主游戏容器，协调各composable
- 管理Canvas元素和响应式尺寸
- 负责UI叠加层（HUD、按钮、提示）

### useGameState.js
- 管理游戏状态机转换
- 记录成绩、最佳成绩（LocalStorage持久化）
- 提供开始/重玩/重置方法

### usePhysics.js
- 运动员位置、速度、加速度计算
- 起跳抛物线轨迹
- 落地碰撞检测
- 踏板犯规检测

### useInput.js
- 键盘事件：空格键（助跑/起跳）、方向键（空中动作）
- 移动端触控事件映射
- 按键防抖和长按检测

### useRenderer.js
- 场景绘制：天空、跑道、沙坑、踏板、草地
- 运动员角色绘制（多帧动画）
- 速度线、沙坑飞溅等特效
- HUD信息绘制

