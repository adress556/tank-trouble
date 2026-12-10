/* ===========================================================
   input.js — 键盘输入与按键绑定
   =========================================================== */

(function () {
  const Input = TT.Input = {
    down: Object.create(null),
    listeners: [],

    /* 触屏虚拟输入：由 js/touch.js 写入，仅作用于玩家 1（index 0）。
       键盘与触屏在 get() 中合并，两者可同时生效。 */
    virtual: { drive: 0, steer: 0, shoot: false },

    bindings: [
      {
        up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
        fire: ['Space', 'KeyF'],
      },
      {
        up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
        fire: ['Enter', 'ShiftRight', 'Slash', 'NumpadEnter'],
      },
      {
        up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'],
        fire: ['KeyU', 'KeyO'],
      },
      {
        up: ['Numpad8'], down: ['Numpad5'], left: ['Numpad4'], right: ['Numpad6'],
        fire: ['Numpad0', 'NumpadDecimal'],
      },
    ],

    /* 需要阻止默认行为的按键（避免页面滚动 / 空格触发按钮） */
    blocked: new Set([
      'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Enter', 'Slash', 'NumpadEnter', 'Numpad0', 'NumpadDecimal',
      'Numpad4', 'Numpad5', 'Numpad6', 'Numpad8', 'ShiftRight',
    ]),

    isDown(code) { return !!this.down[code]; },

    anyDown(list) {
      for (let i = 0; i < list.length; i++) if (this.down[list[i]]) return true;
      return false;
    },

    get(index) {
      const b = this.bindings[index];
      if (!b) return { drive: 0, steer: 0, shoot: false };
      let drive = 0;
      if (this.anyDown(b.up)) drive += 1;
      if (this.anyDown(b.down)) drive -= 1;
      let steer = 0;
      if (this.anyDown(b.left)) steer -= 1;
      if (this.anyDown(b.right)) steer += 1;
      let shoot = this.anyDown(b.fire);

      /* 触屏虚拟输入只合并到玩家 1，其余玩家不受影响 */
      if (index === 0) {
        const v = this.virtual;
        drive += v.drive;
        steer += v.steer;
        shoot = shoot || v.shoot;
      }

      /* 键盘与触屏叠加后钳制到 [-1, 1]，保持与原键盘语义一致 */
      if (drive > 1) drive = 1; else if (drive < -1) drive = -1;
      if (steer > 1) steer = 1; else if (steer < -1) steer = -1;

      return { drive: drive, steer: steer, shoot: shoot };
    },

    on(type, fn) { this.listeners.push([type, fn]); },

    emit(type, code) {
      for (let i = 0; i < this.listeners.length; i++) {
        if (this.listeners[i][0] === type) this.listeners[i][1](code);
      }
    },

    clear() {
      this.down = Object.create(null);
      /* 同时释放触屏虚拟输入，避免暂停/失焦后"卡键" */
      const v = this.virtual;
      v.drive = 0; v.steer = 0; v.shoot = false;
    },

    init() {
      window.addEventListener('keydown', (e) => {
        if (e.repeat) {
          if (this.blocked.has(e.code)) e.preventDefault();
          return;
        }
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (this.blocked.has(e.code)) e.preventDefault();
        this.down[e.code] = true;
        this.emit('down', e.code);
      }, { passive: false });

      window.addEventListener('keyup', (e) => {
        this.down[e.code] = false;
        this.emit('up', e.code);
      });

      window.addEventListener('blur', () => this.clear());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.clear();
      });
    },
  };
})();
