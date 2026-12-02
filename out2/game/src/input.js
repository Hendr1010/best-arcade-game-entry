// Keyboard + mouse input. Pure state object; the browser listeners only
// flip flags on it, so tests and screenshot presets can drive it directly.
export function createInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    shoot: false,
    dash: false,
    pause: false,
    restart: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    anyKey: false,
  };
}

const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'shoot',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyP: 'pause',
  Enter: 'restart',
};

export function attachInput(input, element) {
  const down = (e) => {
    const field = KEY_MAP[e.code];
    if (field) {
      input[field] = true;
      input.anyKey = true;
      if (field === 'shoot' || field === 'dash') e.preventDefault();
    }
  };
  const up = (e) => {
    const field = KEY_MAP[e.code];
    if (field) input[field] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  element.addEventListener('mousemove', (e) => {
    const rect = element.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * 720;
  });
  element.addEventListener('mousedown', () => {
    input.mouseDown = true;
    input.shoot = true;
    input.anyKey = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    input.shoot = false;
  });
  element.addEventListener('click', () => {
    input.anyKey = true;
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
