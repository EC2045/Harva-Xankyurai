'use strict';

function createLessonBoard3D(container, onSquare, onUnavailable) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const canvas = renderer.domElement;
  container.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xe6f1ff, 0xa59a86, 2.5));
  for (const [color, intensity, x, y, z] of [[0xffedcf, 3, -4, 12, 6], [0x9aabff, 1.8, 6, 7, -3]]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const plate = new THREE.Mesh(new THREE.BoxGeometry(1, 0.26, 1),
    new THREE.MeshStandardMaterial({ color: 0x17271e, roughness: 0.78 }));
  scene.add(plate);
  const squareShape = new THREE.BoxGeometry(.976, .075, .976);
  const markerShape = new THREE.CircleGeometry(.12, 20);
  markerShape.rotateX(-Math.PI / 2);
  const labelShape = new THREE.PlaneGeometry(.58, .58);
  labelShape.rotateX(-Math.PI / 2);
  const pickShape = new THREE.CylinderGeometry(.31, .38, .88, 12);
  const pickMaterial = new THREE.MeshBasicMaterial();
  const squares = new Map();
  const models = new Map();
  const labels = new Map();
  const tiles = new THREE.Group();
  const pieces = new THREE.Group();
  scene.add(tiles, pieces);
  const labelPlate = new THREE.Group();
  scene.add(labelPlate);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.04);
  const ground = new THREE.Vector3();
  const highlightShape = new THREE.RingGeometry(.37, .44, 32);
  highlightShape.rotateX(-Math.PI / 2);
  const focusMark = new THREE.Mesh(highlightShape, new THREE.MeshBasicMaterial({
    color: 0xffe1a2, depthTest: false,
  }));
  focusMark.visible = false;
  scene.add(focusMark);

  let bounds, board;
  let picks = [];
  let legalDestinations = new Set();
  let lastPosition;
  let animation = 0;
  let lost = false;

  const palette = {
    plain: [0x516054, 0x3b493f],
    neutral: [0x4e785f, 0x345d48],
    last: [0x788552, 0x667343],
    target: [0xb49054, 0x99773c],
    selected: [0x91ac6d, 0x7c9357],
  };

  function requestRender() {
    if (animation || lost || container.hidden) return;
    animation = requestAnimationFrame(() => {
      animation = 0;
      if (!lost && !container.hidden) renderer.render(scene, camera);
    });
  }

  function resize() {
    if (!bounds || container.hidden || lost) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    const { left, right, bottom, top } = bounds;
    const aspect = width / height;
    const columns = right - left;
    const rows = top - bottom;
    const halfHeight = Math.max((rows * .92 + 1.44) / 2, (columns + 1.04) / (2 * aspect));
    const x = (left + right - 1) / 2 - .2;
    const z = -(bottom + top - 1) / 2 + .18;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.set(x, 15, z + 6);
    camera.lookAt(x, 0, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    requestRender();
  }

  function addLabel(text, x, z) {
    if (!labels.has(text)) labels.set(text, new THREE.MeshBasicMaterial({
      map: labelTexture(text), transparent: true, depthWrite: false,
    }));
    const label = new THREE.Mesh(labelShape, labels.get(text));
    label.position.set(x, .03, z);
    labelPlate.add(label);
  }

  function resetGrid(next) {
    for (const { tile, marker } of squares.values()) {
      tile.material.dispose();
      marker.material.dispose();
    }
    squares.clear();
    focusMark.visible = false;
    tiles.clear();
    labelPlate.clear();
    bounds = next;
    const { left, right, top, bottom } = bounds;
    for (let y = bottom; y < top; y++) {
      addLabel(String(y + 1), left - .76, -y);
      for (let x = left; x < right; x++) {
        const i = idx(x, y);
        const tile = new THREE.Mesh(squareShape, new THREE.MeshStandardMaterial({ roughness: .77 }));
        const marker = new THREE.Mesh(markerShape, new THREE.MeshBasicMaterial());
        tile.position.set(x, 0, -y);
        marker.position.set(x, .046, -y);
        tiles.add(tile, marker);
        squares.set(i, { tile, marker, alternate: (x + y) % 2 });
      }
    }
    for (let x = left; x < right; x++) addLabel(String.fromCharCode(65 + x), x, -bottom + .76);
    plate.scale.set(right - left + .84, 1, top - bottom + .84);
    plate.position.set((left + right - 1) / 2 - .23, -.16, -(bottom + top - 1) / 2 + .23);
    lastPosition = null;
    resize();
  }

  function updatePieces(position) {
    if (lastPosition === position) return;
    lastPosition = position;
    pieces.clear();
    picks = [];
    for (const i of squares.keys()) {
      const piece = position.b[i];
      if (!piece) continue;
      if (!models.has(piece)) {
        models.set(piece, batchModel(Math.abs(piece) - 1, piece > 0 ? 'white' : 'black'));
      }
      const model = models.get(piece).clone(true);
      model.scale.setScalar(.385);
      model.position.set(xOf(i), .04, -yOf(i));
      if (piece < 0) model.rotation.y = Math.PI;
      pieces.add(model);
      const pick = new THREE.Mesh(pickShape, pickMaterial);
      pick.position.set(xOf(i), .48, -yOf(i));
      pick.updateMatrixWorld(true);
      pick.userData.square = i;
      picks.push(pick);
    }
  }

  function focus(square) {
    focusMark.visible = squares.has(square);
    if (focusMark.visible) focusMark.position.set(xOf(square), .05, -yOf(square));
    requestRender();
  }

  function update(next) {
    if (lost) return;
    if (bounds !== next.bounds) resetGrid(next.bounds);
    board = next;
    legalDestinations = new Set(board.moves.map(move => move.to));
    updatePieces(board.position);
    for (const [i, { tile, marker, alternate }] of squares) {
      const color = i === board.selected ? palette.selected : i === board.goal ? palette.target :
        board.last.includes(i) ? palette.last : !board.position.fallen && inNhar(i) ? palette.neutral : palette.plain;
      tile.material.color.setHex(color[alternate]);
      marker.visible = board.showMoves && legalDestinations.has(i);
      marker.material.color.setHex(board.position.b[i] ? 0xffbd90 : 0xb2f2c5);
    }
    requestRender();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  canvas.addEventListener('click', event => {
    if (!board?.interactive || lost) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    if (!ray.ray.intersectPlane(surface, ground)) return;
    const x = Math.round(ground.x), y = Math.round(-ground.z);
    const floor = inside(x, y) ? idx(x, y) : -1;
    const model = legalDestinations.has(floor) ? null : ray.intersectObjects(picks, false)[0];
    const square = model?.object.userData.square ?? floor;
    if (squares.has(square)) onSquare(square);
  });
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    cancelAnimationFrame(animation);
    resizeObserver.disconnect();
    onUnavailable();
  });

  return { update, resize, focus };
}
