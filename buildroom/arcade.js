import * as THREE from 'three';

const $ = (selector, root = document) => root.querySelector(selector);

export function createArcade({ scene, mats, box, cylinder, interactables, focusPoints, addCSSScreen }) {
  const cabinet = new THREE.Group();
  cabinet.name = 'Arcade Machine';
  cabinet.position.set(4.55, 0, -0.1);
  const cabinetBody = new THREE.MeshStandardMaterial({ color: '#293a34', roughness: 0.48 });
  const cabinetTrim = new THREE.MeshStandardMaterial({ color: '#b69a67', metalness: 0.48, roughness: 0.38 });
  const cabinetAccent = new THREE.MeshStandardMaterial({ color: '#17231f', roughness: 0.34 });
  box(cabinet, 'arcade-base-plinth', [1.42, 0.24, 0.98], [0, 0.12, 0], cabinetAccent);
  box(cabinet, 'arcade-foot-front', [1.16, 0.17, 0.055], [0, 0.115, 0.505], cabinetTrim);
  for (const side of [-1, 1]) box(cabinet, 'arcade-foot-cap', [0.12, 0.19, 0.9], [side * 0.65, 0.105, 0], cabinetAccent);
  box(cabinet, 'arcade-body', [1.18, 1.72, 0.72], [0, 0.98, 0], cabinetBody);
  box(cabinet, 'arcade-top', [1.34, 0.2, 0.86], [0, 1.91, -0.02], cabinetAccent);
  // Framed marquee and inset side panels give the cabinet a finished arcade silhouette.
  box(cabinet, 'arcade-marquee-frame', [0.98, 0.24, 0.055], [0, 1.72, 0.39], cabinetTrim);
  box(cabinet, 'arcade-marquee-face', [0.91, 0.18, 0.025], [0, 1.72, 0.425], new THREE.MeshStandardMaterial({ color: '#34483a', emissive: '#172b1e', emissiveIntensity: 0.22, roughness: 0.36 }));
  for (const side of [-1, 1]) {
    box(cabinet, 'arcade-side-rail', [0.055, 1.48, 0.055], [side * 0.585, 0.98, 0.375], cabinetTrim);
    box(cabinet, 'arcade-side-inlay', [0.018, 0.88, 0.035], [side * 0.594, 0.98, -0.12], new THREE.MeshStandardMaterial({ color: side < 0 ? '#b16d50' : '#78917a', roughness: 0.62 }));
  }
  box(cabinet, 'arcade-screen-surround', [1.08, 0.72, 0.075], [0, 1.34, 0.385], cabinetTrim);
  box(cabinet, 'arcade-screen-bezel', [1.015, 0.655, 0.035], [0, 1.34, 0.43], cabinetAccent);
  const screenMesh = box(cabinet, 'arcade-screen-hit', [0.98, 0.62, 0.025], [0, 1.34, 0.455], mats.black);
  screenMesh.userData = { action: 'arcade', label: 'ARCADE / SNAKE' };
  interactables.push(screenMesh);
  box(cabinet, 'arcade-control-deck', [1.02, 0.25, 0.5], [0, 0.83, 0.34], mats.dark).rotation.x = -0.14;
  box(cabinet, 'arcade-control-deck-edge', [1.04, 0.045, 0.48], [0, 0.94, 0.34], cabinetTrim).rotation.x = -0.14;
  for (let i = 0; i < 3; i += 1) cylinder(cabinet, 'arcade-button', 0.07, 0.07, 0.04, [0.18 + i * 0.16, 0.99, 0.38], new THREE.MeshStandardMaterial({ color: ['#e4bc5b', '#d26c54', '#7ec58a'][i] }), 14);
  cylinder(cabinet, 'arcade-joystick', 0.045, 0.045, 0.24, [-0.22, 0.99, 0.31], mats.metal);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), new THREE.MeshStandardMaterial({ color: '#c85c4d', roughness: 0.3 }));
  ball.position.set(-0.22, 1.13, 0.31);
  cabinet.add(ball);
  box(cabinet, 'arcade-coin-slot-bezel', [0.38, 0.17, 0.045], [0, 0.39, 0.375], cabinetTrim);
  box(cabinet, 'arcade-coin-slot', [0.28, 0.075, 0.025], [0, 0.39, 0.405], mats.black);
  box(cabinet, 'arcade-lower-vent', [0.52, 0.025, 0.025], [0, 0.65, 0.373], cabinetTrim);
  scene.add(cabinet);
  const game = makeArcadeScreen();
  addCSSScreen(game, [4.55, 1.34, 0.468], [0.98 / 560, 0.62 / 330, 1]);
  focusPoints.arcade = { position: new THREE.Vector3(4.55, 1.72, 2.65), target: new THREE.Vector3(4.55, 1.35, 0.3) };
  interactables.push(cabinet.children[0]);
  cabinet.children[0].userData = { action: 'arcade', label: 'ARCADE / SNAKE' };
  // A soft floor cushion beside the cabinet balances the arcade corner.
  const pillow = new THREE.Group();
  pillow.name = 'Arcade floor pillow';
  pillow.position.set(4.55, 0.2, 1.02);
  pillow.rotation.y = 0;
  const pillowFabric = new THREE.MeshStandardMaterial({ color: '#65766a', roughness: 0.96 });
  const pillowTop = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), pillowFabric);
  pillowTop.name = 'arcade-pillow-cushion';
  pillowTop.userData = { action: 'arcade', label: 'ARCADE / SNAKE' };
  interactables.push(pillowTop);
  pillowTop.scale.set(0.92, 0.34, 0.66);
  pillowTop.castShadow = true;
  pillowTop.receiveShadow = true;
  pillow.add(pillowTop);
  scene.add(pillow);
  return cabinet;
}

function makeArcadeScreen() {
  const root = document.createElement('div');
  root.className = 'arcade-screen';
  root.tabIndex = 0;
  root.innerHTML = '<div class="screen-top"><span>SM / ARCADE 01</span><span>INSERT COIN · PLAY</span></div><div class="arcade-main"><div class="arcade-board-wrap"><canvas class="arcade-board" width="248" height="248" aria-label="Arcade game board"></canvas></div><div class="arcade-side"><div>PLAYER SCORE</div><div class="arcade-score">000</div><div class="game-modes"><button data-game="snake">SNAKE</button><button data-game="tetris">TETRIS</button><button data-game="breakout">BREAKOUT</button></div><p>Arrows / WASD to play. Use the pad or click a game to begin.</p><div class="arcade-controls"><button data-dir="up" aria-label="Up">↑</button><button data-dir="left" aria-label="Left">←</button><button data-dir="down" aria-label="Down">↓</button><button data-dir="right" aria-label="Right">→</button></div><button class="restart">START / RESTART</button></div></div>';
  root.addEventListener('pointerdown', (event) => event.stopPropagation());
  const canvas = $('.arcade-board', root);
  const ctx = canvas.getContext('2d');
  const score = $('.arcade-score', root);
  const size = 16;
  const tetrisShapes = [
    [[1, 1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]],
    [[1, 1], [1, 1]], [[0, 1, 1], [1, 1, 0]], [[0, 1, 0], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]],
  ];
  const blockColors = ['#72c778', '#d97b58', '#74a9d3', '#ddc962', '#b18ed6', '#e7a14c', '#63c5b8'];
  let mode = 'snake';
  let snake = [];
  let food = { x: 8, y: 7 };
  let direction = { x: 1, y: 0 };
  let nextDirection = direction;
  let timer;
  let points = 0;
  let over = true;
  let board = [];
  let falling = null;
  let bricks = [];
  let ball = { x: 124, y: 196, vx: 1.8, vy: -2.2 };
  let paddleX = 124;
  let lives = 3;
  const gameState = {
    turn(name) {
      const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      if (mode === 'snake') {
        const [x, y] = dirs[name] || [];
        if (x === -direction.x && y === -direction.y) return;
        nextDirection = { x, y };
      } else if (mode === 'tetris') {
        if (name === 'left' && !this.collides(falling, -1, 0)) falling.x -= 1;
        if (name === 'right' && !this.collides(falling, 1, 0)) falling.x += 1;
        if (name === 'down') this.tick();
        if (name === 'up') {
          const rotated = falling.shape[0].map((_, col) => falling.shape.map((row) => row[col]).reverse());
          if (!this.collides({ ...falling, shape: rotated }, 0, 0)) falling.shape = rotated;
        }
        this.draw();
      } else {
        if (name === 'left') paddleX = Math.max(26, paddleX - 22);
        if (name === 'right') paddleX = Math.min(222, paddleX + 22);
        if (name === 'up' && over) this.start('breakout');
        this.draw();
      }
    },
    start(nextMode = mode) {
      clearInterval(timer);
      mode = nextMode;
      document.querySelectorAll('[data-game]').forEach((button) => button.classList.toggle('selected', button.dataset.game === mode));
      points = 0;
      over = false;
      if (mode === 'snake') {
        snake = [{ x: 7, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 8 }];
        food = { x: 12, y: 8 };
        direction = { x: 1, y: 0 };
        nextDirection = direction;
        timer = setInterval(() => this.tick(), 135);
      } else if (mode === 'tetris') {
        board = Array.from({ length: 20 }, () => Array(10).fill(null));
        this.spawnPiece();
        if (!over) timer = setInterval(() => this.tick(), 440);
      } else {
        bricks = Array.from({ length: 5 }, (_, row) => Array.from({ length: 7 }, (_, col) => ({ x: 13 + col * 32, y: 28 + row * 14, on: true, color: ['#75c97d', '#e7c65b', '#d88764', '#7aafdc', '#b48fd5'][row] })));
        ball = { x: 124, y: 196, vx: 1.8, vy: -2.2 };
        paddleX = 124;
        lives = 3;
        timer = setInterval(() => this.tick(), 16);
      }
      this.draw();
    },
    spawnPiece() {
      const index = Math.floor(Math.random() * tetrisShapes.length);
      falling = { shape: tetrisShapes[index].map((row) => [...row]), x: 3, y: 0, color: blockColors[index] };
      if (this.collides(falling, 0, 0)) { over = true; clearInterval(timer); }
    },
    collides(piece, dx, dy) {
      return piece.shape.some((row, y) => row.some((cell, x) => cell && (piece.x + x + dx < 0 || piece.x + x + dx >= 10 || piece.y + y + dy >= 20 || (piece.y + y + dy >= 0 && board[piece.y + y + dy][piece.x + x + dx]))));
    },
    tick() {
      if (over) return;
      if (mode === 'snake') {
        direction = nextDirection;
        const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
        const hitSelf = snake.some((part) => part.x === head.x && part.y === head.y);
        if (head.x < 0 || head.x >= size || head.y < 0 || head.y >= size || hitSelf) { over = true; clearInterval(timer); this.draw(); return; }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          points += 10;
          do { food = { x: Math.floor(Math.random() * size), y: Math.floor(Math.random() * size) }; } while (snake.some((part) => part.x === food.x && part.y === food.y));
        } else snake.pop();
      } else if (mode === 'tetris') {
        if (!this.collides(falling, 0, 1)) falling.y += 1;
        else {
          falling.shape.forEach((row, y) => row.forEach((cell, x) => { if (cell && falling.y + y >= 0) board[falling.y + y][falling.x + x] = falling.color; }));
          const remaining = board.filter((row) => row.some((cell) => !cell));
          const cleared = 20 - remaining.length;
          points += cleared * cleared * 100;
          board = [...Array.from({ length: cleared }, () => Array(10).fill(null)), ...remaining];
          this.spawnPiece();
        }
      } else {
        ball.x += ball.vx; ball.y += ball.vy;
        if (ball.x < 6 || ball.x > 242) ball.vx *= -1;
        if (ball.y < 6) ball.vy *= -1;
        if (ball.vy > 0 && ball.y > 218 && ball.y < 230 && Math.abs(ball.x - paddleX) < 27) { ball.vy = -Math.abs(ball.vy); ball.vx += (ball.x - paddleX) * 0.035; }
        for (const row of bricks) for (const brick of row) if (brick.on && ball.x > brick.x && ball.x < brick.x + 27 && ball.y > brick.y && ball.y < brick.y + 8) { brick.on = false; ball.vy *= -1; points += 10; }
        if (ball.y > 252) { lives -= 1; ball = { x: paddleX, y: 196, vx: 1.8 * (Math.random() < 0.5 ? -1 : 1), vy: -2.2 }; if (lives <= 0) { over = true; clearInterval(timer); } }
        if (bricks.every((row) => row.every((brick) => !brick.on))) { points += 100; over = true; clearInterval(timer); }
      }
      this.draw();
    },
    draw() {
      ctx.fillStyle = '#0b1210'; ctx.fillRect(0, 0, 248, 248);
      if (mode === 'snake') {
        const cell = 15.5;
        ctx.strokeStyle = '#15231b'; ctx.lineWidth = 1;
        for (let i = 0; i <= size; i += 1) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, 248); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(248, i * cell); ctx.stroke(); }
        ctx.fillStyle = '#d17d59'; ctx.fillRect(food.x * cell + 3, food.y * cell + 3, 9.5, 9.5);
        snake.forEach((part, index) => { ctx.fillStyle = index ? '#83bd62' : '#d4eea2'; ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 13.5, 13.5); });
      } else if (mode === 'tetris') {
        const cell = 12.4; const left = 62;
        board.forEach((row, y) => row.forEach((color, x) => { if (color) drawBlock(x, y, color); }));
        if (falling) falling.shape.forEach((row, y) => row.forEach((cellOn, x) => { if (cellOn) drawBlock(falling.x + x, falling.y + y, falling.color); }));
        ctx.strokeStyle = '#476047'; ctx.strokeRect(left + 0.5, 0.5, cell * 10, cell * 20);
        function drawBlock(x, y, color) { ctx.fillStyle = color; ctx.fillRect(left + x * cell + 1, y * cell + 1, cell - 2, cell - 2); }
      } else {
        bricks.flat().forEach((brick) => { if (brick.on) { ctx.fillStyle = brick.color; ctx.fillRect(brick.x, brick.y, 27, 8); } });
        ctx.fillStyle = '#d5efa4'; ctx.fillRect(paddleX - 23, 226, 46, 6);
        ctx.beginPath(); ctx.fillStyle = '#f5e6a6'; ctx.arc(ball.x, ball.y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#acbaaa'; ctx.font = '10px monospace'; ctx.fillText(`LIVES ${lives}`, 8, 241);
      }
      score.textContent = String(points).padStart(3, '0');
      if (over) { ctx.fillStyle = '#050908c9'; ctx.fillRect(20, 102, 208, 42); ctx.fillStyle = '#e2f4cb'; ctx.font = '14px monospace'; ctx.textAlign = 'center'; ctx.fillText('PRESS START', 124, 128); ctx.textAlign = 'start'; }
    },
  };
  root.addEventListener('pointermove', (event) => {
    if (mode !== 'breakout') return;
    const rect = canvas.getBoundingClientRect();
    paddleX = Math.max(26, Math.min(222, ((event.clientX - rect.left) / rect.width) * 248));
  });
  root.addEventListener('keydown', (event) => {
    const keyMap = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
    const direction = keyMap[event.key];
    if (direction) { event.preventDefault(); gameState.turn(direction); }
  });
  root.addEventListener('click', (event) => {
    const gameButton = event.target.closest('[data-game]');
    const directionButton = event.target.closest('[data-dir]');
    if (gameButton) gameState.start(gameButton.dataset.game);
    if (directionButton) gameState.turn(directionButton.dataset.dir);
    if (event.target.closest('.restart')) gameState.start(mode);
  });
  gameState.draw();
  return root;
}

