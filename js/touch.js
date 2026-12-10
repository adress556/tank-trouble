/* ===========================================================
   touch.js — 手机触屏控制（虚拟摇杆 + 开火按钮）

   设计原则：
   1. 只向 TT.Input.virtual 写入指令，由 input.js 的 get() 统一合并，
      不触碰 game.js / entities.js / ai.js / map.js 的任何玩法逻辑。
   2. 只控制玩家 1（slot 0）。
   3. 摇杆与开火按钮各自独立跟踪 pointerId，多点触控互不打断。
   4. 仅在 (pointer: coarse) 触屏设备上启用，桌面浏览器不创建任何控件。
   =========================================================== */

(function () {
  const Input = TT.Input;

  /* 摇杆归一化后的触发阈值：sin(22.5°) ≈ 0.383，
     由此把圆周切成 8 个 45° 扇区，与键盘 8 方向完全对应 */
  const SECTOR = 0.383;
  /* 死区：小于此幅度视为未推动，防止手指微颤造成误操作 */
  const DEADZONE = 0.2;
  /* 摇杆帽占摇杆直径的比例，与 css/touch.css 中 .touch-stick-knob 的 44% 对应 */
  const KNOB_RATIO = 0.44;

  let isTouch = false;
  let controlsEl = null, stickEl = null, knobEl = null, fireEl = null;
  let stickId = null, fireId = null;
  let live = false;
  let rafId = 0;

  function clampUnit(v) { return v < -1 ? -1 : (v > 1 ? 1 : v); }

  function resetVirtual() {
    const v = Input.virtual;
    v.drive = 0; v.steer = 0; v.shoot = false;
  }

  function resetStick() {
    stickId = null;
    if (knobEl) knobEl.style.transform = 'translate(0px, 0px)';
    if (stickEl) stickEl.classList.remove('is-down');
    Input.virtual.drive = 0;
    Input.virtual.steer = 0;
  }

  function resetFire() {
    fireId = null;
    if (fireEl) fireEl.classList.remove('is-down');
    Input.virtual.shoot = false;
  }

  /* ---------------- 摇杆：按角度映射为 8 方向 ---------------- */

  function updateStick(clientX, clientY) {
    const r = stickEl.getBoundingClientRect();
    if (!r.width) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const radius = r.width / 2;
    /* 摇杆帽最大可偏移量：保证帽体不越出摇杆圆环 */
    const maxR = radius * (1 - KNOB_RATIO);

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > maxR && dist > 0) {
      dx = dx / dist * maxR;
      dy = dy / dist * maxR;
    }

    knobEl.style.transform =
      'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';

    const nx = clampUnit(dx / maxR);
    const ny = clampUnit(dy / maxR);

    if (Math.sqrt(nx * nx + ny * ny) < DEADZONE) {
      Input.virtual.drive = 0;
      Input.virtual.steer = 0;
      return;
    }

    /* 屏幕向上 = 前进（等同 W），向下 = 倒车（等同 S），
       向左 = 左转（等同 A），向右 = 右转（等同 D） */
    Input.virtual.drive = ny < -SECTOR ? 1 : (ny > SECTOR ? -1 : 0);
    Input.virtual.steer = nx > SECTOR ? 1 : (nx < -SECTOR ? -1 : 0);
  }

  /* ---------------- 摇杆事件 ---------------- */

  function onStickDown(e) {
    if (stickId !== null) return;          /* 已有手指在操作摇杆，忽略后来者 */
    stickId = e.pointerId;
    if (stickEl.setPointerCapture) {
      try { stickEl.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
    }
    stickEl.classList.add('is-down');
    updateStick(e.clientX, e.clientY);
    e.preventDefault();
  }

  function onStickMove(e) {
    if (e.pointerId !== stickId) return;
    updateStick(e.clientX, e.clientY);
    e.preventDefault();
  }

  function onStickUp(e) {
    if (e.pointerId !== stickId) return;
    resetStick();
    e.preventDefault();
  }

  /* ---------------- 开火按钮事件：按住连发 ---------------- */

  function onFireDown(e) {
    if (fireId !== null) return;
    fireId = e.pointerId;
    if (fireEl.setPointerCapture) {
      try { fireEl.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
    }
    fireEl.classList.add('is-down');
    Input.virtual.shoot = true;
    e.preventDefault();
  }

  function onFireUp(e) {
    if (e.pointerId !== fireId) return;
    resetFire();
    e.preventDefault();
  }

  /* ---------------- 构建控件 ---------------- */

  function build() {
    const stage = document.getElementById('stage');
    if (!stage || controlsEl) return;

    controlsEl = document.createElement('div');
    controlsEl.className = 'touch-controls';
    controlsEl.setAttribute('aria-hidden', 'true');

    stickEl = document.createElement('div');
    stickEl.className = 'touch-stick';
    knobEl = document.createElement('div');
    knobEl.className = 'touch-stick-knob';
    stickEl.appendChild(knobEl);

    fireEl = document.createElement('div');
    fireEl.className = 'touch-fire';
    fireEl.textContent = '开火';

    controlsEl.appendChild(stickEl);
    controlsEl.appendChild(fireEl);
    /* 追加在 .overlay 之后：配合 CSS 的 ~ 选择器，
       菜单覆盖层显示时自动隐藏控件 */
    stage.appendChild(controlsEl);

    const opt = { passive: false };
    stickEl.addEventListener('pointerdown', onStickDown, opt);
    stickEl.addEventListener('pointermove', onStickMove, opt);
    stickEl.addEventListener('pointerup', onStickUp, opt);
    stickEl.addEventListener('pointercancel', onStickUp, opt);
    stickEl.addEventListener('lostpointercapture', onStickUp, opt);

    fireEl.addEventListener('pointerdown', onFireDown, opt);
    fireEl.addEventListener('pointerup', onFireUp, opt);
    fireEl.addEventListener('pointercancel', onFireUp, opt);
    fireEl.addEventListener('lostpointercapture', onFireUp, opt);

    /* 防误触：战场与控件上禁止浏览器默认手势 */
    const canvas = document.getElementById('game');

    stage.addEventListener('touchmove', function (e) {
      const t = e.target;
      if (t && (t === canvas || controlsEl.contains(t))) e.preventDefault();
    }, opt);

    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    stage.addEventListener('dblclick', function (e) { e.preventDefault(); });

    /* iOS Safari 双指缩放 */
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('gesturechange', function (e) { e.preventDefault(); });

    /* 失焦或切后台时释放所有触屏状态，避免"卡键" */
    window.addEventListener('blur', function () {
      resetStick(); resetFire();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { resetStick(); resetFire(); }
    });
  }

  /* ---------------- 启用判定 ---------------- */

  /* 仅当：触屏设备 + 处于对局 + 玩家 1 是人类时，才显示控件 */
  function syncLive() {
    const g = window.TT && window.TT.game;
    let want = false;
    if (isTouch && g && g.mode === 'match' &&
        g.slots && g.slots[0] === 'human' && !g.paused) {
      want = true;
    }
    if (want !== live) {
      live = want;
      if (controlsEl) controlsEl.classList.toggle('is-live', live);
      if (!live) { resetStick(); resetFire(); }
    }
  }

  function loop() {
    syncLive();
    rafId = requestAnimationFrame(loop);
  }

  function applyMode() {
    isTouch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    document.documentElement.classList.toggle('is-touch', isTouch);
    if (isTouch) {
      build();
      if (!rafId) loop();
    } else {
      /* 桌面设备：彻底移除控件并清空虚拟输入 */
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      live = false;
      resetVirtual();
      if (controlsEl && controlsEl.parentNode) {
        controlsEl.parentNode.removeChild(controlsEl);
      }
      controlsEl = stickEl = knobEl = fireEl = null;
      stickId = fireId = null;
    }
    /* is-touch 类会改变布局分支（见 ui.js 的 layout），
       需主动触发一次重排，否则初始布局已按桌面分支算好 */
    requestAnimationFrame(function () {
      window.dispatchEvent(new Event('resize'));
    });
  }

  function init() {
    applyMode();
    const mq = window.matchMedia && window.matchMedia('(pointer: coarse)');
    if (mq) {
      /* 设备形态变化时（如外接鼠标、DevTools 切换模拟）重新判定 */
      if (mq.addEventListener) mq.addEventListener('change', applyMode);
      else if (mq.addListener) mq.addListener(applyMode);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
