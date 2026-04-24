var App = {
  init: function() {
    if (typeof BalanceFlywheel !== 'undefined' && BalanceFlywheel.ensureUI) {
      BalanceFlywheel.ensureUI();
    }
    this.applyPriorityOrder();
    this.syncModuleWorkbenches();
    this.setupTabs();
    this.setupResize();
    this.setupCollapsible();
    this.setupAnalysisCollapsible();
    this.setupAnalysisTabs();
    this.setupEditableValueFields();
    this.setupWorkbenchControls();
    this.setupModuleToolStrips();

    if (typeof FourBar !== 'undefined') FourBar.init();
    if (typeof CrankSlider !== 'undefined') CrankSlider.init();
    if (typeof CamMech !== 'undefined') CamMech.init();
    if (typeof GearMesh !== 'undefined') GearMesh.init();
    if (typeof GearTrain !== 'undefined') GearTrain.init();
    if (typeof DOFCalc !== 'undefined') DOFCalc.init();
    if (typeof BalanceFlywheel !== 'undefined') BalanceFlywheel.init();

    this.setupCollapsible();
    this.setupEditableValueFields();

    var self = this;
    this.scheduleInitialRedraws();
  },

  syncModuleWorkbenches: function() {
    var configs = {
      'gear': {
        title: '齿轮啮合仿真',
        meta: [['当前模式', '齿廓啮合'], ['当前对象', '渐开线齿轮'], ['分析状态', '实时计算']],
        chartTitle: '接触齿对数变化图',
        legend: ['接触齿对数'],
        dataTitle: '啮合数据',
        notes: '用于观察渐开线齿轮的节圆、基圆、啮合线、接触齿对数及变位参数影响。'
      },
      'gear-train': {
        title: '轮系运动仿真',
        meta: [['当前模式', '轮系传动'], ['当前对象', '定轴 / 行星 / 复合'], ['分析状态', '实时计算']],
        chartTitle: '轮系参数图',
        legend: ['转速 / 传动比'],
        dataTitle: '轮系数据',
        notes: '用于分析定轴轮系、行星轮系和复合轮系的转速传递、方向关系与总传动比。'
      },
      'cam': {
        title: '凸轮机构仿真',
        meta: [['当前角度', '凸轮转角'], ['当前对象', '从动件运动'], ['当前模式', '运动规律分析']],
        chartTitle: '从动件运动规律',
        legend: ['位移 s', '速度 v', '加速度 a'],
        dataTitle: '凸轮数据',
        notes: '用于分析推程、远休止、回程以及压力角、基圆半径、滚子半径和 v/a/j 运动规律。'
      },
      'crank-slider': {
        title: '曲柄滑块仿真',
        meta: [['当前角度', '曲柄转角'], ['当前对象', '滑块运动'], ['当前模式', '运动分析']],
        chartTitle: '滑块运动曲线',
        legend: ['位移 s', '速度 v', '加速度 a'],
        dataTitle: '滑块数据',
        hasDead: true,
        notes: '用于观察曲柄滑块的行程、极位夹角、压力角、速度矢量和瞬心法分析。'
      },
      'dof': {
        title: '自由度计算画布',
        meta: [['当前工具', '选择'], ['计算公式', "F = 3n - 2PL - PH - F' + P''"], ['分析状态', '实时']],
        chartTitle: '自由度计算',
        legend: ['构件', '低副', '高副'],
        dataTitle: '计算数据',
        notes: '用于绘制机构简图并计算自由度，支持构件、运动副、局部自由度与虚约束识别。'
      }
    };

    Object.keys(configs).forEach(function(tab) {
      var panel = document.getElementById('panel-' + tab);
      if (!panel || panel.classList.contains('synced-workbench')) return;
      var layout = panel.querySelector('.layout');
      var canvasArea = panel.querySelector('.canvas-area');
      if (!layout || !canvasArea) return;

      var config = configs[tab];
      var canvas = canvasArea.querySelector('canvas');
      var controls = canvasArea.querySelector('.canvas-controls');
      var exports = canvasArea.querySelector('.canvas-exports');
      var analysisSource = panel.querySelector('.curves-area');
      var curveCanvas = analysisSource ? analysisSource.querySelector('canvas') : null;
      var dataRows = this.collectModuleRows(panel);
      panel.querySelectorAll('.sidebar .param-group').forEach(function(group, index) {
        if (index === 0) group.classList.add('is-primary');
      });

      var stage = document.createElement('section');
      stage.className = 'workspace-stage module-workspace';
      stage.setAttribute('aria-label', config.title);
      stage.innerHTML = [
        '<div class="workspace-header">',
          '<div class="workspace-title">',
            '<strong>' + config.title + '</strong>',
            config.meta.map(function(item) {
              return '<span>' + item[0] + '：<b>' + item[1] + '</b></span>';
            }).join(''),
          '</div>',
          '<div class="workspace-actions"></div>',
        '</div>',
        '<div class="tool-strip" aria-label="仿真工具栏">',
          '<button class="active" type="button"><span>↕</span>选择</button>',
          '<button type="button"><span>◇</span>标注</button>',
          '<button type="button"><span>○</span>轨迹</button>',
          '<button type="button"><span>◉</span>速度</button>',
          '<button type="button"><span>⌂</span>加速度</button>',
          '<button type="button"><span>╱</span>力</button>',
          '<button class="active" type="button"><span>▦</span>网格</button>',
          '<button type="button"><span>⚙</span>设置</button>',
        '</div>',
        '<div class="canvas-frame"></div>',
        '<div class="workspace-footer">',
          '<span>滚轮缩放</span>',
          '<span>中键拖动</span>',
          '<span>参数调整实时更新</span>',
          '<button type="button" data-module-display>显示选项</button>',
          '<button type="button" data-module-fullscreen>全屏</button>',
        '</div>'
      ].join('');

      var actions = stage.querySelector('.workspace-actions');
      if (controls) {
        Array.prototype.slice.call(controls.children).forEach(function(child) { actions.appendChild(child); });
      }
      if (exports) {
        Array.prototype.slice.call(exports.children).forEach(function(child) { actions.appendChild(child); });
      }
      if (canvas) stage.querySelector('.canvas-frame').appendChild(canvas);

      var analysis = document.createElement('aside');
      analysis.className = 'analysis-console module-analysis';
      analysis.setAttribute('aria-label', '结果分析面板');
      analysis.innerHTML = [
        '<div class="analysis-header"><h2>结果分析</h2><span class="analysis-live">实时</span></div>',
        '<div class="analysis-tabs" role="tablist">',
          '<button class="analysis-tab active" type="button" data-analysis-tab="curves">曲线</button>',
          '<button class="analysis-tab" type="button" data-analysis-tab="data">数据</button>',
          '<button class="analysis-tab" type="button" data-analysis-tab="dead">死点</button>',
          '<button class="analysis-tab" type="button" data-analysis-tab="notes">说明</button>',
        '</div>',
        '<div class="analysis-scroll">',
          '<div class="analysis-pane active" data-analysis-pane="curves">',
            '<div class="chart-card">',
              '<div class="chart-card__head"><strong>' + config.chartTitle + '</strong><div class="chart-legend">' +
                config.legend.map(function(label, index) {
                  var cls = index % 2 === 0 ? 'legend-theta' : 'legend-gamma';
                  return '<span class="' + cls + '">' + label + '</span>';
                }).join('') +
              '</div></div>',
              '<div class="chart-canvas-wrap"></div>',
            '</div>',
            '<div class="analysis-section is-collapsible"><h3>曲线设置</h3><div class="group-body setting-list"></div></div>',
          '</div>',
          '<div class="analysis-pane" data-analysis-pane="data">',
            '<div class="analysis-section" data-open="true"><h3>' + config.dataTitle + '</h3><div class="group-body"><div class="module-data-grid"></div></div></div>',
          '</div>',
          '<div class="analysis-pane" data-analysis-pane="dead"><div class="note-panel"><h4>状态信息</h4><p>当前模块保留原有计算逻辑，参数变化后会实时刷新画布与分析结果。</p></div></div>',
          '<div class="analysis-pane" data-analysis-pane="notes"><div class="note-panel"><h4>说明信息</h4><p>' + config.notes + '</p></div></div>',
        '</div>'
      ].join('');

      if (!config.hasDead) {
        var deadTab = analysis.querySelector('[data-analysis-tab="dead"]');
        var deadPane = analysis.querySelector('[data-analysis-pane="dead"]');
        if (deadTab) deadTab.remove();
        if (deadPane) deadPane.remove();
      }

      if (curveCanvas) {
        analysis.querySelector('.chart-canvas-wrap').appendChild(curveCanvas);
      } else if (tab === 'dof') {
        var dofChart = document.createElement('canvas');
        dofChart.id = 'dof-analysis-chart';
        analysis.querySelector('.chart-canvas-wrap').appendChild(dofChart);
      } else {
        analysis.querySelector('.chart-canvas-wrap').innerHTML = '<div class="module-empty-chart">在左侧创建或选择机构后显示分析图</div>';
      }

      var settings = analysis.querySelector('.setting-list');
      if (tab === 'cam') {
        this.moveControlToSettings('cam-show-pressure', settings, '压力角');
        this.moveControlToSettings('cam-show-compare', settings, 'v/a/j 对比');
      } else if (tab === 'crank-slider') {
        this.moveControlToSettings('cs-trace', settings, '轨迹');
        this.moveControlToSettings('cs-show-velocity', settings, '速度矢量');
        this.moveControlToSettings('cs-show-ic', settings, '瞬心法');
      } else if (tab === 'gear') {
        ['gr-show-base', 'gr-show-pitch', 'gr-show-contact', 'gr-show-line', 'gr-show-undercut'].forEach(function(id) {
          App.moveControlToSettings(id, settings);
        });
      } else if (tab === 'gear-train') {
        ['gt-show-pitch', 'gt-show-base', 'gt-show-mesh', 'gt-show-teeth'].forEach(function(id) {
          App.moveControlToSettings(id, settings);
        });
      } else if (tab === 'dof') {
        settings.innerHTML = [
          '<label class="check-label"><span>显示构件数</span><input type="checkbox" data-dof-series="n" checked></label>',
          '<label class="check-label"><span>显示低副数</span><input type="checkbox" data-dof-series="pl" checked></label>',
          '<label class="check-label"><span>显示高副数</span><input type="checkbox" data-dof-series="ph" checked></label>',
          '<label class="check-label"><span>显示自由度 F</span><input type="checkbox" data-dof-series="f" checked></label>'
        ].join('');
      } else {
        settings.innerHTML = '<p class="module-muted">使用左侧工具创建机构后，计算结果实时更新。</p>';
      }

      var dataGrid = analysis.querySelector('.module-data-grid');
      if (dataRows.length) {
        dataRows.slice(0, 8).forEach(function(row) {
          var item = document.createElement('div');
          item.innerHTML = '<span>' + row.label + '</span><strong data-source-id="' + row.id + '">--</strong>';
          dataGrid.appendChild(item);
        });
      } else {
        dataGrid.innerHTML = '<div><span>状态</span><strong>实时</strong></div>';
      }

      layout.replaceChild(stage, canvasArea);
      if (analysisSource) layout.replaceChild(analysis, analysisSource);
      else layout.appendChild(analysis);
      panel.classList.add('synced-workbench');
    }, this);
  },

  collectModuleRows: function(panel) {
    var rows = [];
    panel.querySelectorAll('.sidebar .info-row').forEach(function(row) {
      var labelEl = row.querySelector('span:first-child');
      var valueEl = row.querySelector('span[id]');
      if (!labelEl || !valueEl) return;
      rows.push({ label: labelEl.textContent.trim(), id: valueEl.id });
    });
    return rows;
  },

  moveControlToSettings: function(id, target, fallbackText) {
    if (!target) return;
    var input = document.getElementById(id);
    if (!input) return;
    var label = input.closest('label');
    var text = fallbackText || '';
    if (label) text = text || label.textContent.trim();
    var newLabel = document.createElement('label');
    newLabel.className = 'check-label';
    var textNode = document.createElement('span');
    textNode.textContent = text;
    var proxy = document.createElement('input');
    proxy.type = input.type || 'checkbox';
    proxy.checked = !!input.checked;
    proxy.disabled = !!input.disabled;
    proxy.addEventListener('change', function() {
      input.checked = proxy.checked;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    input.addEventListener('change', function() {
      proxy.checked = !!input.checked;
    });
    newLabel.appendChild(textNode);
    newLabel.appendChild(proxy);
    target.appendChild(newLabel);
  },

  refreshModuleMirrors: function() {
    document.querySelectorAll('[data-source-id]').forEach(function(target) {
      var source = document.getElementById(target.getAttribute('data-source-id'));
      if (!source) return;
      target.textContent = source.textContent || source.value || '--';
    });
    this.drawDofAnalysis();
  },

  drawDofAnalysis: function() {
    var canvas = document.getElementById('dof-analysis-chart');
    if (!canvas) return;
    var wrap = canvas.parentElement;
    var info = CanvasUtil.setupHiDPI(canvas, wrap);
    var ctx = info.ctx, w = info.w, h = info.h;
    if (!w || !h) return;

    function numberFrom(id) {
      var el = document.getElementById(id);
      if (!el) return 0;
      var text = el.textContent || '0';
      var match = text.match(/-?\d+(?:\.\d+)?/);
      return match ? parseFloat(match[0]) : 0;
    }

    var series = [
      { key: 'n', label: '构件 n', value: numberFrom('dof-n'), color: '#2563eb' },
      { key: 'pl', label: '低副 PL', value: numberFrom('dof-pl'), color: '#f97316' },
      { key: 'ph', label: '高副 PH', value: numberFrom('dof-ph'), color: '#16a34a' },
      { key: 'f', label: '自由度 F', value: numberFrom('dof-value'), color: '#64748b' }
    ].filter(function(item) {
      var control = document.querySelector('[data-dof-series="' + item.key + '"]');
      return !control || control.checked;
    });

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);

    var margin = { top: 34, right: 18, bottom: 42, left: 42 };
    var pw = w - margin.left - margin.right;
    var ph = h - margin.top - margin.bottom;

    ctx.fillStyle = '#111827';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('自由度参数分析', w / 2, 20);

    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
      var yy = margin.top + ph * i / 4;
      ctx.beginPath();
      ctx.moveTo(margin.left, yy);
      ctx.lineTo(margin.left + pw, yy);
      ctx.stroke();
    }
    for (var gx = 0; gx <= 4; gx++) {
      var xx = margin.left + pw * gx / 4;
      ctx.beginPath();
      ctx.moveTo(xx, margin.top);
      ctx.lineTo(xx, margin.top + ph);
      ctx.stroke();
    }

    ctx.strokeStyle = '#9ca3af';
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + ph);
    ctx.lineTo(margin.left + pw, margin.top + ph);
    ctx.stroke();

    var values = series.map(function(item) { return Math.abs(item.value); });
    var maxValue = Math.max.apply(null, values.concat([1]));
    var barGap = 16;
    var barW = Math.max(24, (pw - barGap * (series.length + 1)) / Math.max(1, series.length));

    series.forEach(function(item, index) {
      var x = margin.left + barGap + index * (barW + barGap);
      var barH = Math.abs(item.value) / maxValue * (ph - 20);
      var y = margin.top + ph - barH;
      ctx.fillStyle = item.color;
      ctx.fillRect(x, y, barW, barH);
      ctx.fillStyle = '#111827';
      ctx.font = '700 12px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(item.value), x + barW / 2, y - 6);
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px "Segoe UI", sans-serif';
      ctx.fillText(item.label, x + barW / 2, h - 18);
    });

    if (!series.length) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('请在曲线设置中选择至少一个分析项', w / 2, h / 2);
    }
    ctx.restore();
  },

  setupModuleToolStrips: function() {
    var self = this;
    document.querySelectorAll('.module-workspace').forEach(function(stage) {
      var tools = stage.querySelectorAll('.tool-strip button');
      tools.forEach(function(tool, index) {
        tool.addEventListener('click', function() {
          tool.classList.toggle('active');
          if (index === 6) {
            var panel = stage.closest('.tab-panel');
            var tabId = panel ? panel.id.replace(/^panel-/, '') : '';
            var visible = tool.classList.contains('active');
            if (typeof CanvasUtil !== 'undefined') CanvasUtil.moduleGridVisible[tabId] = visible;
            self.redrawActive();
          }
        });
      });

      var fullscreenButton = stage.querySelector('[data-module-fullscreen]');
      if (fullscreenButton) {
        fullscreenButton.addEventListener('click', function() {
          if (document.fullscreenElement) {
            document.exitFullscreen();
          } else if (stage.requestFullscreen) {
            stage.requestFullscreen();
          }
        });
      }

      var displayButton = stage.querySelector('[data-module-display]');
      if (displayButton) {
        displayButton.addEventListener('click', function() {
          var panel = stage.closest('.tab-panel');
          var tab = panel ? panel.querySelector('[data-analysis-tab="curves"]') : null;
          if (tab) tab.click();
          self.refreshModuleMirrors();
        });
      }
    });

    document.querySelectorAll('[data-dof-series]').forEach(function(control) {
      control.addEventListener('change', function() {
        self.drawDofAnalysis();
      });
    });
  },

  applyPriorityOrder: function() {
    var order = [
      'fourbar',
      'gear',
      'gear-train',
      'cam',
      'crank-slider',
      'dof',
      'balance-flywheel'
    ];

    var nav = document.querySelector('.tab-nav');
    var main = document.querySelector('.app-main');
    if (!nav || !main) return;

    order.forEach(function(tabId) {
      var btn = nav.querySelector('.tab-btn[data-tab="' + tabId + '"]');
      if (btn) nav.appendChild(btn);
      var panel = document.getElementById('panel-' + tabId);
      if (panel) main.appendChild(panel);
    });
  },

  scheduleInitialRedraws: function() {
    var self = this;
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        self.redrawActive();
      });
    });
    [60, 180, 360].forEach(function(delay) {
      setTimeout(function() {
        self.redrawActive();
      }, delay);
    });
  },

  redrawActive: function() {
    var activeTab = document.querySelector('.tab-btn.active');
    if (!activeTab) return;
    var tab = activeTab.getAttribute('data-tab');
    if (tab === 'fourbar' && typeof FourBar !== 'undefined') { FourBar.updateAnalysis(); FourBar.draw(); }
    if (tab === 'crank-slider' && typeof CrankSlider !== 'undefined') { CrankSlider.updateAnalysis(); CrankSlider.draw(); }
    if (tab === 'cam' && typeof CamMech !== 'undefined') CamMech.draw();
    if (tab === 'gear' && typeof GearMesh !== 'undefined') GearMesh.draw();
    if (tab === 'gear-train' && typeof GearTrain !== 'undefined') GearTrain.draw();
    if (tab === 'dof' && typeof DOFCalc !== 'undefined') DOFCalc.draw();
    if (tab === 'balance-flywheel' && typeof BalanceFlywheel !== 'undefined') { BalanceFlywheel.updateAnalysis(); BalanceFlywheel.draw(); }
    this.refreshModuleMirrors();
  },

  setupTabs: function() {
    var btns = document.querySelectorAll('.tab-btn');
    var panels = document.querySelectorAll('.tab-panel');
    var self = this;
    btns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        btns.forEach(function(b) { b.classList.remove('active'); });
        panels.forEach(function(p) { p.classList.remove('active'); });
        btn.classList.add('active');
        var tab = btn.getAttribute('data-tab');
        var panel = document.getElementById('panel-' + tab);
        panel.classList.add('active');
        panel.offsetHeight;

        requestAnimationFrame(function() {
          requestAnimationFrame(function() {
            self.redrawActive();
          });
        });
      });
    });
  },

  setupResize: function() {
    var self = this;
    var resizeTimer;
    window.addEventListener('resize', function() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function() {
        self.redrawActive();
      }, 150);
    });
  },

  setupCollapsible: function() {
    document.querySelectorAll('.param-group').forEach(function(group) {
      var h3 = group.querySelector('h3');
      if (!h3) return;
      if (group.getAttribute('data-collapse-bound') === 'true') return;
      group.setAttribute('data-collapse-bound', 'true');
      var shouldOpen = group.getAttribute('data-open') === 'true' || group.classList.contains('is-primary');
      if (!shouldOpen) {
        group.classList.add('collapsed');
      }
      h3.addEventListener('click', function() {
        group.classList.toggle('collapsed');
      });
    });
  },

  setupAnalysisTabs: function() {
    var self = this;
    document.querySelectorAll('.analysis-console').forEach(function(consoleEl) {
      var tabs = consoleEl.querySelectorAll('[data-analysis-tab]');
      var panes = consoleEl.querySelectorAll('[data-analysis-pane]');
      tabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
          var target = tab.getAttribute('data-analysis-tab');
          tabs.forEach(function(item) { item.classList.remove('active'); });
          panes.forEach(function(pane) {
            pane.classList.toggle('active', pane.getAttribute('data-analysis-pane') === target);
          });
          tab.classList.add('active');
          requestAnimationFrame(function() {
            self.redrawActive();
          });
        });
      });
    });
  },

  setupAnalysisCollapsible: function() {
    document.querySelectorAll('.analysis-section').forEach(function(group) {
      var h3 = group.querySelector('h3');
      if (!h3) return;
      var shouldOpen = group.getAttribute('data-open') === 'true';
      if (!shouldOpen) {
        group.classList.add('collapsed');
      }
      h3.addEventListener('click', function() {
        group.classList.toggle('collapsed');
      });
    });
  },

  setupWorkbenchControls: function() {
    var stage = document.querySelector('.workspace-stage');
    var toolStrip = document.querySelector('.tool-strip');
    var footer = document.querySelector('.workspace-footer');
    if (!stage || !toolStrip || !footer) return;

    var tools = toolStrip.querySelectorAll('button');
    var displayButton = footer.querySelectorAll('button')[0];
    var fullscreenButton = footer.querySelectorAll('button')[1];
    var popover = document.createElement('div');
    popover.className = 'display-options-popover';
    popover.hidden = true;
    popover.innerHTML = [
      '<label><input type="checkbox" data-display-option="grid" checked> 网格</label>',
      '<label><input type="checkbox" data-display-option="trace" checked> 轨迹</label>',
      '<label><input type="checkbox" data-display-option="deadpoint" checked> 死点标注</label>',
      '<label><input type="checkbox" data-display-option="coupler"> 连杆点轨迹</label>'
    ].join('');
    footer.appendChild(popover);

    function setCheckbox(id, checked) {
      var el = document.getElementById(id);
      if (!el) return;
      el.checked = checked;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function redraw() {
      requestAnimationFrame(function() {
        if (typeof FourBar !== 'undefined') FourBar.draw();
      });
    }

    function setToolActive(index, active) {
      if (tools[index]) tools[index].classList.toggle('active', active);
    }

    if (tools[0]) {
      tools[0].addEventListener('click', function() {
        tools[0].classList.add('active');
      });
    }
    if (tools[1]) {
      tools[1].classList.add('active');
      tools[1].addEventListener('click', function() {
        var active = !tools[1].classList.contains('active');
        setToolActive(1, active);
        if (typeof FourBar !== 'undefined') FourBar.showAnnotations = active;
        redraw();
      });
    }
    if (tools[2]) {
      tools[2].classList.add('active');
      tools[2].addEventListener('click', function() {
        var active = !tools[2].classList.contains('active');
        setToolActive(2, active);
        setCheckbox('fb-trace', active);
        var mirror = popover.querySelector('[data-display-option="trace"]');
        if (mirror) mirror.checked = active;
      });
    }
    if (tools[3]) {
      tools[3].addEventListener('click', function() {
        var active = !tools[3].classList.contains('active');
        setToolActive(3, active);
        setCheckbox('fb-show-velocity', active);
      });
    }
    if (tools[4]) {
      tools[4].addEventListener('click', function() {
        var active = !tools[4].classList.contains('active');
        setToolActive(4, active);
        setCheckbox('fb-show-acc-polygon', active);
      });
    }
    if (tools[5]) {
      tools[5].addEventListener('click', function() {
        var active = !tools[5].classList.contains('active');
        setToolActive(5, active);
        setCheckbox('fb-show-force', active);
      });
    }
    if (tools[6]) {
      tools[6].classList.add('active');
      tools[6].addEventListener('click', function() {
        var active = !tools[6].classList.contains('active');
        setToolActive(6, active);
        if (typeof FourBar !== 'undefined') FourBar.showGrid = active;
        var mirror = popover.querySelector('[data-display-option="grid"]');
        if (mirror) mirror.checked = active;
        redraw();
      });
    }
    if (tools[7]) {
      tools[7].addEventListener('click', function() {
        popover.hidden = !popover.hidden;
        if (displayButton) displayButton.setAttribute('aria-expanded', String(!popover.hidden));
      });
    }

    popover.addEventListener('change', function(e) {
      var option = e.target.getAttribute('data-display-option');
      var checked = e.target.checked;
      if (option === 'grid') {
        if (typeof FourBar !== 'undefined') FourBar.showGrid = checked;
        setToolActive(6, checked);
        redraw();
      }
      if (option === 'trace') {
        setCheckbox('fb-trace', checked);
        setToolActive(2, checked);
      }
      if (option === 'deadpoint') {
        setCheckbox('fb-show-deadpoint', checked);
      }
      if (option === 'coupler') {
        setCheckbox('fb-coupler-trace', checked);
      }
    });

    if (displayButton) {
      displayButton.setAttribute('aria-expanded', 'false');
      displayButton.addEventListener('click', function(e) {
        e.stopPropagation();
        popover.hidden = !popover.hidden;
        displayButton.setAttribute('aria-expanded', String(!popover.hidden));
      });
    }

    if (fullscreenButton) {
      fullscreenButton.addEventListener('click', function() {
        var target = document.fullscreenElement;
        if (target) {
          document.exitFullscreen();
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen();
        }
      });
    }

    document.addEventListener('click', function(e) {
      if (popover.hidden) return;
      if (footer.contains(e.target) || toolStrip.contains(e.target)) return;
      popover.hidden = true;
      if (displayButton) displayButton.setAttribute('aria-expanded', 'false');
    });
  },

  setupEditableValueFields: function() {
    document.querySelectorAll('.param-group label > span[id$="-val"]').forEach(function(span) {
      if (span.tagName === 'INPUT') return;
      var sliderId = span.id.replace(/-val$/, '');
      var slider = document.getElementById(sliderId);
      if (!slider) return;

      var input = document.createElement('input');
      input.type = 'number';
      input.className = 'param-value-input';
      input.id = span.id;
      input.value = span.textContent.trim();
      input.min = slider.min || '';
      input.max = slider.max || '';
      input.step = slider.step || '1';
      input.setAttribute('aria-label', span.previousElementSibling ? span.previousElementSibling.textContent : '参数值');

      Object.defineProperty(input, 'textContent', {
        configurable: true,
        get: function() { return input.value; },
        set: function(value) { input.value = value; }
      });

      input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') input.blur();
      });

      input.addEventListener('change', function() {
        var value = parseFloat(input.value);
        if (!Number.isFinite(value)) {
          input.value = slider.value;
          return;
        }
        var min = slider.min === '' ? -Infinity : parseFloat(slider.min);
        var max = slider.max === '' ? Infinity : parseFloat(slider.max);
        value = Math.min(max, Math.max(min, value));
        slider.value = value;
        input.value = value;
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      });

      span.replaceWith(input);
    });
  }
};

window.addEventListener('load', function() {
  App.init();
});
