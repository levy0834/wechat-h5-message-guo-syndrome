// 消息郭氏综合征 - 核心游戏逻辑
// 规则：3回合，每回合5秒倒计时，目标在3.5-4.5秒区间响应

const WORK_MESSAGES = [
  "@所有人 下午三点开会",
  "这个需求今天能交付吗？",
  "客户又在催了，谁有空对接一下？",
  "周末团建报名，接龙",
  "郭总：这个方案再改一版",
  "@你 请查看邮件并回复",
  "需求文档更新了，请注意查收",
  "今晚可能加班，大家有个准备",
  "周报交了吗？今天下班前",
  "紧急：线上有个bug需要修复",
  "新来的同事，大家欢迎一下",
  "这个功能上线后数据不错",
  "产品经理说可以再优化一下",
  "测试环境又挂了，谁处理的？"
];

const TITLES = [
  { min: 0, max: 50, name: "社畜小白", emoji: "😰" },
  { min: 51, max: 150, name: "摸鱼能手", emoji: "😏" },
  { min: 151, max: 300, name: "郭氏克星", emoji: "🎯" },
  { min: 301, max: 450, name: "已读不回王者", emoji: "👑" },
  { min: 451, max: 9999, name: "时间管理大神", emoji: "⏰" }
];

const ZONE_START = 3.5; // 郭氏区开始
const ZONE_END = 4.5;    // 郭氏区结束
const IDEAL_TIME = 4.0;  // 中心点（完美响应时间）
const TOTAL_ROUNDS = 3;

class GuoSyndromeGame {
  constructor() {
    this.state = {
      round: 1,
      score: 0,
      combo: 0,
      hits: 0,
      totalAttempts: 0,
      gameActive: false,
      startTime: null,
      timerInterval: null,
      currentTime: 5.0,
      responded: false,
      messages: []
    };

    this.elements = {
      startBtn: document.getElementById('startBtn'),
      replyBtn: document.getElementById('replyBtn'),
      roundValue: document.getElementById('roundValue'),
      scoreValue: document.getElementById('scoreValue'),
      countdownText: document.getElementById('countdownText'),
      timerFill: document.getElementById('timerFill'),
      zoneText: document.getElementById('zoneText'),
      comboLabel: document.getElementById('comboLabel'),
      accLabel: document.getElementById('accLabel'),
      titleLabel: document.getElementById('titleLabel'),
      logList: document.getElementById('logList')
    };

    this.bindEvents();
  }

  bindEvents() {
    this.elements.startBtn.addEventListener('click', () => this.startGame());
    this.elements.replyBtn.addEventListener('click', () => this.handleReply());
  }

  startGame() {
    this.state = {
      round: 1,
      score: 0,
      combo: 0,
      hits: 0,
      totalAttempts: 0,
      gameActive: true,
      startTime: null,
      timerInterval: null,
      currentTime: 5.0,
      responded: false,
      messages: []
    };

    this.elements.startBtn.disabled = true;
    this.elements.replyBtn.disabled = false;
    this.elements.logList.innerHTML = '';
    this.updateUI();
    this.showRandomMessage();

    // 1秒后开始倒计时（给玩家阅读消息的时间）
    setTimeout(() => {
      this.state.startTime = performance.now();
      this.startTimer();
      this.elements.zoneText.textContent = '等待进入...';
    }, 1000);
  }

  startTimer() {
    this.state.timerInterval = setInterval(() => {
      const elapsed = (performance.now() - this.state.startTime) / 1000;
      this.state.currentTime = 5.0 - elapsed;

      if (this.state.currentTime <= 0) {
        this.state.currentTime = 0;
        this.handleTimeout();
        return;
      }

      this.updateTimerUI();
    }, 20); // 50fps
  }

  updateTimerUI() {
    const time = this.state.currentTime.toFixed(2);
    this.elements.countdownText.textContent = `${time}s`;

    // 进度条（5秒 -> 0秒）
    const percent = (this.state.currentTime / 5.0) * 100;
    this.elements.timerFill.style.width = `${percent}%`;

    // 判断是否在郭氏区
    if (this.state.currentTime >= ZONE_START && this.state.currentTime <= ZONE_END) {
      this.elements.timerFill.style.background = 'linear-gradient(90deg, #ff6b6b 0%, #ff8787 100%)';
      this.elements.zoneText.textContent = '⚠️ 郭氏发作区！';
      this.elements.zoneText.style.color = '#c62828';
      this.elements.replyBtn.style.background = '#ff6b6b';
      this.elements.replyBtn.style.borderColor = '#ff6b6b';
    } else {
      this.elements.timerFill.style.background = 'linear-gradient(90deg, #07c160 0%, #ffa940 50%, #ff6b6b 100%)';
      this.elements.zoneText.textContent = this.state.currentTime > ZONE_END ? '安全区' : '已错过';
      this.elements.zoneText.style.color = this.state.currentTime > ZONE_END ? '#2e7d32' : '#c62828';
      this.elements.replyBtn.style.background = '';
      this.elements.replyBtn.style.borderColor = '';
    }
  }

  handleReply() {
    if (!this.state.gameActive || this.state.responded) return;

    this.state.responded = true;
    clearInterval(this.state.timerInterval);
    this.state.totalAttempts++;

    const responseTime = 5.0 - this.state.currentTime;
    const inZone = responseTime >= ZONE_START && responseTime <= ZONE_END;

    if (inZone) {
      this.state.hits++;
      this.state.combo++;
    } else {
      this.state.combo = 0;
    }

    this.calculateScore(responseTime, inZone);
    this.addLogEntry(responseTime, inZone);
    this.updateUI();

    this.elements.replyBtn.disabled = true;

    setTimeout(() => this.nextRound(), 1500);
  }

  handleTimeout() {
    clearInterval(this.state.timerInterval);
    this.state.responded = true;
    this.state.totalAttempts++;
    this.state.combo = 0;

    this.elements.timerFill.style.background = '#ff6b6b';
    this.elements.countdownText.textContent = '0.00s';
    this.elements.zoneText.textContent = '💥 郭氏发作！';
    this.elements.zoneText.style.color = '#c62828';

    this.addLogEntry(0, false, true);
    this.updateUI();

    setTimeout(() => this.nextRound(), 1500);
  }

  calculateScore(responseTime, inZone) {
    let roundScore = 0;

    if (inZone) {
      // 计算与中心点的偏差（0-0.5秒）
      const deviation = Math.abs(responseTime - IDEAL_TIME);
      const baseScore = 100;
      const precisionBonus = Math.round((0.5 - deviation) / 0.5 * 100);
      roundScore = baseScore + precisionBonus;

      // 连击加成（每连续命中+20%，最多100%）
      if (this.state.combo > 1) {
        const comboBonus = Math.min((this.state.combo - 1) * 0.2, 1.0);
        roundScore = Math.round(roundScore * (1 + comboBonus));
      }
    } else {
      // 不在区域内：根据接近程度给安慰分
      const distanceFromZone = responseTime < ZONE_START
        ? ZONE_START - responseTime
        : responseTime - ZONE_END;
      roundScore = Math.max(0, 50 - Math.round(distanceFromZone * 20));
    }

    this.state.score += roundScore;
  }

  addLogEntry(responseTime, success, timeout = false) {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    const message = WORK_MESSAGES[this.state.messages.length - 1];

    let note = '';
    let className = '';

    if (timeout) {
      note = `💥 未响应 - 郭氏综合征发作！`;
      className = 'fail';
    } else if (success) {
      const dev = Math.abs(responseTime - IDEAL_TIME).toFixed(2);
      note = `✅ ${responseTime.toFixed(2)}s (偏差±${dev}s)`;
      if (this.state.combo > 1) note += ` [连击x${this.state.combo}]`;
      className = 'success';
    } else {
      const zone = responseTime < ZONE_START ? '太早' : '太晚';
      note = `❌ ${responseTime.toFixed(2)}s (${zone})`;
      className = 'fail';
    }

    const entry = document.createElement('div');
    entry.className = `log-entry ${className}`;
    entry.innerHTML = `
      <div class="time">${timeStr} · ${message}</div>
      <div class="note">${note}</div>
    `;

    this.elements.logList.insertBefore(entry, this.elements.logList.firstChild);
  }

  showRandomMessage() {
    const message = WORK_MESSAGES[Math.floor(Math.random() * WORK_MESSAGES.length)];
    this.state.messages.push(message);
    // 消息会在log里显示，这里只用于记录
  }

  updateUI() {
    this.elements.roundValue.textContent = `${this.state.round}/${TOTAL_ROUNDS}`;
    this.elements.scoreValue.textContent = this.state.score;
    this.elements.comboLabel.textContent = `连击 x${this.state.combo}`;
    const acc = this.state.totalAttempts > 0
      ? Math.round((this.state.hits / this.state.totalAttempts) * 100)
      : 0;
    this.elements.accLabel.textContent = `命中率 ${acc}%`;

    const title = this.getCurrentTitle();
    this.elements.titleLabel.textContent = `称号：${title.emoji} ${title.name}`;

    // 庆祝动画
    if (this.state.hits > 0 && this.state.hits === this.state.totalAttempts) {
      this.elements.titleLabel.classList.add('celebrate');
      setTimeout(() => this.elements.titleLabel.classList.remove('celebrate'), 400);
    }
  }

  getCurrentTitle() {
    for (const t of TITLES) {
      if (this.state.score >= t.min && this.state.score <= t.max) {
        return t;
      }
    }
    return TITLES[TITLES.length - 1];
  }

  nextRound() {
    if (this.state.round < TOTAL_ROUNDS) {
      this.state.round++;
      this.state.responded = false;
      this.elements.replyBtn.disabled = false;
      this.elements.timerFill.style.background = '';
      this.elements.zoneText.style.color = '';
      this.elements.replyBtn.style.background = '';
      this.elements.replyBtn.style.borderColor = '';
      this.showRandomMessage();
      this.updateUI();

      setTimeout(() => {
        this.state.startTime = performance.now();
        this.startTimer();
        this.elements.zoneText.textContent = '等待进入...';
      }, 1000);
    } else {
      this.endGame();
    }
  }

  endGame() {
    this.state.gameActive = false;
    clearInterval(this.state.timerInterval);

    this.elements.startBtn.disabled = false;
    this.elements.replyBtn.disabled = true;
    this.elements.zoneText.textContent = '游戏结束';

    const finalTitle = this.getCurrentTitle();
    const summary = `
      <div style="text-align: center; padding: 20px;">
        <h2 style="margin-bottom: 12px;">🎉 挑战完成</h2>
        <p style="font-size: 24px; font-weight: 700; color: #07c160; margin: 12px 0;">
          ${this.state.score} 分
        </p>
        <p style="font-size: 18px; margin: 8px 0;">
          ${finalTitle.emoji} <strong>${finalTitle.name}</strong>
        </p>
        <p style="color: #969799; font-size: 14px; margin: 8px 0;">
          命中率 ${this.state.hits}/${this.state.totalAttempts} (${Math.round((this.state.hits/this.state.totalAttempts)*100)}%)
        </p>
        <p style="color: #969799; font-size: 13px; margin-top: 16px;">
          ${this.getEncouragement()}
        </p>
      </div>
    `;

    const summaryEntry = document.createElement('div');
    summaryEntry.className = 'log-entry success';
    summaryEntry.innerHTML = `<div class="note" style="text-align: center; padding: 12px 0;">${summary}</div>`;
    this.elements.logList.insertBefore(summaryEntry, this.elements.logList.firstChild);

    // 震动反馈（如果支持）
    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200, 100, 200]);
    }
  }

  getEncouragement() {
    if (this.state.score >= 450) return "你已经是时间管理的大神了！郭氏综合征是什么？不存在的！⏰";
    if (this.state.score >= 300) return "已读不回的王者！群里的消息都是浮云～👑";
    if (this.state.score >= 150) return "不错不错，已经掌握了摸鱼的 arts 🎯";
    if (this.state.score >= 50) return "孺子可教，继续修炼，郭氏 syndrome 不是你对手！😏";
    return "郭总都看不下去了，多练练吧…😅";
  }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
  new GuoSyndromeGame();
});
