// ==========================================
// 全域變數宣告
// ==========================================
// 圖片變數
let spriteSheetWalk, spriteSheetKick, spriteSheetPrepare, spriteSheetAttack, spriteSheetAlt, spriteSheetAltHit, spriteSheet6, spriteSheet12;
let framesWalk = [], framesKick = [], framesPrepare = [], framesAttack = [], framesAlt = [], framesAltHit = [], frames6 = [], frames6Hit = [];

// 動畫與物理
const frameCountWalk = 8, frameCountKick = 5, frameCountPrepare = 6, frameCountAttack = 9, frameCountAlt = 10, frameCountAltHit = 14, frameCount6 = 5, frameCount6Hit = 4;
let currentFrame = 0, baseFrameDelay = 6, frameTicker = 0, spriteScale = 1.3;
let x = 0, y = 0, vx = 0, ax = 0, facing = 1;
const maxSpeed = 6, accel = 0.6, friction = 0.4;

// 動作狀態
let isKicking = false, kickFrame = 0, kickTicker = 0;
let isPreparing = false, prepareFrame = 0, prepareTicker = 0;
let isAttacking = false; 
let attackEffects = [];
let attackEffectSpeed = 16;

// --- 關卡控制 ---
let currentLevel = 1; // 1: 宮燈大道, 2: 書卷廣場

// --- Level 1 NPC (考官) ---
let altFrame = 0, altTicker = 0, altX = 0, altY = 0, altScale = 1.3, altFacing = 1;
let isAltHit = false, altHitFrame = 0, altHitTicker = 0, altHitStandupTimer = 0;
let alt2Frame = 0, alt2Ticker = 0, alt2X = 0, alt2Y = 0, alt2Scale = 1.3, alt2Facing = 1;
let isAlt2Hit = false, alt2HitFrame = 0, alt2HitTicker = 0, alt2HitStandupTimer = 0;

// --- Level 2 NPC (書卷尊者) ---
let bossX = 0, bossY = 0, bossFloatOffset = 0;
let bossHitTimer = 0;

// --- NPC 3 (黑貓助教) ---
let npc3X = 0, npc3Y = 0, catTailAngle = 0, catEyeBlinkTimer = 0;
let currentHint = "", showHintTimer = 0; 

// 遊戲系統
let quizSystem, quizTable;
const proximityDist = 180; 
let gameState = "playing"; 
let score = 0, wrongCount = 0;
const TARGET_SCORE = 5; 
const MAX_WRONG = 3;    

// 視覺特效
let screenShakeAmt = 0;
let feedbackOverlayColor = null;
let particles = [];
let stars = [];

// ==========================================
// 核心 P5.js 函式
// ==========================================

function preload() {
  try {
    spriteSheetWalk = loadImage('2/all 2.png');
    spriteSheetKick = loadImage('3/all 3.png');
    spriteSheetPrepare = loadImage('1/all 1.png');
    spriteSheetAttack = loadImage('4/all 4.png');
    spriteSheetAlt = loadImage('5/all 5.png'); 
    spriteSheetAltHit = loadImage('5/11/all 11.png');
    spriteSheet6 = loadImage('6/all 6.png'); 
    spriteSheet12 = loadImage('6/12/all 12.png');
  } catch (e) { console.error("圖片載入失敗", e); }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  
  // 初始化星星
  for(let i=0; i<100; i++) stars.push({x: random(width), y: random(height*0.6), s: random(1, 3), blink: random(0.01, 0.05)});

  // 切割圖片
  sliceSprites(spriteSheetWalk, frameCountWalk, framesWalk);
  sliceSprites(spriteSheetKick, frameCountKick, framesKick);
  sliceSprites(spriteSheetPrepare, frameCountPrepare, framesPrepare);
  sliceSprites(spriteSheetAttack, frameCountAttack, framesAttack);
  sliceSprites(spriteSheetAlt, frameCountAlt, framesAlt);
  sliceSprites(spriteSheetAltHit, frameCountAltHit, framesAltHit);
  sliceSprites(spriteSheet6, frameCount6, frames6);
  sliceSprites(spriteSheet12, frameCount6Hit, frames6Hit);

  // 清除舊 DOM
  removeElements(); 
  let oldQuiz = document.getElementById('quiz-box'); if(oldQuiz) oldQuiz.remove();
  let oldEnd = document.getElementById('end-box'); if(oldEnd) oldEnd.remove();

  // 初始設定 (Level 1)
  startLevel1();
  
  quizSystem = new QuizSystem(quizTable);
  createEndGameUI(); 
}

function startLevel1() {
  currentLevel = 1;
  let floorY = height * 0.65;
  x = width / 2; y = floorY;
  
  // 重置狀態
  score = 0; wrongCount = 0; gameState = "playing";
  
  setupNPCs_Level1();
  generateTKUCSV_Level1();
  
  if(quizSystem) {
    quizSystem.table = quizTable;
    quizSystem.resetQuestions();
    quizSystem.isLocked = false; // 【修復】強制解鎖按鈕
    quizSystem.npcName = "淡江考官";
    quizSystem.updateScoreUI();
  }
}

function startLevel2() {
  currentLevel = 2;
  let floorY = height * 0.75;
  x = width * 0.2; y = floorY; 
  facing = 1;
  
  // 重置狀態
  score = 0; wrongCount = 0; gameState = "playing";
  
  setupNPCs_Level2();
  generateTKUCSV_Level2(); 
  
  if(quizSystem) {
    quizSystem.table = quizTable;
    quizSystem.resetQuestions();
    quizSystem.isLocked = false; // 【修復】強制解鎖按鈕
    quizSystem.npcName = "書卷尊者";
    quizSystem.updateScoreUI();
  }
  select('#end-box').style('display', 'none');
}

function draw() {
  push();
  if (screenShakeAmt > 0) {
    translate(random(-screenShakeAmt, screenShakeAmt), random(-screenShakeAmt, screenShakeAmt));
    screenShakeAmt *= 0.9;
    if (screenShakeAmt < 0.5) screenShakeAmt = 0;
  }

  // 繪製場景
  if (currentLevel === 1) {
    drawLanternAvenueEnhanced();
    drawBianE();
    drawCatNPC_Level1();
    drawNPC1();
    drawNPC2();
  } else {
    drawEggRollPlaza();
    drawBossNPC(); 
    drawCatNPC_Level2();
  }

  // 互動判定
  let canInteractQuiz = false;
  if (currentLevel === 1) {
    let d1 = dist(x, y, altX, altY);
    let d2 = dist(x, y, alt2X, alt2Y);
    canInteractQuiz = ((d1 < proximityDist && !isAltHit) || (d2 < proximityDist && !isAlt2Hit));
  } else {
    let dboss = dist(x, y, bossX, bossY);
    canInteractQuiz = (dboss < proximityDist + 50);
  }

  // 遊戲邏輯
  if (!quizSystem.isActive && gameState === "playing") {
    updatePhysics();
    updateAnimationState();
  } else {
    vx = 0; ax = 0; currentFrame = 0; 
  }

  // 繪製角色
  noStroke(); fill(0, 80); ellipse(x, y+5, 80 * spriteScale/1.6, 20 * spriteScale/1.6);
  drawCharacter();
  drawEffects();
  drawParticles();

  // 閃光
  if (feedbackOverlayColor) {
    noStroke(); fill(feedbackOverlayColor); rectMode(CORNER);
    rect(-50, -50, width+100, height+100);
    let c = color(feedbackOverlayColor);
    let a = alpha(c) - 10;
    if (a <= 0) feedbackOverlayColor = null;
    else { c.setAlpha(a); feedbackOverlayColor = c; }
  }

  // UI 提示
  if (gameState === "playing" && !quizSystem.isActive) {
    if (canInteractQuiz) {
      let targetX = (currentLevel===1) ? (dist(x,y,altX,altY)<dist(x,y,alt2X,alt2Y)?altX:alt2X) : bossX;
      let targetY = (currentLevel===1) ? altY : bossY - 80;
      drawInteractionPrompt(targetX, targetY - 140, "按 Enter 接受試煉");
    }
  }

  pop();

  if (gameState !== "playing") {
    select('#end-box').style('display', 'block');
  }

  quizSystem.update(canInteractQuiz);
}

function keyPressed() {
  if (gameState !== "playing") return; 
  if (quizSystem.isActive) { if (keyCode === ESCAPE) quizSystem.close(); return; }
  
  let canInteract = false;
  if (currentLevel === 1) {
    canInteract = (dist(x,y,altX,altY) < proximityDist || dist(x,y,alt2X,alt2Y) < proximityDist);
  } else {
    canInteract = (dist(x,y,bossX,bossY) < proximityDist + 50);
  }

  if (keyCode === ENTER && canInteract) {
    quizSystem.open();
    return;
  }
  if (keyCode === UP_ARROW && !isActionBusy()) { isKicking = true; kickFrame = 0; kickTicker = 0; }
  if (keyCode === 32 && !isActionBusy()) { isPreparing = true; prepareFrame = 0; prepareTicker = 0; }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if(currentLevel === 1) {
    y = height * 0.65; setupNPCs_Level1();
  } else {
    y = height * 0.75; setupNPCs_Level2();
  }
}

// ==========================================
// QuizSystem
// ==========================================
class QuizSystem {
  constructor(tableData) {
    this.table = tableData; this.isActive = false; this.currentQuestionRow = null; 
    this.npcName = "淡江考官"; this.usedQuestions = [];
    this.isLocked = false; 

    let oldBox = document.getElementById('quiz-box'); if(oldBox) oldBox.remove();
    let oldStyle = select('style.quiz-style'); if(oldStyle) oldStyle.remove();

    let css = `
      #quiz-box { position: fixed; bottom: 40px; left: 50%; transform: translateX(-50%); width: 700px; background: rgba(30, 20, 10, 0.95); border: 6px solid #b8860b; border-radius: 10px; padding: 25px; color: #f5deb3; font-family: 'Microsoft JhengHei', sans-serif; box-shadow: 0 10px 40px rgba(0,0,0,0.8); display: none; z-index: 1000; }
      #quiz-header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #5c4033; padding-bottom: 10px; margin-bottom: 20px; }
      #npc-name { color: #ffd700; font-weight: bold; font-size: 24px; text-shadow: 1px 1px 2px black; }
      #score-board { font-size: 18px; color: #fff; text-align: right; }
      #q-text { font-size: 26px; font-weight: bold; margin: 10px 0 20px 0; text-align: center; min-height: 50px; line-height: 1.4; color: #fff; }
      #feedback-text { font-size: 18px; color: #ddd; text-align: center; margin-bottom: 20px; height: 30px; font-weight: bold; }
      .correct-msg { color: #00ff00 !important; text-shadow: 0 0 5px #00ff00; } .wrong-msg { color: #ff3333 !important; text-shadow: 0 0 5px #ff0000; }
      #options-area { display: flex; justify-content: center; gap: 20px; flex-wrap: wrap; margin-bottom: 10px; }
      .quiz-btn { padding: 12px 25px; font-size: 20px; font-weight: bold; cursor: pointer; background: #3e2723; border: 2px solid #d4af37; color: #ffd700; border-radius: 5px; min-width: 120px; transition: 0.2s; box-shadow: 0 4px 0 #201000; }
      .quiz-btn:hover { background: #5d4037; transform: translateY(-2px); box-shadow: 0 6px 0 #201000; color: #fff; } 
      .quiz-btn:active { transform: translateY(2px); box-shadow: 0 0 0; }
      .quiz-btn:disabled { background: #333; color: #777; border-color: #555; pointer-events: none; transform: none; box-shadow: none; }
    `;
    let s = createElement('style', css); s.class('quiz-style');
    this.container = createDiv(`<div id="quiz-header"> <span id="npc-name">${this.npcName}</span> <div id="score-board"></div> </div><div id="q-text"></div> <div id="feedback-text"></div> <div id="options-area"></div><div style="text-align: center; font-size: 14px; color: #888; margin-top: 15px;">( 按下 ESC 鍵可暫時撤退 )</div>`).id('quiz-box');
    this.qText = select('#q-text'); this.fText = select('#feedback-text'); this.optArea = select('#options-area'); this.scoreBoard = select('#score-board');
  }

  resetQuestions() { this.usedQuestions = []; }
  
  open() { 
    if (this.isActive || gameState !== "playing") return; 
    this.isActive = true; 
    this.container.style('display', 'block'); 
    this.nextQuestion(); 
    this.updateScoreUI(); 
  }
  
  close() { 
    this.isActive = false; 
    this.container.style('display', 'none'); 
    vx = 0; ax = 0; 
  }
  
  update(canInteract) { if (this.isActive && !canInteract) this.close(); }
  
  updateScoreUI() { 
    let lives = "❤️".repeat(MAX_WRONG - wrongCount); 
    let stars = "⭐".repeat(score); 
    this.scoreBoard.html(`體力: ${lives} <span style="margin-left:15px">修煉: ${stars}</span>`); 
  }
  
  nextQuestion() {
    this.isLocked = false; 
    let rowCount = this.table.getRowCount();
    if (this.usedQuestions.length >= rowCount) { this.usedQuestions = []; }
    let rIndex; do { rIndex = floor(random(rowCount)); } while (this.usedQuestions.includes(rIndex));
    this.currentQuestionRow = this.table.getRow(rIndex); this.usedQuestions.push(rIndex);
    this.renderQuestion();
  }

  renderQuestion() {
    this.isLocked = false;
    this.qText.html(this.currentQuestionRow.getString('question')); 
    this.fText.html('請選擇正確的招式'); 
    this.fText.removeClass('correct-msg'); this.fText.removeClass('wrong-msg'); 
    this.optArea.html('');
    
    let type = this.currentQuestionRow.getString('type'); let answer = this.currentQuestionRow.getString('answer');
    let opts = (type === 'QA') ? [this.currentQuestionRow.getString('opt1'), this.currentQuestionRow.getString('opt2'), this.currentQuestionRow.getString('opt3')] : ['是 (O)', '否 (X)'];
    if(type==='QA') opts = shuffle(opts);
    
    opts.forEach(opt => { 
      let btn = createButton(opt); btn.parent(this.optArea); btn.class('quiz-btn'); 
      let checkVal = (type==='TF') ? (opt.includes('是')?'是':'否') : opt;
      btn.mousePressed(() => {
        if(!this.isLocked) { this.checkAnswer(checkVal, answer); }
      }); 
    });
    this.updateScoreUI();
  }
  
  checkAnswer(playerChoice, correctAns) {
    this.isLocked = true; 
    let allBtns = document.getElementsByClassName('quiz-btn');
    for(let b of allBtns) b.disabled = true;

    let isCorrect = (playerChoice.includes(correctAns));
    
    if (isCorrect) {
      score++; 
      this.fText.html("✅ " + this.currentQuestionRow.getString('feedback_correct')); 
      this.fText.class('correct-msg'); 
      triggerCorrectEffect(); 
      showHintTimer = 0; 
      this.updateScoreUI();
      
      if (score >= TARGET_SCORE) { 
        setTimeout(() => { this.close(); showEndGame(true); }, 1000); 
      } else { 
        setTimeout(() => this.nextQuestion(), 1500); 
      }
    } else {
      wrongCount++; 
      this.fText.html("❌ " + this.currentQuestionRow.getString('feedback_wrong')); 
      this.fText.class('wrong-msg'); 
      triggerWrongEffect(); 
      currentHint = this.currentQuestionRow.getString('hint'); 
      showHintTimer = 240; 
      this.updateScoreUI();
      
      if (wrongCount >= MAX_WRONG) { 
        setTimeout(() => { this.close(); showEndGame(false); }, 1000); 
      } else {
        setTimeout(() => this.renderQuestion(), 2000); 
      }
    }
  }
}

// ==========================================
// 結算介面
// ==========================================
function createEndGameUI() {
  let css = `
    #end-box { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 550px; padding: 40px; text-align: center; background: rgba(20, 10, 10, 0.95); border: 4px solid #d4af37; border-radius: 15px; color: white; font-family: 'Microsoft JhengHei', sans-serif; box-shadow: 0 0 50px rgba(0,0,0,0.8); display: none; z-index: 2000; }
    #end-title { font-size: 56px; font-weight: bold; margin-bottom: 20px; text-shadow: 0 0 10px rgba(255,215,0,0.5); }
    #end-msg { font-size: 24px; margin-bottom: 30px; color: #ddd; line-height: 1.6; }
    #restart-btn { padding: 15px 50px; font-size: 24px; font-weight: bold; cursor: pointer; background: linear-gradient(to bottom, #f1c40f, #c6a300); border: 2px solid #fff; border-radius: 8px; color: #3e2723; box-shadow: 0 5px 15px rgba(0,0,0,0.5); transition: transform 0.1s; }
    #restart-btn:hover { transform: scale(1.05); filter: brightness(1.1); }
  `;
  let s = createElement('style', css); s.class('quiz-style');
  endGameBox = createDiv(`<div id="end-title"></div><div id="end-msg"></div><button id="restart-btn">重出江湖</button>`).id('end-box');
  let btn = document.getElementById('restart-btn'); if(btn) btn.onclick = handleEndGameClick;
}

function showEndGame(isWin) {
  let title = select('#end-title'); let msg = select('#end-msg'); let box = select('#end-box'); let btn = select('#restart-btn');
  if (isWin) {
    if (currentLevel === 1) {
      title.html('🏆 試煉通過！'); title.style('color', '#ffd700');
      msg.html('宮燈大道的考驗已完成。<br>準備好前往傳說中的「書卷廣場」了嗎？');
      btn.html('前往最終試煉');
    } else {
      title.html('👑 淡江武林盟主'); title.style('color', '#00ffcc');
      msg.html('恭喜通關！<br>你已完全掌握了淡江教科系的所有奧義！');
      btn.html('回到起點');
    }
    box.style('border-color', '#ffd700');
  } else {
    title.html('💀 挑戰失敗...'); title.style('color', '#a9a9a9');
    msg.html('別灰心，去問問貓咪助教再來一次！');
    btn.html('再來一次');
    box.style('border-color', '#888');
  }
  box.style('display', 'block');
  gameState = isWin ? "win" : "gameover";
}

function handleEndGameClick() {
  select('#end-box').style('display', 'none');
  if (gameState === "win") {
    if(currentLevel === 1) startLevel2(); 
    else startLevel1(); 
  } else {
    if(currentLevel === 1) startLevel1();
    else startLevel2(); 
  }
}

// ==========================================
// Level 1 場景：宮燈大道
// ==========================================
function drawLanternAvenueEnhanced() {
  push();
  let skyH = height * 0.65; noStroke();
  for (let i = 0; i <= skyH; i+=5) { let inter = map(i, 0, skyH, 0, 1); fill(lerpColor(color('#240b36'), color('#c31432'), inter)); rect(0, i, width, 6); }
  fill('#1a0524'); beginShape(); vertex(0, skyH); vertex(0, skyH-60); vertex(width*0.2, skyH-140); vertex(width*0.4, skyH-80); vertex(width*0.6, skyH-30); vertex(width, skyH-40); vertex(width, skyH); endShape(CLOSE);
  fill(255, 100, 50, 20); rect(0, skyH-80, width, 80);
  let vanishX = width / 2; let vanishY = skyH;
  fill('#202020'); rect(0, skyH, width, height - skyH);
  stroke(255, 20); strokeWeight(1); for(let i=0; i<width; i+=60) line(i, height, vanishX + (i-width/2)*0.1, vanishY); for(let i=skyH; i<height; i+=40) line(0, i, width, i);
  for (let i = 0; i < 6; i++) {
    let t = map(i, 0, 5, 0.05, 1); t = t*t; 
    let pW = 85 * t; let pH = height * 0.92 * t; let bY = map(t, 0, 1, vanishY, height + 100);
    let leftX = map(t, 0.05, 1, vanishX - 30, -160); let rightX = map(t, 0.05, 1, vanishX + 30, width * 0.84); 
    noStroke(); fill(200, 0, 0, 40 * t); ellipse(leftX + pW/2, bY + 8*t, pW, 15*t); ellipse(rightX + pW/2, bY + 8*t, pW, 15*t);
    drawPillar(leftX, bY, pW, pH, t); drawPillar(rightX, bY, pW, pH, t);
    drawLanternEnhanced(leftX + pW + 5*t, bY - pH * 0.78, t); drawLanternEnhanced(rightX - 35*t, bY - pH * 0.78, t);
  }
  pop();
}
function drawPillar(px, py, pw, ph, t) { let c1 = color('#800000'); let c2 = color('#d00000'); for(let i=0; i<pw; i+=3) { let inter = map(i, 0, pw, 0, 1); fill(lerpColor(c1, c2, sin(inter*PI))); rect(px+i, py-ph, 3.5, ph); } fill('#4a0000'); rect(px - 5*t, py - 15*t, pw + 10*t, 15*t); fill('#006400'); beginShape(); vertex(px-10*t, py-ph); vertex(px+pw+10*t, py-ph); vertex(px+pw/2, py-ph-30*t); endShape(CLOSE); }
function drawLanternEnhanced(lx, ly, s) { push(); translate(lx, ly); scale(s); drawingContext.shadowBlur = 25; drawingContext.shadowColor = "orange"; noStroke(); fill(255, 220, 100); ellipse(0, 25, 35, 35); drawingContext.shadowBlur = 0; stroke('#330000'); strokeWeight(2); line(0, -20, 0, 0); noStroke(); fill('#ffcc00'); rectMode(CENTER); rect(0, 25, 28, 38, 8); fill('#800000'); rect(0, 5, 34, 7); rect(0, 45, 34, 7); stroke('#800000'); strokeWeight(1.5); line(-8, 48, -10, 70); line(0, 48, 0, 80); line(8, 48, 10, 70); pop(); }
function drawBianE() { push(); rectMode(CENTER); let bx = width/2; let by = height * 0.12; let bw = 420; let bh = 90; drawingContext.shadowBlur = 15; drawingContext.shadowColor = "gold"; noStroke(); fill('#d4af37'); rect(bx, by, bw+16, bh+16, 12); drawingContext.shadowBlur = 0; fill('#1a1a1a'); rect(bx, by, bw, bh, 4); stroke(60, 40, 20, 100); strokeWeight(2); for(let i=by-bh/2+5; i<by+bh/2; i+=12) line(bx-bw/2+5, i, bx+bw/2-5, i+random(-1,1)); textAlign(CENTER, CENTER); textStyle(BOLD); textSize(38); fill('#ffd700'); stroke('#8b6914'); strokeWeight(3); text(currentLevel===1 ? "淡江武林：宮燈大道" : "最終試煉：書卷廣場", bx, by); fill(255, 255, 200, 120); noStroke(); text(currentLevel===1 ? "淡江武林：宮燈大道" : "最終試煉：書卷廣場", bx-1.5, by-1.5); pop(); }

// ==========================================
// Level 2 場景：書卷廣場
// ==========================================
function drawEggRollPlaza() {
  push();
  background('#050a1f');
  for(let s of stars) { s.x += 0.05; if(s.x > width) s.x = 0; noStroke(); fill(255, 255, 255, 150 + sin(frameCount * s.blink) * 100); ellipse(s.x, s.y, s.s, s.s); }
  let grassY = height * 0.75; noStroke(); fill('#1b5e20'); rect(0, grassY, width, height - grassY);
  for(let i=grassY; i<height; i+=20) { fill(20, 80 + (i-grassY)*0.1, 30); rect(0, i, width, 10); }
  let centerX = width/2; let centerY = grassY - 20; fill('#e0e0e0'); stroke('#bdbdbd'); strokeWeight(2);
  push(); translate(centerX - 200, centerY - 50); rotate(-0.1); drawScrollWall(120, 200); pop();
  push(); translate(centerX + 200, centerY - 50); rotate(0.1); scale(-1, 1); drawScrollWall(120, 200); pop();
  push(); translate(centerX - 300, centerY + 20); rotate(-0.2); drawScrollWall(150, 250); pop();
  push(); translate(centerX + 300, centerY + 20); rotate(0.2); scale(-1, 1); drawScrollWall(150, 250); pop();
  drawingContext.shadowBlur = 50; drawingContext.shadowColor = "gold"; noStroke(); fill(255, 215, 0, 30); ellipse(bossX, bossY + 120, 200, 40); drawingContext.shadowBlur = 0;
  pop();
}
function drawScrollWall(w, h) { beginShape(); vertex(0, 0); bezierVertex(w*0.5, -20, w, 0, w, h); vertex(w-20, h); bezierVertex(w-20, 20, w*0.5, 0, 0, 0); endShape(CLOSE); }

// ==========================================
// NPC 邏輯
// ==========================================
function setupNPCs_Level1() {
  let floorY = height * 0.65; altX = width * 0.22; altY = floorY; alt2X = width * 0.78; alt2Y = floorY; alt2Facing = -1;
  let vanishX = width / 2; let vanishY = floorY; let t = 1; let rightX = map(t, 0.05, 1, vanishX + 30, width * 0.84); let pW = 85 * t; let pH = height * 0.92 * t; let bY = map(t, 0, 1, vanishY, height + 100); npc3X = rightX + pW / 2; npc3Y = bY - pH - 35; 
}
function setupNPCs_Level2() {
  let floorY = height * 0.75; bossX = width * 0.7; bossY = floorY - 100; npc3X = width * 0.15; npc3Y = height * 0.25; 
}
function drawNPC1() { drawStandardNPC(framesAlt, framesAltHit, altX, altY, altFacing, altScale, isAltHit, (val)=>{isAltHit=val}, (val)=>{altHitFrame=val}, (val)=>{altHitTicker=val}, (val)=>{altHitStandupTimer=val}, altHitFrame, altHitTicker, altHitStandupTimer, (val)=>{altFrame=val}, (val)=>{altTicker=val}, altFrame, altTicker); }
function drawNPC2() { drawStandardNPC(frames6, frames6Hit, alt2X, alt2Y, alt2Facing, alt2Scale, isAlt2Hit, (val)=>{isAlt2Hit=val}, (val)=>{alt2HitFrame=val}, (val)=>{alt2HitTicker=val}, (val)=>{alt2HitStandupTimer=val}, alt2HitFrame, alt2HitTicker, alt2HitStandupTimer, (val)=>{alt2Frame=val}, (val)=>{alt2Ticker=val}, alt2Frame, alt2Ticker); }
function drawCatNPC_Level1() { drawCatBase(true); } 
function drawCatNPC_Level2() { drawCatBase(false); } 
function drawBossNPC() {
  bossFloatOffset = sin(frameCount * 0.05) * 10; let by = bossY + bossFloatOffset; push(); translate(bossX, by);
  drawingContext.shadowBlur = 40; drawingContext.shadowColor = "#FFD700"; noStroke(); fill(255, 255, 200, 150); ellipse(0, 0, 180, 200); drawingContext.shadowBlur = 0;
  fill(250, 250, 250); beginShape(); vertex(-40, -60); vertex(40, -60); vertex(60, 120); vertex(-60, 120); endShape(CLOSE); fill('#ffd700'); rect(-15, -60, 30, 180);
  fill('#ffcc80'); ellipse(0, -70, 55, 65); fill(255); arc(0, -50, 40, 40, 0, PI); fill(0); ellipse(-10, -75, 5, 5); ellipse(10, -75, 5, 5);
  let scrollOrbit = frameCount * 0.04; for(let i=0; i<4; i++) { let ang = scrollOrbit + i * TWO_PI / 4; let sx = cos(ang) * 100; let sy = sin(ang) * 30; push(); translate(sx, sy); rotate(ang); fill('#fff8e1'); stroke('#8d6e63'); rect(0, 0, 30, 10, 2); pop(); }
  if (bossHitTimer > 0) { bossHitTimer--; fill(255, 0, 0, 100); ellipse(0, 0, 120, 220); } pop();
}
function drawCatBase(onPillar) {
  push(); translate(npc3X, npc3Y);
  // 貓窩或雲朵
  if (!onPillar) { 
    push(); translate(0, 40); noStroke(); 
    // 雲朵特效
    fill(255, 255, 255, 200); ellipse(0, 0, 120, 40); ellipse(-30, 10, 80, 50); ellipse(30, 5, 70, 45); 
    pop(); 
  } else { 
    push(); translate(0, 30); noStroke(); fill('#5d4037'); arc(0, 0, 100, 45, 0, PI, CHORD); fill('#8d6e63'); ellipse(0, 0, 100, 18); fill('#ffab91'); ellipse(0, 4, 85, 14); pop(); 
  }

  // 繪製貓咪 (修復文字鏡像問題：將 scale(-1, 1) 隔離)
  push(); // 開始貓咪繪圖隔離區
  let floatY = sin(frameCount * 0.04) * 1.5; translate(0, floatY); scale(0.9);
  
  // 【關鍵修正】只在這裡翻轉貓咪，不影響外部文字
  if(!onPillar) scale(-1, 1); 
  
  noStroke(); fill('#151515'); beginShape(); vertex(-40, 10); bezierVertex(-50, -10, -30, -30, 0, -30); bezierVertex(40, -30, 50, 0, 40, 20); bezierVertex(20, 25, -20, 25, -40, 10); endShape(CLOSE);
  catTailAngle = sin(frameCount * 0.08) * 0.3; stroke('#151515'); strokeWeight(10); noFill(); strokeCap(ROUND); push(); translate(35, 15); rotate(catTailAngle); beginShape(); vertex(0,0); bezierVertex(20, -10, 20, -40, 40, -30); endShape(); pop(); noStroke();
  push(); translate(-35, -5); rotate(-0.1); fill('#151515'); ellipse(0, 0, 48, 42); fill('#151515'); triangle(-15, -15, -28, -38, -5, -22); triangle(5, -22, 28, -38, 15, -15); fill('#333'); triangle(-18, -32, -12, -22, -24, -22); triangle(18, -32, 12, -22, 24, -22); catEyeBlinkTimer++; if (catEyeBlinkTimer > 150) catEyeBlinkTimer = -10; if (catEyeBlinkTimer > 0) { fill('#ffbf00'); ellipse(-10, -2, 14, 12); ellipse(10, -2, 14, 12); fill(0); ellipse(-10, -2, 4, 10); ellipse(10, -2, 4, 10); fill(255); ellipse(-12, -5, 4, 4); ellipse(8, -5, 4, 4); } else { stroke(0); strokeWeight(2); line(-15, -2, -5, -2); line(5, -2, 15, -2); noStroke(); } fill('#ff8a80'); ellipse(0, 6, 6, 4); pop();
  pop(); // 結束貓咪繪圖隔離區

  // 繪製對話框 (現在不受 scale(-1, 1) 影響)
  if (showHintTimer > 0 && gameState === "playing") { 
    showHintTimer--; 
    push(); 
    // 根據是否在柱子上決定對話框位置
    if(onPillar) translate(-180, -90); else translate(180, -90); // Level 2 往右邊彈出
    
    noStroke(); fill(255, 255, 240, 240); rectMode(CENTER); 
    rect(0, 0, 300, 90, 12); 
    // 箭頭方向
    if(onPillar) triangle(130, 45, 150, 45, 140, 65); 
    else triangle(-130, 45, -150, 45, -140, 65);

    fill('#5d4037'); textAlign(CENTER, CENTER); textSize(15); textStyle(BOLD); 
    text("喵～提示：" + currentHint, 0, 0, 280, 70); 
    pop(); 
  } 
  pop();
}

// ==========================================
// 題庫 (Level 1 & Level 2)
// ==========================================
function generateTKUCSV_Level1() {
  quizTable = new p5.Table(); quizTable.addColumn('question'); quizTable.addColumn('answer'); quizTable.addColumn('type'); quizTable.addColumn('feedback_correct'); quizTable.addColumn('feedback_wrong'); quizTable.addColumn('hint'); quizTable.addColumn('opt1'); quizTable.addColumn('opt2'); quizTable.addColumn('opt3');
  let data = [
    { q: "淡江大學的英文縮寫是？", type: "QA", opts: ["NTU", "TKU", "NCCU"], ans: "TKU", fc: "沒錯！TKU！", fw: "錯了！", h: "T 開頭。" },
    { q: "教科系英文簡稱？", type: "QA", opts: ["ET", "IT", "CS"], ans: "ET", fc: "正解！Educational Technology！", fw: "不是喔。", h: "外星人 ET。" },
    { q: "淡江吉祥物是？", type: "QA", opts: ["海豚", "獅子", "老鷹"], ans: "海豚", fc: "沒錯！海豚銅像。", fw: "學校沒這動物。", h: "聰明的海洋生物。" },
    { q: "校訓是？", type: "QA", opts: ["樸實剛毅", "誠樸勤毅", "禮義廉恥"], ans: "樸實剛毅", fc: "正確！樸實剛毅！", fw: "那是別間學校。", h: "四個字，樸..." },
    { q: "宮燈教室仿什麼朝代？", type: "QA", opts: ["宋代", "唐代", "清代"], ans: "宋代", fc: "沒錯！宋代建築。", fw: "猜錯朝代囉。", h: "那個時代詞人很多。" },
    { q: "克難坡有幾階？", type: "QA", opts: ["132", "100", "88"], ans: "132", fc: "強！真的有數過！", fw: "再爬一次數數看。", h: "代表樸實剛毅精神。" },
    { q: "教科系在哪個學院？", type: "QA", opts: ["教育學院", "工學院", "商管"], ans: "教育學院", fc: "正確！", fw: "跑錯棚了。", h: "名字就有教育二字。" }
  ]; fillTable(data);
}
function generateTKUCSV_Level2() {
  quizTable = new p5.Table(); quizTable.addColumn('question'); quizTable.addColumn('answer'); quizTable.addColumn('type'); quizTable.addColumn('feedback_correct'); quizTable.addColumn('feedback_wrong'); quizTable.addColumn('hint'); quizTable.addColumn('opt1'); quizTable.addColumn('opt2'); quizTable.addColumn('opt3');
  let data = [
    { q: "海豚銅像的設計者是？", type: "QA", opts: ["王秀杞", "楊英風", "朱銘"], ans: "王秀杞", fc: "太神了！這都知道。", fw: "這題很難，沒關係。", h: "王大師的作品。" },
    { q: "淡江圖書館藏書約多少？", type: "QA", opts: ["100萬", "200萬", "300萬"], ans: "200萬", fc: "正確！知識寶庫。", fw: "再去查查館藏量。", h: "大概2開頭。" },
    { q: "校歌第一句是什麼？", type: "QA", opts: ["浩浩淡江", "巍巍淡江", "滾滾淡江"], ans: "浩浩淡江", fc: "萬里通航！唱得好！", fw: "歌詞背錯囉。", h: "浩浩...什麼江。" },
    { q: "五虎崗第四崗是？", type: "QA", opts: ["商管大樓", "圖書館", "工學館"], ans: "商管大樓", fc: "專業淡江人！", fw: "地理位置要重修。", h: "學生最多的那棟。" },
    { q: "蛋捲廣場的正式意涵？", type: "QA", opts: ["古代竹簡", "望遠鏡", "蛋捲冰"], ans: "古代竹簡", fc: "沒錯，象徵學術。", fw: "真的不是吃的。", h: "古人寫字的工具。" },
    { q: "覺生紀念圖書館幾層樓？", type: "QA", opts: ["9層", "10層", "8層"], ans: "9層", fc: "觀察入微！", fw: "搭電梯數一下。", h: "個位數最大那個。" }
  ]; fillTable(data);
}
function fillTable(data) { for (let d of data) { let r = quizTable.addRow(); r.setString('question', d.q); r.setString('answer', d.ans); r.setString('type', d.type); r.setString('feedback_correct', d.fc); r.setString('feedback_wrong', d.fw); r.setString('hint', d.h); if(d.type==='QA') { r.setString('opt1', d.opts[0]); r.setString('opt2', d.opts[1]); r.setString('opt3', d.opts[2]); } } }

// ==========================================
// 輔助函式
// ==========================================
function drawStandardNPC(idleFrames, hitFrames, px, py, pFacing, pScale, isHit, setIsHit, setHitFrame, setHitTicker, setStandup, hitFrame, hitTicker, standupTimer, setIdleFrame, setIdleTicker, idleFrame, idleTicker) { let img = null; if (isHit && hitFrames.length > 0) { setHitTicker(hitTicker + 1); if (hitTicker >= 6) { setHitFrame(hitFrame + 1); setHitTicker(0); } if (hitFrame >= hitFrames.length) { setHitFrame(hitFrames.length - 1); setStandup(standupTimer + 1); } if (standupTimer > 40) { setIsHit(false); setStandup(0); setIdleFrame(0); } img = hitFrames[hitFrame]; } else if (idleFrames.length > 0) { setIdleTicker(idleTicker + 1); if (idleTicker >= 6) { setIdleFrame((idleFrame + 1) % idleFrames.length); setIdleTicker(0); } img = idleFrames[idleFrame]; } if (img) { push(); translate(px, py); scale(pFacing, 1); image(img, 0, 0, img.width * pScale, img.height * pScale); pop(); } }
function sliceSprites(sheet, count, arr) { if(!sheet)return; let w=sheet.width/count, h=sheet.height; for(let i=0;i<count;i++) arr.push(sheet.get(Math.round(i*w),0,Math.round(w),h)); }
function drawInteractionPrompt(posX, posY, txt) { push(); translate(posX, posY); translate(0, sin(frameCount * 0.1) * 5); fill(0, 180); noStroke(); rectMode(CENTER); rect(0, 0, 160, 34, 10); triangle(-10, 17, 10, 17, 0, 25); fill(255); textAlign(CENTER, CENTER); textSize(14); textStyle(BOLD); text(txt, 0, -2); pop(); }
function triggerCorrectEffect() { feedbackOverlayColor = color(0, 255, 0, 150); for(let i=0; i<30; i++) particles.push({x: width/2, y: height/2, vx: random(-5,5), vy: random(-10,-2), color: color(random(255),random(255),random(255)), life: 255}); }
function triggerWrongEffect() { screenShakeAmt = 15; feedbackOverlayColor = color(255, 0, 0, 150); }
function drawParticles() { for (let i = particles.length - 1; i >= 0; i--) { let p = particles[i]; p.x+=p.vx; p.y+=p.vy; p.vy+=0.2; p.life-=4; noStroke(); fill(p.color.levels[0],p.color.levels[1],p.color.levels[2],p.life); ellipse(p.x,p.y,8,8); if(p.life<=0) particles.splice(i,1); } }
function updatePhysics() { let inputAxis = 0; if (keyIsDown(RIGHT_ARROW)) { inputAxis = 1; facing = 1; } else if (keyIsDown(LEFT_ARROW)) { inputAxis = -1; facing = -1; } ax = inputAxis * accel; vx += ax; if (inputAxis === 0) { if (vx > 0) vx = max(0, vx - friction); else if (vx < 0) vx = min(0, vx + friction); } vx = constrain(vx, -maxSpeed, maxSpeed); x += vx; x = constrain(x, 50, width - 50); if (!isAltHit) altFacing = (x < altX) ? -1 : 1; if (!isAlt2Hit) alt2Facing = (x < alt2X) ? -1 : 1; }
function updateAnimationState() { if (isAttacking && attackEffects.length === 0) isAttacking = false; if (isPreparing) { prepareTicker++; if (prepareTicker >= baseFrameDelay) { prepareFrame++; prepareTicker = 0; } if (prepareFrame >= framesPrepare.length) { isPreparing = false; isAttacking = true; spawnAttackEffect(); } } else if (isKicking) { kickTicker++; if (kickTicker >= baseFrameDelay) { kickFrame++; kickTicker = 0; } if (kickFrame >= framesKick.length) isKicking = false; } else if (!isAttacking) { if (abs(vx) > 0.3) { frameTicker++; if (frameTicker >= baseFrameDelay) { currentFrame = (currentFrame + 1) % framesWalk.length; frameTicker = 0; } } else currentFrame = 0; } }
function spawnAttackEffect() { const refFrame = framesWalk[0]; const charW = refFrame ? refFrame.width * spriteScale : 100; attackEffects.push({x:x+facing*charW*0.3, y:y-charW*0.1, vx:facing*attackEffectSpeed, frame:0, ticker:0, frameDelay:6, scale:2.2, owner:true}); }
function drawCharacter() { let img = isPreparing ? framesPrepare[prepareFrame] : (isAttacking && framesPrepare.length>0 ? framesPrepare[framesPrepare.length-1] : (isKicking ? framesKick[kickFrame] : framesWalk[currentFrame])); if(img) { push(); translate(x,y); scale(facing,1); image(img,0,0,img.width*spriteScale,img.height*spriteScale); pop(); } }
function drawEffects() { for (let i = attackEffects.length - 1; i >= 0; i--) { let eff = attackEffects[i]; eff.x+=eff.vx; eff.ticker++; if(eff.ticker>=eff.frameDelay){eff.frame++;eff.ticker=0;} if(!isAltHit&&abs(eff.x-altX)<80&&abs(eff.y-altY)<100){isAltHit=true;altHitFrame=0;} if(!isAlt2Hit&&abs(eff.x-alt2X)<80&&abs(eff.y-alt2Y)<100){isAlt2Hit=true;alt2HitFrame=0;} 
if(currentLevel===2 && abs(eff.x-bossX)<100 && abs(eff.y-bossY)<150) { bossHitTimer = 10; }
if(eff.frame>=framesAttack.length||eff.x<-200||eff.x>width+200){ if(eff.owner) isAttacking = false; attackEffects.splice(i,1); continue; } let img=framesAttack[eff.frame]; if(img){push();translate(eff.x,eff.y);if(eff.vx<0)scale(-1,1);image(img,0,0,img.width*eff.scale,img.height*eff.scale);pop();} } }
function isActionBusy() { return isKicking || isPreparing || isAttacking || attackEffects.length > 0; }