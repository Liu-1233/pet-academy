(function () {
  'use strict';

  var supabase = null;
  if (typeof createClient !== 'undefined') {
    supabase = createClient('YOUR_PROJECT_URL', 'YOUR_PUBLISHABLE_KEY');
  }

  var DATA_VERSION = 4;
  var STORAGE_KEY = 'petAcademyData';

  var CHART_COLORS = ['#7c3aed', '#a78bfa', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899'];

  var PET_LINES = [
    { id: 0, color: '#10b981', colorName: '绿色', pets: ['小精灵', '小鸡', '公鸡', '鹰', '独角兽', '金色星精'] },
    { id: 1, color: '#ec4899', colorName: '粉色', pets: ['小精灵', '小兔', '兔子', '鹿', '小龙', '银色星精'] },
    { id: 2, color: '#f59e0b', colorName: '金色', pets: ['小精灵', '仓鼠', '松鼠', '狼', '孔雀', '彩虹星精'] },
    { id: 3, color: '#3b82f6', colorName: '蓝色', pets: ['小精灵', '小猫', '猫咪', '狮子', '鹦鹉', '光明星精'] },
    { id: 4, color: '#f97316', colorName: '橙色', pets: ['小精灵', '小狗', '小狗', '老虎', '鲸鱼', '流星星精'] },
    { id: 5, color: '#06b6d4', colorName: '青色', pets: ['小精灵', '小青蛙', '刺猬', '熊', '鲸鲨', '神秘星精'] },
    { id: 6, color: '#8b5cf6', colorName: '紫色', pets: ['小精灵', '小狐狸', '浪浪', '熊猫', '大象', '钻石星精'] }
  ];

  var PET_STAGES = [
    { name: '萌芽期', expNeeded: 0, dir: 'stage1-sprout' },
    { name: '幼年期', expNeeded: 20, dir: 'stage2-baby' },
    { name: '少年期', expNeeded: 60, dir: 'stage3-teen' },
    { name: '成年期', expNeeded: 120, dir: 'stage4-adult' },
    { name: '觉醒期', expNeeded: 200, dir: 'stage5-awaken' },
    { name: '永恒期', expNeeded: 320, dir: 'stage6-eternal' }
  ];

  var PET_FILE_NAMES = [
    ['spirit', 'chick', 'rooster', 'eagle', 'unicorn', 'goldstar'],
    ['spirit', 'bunny', 'rabbit', 'deer', 'dragon', 'silverstar'],
    ['spirit', 'hamster', 'squirrel', 'wolf', 'peacock', 'rainbowstar'],
    ['spirit', 'kitten', 'cat', 'lion', 'parrot', 'lightstar'],
    ['spirit', 'puppy', 'dog', 'tiger', 'whale', 'shootingstar'],
    ['spirit', 'frog', 'hedgehog', 'bear', 'shark', 'mysticstar'],
    ['spirit', 'fox', 'raccoon', 'panda', 'elephant', 'diamond']
  ];

  var DEFAULT_POSITIVE = [
    { id: 'p1', name: '认真听讲', points: 2, icon: '👂' },
    { id: 'p2', name: '积极回答', points: 3, icon: '✋' },
    { id: 'p3', name: '作业优秀', points: 3, icon: '📝' },
    { id: 'p4', name: '帮助同学', points: 2, icon: '🤝' },
    { id: 'p5', name: '遵守纪律', points: 1, icon: '📋' },
    { id: 'p6', name: '进步明显', points: 3, icon: '📈' },
    { id: 'p7', name: '团队合作', points: 2, icon: '👥' },
    { id: 'p8', name: '创新思维', points: 3, icon: '💡' }
  ];

  var DEFAULT_NEGATIVE = [
    { id: 'n1', name: '迟到', points: 1, icon: '⏰' },
    { id: 'n2', name: '未交作业', points: 2, icon: '📄' },
    { id: 'n3', name: '上课说话', points: 1, icon: '🗣️' },
    { id: 'n4', name: '扰乱秩序', points: 2, icon: '⚠️' },
    { id: 'n5', name: '不认真听讲', points: 1, icon: '😴' },
    { id: 'n6', name: '打架', points: 3, icon: '👊' },
    { id: 'n7', name: '作弊', points: 3, icon: '🚫' },
    { id: 'n8', name: '旷课', points: 3, icon: '🚷' }
  ];

  var DEFAULT_REWARDS = [
    { id: 'r1', name: '免作业卡', cost: 30, icon: '🎫', desc: '免除一次作业' },
    { id: 'r2', name: '选座位权', cost: 50, icon: '💺', desc: '自选座位一天' },
    { id: 'r3', name: '电影时间', cost: 80, icon: '🎬', desc: '班级观看一部电影' },
    { id: 'r4', name: '小零食', cost: 20, icon: '🍬', desc: '获得一份小零食' },
    { id: 'r5', name: '表扬信', cost: 40, icon: '💌', desc: '给家长发表扬信' }
  ];

  var DEFAULT_SETTINGS = {
    petRiskMode: 'exp',
    petAdoptMode: 'choose',
    moodDecayRate: 2,
    historyLimit: 500
  };

  var mrState = {
    isRunning: false,
    isPaused: false,
    isRolling: false,
    timeLeft: 0,
    timerId: null,
    rollTimerId: null,
    energy: 0,
    totalScore: 0,
    checkedStudents: [],
    starStudent: null,
    records: [],
    audioCtx: null,
    analyser: null,
    micStream: null,
    dbMonitorId: null,
    currentDb: 0,
    quietSince: null,
    dbThreshold: 40,
    quietDuration: 5,
    lastScoreTime: {},
    scoreCooldown: 3000,
    starfield: null,
    particles: null,
    launchParticles: null
  };

  var appData = null;
  var moodTimer = null;
  var timerInterval = null;
  var undoTimeout = null;

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data.version === DATA_VERSION) return data;
        return migrateData(data);
      }
    } catch (e) { /* ignore */ }
    return createDefaultData();
  }

  function migrateData(oldData) {
    var data = createDefaultData();
    if (oldData.classes) {
      data.classes = oldData.classes;
      Object.values(data.classes).forEach(function (cls) {
        if (cls.students) {
          Object.values(cls.students).forEach(function (s) {
            if (s.pet) {
              if (s.pet.variant !== undefined && s.pet.line === undefined) {
                s.pet.line = s.pet.variant % 7;
              }
              delete s.pet.variant;
              delete s.pet.chosenEmoji;
            }
          });
        }
      });
    }
    data.version = DATA_VERSION;
    if (oldData.morningReading) {
      data.morningReading = oldData.morningReading;
    }
    saveData();
    return data;
  }

  function createDefaultData() {
    var classId = generateId();
    var data = {
      version: DATA_VERSION,
      currentClassId: classId,
      classes: {},
      settings: Object.assign({}, DEFAULT_SETTINGS),
      morningReading: {
        duration: 20,
        scrollSpeed: 3,
        scrollText: '',
        history: []
      }
    };
    data.classes[classId] = createClass('默认班级');
    return data;
  }

  function createClass(name) {
    return {
      id: generateId(),
      name: name,
      students: {},
      behaviors: {
        positive: JSON.parse(JSON.stringify(DEFAULT_POSITIVE)),
        negative: JSON.parse(JSON.stringify(DEFAULT_NEGATIVE))
      },
      rewards: JSON.parse(JSON.stringify(DEFAULT_REWARDS)),
      undoStack: [],
      settings: Object.assign({}, DEFAULT_SETTINGS)
    };
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    } catch (e) {
      showToast('存储空间不足，请导出备份后清理数据', 'error');
    }
    if (typeof CloudSync !== 'undefined' && CloudSync.roomCode) {
      CloudSync.triggerSync();
    }
  }

  var CloudSync = {
    roomCode: null,
    syncTimer: null,
    isSyncing: false,
    pendingSync: false,

    generateRoomCode: function () {
      var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      var code = '';
      for (var i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return code;
    },

    init: function () {
      this.roomCode = localStorage.getItem('petAcademy_roomCode');
      if (this.roomCode) {
        this.startAutoSync();
        updateSyncStatus('synced');
      }
    },

    bindRoomCode: function (code, callback) {
      var self = this;
      if (!supabase) {
        showToast('云同步服务未加载', 'error');
        if (callback) callback(false);
        return;
      }
      supabase
        .from('cloud_classes')
        .select('*')
        .eq('room_code', code)
        .single()
        .then(function (result) {
          if (result.data) {
            if (confirm('检测到该教室码已有数据（' + result.data.class_name + '），是否下载？')) {
              var data = JSON.parse(result.data.data);
              appData = migrateData(data);
              saveData();
              self.roomCode = code;
              localStorage.setItem('petAcademy_roomCode', code);
              self.startAutoSync();
              renderClassSelect();
              renderCurrentView();
              updateSyncStatus('synced');
              if (callback) callback(true);
            }
          } else {
            self.roomCode = code;
            localStorage.setItem('petAcademy_roomCode', code);
            self.uploadData();
            self.startAutoSync();
            updateSyncStatus('synced');
            if (callback) callback(true);
          }
        })
        .catch(function (err) {
          showToast('绑定失败: ' + err.message, 'error');
          updateSyncStatus('error');
          if (callback) callback(false);
        });
    },

    uploadData: function () {
      if (!this.roomCode || this.isSyncing) return;
      if (!supabase) return;
      this.isSyncing = true;
      var self = this;
      var jsonStr = JSON.stringify(appData);

      supabase
        .from('cloud_classes')
        .select('*')
        .eq('room_code', this.roomCode)
        .single()
        .then(function (result) {
          if (result.data) {
            return supabase
              .from('cloud_classes')
              .update({
                data: jsonStr,
                version: (result.data.version || 0) + 1,
                last_sync: new Date().toISOString()
              })
              .eq('room_code', self.roomCode);
          } else {
            return supabase
              .from('cloud_classes')
              .insert({
                room_code: self.roomCode,
                class_name: getCurrentClass() ? getCurrentClass().name : '未命名',
                data: jsonStr,
                version: 1,
                last_sync: new Date().toISOString()
              });
          }
        })
        .then(function () {
          self.isSyncing = false;
          self.pendingSync = false;
          updateSyncStatus('synced');
        })
        .catch(function (err) {
          self.isSyncing = false;
          self.pendingSync = true;
          updateSyncStatus('error');
          console.error('同步失败:', err);
        });
    },

    downloadData: function (code) {
      if (!supabase) {
        showToast('云同步服务未加载', 'error');
        return;
      }
      supabase
        .from('cloud_classes')
        .select('data')
        .eq('room_code', code)
        .single()
        .then(function (result) {
          if (!result.data) {
            showToast('未找到该教室码的数据', 'error');
            return null;
          }
          return JSON.parse(result.data.data);
        })
        .then(function (data) {
          if (data) {
            appData = migrateData(data);
            saveData();
            renderClassSelect();
            renderCurrentView();
            showToast('数据同步成功！', 'success');
          }
        })
        .catch(function () {
          showToast('同步失败，请检查网络', 'error');
        });
    },

    startAutoSync: function () {
      var self = this;
      var originalSaveData = saveData;
      saveData = function () {
        originalSaveData();
      };
    },

    stopAutoSync: function () {
      if (this.syncTimer) {
        clearTimeout(this.syncTimer);
        this.syncTimer = null;
      }
    },

    triggerSync: function () {
      if (this.syncTimer) clearTimeout(this.syncTimer);
      var self = this;
      this.syncTimer = setTimeout(function () {
        self.uploadData();
      }, 2000);
    },

    getStatus: function () {
      return {
        roomCode: this.roomCode,
        isSyncing: this.isSyncing,
        pendingSync: this.pendingSync
      };
    }
  };

  function updateSyncStatus(status) {
    var dot = document.getElementById('sync-dot');
    var text = document.getElementById('sync-text');
    if (!dot || !text) return;
    dot.className = 'sync-dot ' + status;
    var msgs = {
      synced: '已同步 · ' + (CloudSync.roomCode || ''),
      syncing: '同步中...',
      error: '同步失败，将自动重试',
      unbound: '未绑定教室码'
    };
    text.textContent = msgs[status] || status;
  }

  function getCurrentClass() {
    return appData.classes[appData.currentClassId] || null;
  }

  function getStudentsArray() {
    var cls = getCurrentClass();
    if (!cls) return [];
    return Object.values(cls.students).sort(function (a, b) {
      return b.points - a.points;
    });
  }

  function getPetStage(exp) {
    for (var i = PET_STAGES.length - 1; i >= 0; i--) {
      if (exp >= PET_STAGES[i].expNeeded) return i;
    }
    return 0;
  }

  function getPetImage(line, stage) {
    var l = line || 0;
    var s = stage || 0;
    if (l < 0 || l >= PET_LINES.length) l = 0;
    if (s < 0 || s >= PET_STAGES.length) s = 0;
    return 'pets/' + PET_STAGES[s].dir + '/pet-' + l + '-' + PET_FILE_NAMES[l][s] + '.jpg';
  }

  function getPetName(line, stage) {
    var l = line || 0;
    var s = stage || 0;
    if (l < 0 || l >= PET_LINES.length) l = 0;
    if (s < 0 || s >= PET_STAGES.length) s = 0;
    return PET_LINES[l].pets[s];
  }

  function getPetImageHtml(line, stage, sizeClass) {
    var cls = sizeClass ? ' ' + sizeClass : '';
    var src = getPetImage(line, stage);
    var name = getPetName(line, stage);
    var lineColor = PET_LINES[line || 0].color;
    return '<img class="pet-img' + cls + '" src="' + src + '" alt="' + name + '" onerror="this.style.display=\'none\';this.nextSibling.style.display=\'inline-block\'" /><span style="display:none;font-size:' + (sizeClass === 'large' ? '3.5rem' : '2rem') + '">' + getFallbackEmoji(stage) + '</span>';
  }

  function getFallbackEmoji(stage) {
    var fallbacks = ['🌱', '🐥', '🐔', '🦅', '🦄', '⭐'];
    return fallbacks[stage] || '🌱';
  }

  function getExpProgress(exp) {
    var stage = getPetStage(exp);
    if (stage >= PET_STAGES.length - 1) return 1;
    var current = PET_STAGES[stage].expNeeded;
    var next = PET_STAGES[stage + 1].expNeeded;
    return (exp - current) / (next - current);
  }

  function createStudent(name) {
    var cls = getCurrentClass();
    var student = {
      id: generateId(),
      name: name,
      points: 0,
      pet: {
        line: Math.floor(Math.random() * 7),
        experience: 0,
        mood: 100,
        lastInteraction: Date.now()
      },
      history: [],
      consecutiveDays: 0,
      lastCheckIn: null,
      redeemedRewards: [],
      morningReading: {
        consecutiveDays: 0,
        lastDate: null,
        totalDays: 0,
        checkedToday: false,
        todayScore: 0
      }
    };
    cls.students[student.id] = student;
    saveData();
    return student;
  }

  function addPoints(studentId, behaviorId, isPositive) {
    var cls = getCurrentClass();
    var student = cls.students[studentId];
    if (!student) return;

    var behaviorList = isPositive ? cls.behaviors.positive : cls.behaviors.negative;
    var behavior = behaviorList.find(function (b) { return b.id === behaviorId; });
    if (!behavior) return;

    var pts = isPositive ? behavior.points : -behavior.points;
    var oldPoints = student.points;
    var oldExp = student.pet.experience;
    var oldStage = getPetStage(student.pet.experience);

    student.points += pts;
    if (student.points < 0) student.points = 0;

    if (isPositive) {
      student.pet.experience += behavior.points;
    } else {
      var settings = cls.settings || DEFAULT_SETTINGS;
      if (settings.petRiskMode === 'downgrade') {
        student.pet.experience += pts;
        if (student.pet.experience < 0) student.pet.experience = 0;
      } else if (settings.petRiskMode === 'exp') {
        student.pet.experience = Math.max(0, student.pet.experience - behavior.points);
      }
    }

    var newStage = getPetStage(student.pet.experience);

    var record = {
      timestamp: Date.now(),
      behaviorId: behaviorId,
      behaviorName: behavior.name,
      behaviorIcon: behavior.icon,
      points: pts,
      isPositive: isPositive
    };
    student.history.unshift(record);

    var limit = (cls.settings && cls.settings.historyLimit) || DEFAULT_SETTINGS.historyLimit;
    if (student.history.length > limit) {
      student.history = student.history.slice(0, limit);
    }

    cls.undoStack.unshift({
      studentId: studentId,
      studentName: student.name,
      behaviorName: behavior.name,
      points: pts,
      oldPoints: oldPoints,
      oldExp: oldExp,
      timestamp: Date.now()
    });
    if (cls.undoStack.length > 20) cls.undoStack = cls.undoStack.slice(0, 20);

    saveData();

    if (isPositive && newStage > oldStage) {
      showEvolution(student, newStage);
    }

    showUndoBar(cls.undoStack[0]);
    return { student: student, evolved: isPositive && newStage > oldStage };
  }

  function undoLastAction() {
    var cls = getCurrentClass();
    if (!cls || cls.undoStack.length === 0) return;

    var action = cls.undoStack.shift();
    var student = cls.students[action.studentId];
    if (student) {
      student.points = action.oldPoints;
      student.pet.experience = action.oldExp;
      if (student.history.length > 0 && student.history[0].timestamp === action.timestamp) {
        student.history.shift();
      }
    }

    saveData();
    hideUndoBar();
    showToast('已撤销：' + action.studentName + ' - ' + action.behaviorName, 'info');
    renderCurrentView();
  }

  function interactPet(studentId, type) {
    var cls = getCurrentClass();
    var student = cls.students[studentId];
    if (!student) return;

    var moodGain = 0;
    var expGain = 0;
    var msg = '';

    switch (type) {
      case 'pet':
        moodGain = 10; expGain = 1; msg = '摸了摸～宠物很开心！';
        break;
      case 'feed':
        moodGain = 20; expGain = 2; msg = '喂食成功！宠物饱饱的～';
        break;
      case 'play':
        moodGain = 15; expGain = 3; msg = '一起玩耍！宠物超兴奋！';
        break;
      case 'chat':
        moodGain = 8; expGain = 1; msg = '聊了一会儿，宠物心情变好了～';
        break;
    }

    student.pet.mood = Math.min(100, student.pet.mood + moodGain);
    student.pet.experience += expGain;
    student.pet.lastInteraction = Date.now();
    student.points += expGain;

    var newStage = getPetStage(student.pet.experience);
    var oldStage = getPetStage(student.pet.experience - expGain);

    saveData();

    if (newStage > oldStage) {
      showEvolution(student, newStage);
    }

    showToast(student.name + '：' + msg, 'success');
    renderCurrentView();
  }

  function decayMoods() {
    var cls = getCurrentClass();
    if (!cls) return;
    var rate = (cls.settings && cls.settings.moodDecayRate) || DEFAULT_SETTINGS.moodDecayRate;
    var changed = false;
    Object.values(cls.students).forEach(function (s) {
      if (s.pet.mood > 0) {
        s.pet.mood = Math.max(0, s.pet.mood - rate);
        changed = true;
      }
    });
    if (changed) {
      saveData();
      var petView = document.getElementById('view-pets');
      if (petView && petView.classList.contains('active')) {
        renderPetGrid();
      }
    }
  }

  function showEvolution(student, newStage) {
    var overlay = document.getElementById('evolution-overlay');
    var giftBox = document.getElementById('gift-box');
    var result = document.getElementById('evolution-result');
    var stage = PET_STAGES[newStage];

    overlay.classList.add('active');
    giftBox.classList.remove('opening');
    result.classList.remove('show');
    result.textContent = '';

    setTimeout(function () {
      giftBox.classList.add('opening');
      setTimeout(function () {
        result.innerHTML = getPetImageHtml(student.pet.line, newStage, 'large');
        result.classList.add('show');

        var textEl = overlay.querySelector('.evolution-text');
        if (textEl) textEl.remove();
        var text = document.createElement('div');
        text.className = 'evolution-text';
        text.textContent = student.name + ' 的宠物进化为 ' + stage.name + ' - ' + getPetName(student.pet.line, newStage) + '！';
        overlay.querySelector('.evolution-content').appendChild(text);
        setTimeout(function () { text.classList.add('show'); }, 100);
      }, 600);
    }, 300);

    setTimeout(function () {
      overlay.classList.remove('active');
    }, 4000);

    overlay.onclick = function () {
      overlay.classList.remove('active');
      overlay.onclick = null;
    };
  }

  function showToast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toast-container');
    var toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(40px)';
      toast.style.transition = '0.3s ease';
      setTimeout(function () { toast.remove(); }, 300);
    }, 2500);
  }

  function showModal(title, bodyHtml, footerHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml || '';
    document.getElementById('modal-overlay').classList.add('active');
  }

  function hideModal() {
    document.getElementById('modal-overlay').classList.remove('active');
  }

  function showUndoBar(action) {
    var bar = document.getElementById('undo-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'undo-bar';
      bar.className = 'undo-bar';
      bar.innerHTML = '<span class="undo-text" id="undo-text"></span><button class="undo-btn" id="undo-action-btn">撤销</button>';
      document.body.appendChild(bar);
      document.getElementById('undo-action-btn').onclick = undoLastAction;
    }
    document.getElementById('undo-text').textContent =
      action.studentName + ' ' + (action.points > 0 ? '+' : '') + action.points + '分 (' + action.behaviorName + ')';
    bar.classList.add('show');

    if (undoTimeout) clearTimeout(undoTimeout);
    undoTimeout = setTimeout(hideUndoBar, 8000);
  }

  function hideUndoBar() {
    var bar = document.getElementById('undo-bar');
    if (bar) bar.classList.remove('show');
  }

  function switchView(viewName) {
    document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
    document.querySelectorAll('.nav-item').forEach(function (n) { n.classList.remove('active'); });

    var view = document.getElementById('view-' + viewName);
    if (view) view.classList.add('active');

    var navItem = document.querySelector('.nav-item[data-view="' + viewName + '"]');
    if (navItem) navItem.classList.add('active');

    renderCurrentView();
  }

  function renderCurrentView() {
    var active = document.querySelector('.view.active');
    if (!active) return;
    var viewName = active.id.replace('view-', '');
    switch (viewName) {
      case 'dashboard': renderDashboard(); break;
      case 'students': renderStudentGrid(); break;
      case 'pets': renderPetGrid(); break;
      case 'leaderboard': renderLeaderboard(); break;
      case 'shop': renderShop(); break;
      case 'settings': renderSettings(); break;
      case 'morning-reading': renderMorningReadingSetup(); break;
    }
  }

  function renderClassSelect() {
    var select = document.getElementById('class-select');
    select.innerHTML = '';
    Object.values(appData.classes).forEach(function (cls) {
      var opt = document.createElement('option');
      opt.value = cls.id;
      opt.textContent = cls.name;
      if (cls.id === appData.currentClassId) opt.selected = true;
      select.appendChild(opt);
    });
  }

  function renderDashboard() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = Object.values(cls.students);
    var total = students.length;
    var totalPoints = students.reduce(function (s, st) { return s + st.points; }, 0);
    var avgPoints = total > 0 ? Math.round(totalPoints / total) : 0;
    var maxStage = 0;
    students.forEach(function (s) {
      var st = getPetStage(s.pet.experience);
      if (st > maxStage) maxStage = st;
    });

    var grid = document.getElementById('stats-grid');
    grid.innerHTML =
      '<div class="stat-card"><div class="stat-label">学生总数</div><div class="stat-value">' + total + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">总积分</div><div class="stat-value">' + totalPoints + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">平均积分</div><div class="stat-value">' + avgPoints + '</div></div>' +
      '<div class="stat-card"><div class="stat-label">最高等级</div><div class="stat-value">' + PET_STAGES[maxStage].name + '</div></div>';

    renderLevelChart(students);
    renderActivityList(students);
  }

  function renderLevelChart(students) {
    var canvas = document.getElementById('chart-level');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = canvas.width;
    var h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    var counts = {};
    PET_STAGES.forEach(function (s) { counts[s.name] = 0; });
    students.forEach(function (s) {
      var stage = PET_STAGES[getPetStage(s.pet.experience)];
      counts[stage.name]++;
    });

    var data = PET_STAGES.map(function (s) { return { name: s.name, count: counts[s.name] }; })
      .filter(function (d) { return d.count > 0; });

    if (data.length === 0) {
      ctx.fillStyle = '#606080';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无数据', w / 2, h / 2);
      return;
    }

    var total = data.reduce(function (s, d) { return s + d.count; }, 0);
    var colors = CHART_COLORS;
    var cx = w / 2;
    var cy = h / 2;
    var r = Math.min(w, h) / 2 - 30;
    var startAngle = -Math.PI / 2;

    data.forEach(function (d, i) {
      var sliceAngle = (d.count / total) * 2 * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();

      var midAngle = startAngle + sliceAngle / 2;
      var labelR = r * 0.65;
      var lx = cx + Math.cos(midAngle) * labelR;
      var ly = cy + Math.sin(midAngle) * labelR;
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.name, lx, ly - 7);
      ctx.font = '10px sans-serif';
      ctx.fillText(d.count + '人', lx, ly + 7);

      startAngle += sliceAngle;
    });
  }

  function renderActivityList(students) {
    var list = document.getElementById('activity-list');
    var allHistory = [];
    students.forEach(function (s) {
      s.history.forEach(function (h) {
        allHistory.push(Object.assign({}, h, { studentName: s.name }));
      });
    });
    allHistory.sort(function (a, b) { return b.timestamp - a.timestamp; });
    allHistory = allHistory.slice(0, 20);

    if (allHistory.length === 0) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">📭</div><p>暂无动态</p></div>';
      return;
    }

    list.innerHTML = allHistory.map(function (h) {
      var time = new Date(h.timestamp);
      var timeStr = pad(time.getHours()) + ':' + pad(time.getMinutes());
      return '<div class="activity-item">' +
        '<span class="activity-icon">' + h.behaviorIcon + '</span>' +
        '<span class="activity-text">' + escapeHtml(h.studentName) + ' ' + escapeHtml(h.behaviorName) + '</span>' +
        '<span style="color:' + (h.isPositive ? 'var(--positive)' : 'var(--negative)') + ';font-weight:600">' + (h.points > 0 ? '+' : '') + h.points + '</span>' +
        '<span class="activity-time">' + timeStr + '</span>' +
        '</div>';
    }).join('');
  }

  function renderStudentGrid() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();

    var search = (document.getElementById('search-student').value || '').trim().toLowerCase();
    var filterLevel = document.getElementById('filter-level').value;

    if (search) {
      students = students.filter(function (s) { return s.name.toLowerCase().includes(search); });
    }
    if (filterLevel !== '') {
      var lv = parseInt(filterLevel);
      students = students.filter(function (s) { return getPetStage(s.pet.experience) === lv; });
    }

    var grid = document.getElementById('student-grid');
    if (students.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">👥</div><p>暂无学生，点击"添加学生"开始</p></div>';
      return;
    }

    grid.innerHTML = students.map(function (s) {
      var stage = getPetStage(s.pet.experience);
      var petHtml = getPetImageHtml(s.pet.line, stage);
      return '<div class="student-card" data-id="' + s.id + '">' +
        '<div class="student-avatar">' + petHtml + '</div>' +
        '<div class="student-name">' + escapeHtml(s.name) + '</div>' +
        '<div class="student-info">' +
        '<span class="student-points">' + s.points + '分</span>' +
        '<span class="student-level">Lv.' + stage + ' ' + PET_STAGES[stage].name + '</span>' +
        '</div>' +
        '<div class="student-actions">' +
        '<button class="btn-sm btn-primary btn-add-pts" data-id="' + s.id + '">＋分</button>' +
        '<button class="btn-sm btn-secondary btn-sub-pts" data-id="' + s.id + '">－分</button>' +
        '<button class="btn-sm btn-secondary btn-del-student" data-id="' + s.id + '">删除</button>' +
        '</div>' +
        '</div>';
    }).join('');

    updateFilterOptions(cls);
  }

  function updateFilterOptions(cls) {
    var select = document.getElementById('filter-level');
    var current = select.value;
    select.innerHTML = '<option value="">全部等级</option>';
    PET_STAGES.forEach(function (s, i) {
      var opt = document.createElement('option');
      opt.value = i;
      opt.textContent = 'Lv.' + i + ' ' + s.name;
      select.appendChild(opt);
    });
    select.value = current;
  }

  function renderPetGrid() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();
    var search = (document.getElementById('search-pet').value || '').trim().toLowerCase();
    if (search) {
      students = students.filter(function (s) { return s.name.toLowerCase().includes(search); });
    }

    var grid = document.getElementById('pet-grid');
    if (students.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🐾</div><p>暂无宠物</p></div>';
      return;
    }

    grid.innerHTML = students.map(function (s) {
      var stage = getPetStage(s.pet.experience);
      var petHtml = getPetImageHtml(s.pet.line, stage, 'large');
      var petName = getPetName(s.pet.line, stage);
      var progress = getExpProgress(s.pet.experience);
      var moodColor = s.pet.mood > 60 ? 'var(--positive)' : s.pet.mood > 30 ? 'var(--warning)' : 'var(--negative)';
      var moodText = s.pet.mood > 80 ? '超开心' : s.pet.mood > 60 ? '开心' : s.pet.mood > 40 ? '一般' : s.pet.mood > 20 ? '低落' : '难过';
      var lineColor = PET_LINES[s.pet.line || 0].color;

      return '<div class="pet-card" style="border-top:3px solid ' + lineColor + '">' +
        '<div class="pet-emoji">' + petHtml + '</div>' +
        '<div class="pet-name">' + PET_STAGES[stage].name + ' · ' + petName + '</div>' +
        '<div class="pet-owner">' + escapeHtml(s.name) + '的宠物</div>' +
        '<div class="pet-stage">Lv.' + stage + ' | 经验 ' + s.pet.experience + '</div>' +
        '<div class="pet-exp-bar"><div class="pet-exp-fill" style="width:' + (progress * 100) + '%"></div></div>' +
        '<div class="pet-mood">心情：' + moodText + ' (' + Math.round(s.pet.mood) + '%)</div>' +
        '<div class="pet-mood-bar"><div class="pet-mood-fill" style="width:' + s.pet.mood + '%;background:' + moodColor + '"></div></div>' +
        '<div class="pet-interactions">' +
        '<button class="pet-interact-btn" data-id="' + s.id + '" data-type="pet">🤚摸摸</button>' +
        '<button class="pet-interact-btn" data-id="' + s.id + '" data-type="feed">🍖喂食</button>' +
        '<button class="pet-interact-btn" data-id="' + s.id + '" data-type="play">🎾玩耍</button>' +
        '<button class="pet-interact-btn" data-id="' + s.id + '" data-type="chat">💬聊天</button>' +
        '</div>' +
        '</div>';
    }).join('');
  }

  function renderLeaderboard() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();
    var type = document.getElementById('leaderboard-type').value;

    if (type === 'level') {
      students.sort(function (a, b) { return b.pet.experience - a.pet.experience; });
    } else if (type === 'consecutive') {
      students.sort(function (a, b) { return b.consecutiveDays - a.consecutiveDays; });
    }

    var list = document.getElementById('leaderboard-list');
    if (students.length === 0) {
      list.innerHTML = '<div class="empty-state"><div class="empty-icon">🏆</div><p>暂无排行数据</p></div>';
      return;
    }

    list.innerHTML = students.map(function (s, i) {
      var stage = getPetStage(s.pet.experience);
      var petHtml = getPetImageHtml(s.pet.line, stage);
      var topClass = i < 3 ? ' top-' + (i + 1) : '';
      var score = type === 'points' ? s.points + '分' :
        type === 'level' ? 'Lv.' + stage + ' (' + s.pet.experience + 'exp)' :
          s.consecutiveDays + '天';
      var medals = ['🥇', '🥈', '🥉'];
      var rankText = i < 3 ? medals[i] : (i + 1);

      return '<div class="leaderboard-item' + topClass + '">' +
        '<div class="leaderboard-rank">' + rankText + '</div>' +
        '<div class="leaderboard-avatar">' + petHtml + '</div>' +
        '<div class="leaderboard-info">' +
        '<div class="leaderboard-name">' + escapeHtml(s.name) + '</div>' +
        '<div class="leaderboard-detail">' + PET_STAGES[stage].name + ' · ' + getPetName(s.pet.line, stage) + '</div>' +
        '</div>' +
        '<div class="leaderboard-score">' + score + '</div>' +
        '</div>';
    }).join('');
  }

  function renderShop() {
    var cls = getCurrentClass();
    if (!cls) return;
    var rewards = cls.rewards || [];

    var grid = document.getElementById('shop-grid');
    if (rewards.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🏪</div><p>暂无奖品，点击"添加奖品"开始</p></div>';
      return;
    }

    grid.innerHTML = rewards.map(function (r) {
      return '<div class="shop-card">' +
        '<div class="shop-icon">' + r.icon + '</div>' +
        '<div class="shop-name">' + escapeHtml(r.name) + '</div>' +
        '<div class="shop-cost">' + r.cost + ' 积分</div>' +
        '<div class="shop-desc">' + escapeHtml(r.desc || '') + '</div>' +
        '<button class="btn-primary btn-redeem" data-id="' + r.id + '">兑换</button>' +
        '<button class="btn-sm btn-del-reward" data-id="' + r.id + '" style="margin-top:6px">删除</button>' +
        '</div>';
    }).join('');
  }

  function renderSettings() {
    var cls = getCurrentClass();
    if (!cls) return;

    renderBehaviorList('positive', cls.behaviors.positive);
    renderBehaviorList('negative', cls.behaviors.negative);

    document.getElementById('pet-risk-mode').value = cls.settings.petRiskMode || DEFAULT_SETTINGS.petRiskMode;
    document.getElementById('pet-adopt-mode').value = cls.settings.petAdoptMode || DEFAULT_SETTINGS.petAdoptMode;
    document.getElementById('mood-decay-rate').value = cls.settings.moodDecayRate || DEFAULT_SETTINGS.moodDecayRate;
    document.getElementById('history-limit').value = cls.settings.historyLimit || DEFAULT_SETTINGS.historyLimit;
  }

  function renderBehaviorList(type, behaviors) {
    var container = document.getElementById(type + '-behaviors-list');
    container.innerHTML = behaviors.map(function (b) {
      return '<div class="behavior-item">' +
        '<span class="behavior-icon">' + b.icon + '</span>' +
        '<span class="behavior-name">' + escapeHtml(b.name) + '</span>' +
        '<span class="behavior-pts">' + (type === 'positive' ? '+' : '-') + b.points + '</span>' +
        '<button class="btn-remove" data-type="' + type + '" data-id="' + b.id + '">✕</button>' +
        '</div>';
    }).join('');
  }

  function showAddStudentModal() {
    var cls = getCurrentClass();
    var adoptMode = cls.settings.petAdoptMode || DEFAULT_SETTINGS.petAdoptMode;
    var petChooseHtml = '';

    if (adoptMode === 'choose') {
      petChooseHtml = '<div class="modal-form-group"><label>选择宠物成长线</label>' +
        '<div class="pet-choose-grid" id="pet-choose-grid">' +
        PET_LINES.map(function (line, i) {
          var stage0Name = line.pets[0];
          var stage1Name = line.pets[1];
          var previewHtml = getPetImageHtml(i, 0);
          return '<div class="pet-choose-item" data-idx="' + i + '" style="border-color:' + line.color + '">' +
            '<div class="pet-choose-emoji">' + previewHtml + '</div>' +
            '<div class="pet-choose-name" style="color:' + line.color + '">' + line.colorName + '线</div>' +
            '<div class="pet-choose-preview">' + line.pets.join(' → ') + '</div>' +
            '</div>';
        }).join('') +
        '</div></div>';
    }

    var body = '<div class="modal-form-group">' +
      '<label>学生姓名</label>' +
      '<input type="text" id="modal-student-name" placeholder="请输入姓名" maxlength="20">' +
      '</div>' + petChooseHtml;

    var footer = '<button class="btn-primary" id="modal-confirm-add">确认添加</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('添加学生', body, footer);

    setTimeout(function () {
      var confirmBtn = document.getElementById('modal-confirm-add');
      if (confirmBtn) {
        confirmBtn.onclick = function () {
          var name = document.getElementById('modal-student-name').value.trim();
          if (!name) { showToast('请输入学生姓名', 'warning'); return; }
          if (name.length > 20) { showToast('姓名不能超过20个字符', 'warning'); return; }

          var student = createStudent(name);

          if (adoptMode === 'choose') {
            var selected = document.querySelector('.pet-choose-item.selected');
            if (selected) {
              var idx = parseInt(selected.dataset.idx);
              student.pet.line = idx;
              saveData();
            }
          }

          hideModal();
          showToast(name + ' 已加入班级！', 'success');
          renderCurrentView();
        };
      }

      var items = document.querySelectorAll('.pet-choose-item');
      items.forEach(function (item) {
        item.onclick = function () {
          items.forEach(function (i) { i.classList.remove('selected'); });
          item.classList.add('selected');
        };
      });
    }, 100);
  }

  function showBatchAddModal() {
    var body = '<div class="modal-form-group">' +
      '<label>批量添加学生（每行一个姓名，或用逗号分隔）</label>' +
      '<textarea id="modal-batch-names" placeholder="张三&#10;李四&#10;王五&#10;或：张三,李四,王五" rows="8"></textarea>' +
      '</div>';

    var footer = '<button class="btn-primary" id="modal-confirm-batch">确认添加</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('批量添加学生', body, footer);

    setTimeout(function () {
      document.getElementById('modal-confirm-batch').onclick = function () {
        var text = document.getElementById('modal-batch-names').value.trim();
        if (!text) { showToast('请输入学生姓名', 'warning'); return; }

        var names = text.split(/[\n,，、;；]+/).map(function (n) { return n.trim(); }).filter(function (n) { return n && n.length <= 20; });
        if (names.length === 0) { showToast('未检测到有效姓名', 'warning'); return; }

        names.forEach(function (name) { createStudent(name); });
        hideModal();
        showToast('成功添加 ' + names.length + ' 名学生！', 'success');
        renderCurrentView();
      };
    }, 100);
  }

  function showPointsModal(studentId, isPositive) {
    var cls = getCurrentClass();
    var student = cls.students[studentId];
    if (!student) return;

    var behaviors = isPositive ? cls.behaviors.positive : cls.behaviors.negative;
    var typeClass = isPositive ? 'positive' : 'negative';
    var title = isPositive ? '加分 - ' + student.name : '减分 - ' + student.name;

    var body = '<div class="behavior-buttons">' +
      behaviors.map(function (b) {
        return '<button class="behavior-btn ' + typeClass + '" data-id="' + b.id + '">' +
          b.icon + ' ' + escapeHtml(b.name) + ' (' + (isPositive ? '+' : '-') + b.points + ')</button>';
      }).join('') +
      '</div>';

    showModal(title, body, '');

    setTimeout(function () {
      document.querySelectorAll('.behavior-btn').forEach(function (btn) {
        btn.onclick = function () {
          addPoints(studentId, btn.dataset.id, isPositive);
          hideModal();
          renderCurrentView();
        };
      });
    }, 50);
  }

  function showBatchPointsModal() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();
    if (students.length === 0) { showToast('暂无学生', 'warning'); return; }

    var allBehaviors = cls.behaviors.positive.map(function (b) {
      return Object.assign({}, b, { isPositive: true });
    }).concat(cls.behaviors.negative.map(function (b) {
      return Object.assign({}, b, { isPositive: false });
    }));

    var body = '<div class="modal-form-group"><label>选择行为</label>' +
      '<select id="modal-batch-behavior" class="input-select" style="width:100%">' +
      allBehaviors.map(function (b) {
        return '<option value="' + b.id + '" data-positive="' + b.isPositive + '">' +
          b.icon + ' ' + escapeHtml(b.name) + ' (' + (b.isPositive ? '+' : '-') + b.points + ')</option>';
      }).join('') +
      '</select></div>' +
      '<div class="checkbox-all"><label><input type="checkbox" id="batch-select-all"> 全选</label></div>' +
      '<div class="batch-student-list" id="batch-student-list">' +
      students.map(function (s) {
        return '<div class="batch-student-item">' +
          '<label><input type="checkbox" class="batch-student-check" value="' + s.id + '">' +
          escapeHtml(s.name) + ' (' + s.points + '分)</label></div>';
      }).join('') +
      '</div>';

    var footer = '<button class="btn-primary" id="modal-confirm-batch-pts">确认操作</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('批量加减分', body, footer);

    setTimeout(function () {
      document.getElementById('batch-select-all').onchange = function () {
        var checked = this.checked;
        document.querySelectorAll('.batch-student-check').forEach(function (cb) { cb.checked = checked; });
      };

      document.getElementById('modal-confirm-batch-pts').onclick = function () {
        var select = document.getElementById('modal-batch-behavior');
        var behaviorId = select.value;
        var isPositive = select.options[select.selectedIndex].dataset.positive === 'true';
        var checked = document.querySelectorAll('.batch-student-check:checked');

        if (checked.length === 0) { showToast('请至少选择一名学生', 'warning'); return; }

        checked.forEach(function (cb) {
          addPoints(cb.value, behaviorId, isPositive);
        });

        hideModal();
        showToast('已为 ' + checked.length + ' 名学生操作！', 'success');
        renderCurrentView();
      };
    }, 100);
  }

  function showAddClassModal() {
    var body = '<div class="modal-form-group">' +
      '<label>班级名称</label>' +
      '<input type="text" id="modal-class-name" placeholder="请输入班级名称" maxlength="30">' +
      '</div>';

    var footer = '<button class="btn-primary" id="modal-confirm-class">创建</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('新建班级', body, footer);

    setTimeout(function () {
      document.getElementById('modal-confirm-class').onclick = function () {
        var name = document.getElementById('modal-class-name').value.trim();
        if (!name) { showToast('请输入班级名称', 'warning'); return; }
        if (name.length > 30) { showToast('名称不能超过30个字符', 'warning'); return; }

        var cls = createClass(name);
        appData.classes[cls.id] = cls;
        appData.currentClassId = cls.id;
        saveData();
        renderClassSelect();
        hideModal();
        showToast('班级"' + name + '"已创建！', 'success');
        renderCurrentView();
      };
    }, 100);
  }

  function showManageClassModal() {
    var classes = Object.values(appData.classes);
    var body = '<div class="batch-student-list">' +
      classes.map(function (cls) {
        var count = Object.keys(cls.students).length;
        return '<div class="batch-student-item" style="justify-content:space-between">' +
          '<span>' + escapeHtml(cls.name) + ' (' + count + '人)</span>' +
          (classes.length > 1 ? '<button class="btn-sm btn-danger btn-del-class" data-id="' + cls.id + '">删除</button>' : '') +
          '</div>';
      }).join('') +
      '</div>';

    showModal('管理班级', body, '');

    setTimeout(function () {
      document.querySelectorAll('.btn-del-class').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.dataset.id;
          if (Object.keys(appData.classes).length <= 1) {
            showToast('至少保留一个班级', 'warning');
            return;
          }
          if (!confirm('确定删除该班级及所有学生数据？此操作不可恢复！')) return;
          delete appData.classes[id];
          if (appData.currentClassId === id) {
            appData.currentClassId = Object.keys(appData.classes)[0];
          }
          saveData();
          renderClassSelect();
          hideModal();
          showToast('班级已删除', 'info');
          renderCurrentView();
        };
      });
    }, 50);
  }

  function showAddRewardModal() {
    var body = '<div class="modal-form-group"><label>奖品名称</label>' +
      '<input type="text" id="modal-reward-name" placeholder="如：免作业卡" maxlength="20"></div>' +
      '<div class="modal-form-group"><label>所需积分</label>' +
      '<input type="number" id="modal-reward-cost" value="20" min="1" max="9999" class="input-number" style="width:100%"></div>' +
      '<div class="modal-form-group"><label>图标（emoji）</label>' +
      '<input type="text" id="modal-reward-icon" value="🎁" maxlength="2" style="width:100%"></div>' +
      '<div class="modal-form-group"><label>描述</label>' +
      '<input type="text" id="modal-reward-desc" placeholder="奖品说明" maxlength="50" style="width:100%"></div>';

    var footer = '<button class="btn-primary" id="modal-confirm-reward">添加</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('添加奖品', body, footer);

    setTimeout(function () {
      document.getElementById('modal-confirm-reward').onclick = function () {
        var name = document.getElementById('modal-reward-name').value.trim();
        var cost = parseInt(document.getElementById('modal-reward-cost').value);
        var icon = document.getElementById('modal-reward-icon').value.trim() || '🎁';
        var desc = document.getElementById('modal-reward-desc').value.trim();

        if (!name) { showToast('请输入奖品名称', 'warning'); return; }
        if (!cost || cost < 1) { showToast('积分必须大于0', 'warning'); return; }

        var cls = getCurrentClass();
        cls.rewards.push({ id: generateId(), name: name, cost: cost, icon: icon, desc: desc });
        saveData();
        hideModal();
        showToast('奖品已添加！', 'success');
        renderShop();
      };
    }, 100);
  }

  function showRedeemModal(rewardId) {
    var cls = getCurrentClass();
    var reward = cls.rewards.find(function (r) { return r.id === rewardId; });
    if (!reward) return;

    var students = getStudentsArray().filter(function (s) { return s.points >= reward.cost; });
    if (students.length === 0) {
      showToast('没有学生有足够积分兑换此奖品', 'warning');
      return;
    }

    var body = '<p style="margin-bottom:12px;color:var(--text-secondary)">' +
      escapeHtml(reward.name) + ' - ' + reward.cost + '积分</p>' +
      '<div class="batch-student-list">' +
      students.map(function (s) {
        return '<div class="batch-student-item">' +
          '<label><input type="radio" name="redeem-student" value="' + s.id + '"> ' +
          escapeHtml(s.name) + ' (' + s.points + '分)</label></div>';
      }).join('') +
      '</div>';

    var footer = '<button class="btn-primary" id="modal-confirm-redeem">确认兑换</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('兑换奖品', body, footer);

    setTimeout(function () {
      document.getElementById('modal-confirm-redeem').onclick = function () {
        var selected = document.querySelector('input[name="redeem-student"]:checked');
        if (!selected) { showToast('请选择学生', 'warning'); return; }

        var student = cls.students[selected.value];
        if (!student || student.points < reward.cost) {
          showToast('积分不足', 'warning');
          return;
        }

        student.points -= reward.cost;
        student.redeemedRewards = student.redeemedRewards || [];
        student.redeemedRewards.push({
          rewardName: reward.name,
          cost: reward.cost,
          timestamp: Date.now()
        });
        saveData();
        hideModal();
        showToast(student.name + ' 成功兑换了 ' + reward.name + '！', 'success');
        renderCurrentView();
      };
    }, 100);
  }

  function showRandomResult() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = Object.values(cls.students);
    if (students.length === 0) { showToast('暂无学生', 'warning'); return; }

    var mode = document.querySelector('input[name="random-mode"]:checked').value;
    var result = document.getElementById('random-result');
    result.textContent = '🎲...';

    setTimeout(function () {
      if (mode === 'single') {
        var s = students[Math.floor(Math.random() * students.length)];
        result.textContent = s.name;
        showToast('抽中了 ' + s.name + '！', 'info');
      } else if (mode === 'multi') {
        var count = parseInt(document.getElementById('random-count').value) || 3;
        count = Math.min(count, students.length);
        var shuffled = students.slice().sort(function () { return Math.random() - 0.5; });
        result.textContent = shuffled.slice(0, count).map(function (s) { return s.name; }).join('、');
      } else {
        var groupSize = parseInt(document.getElementById('random-count').value) || 3;
        var shuffled = students.slice().sort(function () { return Math.random() - 0.5; });
        var groups = [];
        for (var i = 0; i < shuffled.length; i += groupSize) {
          groups.push(shuffled.slice(i, i + groupSize).map(function (s) { return s.name; }).join('、'));
        }
        result.innerHTML = groups.map(function (g, idx) {
          return '<div style="font-size:0.9rem;margin:4px 0">第' + (idx + 1) + '组：' + g + '</div>';
        }).join('');
      }
    }, 500);
  }

  function startTimer() {
    var minutes = parseInt(document.getElementById('timer-minutes').value) || 5;
    var totalSeconds = minutes * 60;
    var display = document.getElementById('timer-display');
    var startBtn = document.getElementById('btn-timer-start');

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      startBtn.textContent = '开始';
      return;
    }

    startBtn.textContent = '暂停';
    timerInterval = setInterval(function () {
      totalSeconds--;
      if (totalSeconds <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        startBtn.textContent = '开始';
        display.textContent = '00:00';
        showToast('⏱ 时间到！', 'warning');
        return;
      }
      var m = Math.floor(totalSeconds / 60);
      var s = totalSeconds % 60;
      display.textContent = pad(m) + ':' + pad(s);
    }, 1000);
  }

  function resetTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    var minutes = parseInt(document.getElementById('timer-minutes').value) || 5;
    document.getElementById('timer-display').textContent = pad(minutes) + ':00';
    document.getElementById('btn-timer-start').textContent = '开始';
  }

  function showAttendanceModal() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();

    var body = '<p style="margin-bottom:12px;color:var(--text-secondary)">点击学生标记出勤状态</p>' +
      '<div class="checkbox-all"><label><input type="checkbox" id="attendance-all" checked> 全部到齐</label></div>' +
      '<div class="batch-student-list" id="attendance-list">' +
      students.map(function (s) {
        return '<div class="batch-student-item">' +
          '<label><input type="checkbox" class="attendance-check" value="' + s.id + '" checked> ' +
          escapeHtml(s.name) + '</label></div>';
      }).join('') +
      '</div>';

    var footer = '<button class="btn-primary" id="modal-confirm-attendance">确认考勤</button>' +
      '<button class="btn-secondary" onclick="document.getElementById(\'modal-overlay\').classList.remove(\'active\')">取消</button>';

    showModal('电子考勤', body, footer);

    setTimeout(function () {
      document.getElementById('attendance-all').onchange = function () {
        var checked = this.checked;
        document.querySelectorAll('.attendance-check').forEach(function (cb) { cb.checked = checked; });
      };

      document.getElementById('modal-confirm-attendance').onclick = function () {
        var present = document.querySelectorAll('.attendance-check:checked');
        var absent = document.querySelectorAll('.attendance-check:not(:checked)');
        var attendanceBehavior = cls.behaviors.positive.find(function (b) { return b.name === '遵守纪律'; });

        present.forEach(function (cb) {
          if (attendanceBehavior) {
            addPoints(cb.value, attendanceBehavior.id, true);
          }
        });

        var absentBehavior = cls.behaviors.negative.find(function (b) { return b.name === '旷课'; });
        absent.forEach(function (cb) {
          if (absentBehavior) {
            addPoints(cb.value, absentBehavior.id, false);
          }
        });

        hideModal();
        showToast('考勤完成！出勤 ' + present.length + ' 人，缺勤 ' + absent.length + ' 人', 'success');
        renderCurrentView();
      };
    }, 100);
  }

  function exportJSON() {
    var data = JSON.stringify(appData, null, 2);
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '宠物学园_备份_' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('备份已导出！', 'success');
  }

  function importJSON(file) {
    var reader = new FileReader();
    reader.onload = function (e) {
      try {
        var data = JSON.parse(e.target.result);
        if (!data.version || !data.classes) {
          showToast('无效的备份文件', 'error');
          return;
        }
        if (!confirm('导入将覆盖当前所有数据，确定继续吗？')) return;
        appData = migrateData(data);
        saveData();
        renderClassSelect();
        renderCurrentView();
        showToast('数据导入成功！', 'success');
      } catch (err) {
        showToast('文件解析失败', 'error');
      }
    };
    reader.readAsText(file);
  }

  function exportCSV() {
    var cls = getCurrentClass();
    if (!cls) return;
    var students = getStudentsArray();
    var header = '姓名,积分,等级,经验值,宠物心情\n';
    var rows = students.map(function (s) {
      var stage = getPetStage(s.pet.experience);
      return s.name + ',' + s.points + ',' + PET_STAGES[stage].name + ',' + s.pet.experience + ',' + Math.round(s.pet.mood);
    }).join('\n');
    var blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = cls.name + '_数据_' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV已导出！', 'success');
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function init() {
    appData = loadData();
    renderClassSelect();
    switchView('dashboard');

    moodTimer = setInterval(decayMoods, 60000);

    document.querySelectorAll('.nav-item').forEach(function (item) {
      item.addEventListener('click', function () {
        switchView(this.dataset.view);
      });
    });

    document.getElementById('class-select').addEventListener('change', function () {
      appData.currentClassId = this.value;
      saveData();
      renderCurrentView();
    });

    document.getElementById('btn-add-class').addEventListener('click', showAddClassModal);
    document.getElementById('btn-manage-class').addEventListener('click', showManageClassModal);
    document.getElementById('btn-add-student').addEventListener('click', showAddStudentModal);
    document.getElementById('btn-batch-add').addEventListener('click', showBatchAddModal);
    document.getElementById('btn-export-json').addEventListener('click', exportJSON);
    document.getElementById('btn-import-json').addEventListener('click', function () {
      document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', function () {
      if (this.files[0]) importJSON(this.files[0]);
      this.value = '';
    });

    document.getElementById('modal-close').addEventListener('click', hideModal);
    document.getElementById('modal-overlay').addEventListener('click', function (e) {
      if (e.target === this) hideModal();
    });

    document.getElementById('search-student').addEventListener('input', renderStudentGrid);
    document.getElementById('filter-level').addEventListener('change', renderStudentGrid);
    document.getElementById('search-pet').addEventListener('input', renderPetGrid);
    document.getElementById('leaderboard-type').addEventListener('change', renderLeaderboard);

    document.addEventListener('click', function (e) {
      var target = e.target.closest('.btn-add-pts');
      if (target) { showPointsModal(target.dataset.id, true); return; }

      target = e.target.closest('.btn-sub-pts');
      if (target) { showPointsModal(target.dataset.id, false); return; }

      target = e.target.closest('.btn-del-student');
      if (target) {
        var cls = getCurrentClass();
        var student = cls.students[target.dataset.id];
        if (student && confirm('确定删除学生"' + student.name + '"？此操作不可恢复！')) {
          delete cls.students[target.dataset.id];
          saveData();
          showToast('学生已删除', 'info');
          renderCurrentView();
        }
        return;
      }

      target = e.target.closest('.pet-interact-btn');
      if (target) { interactPet(target.dataset.id, target.dataset.type); return; }

      target = e.target.closest('.btn-redeem');
      if (target) { showRedeemModal(target.dataset.id); return; }

      target = e.target.closest('.btn-del-reward');
      if (target) {
        var cls2 = getCurrentClass();
        cls2.rewards = cls2.rewards.filter(function (r) { return r.id !== target.dataset.id; });
        saveData();
        showToast('奖品已删除', 'info');
        renderShop();
        return;
      }

      target = e.target.closest('.btn-remove');
      if (target) {
        var cls3 = getCurrentClass();
        var type = target.dataset.type;
        var id = target.dataset.id;
        cls3.behaviors[type] = cls3.behaviors[type].filter(function (b) { return b.id !== id; });
        saveData();
        renderSettings();
        return;
      }
    });

    document.getElementById('btn-add-positive').addEventListener('click', function () {
      var name = document.getElementById('new-positive-name').value.trim();
      var points = parseInt(document.getElementById('new-positive-points').value) || 1;
      var icon = document.getElementById('new-positive-icon').value.trim() || '👍';
      if (!name) { showToast('请输入行为名称', 'warning'); return; }
      var cls = getCurrentClass();
      cls.behaviors.positive.push({ id: generateId(), name: name, points: points, icon: icon });
      saveData();
      document.getElementById('new-positive-name').value = '';
      renderSettings();
      showToast('加分项已添加', 'success');
    });

    document.getElementById('btn-add-negative').addEventListener('click', function () {
      var name = document.getElementById('new-negative-name').value.trim();
      var points = parseInt(document.getElementById('new-negative-points').value) || 1;
      var icon = document.getElementById('new-negative-icon').value.trim() || '👎';
      if (!name) { showToast('请输入行为名称', 'warning'); return; }
      var cls = getCurrentClass();
      cls.behaviors.negative.push({ id: generateId(), name: name, points: points, icon: icon });
      saveData();
      document.getElementById('new-negative-name').value = '';
      renderSettings();
      showToast('减分项已添加', 'success');
    });

    document.getElementById('btn-save-settings').addEventListener('click', function () {
      var cls = getCurrentClass();
      cls.settings.petRiskMode = document.getElementById('pet-risk-mode').value;
      cls.settings.petAdoptMode = document.getElementById('pet-adopt-mode').value;
      cls.settings.moodDecayRate = parseInt(document.getElementById('mood-decay-rate').value) || 2;
      cls.settings.historyLimit = parseInt(document.getElementById('history-limit').value) || 500;
      saveData();
      showToast('设置已保存！', 'success');
    });

    document.getElementById('btn-clear-data').addEventListener('click', function () {
      if (!confirm('确定清除所有数据？此操作不可恢复！建议先导出备份。')) return;
      if (!confirm('再次确认：所有班级、学生、宠物数据将被删除！')) return;
      localStorage.removeItem(STORAGE_KEY);
      appData = createDefaultData();
      saveData();
      renderClassSelect();
      renderCurrentView();
      showToast('所有数据已清除', 'info');
    });

    document.getElementById('btn-random-start').addEventListener('click', showRandomResult);

    document.querySelectorAll('input[name="random-mode"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        var group = document.getElementById('random-count-group');
        group.style.display = (this.value === 'multi' || this.value === 'group') ? 'block' : 'none';
      });
    });

    document.getElementById('btn-timer-start').addEventListener('click', startTimer);
    document.getElementById('btn-timer-reset').addEventListener('click', resetTimer);
    document.getElementById('btn-batch-points').addEventListener('click', showBatchPointsModal);
    document.getElementById('btn-attendance').addEventListener('click', showAttendanceModal);
    document.getElementById('btn-add-reward').addEventListener('click', showAddRewardModal);

    document.getElementById('hamburger-btn').addEventListener('click', function () {
      document.getElementById('sidebar').classList.toggle('open');
    });
    document.getElementById('sidebar-close').addEventListener('click', function () {
      document.getElementById('sidebar').classList.remove('open');
    });

    document.getElementById('mr-start-btn').addEventListener('click', startMorningReading);
    document.getElementById('mr-db-threshold').addEventListener('input', function () {
      document.getElementById('mr-db-threshold-val').textContent = this.value + ' dB';
    });
    document.getElementById('mr-check-btn').addEventListener('click', function () {
      if (mrState.isRolling) { stopRollingCheck(); }
      else { startRollingCheck(); }
    });
    document.getElementById('mr-pause-btn').addEventListener('click', function () {
      mrState.isPaused = !mrState.isPaused;
      document.getElementById('mr-pause-btn').textContent = mrState.isPaused ? '▶ 继续' : '⏸ 暂停';
    });
    document.getElementById('mr-end-btn').addEventListener('click', endMorningReading);

    document.querySelectorAll('.mr-score-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var score = parseInt(btn.dataset.score);
        scoreCheckedStudent(score);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && mrState.isRolling) {
        e.preventDefault();
        stopRollingCheck();
      }
    });

    var batchBehaviorSelect = document.getElementById('batch-behavior');
    function updateBatchBehaviorSelect() {
      var cls = getCurrentClass();
      if (!cls) return;
      batchBehaviorSelect.innerHTML = cls.behaviors.positive.map(function (b) {
        return '<option value="' + b.id + '" data-positive="true">' + b.icon + ' ' + b.name + ' (+' + b.points + ')</option>';
      }).concat(cls.behaviors.negative.map(function (b) {
        return '<option value="' + b.id + '" data-positive="false">' + b.icon + ' ' + b.name + ' (-' + b.points + ')</option>';
      })).join('');
    }
    updateBatchBehaviorSelect();

    var origSwitchView = switchView;
    switchView = function (viewName) {
      origSwitchView(viewName);
      if (viewName === 'tools') updateBatchBehaviorSelect();
    };

    CloudSync.init();

    var bindRoomBtn = document.getElementById('btn-bind-room');
    if (bindRoomBtn) {
      bindRoomBtn.addEventListener('click', function () {
        var code = prompt('请输入教室码（6位字母/数字）：');
        if (code && code.length === 6) {
          CloudSync.bindRoomCode(code.toUpperCase());
        } else if (code) {
          showToast('教室码必须为6位', 'warning');
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function renderMorningReadingSetup() {
    var mr = appData.morningReading;
    if (!mr) {
      appData.morningReading = { duration: 20, scrollSpeed: 3, scrollText: '', history: [], dbThreshold: 40, quietDuration: 5 };
      mr = appData.morningReading;
      saveData();
    }
    document.getElementById('mr-duration').value = mr.duration || 20;
    document.getElementById('mr-scroll-text').value = mr.scrollText || '';
    document.getElementById('mr-scroll-speed').value = mr.scrollSpeed || 3;
    document.getElementById('mr-db-threshold').value = mr.dbThreshold || 40;
    document.getElementById('mr-db-threshold-val').textContent = (mr.dbThreshold || 40) + ' dB';
    document.getElementById('mr-quiet-duration').value = mr.quietDuration || 5;
    renderMorningReadingHistory();
  }

  function renderMorningReadingHistory() {
    var mr = appData.morningReading;
    var list = document.getElementById('mr-history-list');
    if (!list) return;

    if (!mr.history || mr.history.length === 0) {
      list.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem">暂无早读记录</p>';
      return;
    }

    list.innerHTML = mr.history.slice(0, 10).map(function (h) {
      return '<div class="mr-history-item">' +
        '<div class="mr-history-date">' + escapeHtml(h.date) + '</div>' +
        '<div class="mr-history-detail">能量 ' + h.energy + '% · 抽查 ' + h.checkedCount + '人 · 总加分 ' + h.totalScore + '</div>' +
        (h.starStudent ? '<div class="mr-history-star">🌟 早读之星：' + escapeHtml(h.starStudent) + '</div>' : '') +
        '</div>';
    }).join('');
  }

  function StarField(canvasId) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var stars = [];
    var shootingStars = [];
    var animId = null;
    var self = this;

    function resize() {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    }

    function init() {
      resize();
      stars = [];
      for (var i = 0; i < 200; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.5 + 0.3,
          alpha: Math.random() * 0.8 + 0.2,
          twinkleSpeed: Math.random() * 0.02 + 0.005,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    function addShootingStar() {
      if (Math.random() < 0.02) {
        shootingStars.push({
          x: Math.random() * canvas.width,
          y: 0,
          len: Math.random() * 80 + 40,
          speed: Math.random() * 4 + 3,
          angle: Math.PI / 4 + Math.random() * 0.3,
          alpha: 1,
          life: 1
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      var time = Date.now() * 0.001;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = s.alpha * (0.6 + 0.4 * Math.sin(time * s.twinkleSpeed * 60 + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
        ctx.fill();
      }

      addShootingStar();
      for (var j = shootingStars.length - 1; j >= 0; j--) {
        var ss = shootingStars[j];
        ss.x += Math.cos(ss.angle) * ss.speed;
        ss.y += Math.sin(ss.angle) * ss.speed;
        ss.life -= 0.015;
        ss.alpha = ss.life;

        if (ss.life <= 0) {
          shootingStars.splice(j, 1);
          continue;
        }

        var grad = ctx.createLinearGradient(
          ss.x, ss.y,
          ss.x - Math.cos(ss.angle) * ss.len,
          ss.y - Math.sin(ss.angle) * ss.len
        );
        grad.addColorStop(0, 'rgba(255,255,255,' + ss.alpha + ')');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(
          ss.x - Math.cos(ss.angle) * ss.len,
          ss.y - Math.sin(ss.angle) * ss.len
        );
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      animId = requestAnimationFrame(draw);
    }

    this.start = function () {
      init();
      draw();
      window.addEventListener('resize', resize);
    };

    this.stop = function () {
      if (animId) cancelAnimationFrame(animId);
      animId = null;
      window.removeEventListener('resize', resize);
    };
  }

  function ParticleSystem(canvasId) {
    var canvas = document.getElementById(canvasId);
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var animId = null;

    function resize() {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    }

    function createParticle(x, y, opts) {
      var defaults = {
        x: x || Math.random() * canvas.width,
        y: y || Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2 - 1,
        r: Math.random() * 3 + 1,
        color: ['#fbbf24', '#ef4444', '#10b981', '#3b82f6', '#8b5cf6'][Math.floor(Math.random() * 5)],
        alpha: 1,
        decay: Math.random() * 0.01 + 0.005,
        gravity: 0.02
      };
      for (var k in opts) { defaults[k] = opts[k]; }
      return defaults;
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(draw);
    }

    this.start = function () {
      resize();
      draw();
      window.addEventListener('resize', resize);
    };

    this.stop = function () {
      if (animId) cancelAnimationFrame(animId);
      animId = null;
      particles = [];
      window.removeEventListener('resize', resize);
    };

    this.burst = function (count) {
      var cx = canvas.width / 2;
      var cy = canvas.height / 2;
      for (var i = 0; i < (count || 50); i++) {
        var angle = Math.random() * Math.PI * 2;
        var speed = Math.random() * 5 + 2;
        particles.push(createParticle(cx, cy, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: Math.random() * 4 + 1,
          decay: Math.random() * 0.008 + 0.003,
          gravity: 0.03
        }));
      }
    };

    this.emit = function (x, y, count) {
      for (var i = 0; i < (count || 5); i++) {
        particles.push(createParticle(x, y, {
          vx: (Math.random() - 0.5) * 3,
          vy: -Math.random() * 3 - 1,
          r: Math.random() * 2 + 0.5,
          decay: Math.random() * 0.015 + 0.005,
          gravity: 0.05
        }));
      }
    };
  }

  function startMorningReading() {
    var cls = getCurrentClass();
    if (!cls) { showToast('请先选择班级', 'warning'); return; }
    var students = Object.values(cls.students);
    if (students.length === 0) { showToast('请先添加学生', 'warning'); return; }

    var duration = parseInt(document.getElementById('mr-duration').value);
    var scrollText = document.getElementById('mr-scroll-text').value.trim();
    var scrollSpeed = parseInt(document.getElementById('mr-scroll-speed').value);
    var dbThreshold = parseInt(document.getElementById('mr-db-threshold').value);
    var quietDuration = parseInt(document.getElementById('mr-quiet-duration').value);

    appData.morningReading.duration = duration;
    appData.morningReading.scrollSpeed = scrollSpeed;
    appData.morningReading.scrollText = scrollText;
    appData.morningReading.dbThreshold = dbThreshold;
    appData.morningReading.quietDuration = quietDuration;
    saveData();

    mrState.isRunning = true;
    mrState.isPaused = false;
    mrState.isRolling = false;
    mrState.timeLeft = duration * 60;
    mrState.energy = 0;
    mrState.totalScore = 0;
    mrState.checkedStudents = [];
    mrState.starStudent = null;
    mrState.records = [];
    mrState.currentDb = 0;
    mrState.quietSince = null;
    mrState.dbThreshold = dbThreshold;
    mrState.quietDuration = quietDuration;
    mrState.lastScoreTime = {};

    if (scrollText) {
      var display = document.getElementById('mr-scroll-text-display');
      display.textContent = scrollText;
      display.style.fontSize = '';
      display.style.opacity = '';
      var speedMap = { 1: 60, 2: 45, 3: 30, 4: 20, 5: 12 };
      var dur = speedMap[scrollSpeed] || 30;
      display.style.setProperty('--scroll-duration', dur + 's');
      display.style.animationDuration = dur + 's';
    } else {
      var displayEl = document.getElementById('mr-scroll-text-display');
      displayEl.textContent = '请先设置早读内容';
      displayEl.style.animationDuration = '0s';
      displayEl.style.transform = 'translateY(0)';
      displayEl.style.fontSize = '32px';
      displayEl.style.opacity = '0.5';
    }

    document.getElementById('mr-setup').style.display = 'none';
    document.getElementById('mr-screen').style.display = 'flex';
    document.getElementById('sidebar').style.display = 'none';
    document.getElementById('hamburger-btn').style.display = 'none';

    mrState.starfield = new StarField('mr-starfield');
    mrState.starfield.start();
    mrState.particles = new ParticleSystem('mr-particles');
    mrState.particles.start();

    Object.values(cls.students).forEach(function (s) {
      if (s.morningReading) {
        s.morningReading.checkedToday = false;
        s.morningReading.todayScore = 0;
      }
    });
    saveData();

    updateMrTimerDisplay();
    updateMrEnergyDisplay();
    updateMrThresholdLine();

    initMicrophone();

    mrState.timerId = setInterval(function () {
      if (!mrState.isPaused) {
        mrState.timeLeft--;
        updateMrTimerDisplay();
        if (mrState.timeLeft <= 0) endMorningReading();
      }
    }, 1000);
  }

  function startRollingCheck() {
    if (mrState.isRolling) return;
    var cls = getCurrentClass();
    if (!cls) return;
    var students = Object.values(cls.students);
    if (students.length === 0) { showToast('没有学生', 'warning'); return; }

    var unchecked = students.filter(function (s) {
      return !mrState.checkedStudents.includes(s.id);
    });

    if (unchecked.length === 0) {
      showToast('所有学生都已抽查完毕！', 'info');
      return;
    }

    mrState.isRolling = true;
    var nameEl = document.getElementById('mr-rolling-name');
    var checkArea = document.getElementById('mr-check-area');
    var checkBtns = document.getElementById('mr-check-buttons');

    checkArea.style.display = 'block';
    checkBtns.style.display = 'none';
    nameEl.classList.add('rolling');
    nameEl.classList.remove('stopped');

    document.getElementById('mr-check-btn').textContent = '⏹ 停止';

    mrState.rollTimerId = setInterval(function () {
      var rand = unchecked[Math.floor(Math.random() * unchecked.length)];
      nameEl.textContent = rand.name;
    }, 50);
  }

  function stopRollingCheck() {
    if (!mrState.isRolling) return;
    clearInterval(mrState.rollTimerId);
    mrState.isRolling = false;

    var nameEl = document.getElementById('mr-rolling-name');
    var checkBtns = document.getElementById('mr-check-buttons');

    nameEl.classList.remove('rolling');
    nameEl.classList.add('stopped');
    checkBtns.style.display = 'flex';

    document.getElementById('mr-check-btn').textContent = '🎯 随机抽查';
  }

  function scoreCheckedStudent(score) {
    var nameEl = document.getElementById('mr-rolling-name');
    var studentName = nameEl.textContent;
    var cls = getCurrentClass();
    if (!cls) return;

    var student = Object.values(cls.students).find(function (s) { return s.name === studentName; });
    if (!student) return;

    var now = Date.now();
    var lastTime = mrState.lastScoreTime[student.id] || 0;
    if (now - lastTime < mrState.scoreCooldown) {
      var remaining = Math.ceil((mrState.scoreCooldown - (now - lastTime)) / 1000);
      showToast('操作过快，请等待 ' + remaining + ' 秒', 'warning');
      return;
    }
    mrState.lastScoreTime[student.id] = now;

    if (score > 0) {
      var recentCount = mrState.records.filter(function (r) {
        return r.name === studentName && r.score > 0 && (now - r.time) < 60000;
      }).length;
      var decay = Math.max(0.3, 1 - recentCount * 0.15);
      score = Math.max(1, Math.round(score * decay));
    }

    mrState.checkedStudents.push(student.id);
    mrState.records.push({
      name: studentName,
      score: score,
      time: now
    });

    if (score > 0) {
      mrState.energy = Math.min(100, mrState.energy + 5);
      mrState.totalScore += score;
    } else {
      mrState.energy = Math.max(0, mrState.energy - 3);
    }

    if (!mrState.starStudent || score > (mrState.starStudent.score || 0)) {
      mrState.starStudent = { name: studentName, score: score };
    }

    if (student.morningReading) {
      student.morningReading.checkedToday = true;
      student.morningReading.todayScore += score;
    }

    var positiveBehaviors = cls.behaviors.positive;
    var negativeBehaviors = cls.behaviors.negative;

    if (score > 0) {
      var behavior = positiveBehaviors.find(function (b) { return b.name === '认真听讲'; }) || positiveBehaviors[0];
      if (behavior) {
        addPoints(student.id, behavior.id, true);
      }
    } else if (score < 0) {
      var negBehavior = negativeBehaviors.find(function (b) { return b.name === '不认真听讲'; }) || negativeBehaviors[0];
      if (negBehavior) {
        addPoints(student.id, negBehavior.id, false);
      }
    }

    updateMrEnergyDisplay();

    document.getElementById('mr-check-area').style.display = 'none';
    showToast(studentName + ' ' + (score > 0 ? '+' : '') + score + '分', score > 0 ? 'success' : 'error');
  }

  function endMorningReading() {
    clearInterval(mrState.timerId);
    mrState.isRunning = false;
    mrState.isPaused = false;
    cleanupMicrophone();

    if (mrState.starfield) { mrState.starfield.stop(); mrState.starfield = null; }
    if (mrState.particles) { mrState.particles.stop(); mrState.particles = null; }

    var today = new Date().toISOString().split('T')[0];
    appData.morningReading.history.unshift({
      date: today,
      classId: appData.currentClassId,
      energy: mrState.energy,
      checkedCount: mrState.checkedStudents.length,
      starStudent: mrState.starStudent ? mrState.starStudent.name : '',
      totalScore: mrState.totalScore,
      duration: parseInt(document.getElementById('mr-duration').value),
      records: mrState.records
    });

    if (appData.morningReading.history.length > 50) {
      appData.morningReading.history = appData.morningReading.history.slice(0, 50);
    }

    updateMorningReadingStreak();
    saveData();

    showLaunchAnimation();
  }

  function showLaunchAnimation() {
    var overlay = document.getElementById('mr-launch-overlay');
    var title = document.getElementById('mr-launch-title');
    var subtitle = document.getElementById('mr-launch-subtitle');
    var flash = document.getElementById('mr-screen-flash');

    if (mrState.energy >= 90) {
      title.textContent = '柯基冲出地球！';
      subtitle.textContent = '全班早读能量已满！太棒了！';
    } else if (mrState.energy >= 70) {
      title.textContent = '柯基飞上云霄！';
      subtitle.textContent = '早读能量充足，继续加油！';
    } else if (mrState.energy >= 50) {
      title.textContent = '柯基升空了！';
      subtitle.textContent = '能量过半，下次更努力！';
    } else if (mrState.energy >= 30) {
      title.textContent = '柯基跑起来了！';
      subtitle.textContent = '还需要更多能量才能起飞哦';
    } else {
      title.textContent = '柯基还没准备好...';
      subtitle.textContent = '下次早读要更认真哦！';
    }

    overlay.style.display = 'flex';

    mrState.launchParticles = new ParticleSystem('mr-launch-particles');
    mrState.launchParticles.start();
    mrState.launchParticles.burst(80);

    setTimeout(function () {
      if (flash) {
        flash.classList.add('flash');
        setTimeout(function () { flash.classList.remove('flash'); }, 800);
      }
    }, 300);

    setTimeout(function () {
      overlay.style.display = 'none';
      if (mrState.launchParticles) { mrState.launchParticles.stop(); mrState.launchParticles = null; }
      document.getElementById('mr-screen').style.display = 'none';
      document.getElementById('mr-setup').style.display = 'block';
      document.getElementById('sidebar').style.display = '';
      document.getElementById('hamburger-btn').style.display = '';
      document.getElementById('mr-check-area').style.display = 'none';
      renderMorningReadingHistory();
    }, 5000);
  }

  function updateMrTimerDisplay() {
    var min = Math.floor(mrState.timeLeft / 60);
    var sec = mrState.timeLeft % 60;
    document.getElementById('mr-timer').textContent = pad(min) + ':' + pad(sec);
  }

  function updateMrEnergyDisplay() {
    document.getElementById('mr-energy-fill').style.width = mrState.energy + '%';
    document.getElementById('mr-energy-value').textContent = mrState.energy + '%';

    var corgi = document.getElementById('mr-corgi');
    corgi.style.left = (5 + mrState.energy * 0.8) + '%';

    var rocket = document.getElementById('mr-rocket');
    rocket.style.opacity = 0.3 + mrState.energy * 0.007;

    var flame = document.getElementById('mr-flame-container');
    if (flame) {
      flame.style.opacity = mrState.energy > 30 ? Math.min(1, (mrState.energy - 30) / 40) : 0;
    }

    var nodes = document.querySelectorAll('.mr-energy-node');
    nodes.forEach(function (node) {
      var pct = parseInt(node.querySelector('span').textContent);
      if (mrState.energy >= pct) {
        node.classList.add('active');
      } else {
        node.classList.remove('active');
      }
    });
  }

  function initMicrophone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('浏览器不支持麦克风，分贝检测不可用', 'warning');
      return;
    }

    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then(function (stream) {
        mrState.micStream = stream;
        mrState.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        mrState.analyser = mrState.audioCtx.createAnalyser();
        mrState.analyser.fftSize = 2048;
        mrState.analyser.smoothingTimeConstant = 0.8;

        var source = mrState.audioCtx.createMediaStreamSource(stream);
        source.connect(mrState.analyser);

        startDbMonitor();
        showToast('🎤 麦克风已开启，分贝检测运行中', 'success');
      })
      .catch(function (err) {
        showToast('无法访问麦克风：' + err.message, 'warning');
      });
  }

  function cleanupMicrophone() {
    if (mrState.dbMonitorId) {
      clearInterval(mrState.dbMonitorId);
      mrState.dbMonitorId = null;
    }
    if (mrState.micStream) {
      mrState.micStream.getTracks().forEach(function (t) { t.stop(); });
      mrState.micStream = null;
    }
    if (mrState.audioCtx) {
      mrState.audioCtx.close();
      mrState.audioCtx = null;
    }
    mrState.analyser = null;
  }

  function startDbMonitor() {
    var bufferLength = mrState.analyser.fftSize;
    var dataArray = new Float32Array(bufferLength);

    mrState.dbMonitorId = setInterval(function () {
      if (!mrState.isRunning || mrState.isPaused) return;
      if (!mrState.analyser) return;

      mrState.analyser.getFloatTimeDomainData(dataArray);

      var sumSquares = 0;
      for (var i = 0; i < bufferLength; i++) {
        sumSquares += dataArray[i] * dataArray[i];
      }
      var rms = Math.sqrt(sumSquares / bufferLength);

      var db = 20 * Math.log10(Math.max(rms, 1e-10));
      db = Math.max(0, Math.min(100, db + 60));

      mrState.currentDb = Math.round(db * 10) / 10;
      updateDbDisplay(db);

      if (db >= mrState.dbThreshold) {
        mrState.quietSince = null;
        var gain = Math.min(2, (db - mrState.dbThreshold) / 30);
        mrState.energy = Math.min(100, mrState.energy + gain * 0.3);
        updateMrEnergyDisplay();
      } else {
        if (!mrState.quietSince) {
          mrState.quietSince = Date.now();
        } else {
          var quietMs = Date.now() - mrState.quietSince;
          var quietThresholdMs = mrState.quietDuration * 1000;
          if (quietMs >= quietThresholdMs) {
            var decay = 0.5 + (quietMs - quietThresholdMs) / 10000;
            mrState.energy = Math.max(0, mrState.energy - decay * 0.3);
            updateMrEnergyDisplay();
          }
        }
      }
    }, 200);
  }

  function updateDbDisplay(db) {
    var dbEl = document.getElementById('mr-db-value');
    var fillEl = document.getElementById('mr-db-fill');
    if (!dbEl || !fillEl) return;

    dbEl.textContent = Math.round(db) + ' dB';

    var pct = Math.max(0, Math.min(100, db));
    fillEl.style.width = pct + '%';

    if (db >= mrState.dbThreshold) {
      dbEl.className = 'mr-db-value loud';
      fillEl.style.background = 'linear-gradient(90deg, #10b981, #34d399)';
    } else {
      dbEl.className = 'mr-db-value quiet';
      fillEl.style.background = 'linear-gradient(90deg, #ef4444, #f87171)';
    }
  }

  function updateMrThresholdLine() {
    var line = document.getElementById('mr-db-threshold-line');
    if (!line) return;
    var pct = Math.max(0, Math.min(100, (mrState.dbThreshold / 100) * 100));
    line.style.left = pct + '%';
  }

  function updateMorningReadingStreak() {
    var today = new Date().toISOString().split('T')[0];
    var yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    var cls = getCurrentClass();
    if (!cls) return;

    Object.values(cls.students).forEach(function (s) {
      if (!s.morningReading) return;
      var mr = s.morningReading;
      if (mr.checkedToday) {
        if (mr.lastDate === today) return;
        mr.consecutiveDays = (mr.lastDate === yesterday) ? mr.consecutiveDays + 1 : 1;
        mr.lastDate = today;
        mr.totalDays++;

        if (mr.consecutiveDays > 0 && mr.consecutiveDays % 5 === 0) {
          var positiveBehaviors = cls.behaviors.positive;
          var behavior = positiveBehaviors[0];
          if (behavior) {
            for (var i = 0; i < mr.consecutiveDays; i++) {
              addPoints(s.id, behavior.id, true);
            }
          }
          showToast(s.name + ' 连续早读' + mr.consecutiveDays + '天，奖励' + mr.consecutiveDays + '分！', 'success');
        }
      }
    });
    saveData();
  }
})();
