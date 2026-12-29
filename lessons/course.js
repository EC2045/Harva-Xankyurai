'use strict';

const $ = id => document.getElementById(id);

function setText(id, value) {
  $(id).textContent = value;
}

const courseUnits = [
  {
    title: '最初の一手',
    description: '手番、縦横の移動、駒の取り方。',
    exercises: [
      {
        id: 'vansar-line', title: '縦に進む', prompt: '白のヴァンサル（⊞）を C4 から C7 へ動かしましょう。',
        pieces: { C4: VAN }, steps: [{ moves: [['C4', 'C7']], target: 'C7' }],
        hint: 'ヴァンサルは、途中に駒がなければ縦横に好きなだけ進めます。',
        explanation: 'ヴァンサルは縦横の直線を進みます。斜めには進めません。',
      },
      {
        id: 'vansar-block', title: '道をふさぐ駒', prompt: 'C4 の白ヴァンサルは C7 まで進めますか？',
        pieces: { C4: VAN, C5: K }, options: ['進める', '進めない'], answer: 1,
        hint: '移動先だけでなく、C4 と C7 の間のマスも見てみましょう。',
        explanation: 'C5 に味方の駒がいます。ヴァンサルは途中の駒を飛び越せません。',
      },
      {
        id: 'capture-outside', title: '相手の駒を取る', prompt: 'ヴァンサルで黒のカルを取りましょう。',
        pieces: { C4: VAN, C7: -K, A8: -R }, steps: [{ moves: [['C4', 'C7']] }],
        hint: '黒のカルは C7 にいます。ヴァンサルから同じ列をたどってみましょう。',
        explanation: '相手の駒がいるマスに合法な移動で入ると、その駒を取れます。',
      },
      {
        id: 'first-turn', title: 'どちらから始まる？', prompt: '対局の最初に手を指すのはどちらですか？',
        options: ['白', '黒', '毎回変わる'], answer: 0,
        hint: '練習盤の最初の問題では、白の駒を動かしました。',
        explanation: '白が先手です。その後は白と黒が1手ずつ交互に指します。',
      },
    ],
  },
  {
    title: '駒ごとの動き',
    description: '飛び越える駒と、向きで動きが変わるカル。',
    exercises: [
      {
        id: 'farpan-jump', title: '隣の駒を飛び越す', prompt: 'ファルパン（◇）を C4 から A6 へ動かしましょう。',
        pieces: { C4: F, B5: K }, steps: [{ moves: [['C4', 'A6']], target: 'A6' }],
        hint: 'ファルパンは、進み始めの1マスにいる駒を飛び越せます。',
        explanation: 'ファルパンは縦・横・斜めを進めます。この斜めのルートでは、すぐ隣の B5 だけを飛び越しました。',
      },
      {
        id: 'farpan-block', title: '2つ目の障害物', prompt: 'C4 のファルパンは、同じ列の C8 まで進めますか？',
        pieces: { C4: F, C5: K, C7: VAN }, options: ['進める', '進めない'], answer: 1,
        hint: 'ファルパンが飛び越えられるのは、どのマスにいる駒ですか？',
        explanation: '隣の C5 は飛び越えられますが、さらに先にある C7 を飛び越すことはできません。',
      },
      {
        id: 'jant-jump', title: 'ヤントのL字', prompt: 'ヤント（⫽）を C4 から、右へ2マス・上へ1マスの位置に跳ばしましょう。',
        pieces: { C4: J, D4: K }, steps: [{ moves: [['C4', 'E5']] }],
        hint: '右へ2列進むと E 列です。盤では上に行くほど段の数字が増えます。',
        explanation: 'ヤントは2マスと1マスを組み合わせたL字に跳びます。途中の駒は飛び越せます。',
      },
      {
        id: 'rerpan-shape', title: 'レルパンとヤントの違い', prompt: 'C4 のレルパン（⌃）を、右へ1列進む合法手で上側へ跳ばしましょう。',
        pieces: { C4: R, C5: K }, steps: [{ moves: [['C4', 'D6']] }],
        hint: 'レルパンは縦に2マス、横に1マスです。横2マスから始まるL字は使えません。',
        explanation: 'C4 → D6 は上に2マス、右に1マス。レルパンも途中の駒を飛び越せます。',
      },
      {
        id: 'black-kar', title: '黒の「前」はどっち？', prompt: '黒の手番です。カル（△）で白のカルを取りましょう。',
        pieces: { F6: -K, E5: K, A8: R }, turn: -1, steps: [{ moves: [['F6', 'E5']] }],
        hint: '黒にとっての前は、段の数字が小さくなる方向です。',
        explanation: '黒のカルは斜め下が前です。白のカルは斜め上に進みます。両方とも、真後ろにも1マス動けます。',
      },
    ],
  },
  {
    title: 'Nharを使う',
    description: '中央の4列で使えるカルとレルパンの捕獲。',
    exercises: [
      {
        id: 'serlva-warp', title: 'セルヴァの瞬間移動', prompt: 'セルヴァ（✦）で、Nhar内の空いている H9 に移動しましょう。',
        pieces: { F6: S, G7: -S, H7: K }, steps: [{ moves: [['F6', 'H9']], target: 'H9' }],
        hint: 'NharはE〜H列です。移動先が空いていれば、距離や途中の駒は問いません。',
        explanation: 'Nharがある間、セルヴァはE〜H列の空きマスに自由に移れます。',
      },
      {
        id: 'enter-nkant', title: '中央に入れる駒', prompt: 'Nharの空きマスに、通常の動きで入れるのは誰ですか？',
        options: ['セルヴァだけ', 'カルだけ', 'どの駒でも入れる'], answer: 2,
        hint: '中央に入ることと、中央で相手を取ることは別のルールです。',
        explanation: 'すべての駒がNharに入れます。違いが出るのは、駒を取るときです。',
      },
      {
        id: 'nkant-blocks-capture', title: '中央の捕獲制限', prompt: 'F4 の白ヴァンサルは、F6 の黒カルを取れますか？',
        pieces: { F4: VAN, F6: -K }, options: ['取れる', '取れない'], answer: 1,
        hint: '捕獲する先の F6 は、E〜H列のどこにありますか？',
        explanation: 'F6 はNharの中です。ヴァンサルはNhar内の駒を取れません。カルと、条件を満たしたレルパンは通常駒を取れます。',
      },
      {
        id: 'kar-exception', title: '中央で取れるカル', prompt: '白のカルで、Nhar内にいる黒の通常駒を取りましょう。',
        pieces: { D6: K, E7: -K, B8: -R }, steps: [{ moves: [['D6', 'E7']] }],
        hint: '白の前は段の数字が増える向きです。D6 の斜め前を見てください。',
        explanation: 'カルはNhar内でも相手の通常駒を取れます。セルヴァに対しては、この特例は使えません。',
      },
      {
        id: 'rerpan-special', title: 'レルパンの特殊捕獲',
        prompt: 'Nharの外には取れる相手駒がいません。D5 の白レルパンで Nhar 内の黒ヤントを取りましょう。',
        pieces: { D5: R, E7: -J, H10: -K }, steps: [{ moves: [['D5', 'E7']] }],
        hint: 'レルパンの跳び先 E7 に黒ヤントがいます。捕獲したあと、H10 の黒カルは E7 に届きません。',
        explanation: 'Nhar外で味方に捕獲手がなく、E7 で取り返されないので、レルパンは黒ヤントを取れます。',
      },
      {
        id: 'rerpan-outside-first', title: '味方に区域外の捕獲手がある',
        prompt: 'D5 の白レルパンは、Nhar内の E7 にいる黒ヤントを取れますか？',
        pieces: { A3: VAN, A5: -F, D5: R, E7: -J, H10: -K },
        options: ['取れる', '取れない'], answer: 1,
        hint: 'レルパンだけでなく、Nharの外にいる味方も見てみましょう。',
        explanation: 'A3 の白ヴァンサルが Nhar 外の A5 で相手駒を取れます。味方に区域外での捕獲手があるので、レルパンの特殊捕獲はできません。',
      },
      {
        id: 'rerpan-unsafe-square', title: '移動先で取り返される',
        prompt: 'D5 の白レルパンで E7 の黒ヤントを取ろうとしています。この捕獲はできますか？',
        pieces: { D5: R, E7: -J, F8: -K },
        options: ['取れる', '取れない'], answer: 1,
        hint: 'E7 にレルパンが移動したとき、F8 の黒カルの斜め前を見てください。',
        explanation: 'F8 の黒カルが E7 でレルパンを取り返せるので、この特殊捕獲はできません。',
      },
      {
        id: 'serlva-protection', title: '守られているセルヴァ', prompt: 'E6 の白カルは、F7 の黒セルヴァを今すぐ取れますか？',
        pieces: { E6: K, F7: -S }, options: ['カルなので取れる', 'Nharがあるので取れない'], answer: 1,
        hint: 'カルの特例で取れるのは通常駒です。セルヴァは通常駒に数えるでしょうか？',
        explanation: 'Nharがある間、どの駒もセルヴァは取れません。カルの特例は通常駒が対象です。',
      },
    ],
  },
  {
    title: '終盤のルール',
    description: 'Nharの消滅から、勝利と引き分けまで。',
    exercises: [
      {
        id: 'last-nhar-defender', title: 'Nharを消す一手', prompt: '黒のレルパンはすでに0です。C7 にいる黒の最後のカルを取りましょう。',
        pieces: { B2: K, C4: VAN, C7: -K, F5: S, F7: -S, A9: -J }, steps: [{ moves: [['C4', 'C7']] }],
        hint: 'C4 の白ヴァンサルは同じ列の C7 に届きます。A9 の黒ヤントは残っていてもかまいません。',
        explanation: '黒のヤントは残っていますが、レルパンもカルも0になったためNharが消えました。黒セルヴァが1マスずつ動けます。',
      },
      {
        id: 'nhar-fixed-serlva', title: 'どちらのセルヴァが動く？', prompt: '黒のレルパンとカルが全滅しました。動けるセルヴァはどちらですか？',
        options: ['白だけ', '黒だけ', '両方'], answer: 1,
        hint: '動けるのは、レルパンとカルが両方とも0になった側です。',
        explanation: '黒セルヴァは全方向に1マス動けます。白のセルヴァはその場に固定されます。',
      },
      {
        id: 'fallen-serlva', title: '終盤は1マスずつ', prompt: 'レルパンとカルを失った白のセルヴァを、斜め右上へ1マス動かしましょう。',
        pieces: { F6: S, H8: -S, I8: -VAN }, fallen: 1, steps: [{ moves: [['F6', 'G7']] }],
        hint: '斜め右上なら、列の文字と段の数字が1つずつ進みます。',
        explanation: '終盤の白セルヴァは F6 → G7 と進めます。Nharは消えているので、中央4列の外にも移れます。',
      },
      {
        id: 'take-serlva', title: 'セルヴァを取って勝つ', prompt: 'ここではNharが消えています。白の一手で対局を終わらせましょう。',
        pieces: { E6: VAN, E4: S, F6: -S }, fallen: -1, steps: [{ moves: [['E6', 'F6']] }],
        hint: 'E6 から同じ段に、相手のセルヴァが見えています。',
        explanation: 'Nharがないので、ヴァンサルが黒セルヴァを取って白の勝ちです。',
      },
      {
        id: 'draw-rules', title: '取り合いが止まったら', prompt: '駒を1つも取らない手が120手続いたときの結果は？',
        options: ['駒が多い側の勝ち', 'セルヴァが先に動いた側の勝ち', '引き分け'], answer: 2,
        hint: 'このゲームでは駒の数だけで勝敗を判定しません。',
        explanation: '捕獲なしの120手で引き分けです。同じ局面が3回、または合法手がないときも引き分けになります。',
      },
    ],
  },
  {
    title: '実戦チャレンジ',
    description: '相手の次の一手を読み、2手先の勝ち筋をつくる。',
    exercises: [
      {
        id: 'safe-kar', title: '次の手で取られない位置へ', prompt: 'D5 の白カルを斜め前へ。黒のヴァンサルに次の手で取られない方を選びましょう。',
        pieces: { D5: K, C8: -VAN }, steps: [{ moves: [['D5', 'E6']] }],
        hint: '白カルの候補は C6 と E6。黒ヴァンサルの C8 から縦の道を見てみましょう。',
        retry: 'C6 は、黒ヴァンサルがいる C8 と同じ列です。黒の次の一手も考えてみましょう。',
        explanation: 'C6 は C8 と同じ列で取られます。E6 はその直線から外れ、Nharの中にも入れます。',
      },
      {
        id: 'serlva-comeback', title: 'セルヴァだけで逆転', prompt: '白はセルヴァだけです。斜めに近づき、黒の応手のあと、白の2手目でセルヴァを取りましょう。',
        pieces: { F5: S, H7: -S, H9: -K }, fallen: 1,
        steps: [{ moves: [['F5', 'G6']], reply: ['H9', 'G8'] }, { moves: [['G6', 'H7']] }],
        hint: 'F5 から1マス動いて、H7 の隣に立てるマスはどこでしょう？',
        explanation: 'F5 → G6 で近づき、G6 → H7 で捕獲。通常駒を全滅させられた側にも、セルヴァで勝つ道があります。',
      },
      {
        id: 'break-then-win', title: '守りを消して勝つ', prompt: '白のヴァンサルで黒カルを取りましょう。黒セルヴァがE7へ逃げたら、同じヴァンサルで追ってください。',
        pieces: { B2: K, C4: VAN, C7: -K, F5: S, F7: -S, A9: -J },
        steps: [{ moves: [['C4', 'C7']], reply: ['F7', 'E7'] }, { moves: [['C7', 'E7']] }],
        hint: 'C7 の黒カルを取ると、黒のレルパンとカルが両方とも0になります。取ったあとは、ヴァンサルの横移動も使えます。',
        explanation: 'C4 → C7 でNharが消滅し、続く C7 → E7 でセルヴァを捕獲。終盤への切り替わりを利用した勝ち方です。',
      },
      {
        id: 'opening-board', title: '初期配置で指す', prompt: '本番と同じ盤面です。A2 の白カルを、斜め前の B3 に動かしましょう。',
        fullBoard: true, steps: [{ moves: [['A2', 'B3']], target: 'B3' }],
        hint: '左端がA列、白の手前が1段です。A2のカルは右斜め前にだけ進めます。',
        explanation: '初手は A2 → B3。実戦でも、今練習した動きとNharのルールをそのまま使えます。',
      },
    ],
  },
];

const courseExercises = courseUnits.flatMap(unit => unit.exercises);
const exerciseIds = new Set(courseExercises.map(exercise => exercise.id));
const lessonStorageKey = 'hx-course-v1';
const lessonCoordinate = square => idx(square.charCodeAt(0) - 65, Number(square.slice(1)) - 1);
const courseProgress = loadCourseProgress();
let courseRoute = [];
let courseRouteIndex = 0;
let courseIsReview = false;
let currentExercise;
let exerciseState;
let exerciseStep;
let exerciseFinished;
let exerciseMissed;
let exerciseHints;
let exerciseSelection;
let exerciseLast;
let exerciseCells = new Map();
let boardTabStop;
let exerciseBounds;
let board3D;
let board3DUnavailable = false;
const viewStorageKey = 'hx-lesson-view';
let prefer3D = true;
try { prefer3D = localStorage.getItem(viewStorageKey) !== '2d'; } catch {}

function useFallbackBoard() {
  board3DUnavailable = true;
  $('lessonBoardArea').dataset.boardView = '2d';
  $('lesson3d').hidden = true;
  $('lessonView').hidden = true;
  setText('lessonViewStatus', '3D表示を利用できないため、2Dで表示しています。');
  $('lessonViewStatus').hidden = false;
}

function applyLessonView() {
  const available = !board3DUnavailable && typeof createLessonBoard3D === 'function' &&
    typeof THREE !== 'undefined' && typeof batchModel === 'function';
  if (!available) return useFallbackBoard();
  $('lessonView').hidden = false;
  const container = $('lesson3d');
  container.hidden = !prefer3D;
  if (prefer3D && !board3D) {
    try {
      board3D = createLessonBoard3D(container, square => {
        setBoardTabStop(square);
        playExerciseSquare(square);
      }, useFallbackBoard);
    } catch {
      useFallbackBoard();
      return;
    }
  }
  $('lessonBoardArea').dataset.boardView = prefer3D ? '3d' : '2d';
  $('lessonView').setAttribute('aria-pressed', String(prefer3D));
  setText('lessonView', prefer3D ? '2Dに切り替え' : '3Dに切り替え');
  if (prefer3D) board3D.resize();
}

function loadCourseProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(lessonStorageKey)) || {};
    const validIds = ids => (Array.isArray(ids) ? ids.filter(id => exerciseIds.has(id)) : []);
    return {
      completed: new Set(validIds(data.completed)),
      review: new Set(validIds(data.review)),
      resume: exerciseIds.has(data.resume) ? data.resume : null,
    };
  } catch {
    return { completed: new Set(), review: new Set(), resume: null };
  }
}

function saveCourseProgress() {
  try {
    localStorage.setItem(lessonStorageKey, JSON.stringify({
      completed: [...courseProgress.completed],
      review: [...courseProgress.review],
      resume: courseProgress.resume,
    }));
  } catch {
    // The current session still keeps progress when storage is unavailable.
  }
}

function updateCourse(message = '', focus = true) {
  const completed = courseProgress.completed.size;
  $('lessonCourse').hidden = false;
  $('lessonExercise').hidden = true;
  $('courseProgress').max = courseExercises.length;
  $('courseProgress').value = completed;
  setText('courseProgressText', completed + ' / ' + courseExercises.length + ' 問クリア');
  setText('courseContinue', completed === 0 ? '最初の問題へ' :
    completed === courseExercises.length ? '最初から練習する' : '続きから');
  const reviewCount = courseProgress.review.size;
  $('courseReview').hidden = !reviewCount;
  setText('courseReview', '間違えた問題を復習（' + reviewCount + '）');
  $('courseNotice').hidden = !message;
  setText('courseNotice', message);

  const units = courseUnits.map((unit, i) => {
    const card = document.createElement('section');
    card.className = 'lesson-unit';
    const heading = document.createElement('h3');
    heading.textContent = (i + 1) + ' · ' + unit.title;
    const description = document.createElement('p');
    description.textContent = unit.description;
    const list = document.createElement('ol');
    for (const exercise of unit.exercises) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const mark = document.createElement('span');
      const passed = courseProgress.completed.has(exercise.id);
      mark.className = 'lesson-unit-mark';
      mark.textContent = passed ? '✓' : '○';
      mark.setAttribute('aria-hidden', 'true');
      button.type = 'button';
      button.classList.toggle('passed', passed);
      button.setAttribute('aria-label', exercise.title + (passed ? '、クリア済み' : ''));
      button.append(mark, document.createTextNode(exercise.title));
      button.onclick = () => startCourse(courseExercises, courseExercises.indexOf(exercise));
      item.append(button);
      list.append(item);
    }
    card.append(heading, description, list);
    return card;
  });
  $('lessonUnits').replaceChildren(...units);
  if (focus) $('courseTitle').focus();
}

function startCourse(route, start, review = false) {
  if (!route.length) return;
  courseRoute = route;
  courseRouteIndex = start;
  courseIsReview = review;
  showExercise();
}

function showExercise() {
  currentExercise = courseRoute[courseRouteIndex];
  exerciseMissed = false;
  if (!courseIsReview) courseProgress.resume = currentExercise.id;
  saveCourseProgress();
  const unit = courseUnits.find(unit => unit.exercises.includes(currentExercise));
  const index = unit.exercises.indexOf(currentExercise);
  setText('lessonPosition', courseIsReview ? '復習 · ' + (courseRouteIndex + 1) + ' / ' + courseRoute.length :
    unit.title + ' · ' + (index + 1) + ' / ' + unit.exercises.length);
  $('lessonProgress').max = courseIsReview ? courseRoute.length : unit.exercises.length;
  $('lessonProgress').value = courseIsReview ? courseRouteIndex : index;
  setText('lessonTitle', currentExercise.title);
  setText('lessonPrompt', currentExercise.prompt);
  $('lessonCourse').hidden = true;
  $('lessonExercise').hidden = false;
  resetExercise();
  $('lessonTitle').focus();
}

function resetExercise() {
  const exercise = currentExercise;
  exerciseStep = 0;
  exerciseFinished = false;
  exerciseHints = 0;
  exerciseSelection = -1;
  exerciseLast = [];
  $('lessonHintText').hidden = true;
  $('lessonFeedback').hidden = true;
  $('lessonNext').hidden = true;
  $('lessonHint').hidden = false;
  setText('lessonHint', 'ヒント');
  $('lessonReset').hidden = true;
  $('lessonBoardArea').hidden = !exercise.pieces && !exercise.fullBoard;

  if (!$('lessonBoardArea').hidden) {
    exerciseState = initial();
    if (!exercise.fullBoard) {
      exerciseState.b.fill(0);
      exerciseState.turn = exercise.turn || 1;
      exerciseState.fallen = exercise.fallen || 0;
      for (const [square, piece] of Object.entries(exercise.pieces)) {
        exerciseState.b[lessonCoordinate(square)] = piece;
      }
    }
    createExerciseBoard();
    applyLessonView();
    drawExerciseBoard();
  }
  const options = $('lessonOptions');
  options.hidden = !exercise.options;
  options.replaceChildren(...(exercise.options || []).map((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = option;
    button.onclick = () => {
      if (exerciseFinished) return;
      if (index === exercise.answer) {
        button.classList.add('answer-right');
        finishExercise();
      } else {
        button.classList.add('answer-wrong');
        button.disabled = true;
        missExercise('別の答えを選んでみましょう。');
        const retry = [...options.children].find(choice => !choice.disabled);
        retry?.focus();
      }
    };
    return button;
  }));
}

function axisRange(values, minimum) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const width = Math.min(N, Math.max(minimum, high - low + 3));
  const offset = Math.max(0, Math.min(N - width, Math.floor((low + high + 1 - width) / 2)));
  return [offset, offset + width];
}

function createExerciseBoard() {
  const exercise = currentExercise;
  const board = $('lessonBoard');
  const positions = Object.keys(exercise.pieces || {});
  for (const step of exercise.steps || []) {
    positions.push(...step.moves.flat());
    if (step.reply) positions.push(...step.reply);
  }
  const squares = positions.map(lessonCoordinate);
  const [left, right] = exercise.fullBoard ? [0, N] : axisRange(squares.map(xOf), 7);
  const [bottom, top] = exercise.fullBoard ? [0, N] : axisRange(squares.map(yOf), 6);
  exerciseBounds = { left, right, bottom, top };
  board.style.setProperty('--lesson-columns', right - left);
  board.classList.toggle('full-board', Boolean(exercise.fullBoard));
  board.replaceChildren();
  exerciseCells = new Map();
  boardTabStop = -1;

  function axisLabel(text) {
    const label = document.createElement('span');
    label.className = 'lesson-axis';
    label.textContent = text;
    label.setAttribute('aria-hidden', 'true');
    return label;
  }

  for (let y = top - 1; y >= bottom; y--) {
    board.append(axisLabel(y + 1));
    for (let x = left; x < right; x++) {
      const i = idx(x, y);
      const cell = document.createElement(exercise.steps ? 'button' : 'span');
      cell.className = 'lesson-cell';
      cell.classList.toggle('alt', (x + y) % 2 === 1);
      cell.dataset.square = String(i);
      if (exercise.steps) {
        cell.type = 'button';
        cell.tabIndex = -1;
        cell.onclick = () => {
          setBoardTabStop(i);
          playExerciseSquare(i);
        };
        cell.onkeydown = event => {
          const arrows = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
          const direction = arrows[event.key];
          if (!direction) return;
          event.preventDefault();
          const xx = x + direction[0], yy = y + direction[1];
          if (xx < left || xx >= right || yy < bottom || yy >= top) return;
          const next = idx(xx, yy);
          setBoardTabStop(next);
          exerciseCells.get(next).focus();
        };
      }
      board.append(cell);
      exerciseCells.set(i, cell);
    }
  }
  board.append(axisLabel(''));
  for (let x = left; x < right; x++) board.append(axisLabel(String.fromCharCode(65 + x)));
  if (exercise.steps) {
    const first = [...exerciseCells.keys()].find(i => exerciseState.b[i] * exerciseState.turn > 0);
    if (first !== undefined) setBoardTabStop(first);
  }
}

function setBoardTabStop(square) {
  if (boardTabStop >= 0) exerciseCells.get(boardTabStop).tabIndex = -1;
  exerciseCells.get(square).tabIndex = 0;
  boardTabStop = square;
}

function drawExerciseBoard() {
  const step = currentExercise.steps?.[exerciseStep];
  const goal = step?.target ? lessonCoordinate(step.target) : -1;
  const moves = exerciseSelection >= 0 ? movesFrom(exerciseState, exerciseSelection) : [];
  for (const [i, cell] of exerciseCells) {
    const p = exerciseState.b[i];
    cell.classList.toggle('nk', !exerciseState.fallen && inNhar(i));
    cell.classList.toggle('lesson-goal', i === goal);
    cell.classList.toggle('lesson-selected', i === exerciseSelection);
    cell.classList.toggle('lesson-legal', exerciseHints >= 2 && moves.some(move => move.to === i));
    cell.classList.toggle('lesson-last', exerciseLast.includes(i));
    if (cell.tagName === 'BUTTON') cell.setAttribute('aria-pressed', String(i === exerciseSelection));
    const label = coord(i) + (p ? ' ' + sideName(Math.sign(p)) + 'の' + names[Math.abs(p)] : ' 空き') +
      (i === goal ? '、目標' : '');
    cell.setAttribute('aria-label', label);
    cell.title = label;
    const icon = document.createElement('span');
    if (p) icon.className = p > 0 ? 'lesson-piece lesson-white' : 'lesson-piece lesson-black';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = p ? glyph[Math.abs(p)] : '';
    cell.replaceChildren(icon);
  }
  setText('lessonTurn', exerciseState.winner ? sideName(exerciseState.winner) + 'の勝利' :
    exerciseFinished ? '手順完了' : sideName(exerciseState.turn) + 'の手番');
  setText('lessonPhase', exerciseState.fallen ? 'Nhar消滅' : 'Nhar有効 · E〜H列');
  $('lessonPhase').classList.toggle('fallen', Boolean(exerciseState.fallen));
  setText('lessonMoveLine', exerciseLast.length ? exerciseMoveText : '駒を選び、移動先を選んでください。');
  $('lessonMoveLine').hidden = !currentExercise.steps;
  if (prefer3D && board3D && !board3DUnavailable) {
    board3D.update({
      bounds: exerciseBounds,
      position: exerciseState,
      selected: exerciseSelection,
      goal,
      last: exerciseLast,
      moves,
      showMoves: exerciseHints >= 2,
      interactive: Boolean(currentExercise.steps && !exerciseFinished),
    });
  }
}

let exerciseMoveText = '';

function playExerciseSquare(square) {
  if (exerciseFinished) return;
  const myPiece = exerciseState.b[square] * exerciseState.turn > 0;
  if (square === exerciseSelection || myPiece) {
    exerciseSelection = square === exerciseSelection ? -1 : square;
    drawExerciseBoard();
    return;
  }
  if (exerciseSelection < 0) {
    showExerciseFeedback('先に、手番の色の駒を選んでください。', 'note');
    return;
  }
  const move = movesFrom(exerciseState, exerciseSelection).find(move => move.to === square);
  if (!move) {
    missExercise('この駒はそのマスに移動できません。');
    return;
  }
  const step = currentExercise.steps[exerciseStep];
  const accepted = step.moves.some(([from, to]) => lessonCoordinate(from) === move.from && lessonCoordinate(to) === move.to);
  if (!accepted) {
    missExercise(currentExercise.retry || '動けるマスですが、この問題の目標は達成できません。');
    return;
  }
  const turn = exerciseState.turn;
  exerciseState = apply(exerciseState, move);
  exerciseLast = [move.from, move.to];
  exerciseMoveText = sideName(turn) + ' ' + coord(move.from) + ' → ' + coord(move.to);
  exerciseSelection = -1;
  exerciseStep++;
  if (step.reply) {
    const [from, to] = step.reply.map(lessonCoordinate);
    const reply = movesFrom(exerciseState, from).find(move => move.to === to);
    exerciseMoveText += ' ／ ' + sideName(exerciseState.turn) + ' ' + coord(from) + ' → ' + coord(to);
    exerciseState = apply(exerciseState, reply);
    exerciseLast = [from, to];
    $('lessonReset').hidden = false;
  }
  if (exerciseStep >= currentExercise.steps.length) {
    finishExercise();
  } else {
    exerciseHints = 0;
    $('lessonHintText').hidden = true;
    $('lessonHint').hidden = false;
    setText('lessonHint', 'ヒント');
    showExerciseFeedback('その一手です。相手が指しました。次の一手でセルヴァを取りましょう。', 'note');
  }
  drawExerciseBoard();
}

function showExerciseFeedback(text, kind) {
  const feedback = $('lessonFeedback');
  feedback.hidden = false;
  feedback.dataset.kind = kind;
  feedback.textContent = text;
}

function missExercise(text) {
  exerciseMissed = true;
  courseProgress.review.add(currentExercise.id);
  saveCourseProgress();
  showExerciseFeedback(text + ' ヒントも使えます。', 'retry');
}

function finishExercise() {
  exerciseFinished = true;
  courseProgress.completed.add(currentExercise.id);
  if (!exerciseMissed) courseProgress.review.delete(currentExercise.id);
  if (!courseIsReview) courseProgress.resume = courseRoute[courseRouteIndex + 1]?.id || null;
  saveCourseProgress();
  $('lessonProgress').value++;
  for (const button of $('lessonOptions').children) button.disabled = true;
  showExerciseFeedback('正解！ ' + currentExercise.explanation, 'success');
  $('lessonHint').hidden = true;
  $('lessonReset').hidden = true;
  $('lessonNext').hidden = false;
  const unit = courseUnits.find(unit => unit.exercises.includes(currentExercise));
  const isUnitEnd = unit.exercises.at(-1) === currentExercise;
  setText('lessonNext', courseRouteIndex + 1 === courseRoute.length ? '結果を見る' :
    !courseIsReview && isUnitEnd ? '次のユニットへ' : '次へ');
  $('lessonNext').focus({ preventScroll: true });
}

$('courseContinue').onclick = () => {
  let next = courseExercises.findIndex(exercise => exercise.id === courseProgress.resume &&
    !courseProgress.completed.has(exercise.id));
  if (next < 0) next = courseExercises.findIndex(exercise => !courseProgress.completed.has(exercise.id));
  startCourse(courseExercises, Math.max(0, next));
};
$('courseReview').onclick = () => startCourse(courseExercises.filter(exercise => courseProgress.review.has(exercise.id)), 0, true);
$('lessonBack').onclick = () => updateCourse();
$('lessonReset').onclick = () => {
  resetExercise();
  $('lessonTitle').focus();
};
$('lessonHint').onclick = () => {
  exerciseHints++;
  const laterStep = currentExercise.steps?.[exerciseStep];
  let hint = currentExercise.hint;
  if (exerciseStep > 0 && laterStep) {
    hint = '相手のセルヴァのいるマスまで、あなたの駒が届くか確かめましょう。';
  }
  if (laterStep && exerciseHints === 1) {
    setText('lessonHint', '合法手を表示');
  } else {
    $('lessonHint').hidden = true;
    if (laterStep) {
      hint += ' 駒を選ぶと、移動できるマスに印が出ます。';
      drawExerciseBoard();
    }
  }
  $('lessonHintText').hidden = false;
  setText('lessonHintText', hint);
};
$('lessonNext').onclick = () => {
  if (!exerciseFinished) return;
  courseRouteIndex++;
  if (courseRouteIndex < courseRoute.length) {
    showExercise();
    return;
  }
  const message = courseIsReview
    ? courseProgress.review.size ? '今回の復習は終了です。もう一度解ける問題が残っています。' : '復習完了。間違えた問題をすべて解き直しました。'
    : courseProgress.completed.size === courseExercises.length
      ? '全問クリア！ オンライン対戦やCPU対戦で、覚えた動きを試しましょう。'
      : 'このレッスンは完了です。残りの問題はコース一覧から選べます。';
  updateCourse(message);
};

$('lessonView').onclick = () => {
  prefer3D = !prefer3D;
  try { localStorage.setItem(viewStorageKey, prefer3D ? '3d' : '2d'); } catch {}
  applyLessonView();
  drawExerciseBoard();
};
$('lessonBoard').addEventListener('focusin', event => board3D?.focus(Number(event.target.dataset.square)));
$('lessonBoard').addEventListener('focusout', () => board3D?.focus(-1));

updateCourse('', false);
