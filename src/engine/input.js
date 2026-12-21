// Unified PC (Keyboard + Mouse) and Mobile Touch Input Handler

export class InputController {
  constructor(domElement, callbacks = {}) {
    this.dom = domElement;
    this.cb = callbacks;

    this.keys = new Set();
    this.moveX = 0; // -1..+1 (screen left/right)
    this.moveZ = 0; // -1..+1 (screen up/down)
    this.aimAngle = 0; // radians relative to straight (-Z)
    this.loft = false;
    this.shotType = 'straight';

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerDown = this._onPointerDown.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.dom.addEventListener('pointermove', this._onPointerMove);
    this.dom.addEventListener('pointerdown', this._onPointerDown);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.dom.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
  }

  _updateMoveFromKeys() {
    let x = 0;
    let z = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) z -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) z += 1;
    this.moveX = x;
    this.moveZ = z;
  }

  _onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      // Only prevent scroll when active match is running
      if (this.cb.isPlaying && this.cb.isPlaying()) e.preventDefault();
    }
    this.keys.add(e.code);
    this._updateMoveFromKeys();

    if (!this.cb.isPlaying || !this.cb.isPlaying()) return;
    if (e.repeat) return;

    if (e.code === 'Space' || e.code === 'Enter') {
      this.cb.onAction && this.cb.onAction();
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyL') {
      this.loft = !this.loft;
      this.cb.onLoftChange && this.cb.onLoftChange(this.loft);
    } else if (e.code === 'KeyR') {
      this.cb.onRunCall && this.cb.onRunCall('run');
    } else if (e.code === 'KeyC') {
      this.cb.onRunCall && this.cb.onRunCall('cancel');
    } else if (e.code === 'Digit1') {
      this.cb.onShotSelect && this.cb.onShotSelect('defensive');
    } else if (e.code === 'Digit2') {
      this.cb.onShotSelect && this.cb.onShotSelect('straight');
    } else if (e.code === 'Digit3') {
      this.cb.onShotSelect && this.cb.onShotSelect('cover');
    } else if (e.code === 'Digit4') {
      this.cb.onShotSelect && this.cb.onShotSelect('pull');
    } else if (e.code === 'Digit5') {
      this.cb.onShotSelect && this.cb.onShotSelect('hook');
    } else if (e.code === 'Digit6') {
      this.cb.onShotSelect && this.cb.onShotSelect('sweep');
    } else if (e.code === 'Digit7') {
      this.cb.onShotSelect && this.cb.onShotSelect('loft');
    } else if (e.code === 'KeyP' || e.code === 'Escape') {
      this.cb.onPause && this.cb.onPause();
    }
  }

  _onKeyUp(e) {
    this.keys.delete(e.code);
    this._updateMoveFromKeys();
  }

  _onPointerMove(e) {
    if (!this.cb.isPlaying || !this.cb.isPlaying()) return;
    const rect = this.dom.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;  // -1..+1
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1; // -1..+1
    // Map horizontal pointer directly to comfortable shot arc (-2.1..+2.1 rad)
    this.aimAngle = Math.max(-2.15, Math.min(2.15, nx * 1.65));
    this.cb.onPointerAim && this.cb.onPointerAim(nx, ny, this.aimAngle);
  }

  _onPointerDown(e) {
    if (!this.cb.isPlaying || !this.cb.isPlaying()) return;
    // Ignore clicks on UI overlays (only canvas clicks trigger swing/bowl!)
    if (e.target !== this.dom) return;
    this.cb.onAction && this.cb.onAction();
  }

  setVirtualMove(x, z) {
    this.moveX = Math.max(-1, Math.min(1, x));
    this.moveZ = Math.max(-1, Math.min(1, z));
  }
}
