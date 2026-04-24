var DOFCalc = {
  nodes: [],
  links: [],
  joints: [],
  currentTool: 'select',
  nextId: 1,
  history: [],
  selectedNode: null,
  dragging: false,
  dragOffsetX: 0,
  dragOffsetY: 0,
  linkStartNode: null,

  init: function() {
    var self = this;
    var panel = document.getElementById('panel-dof');
    if (!panel) return;

    panel.querySelectorAll('.tool-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        panel.querySelectorAll('.tool-btn').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        self.currentTool = btn.getAttribute('data-tool') || 'select';
        self.linkStartNode = null;
      });
    });

    panel.querySelectorAll('.preset-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        self.loadPreset(btn.getAttribute('data-preset'));
      });
    });

    var clearBtn = document.getElementById('dof-clear');
    if (clearBtn) clearBtn.addEventListener('click', function() { self.clearAll(); });
    var undoBtn = document.getElementById('dof-undo');
    if (undoBtn) undoBtn.addEventListener('click', function() { self.undo(); });

    var canvas = document.getElementById('dof-canvas');
    if (canvas) {
      canvas.addEventListener('mousedown', function(e) { self.handleMouseDown(e); });
      canvas.addEventListener('mousemove', function(e) { self.handleMouseMove(e); });
      canvas.addEventListener('mouseup', function() { self.handleMouseUp(); });
      canvas.addEventListener('mouseleave', function() { self.handleMouseUp(); });
    }

    this.draw();
    this.calculateDOF();
  },

  findNodeAt: function(x, y) {
    for (var i = this.nodes.length - 1; i >= 0; i--) {
      var n = this.nodes[i];
      var dx = n.x - x, dy = n.y - y;
      if (dx * dx + dy * dy < 225) return n;
    }
    return null;
  },

  handleMouseDown: function(e) {
    var canvas = document.getElementById('dof-canvas');
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var node = this.findNodeAt(x, y);
    var tool = this.currentTool;

    if (tool === 'select') {
      if (node) {
        this.selectedNode = node;
        this.dragging = true;
        this.dragOffsetX = node.x - x;
        this.dragOffsetY = node.y - y;
        canvas.style.cursor = 'grabbing';
      }
    } else if (tool === 'link') {
      if (node) {
        if (!this.linkStartNode) {
          this.linkStartNode = node;
        } else if (this.linkStartNode.id !== node.id) {
          this.saveHistory();
          var startId = this.linkStartNode.id;
          var exists = this.links.some(function(l) {
            return (l.node1 === startId && l.node2 === node.id) ||
                   (l.node1 === node.id && l.node2 === startId);
          });
          if (!exists) {
            this.links.push({ id: this.nextId++, node1: startId, node2: node.id });
          }
          this.linkStartNode = null;
          this.calculateDOF();
          this.draw();
        }
      } else {
        this.saveHistory();
        var newNode = { id: this.nextId++, x: x, y: y };
        this.nodes.push(newNode);
        if (this.linkStartNode) {
          this.links.push({ id: this.nextId++, node1: this.linkStartNode.id, node2: newNode.id });
          this.linkStartNode = null;
        }
        this.calculateDOF();
        this.draw();
      }
    } else if (tool === 'revolute' || tool === 'prismatic' || tool === 'higher' || tool === 'fixed') {
      if (node) {
        this.saveHistory();
        this.joints.push({ id: this.nextId++, nodeId: node.id, type: tool === 'fixed' ? 'fixed' : tool });
        if (tool === 'fixed') node.fixed = true;
      } else {
        this.saveHistory();
        var nn = { id: this.nextId++, x: x, y: y };
        if (tool === 'fixed') nn.fixed = true;
        this.nodes.push(nn);
        this.joints.push({ id: this.nextId++, nodeId: nn.id, type: tool === 'fixed' ? 'fixed' : tool });
      }
      this.calculateDOF();
      this.draw();
    } else if (tool === 'compound') {
      if (node) {
        this.saveHistory();
        this.joints.push({ id: this.nextId++, nodeId: node.id, type: 'revolute' });
        this.calculateDOF();
        this.draw();
      }
    } else if (tool === 'local-dof') {
      if (node) {
        this.saveHistory();
        node.localDOF = !node.localDOF;
        node.localDOFCount = node.localDOF ? 1 : 0;
        this.calculateDOF();
        this.draw();
      }
    } else if (tool === 'virtual') {
      if (node) {
        this.saveHistory();
        node.virtualConstraint = !node.virtualConstraint;
        this.calculateDOF();
        this.draw();
      }
    } else if (tool === 'delete') {
      if (node) {
        this.saveHistory();
        var delId = node.id;
        this.nodes = this.nodes.filter(function(n) { return n.id !== delId; });
        this.links = this.links.filter(function(l) { return l.node1 !== delId && l.node2 !== delId; });
        this.joints = this.joints.filter(function(j) { return j.nodeId !== delId; });
        this.calculateDOF();
        this.draw();
      }
    }
  },

  handleMouseMove: function(e) {
    var canvas = document.getElementById('dof-canvas');
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;

    if (this.dragging && this.selectedNode) {
      this.selectedNode.x = x + this.dragOffsetX;
      this.selectedNode.y = y + this.dragOffsetY;
      this.draw();
      return;
    }

    var node = this.findNodeAt(x, y);
    canvas.style.cursor = node ? 'pointer' : 'default';
  },

  handleMouseUp: function() {
    if (this.dragging) {
      this.dragging = false;
      this.selectedNode = null;
      var canvas = document.getElementById('dof-canvas');
      if (canvas) canvas.style.cursor = 'default';
    }
  },

  saveHistory: function() {
    this.history.push({
      nodes: JSON.parse(JSON.stringify(this.nodes)),
      links: JSON.parse(JSON.stringify(this.links)),
      joints: JSON.parse(JSON.stringify(this.joints))
    });
    if (this.history.length > 30) this.history.shift();
  },

  undo: function() {
    if (this.history.length === 0) return;
    var state = this.history.pop();
    this.nodes = state.nodes;
    this.links = state.links;
    this.joints = state.joints;
    this.calculateDOF();
    this.draw();
  },

  calculateDOF: function() {
    var n = this.links.length;
    var pL = 0, pH = 0;
    this.joints.forEach(function(j) {
      if (j.type === 'higher') pH++;
      else pL++;
    });
    var fLocal = 0;
    this.nodes.forEach(function(nd) {
      if (nd.localDOF && nd.localDOFCount) fLocal += nd.localDOFCount;
    });
    var pVirtual = 0;
    this.nodes.forEach(function(nd) {
      if (nd.virtualConstraint) pVirtual++;
    });
    var F = 3 * n - 2 * pL - pH - fLocal + pVirtual;

    var set = function(id, text) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('dof-n', n);
    set('dof-pl', pL);
    set('dof-ph', pH);
    set('dof-local', fLocal);
    set('dof-virtual', pVirtual);
    set('dof-value', 'F = ' + F);

    var meaning = document.getElementById('dof-meaning');
    var detail = document.getElementById('dof-detail');
    if (meaning && detail) {
      if (n === 0) {
        meaning.textContent = '请添加构件';
        detail.innerHTML = '';
      } else if (F === 1) {
        meaning.textContent = '具有确定运动';
        detail.innerHTML = '只需一个原动件即可确定运动';
      } else if (F > 1) {
        meaning.textContent = '多自由度机构';
        detail.innerHTML = '需要 ' + F + ' 个原动件才能确定运动';
      } else if (F === 0) {
        meaning.textContent = '静定结构';
        detail.innerHTML = '自由度为 0，不能产生相对运动';
      } else {
        meaning.textContent = '超静定结构';
        detail.innerHTML = '约束过多，属于超静定结构';
      }
    }
    if (typeof App !== 'undefined') {
      App.refreshModuleMirrors();
      App.drawDofAnalysis();
    }
  },

  clearAll: function() {
    this.saveHistory();
    this.nodes = [];
    this.links = [];
    this.joints = [];
    this.calculateDOF();
    this.draw();
  },

  loadPreset: function(name) {
    this.saveHistory();
    var canvas = document.getElementById('dof-canvas');
    var rect = canvas.getBoundingClientRect();
    var cx = rect.width / 2;
    var cy = rect.height / 2;

    if (name === 'crank-slider') {
      this.nodes = [
        { id: 1, x: cx - 140, y: cy + 20, fixed: true },
        { id: 2, x: cx - 60, y: cy - 70 },
        { id: 3, x: cx + 90, y: cy + 20 }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 2, node2: 3 },
        { id: 3, node1: 3, node2: 3 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 2, type: 'revolute' },
        { id: 3, nodeId: 3, type: 'revolute' },
        { id: 4, nodeId: 3, type: 'prismatic' }
      ];
    } else if (name === 'sixbar') {
      this.nodes = [
        { id: 1, x: cx - 160, y: cy + 60, fixed: true },
        { id: 2, x: cx - 110, y: cy - 50 },
        { id: 3, x: cx + 20, y: cy - 20 },
        { id: 4, x: cx + 100, y: cy + 60, fixed: true },
        { id: 5, x: cx - 40, y: cy + 50 },
        { id: 6, x: cx + 60, y: cy + 60, fixed: true }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 2, node2: 3 },
        { id: 3, node1: 3, node2: 4 },
        { id: 4, node1: 2, node2: 5 },
        { id: 5, node1: 5, node2: 6 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 2, type: 'revolute' },
        { id: 3, nodeId: 2, type: 'revolute' },
        { id: 4, nodeId: 3, type: 'revolute' },
        { id: 5, nodeId: 4, type: 'fixed' },
        { id: 6, nodeId: 5, type: 'revolute' },
        { id: 7, nodeId: 6, type: 'fixed' }
      ];
    } else if (name === 'gear-linkage') {
      this.nodes = [
        { id: 1, x: cx - 80, y: cy + 50, fixed: true },
        { id: 2, x: cx - 80, y: cy - 50 },
        { id: 3, x: cx + 80, y: cy + 50, fixed: true },
        { id: 4, x: cx + 80, y: cy - 30 },
        { id: 5, x: cx, y: cy - 40 }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 3, node2: 4 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 3, type: 'fixed' },
        { id: 3, nodeId: 5, type: 'higher' }
      ];
    } else if (name === 'fivebar') {
      this.nodes = [
        { id: 1, x: cx - 150, y: cy + 60, fixed: true },
        { id: 2, x: cx - 100, y: cy - 40 },
        { id: 3, x: cx, y: cy - 20 },
        { id: 4, x: cx + 100, y: cy - 40 },
        { id: 5, x: cx + 150, y: cy + 60, fixed: true }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 2, node2: 3 },
        { id: 3, node1: 3, node2: 4 },
        { id: 4, node1: 4, node2: 5 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 2, type: 'revolute' },
        { id: 3, nodeId: 3, type: 'revolute' },
        { id: 4, nodeId: 4, type: 'revolute' },
        { id: 5, nodeId: 5, type: 'fixed' }
      ];
    } else if (name === 'cam-follower') {
      this.nodes = [
        { id: 1, x: cx - 60, y: cy + 50, fixed: true },
        { id: 2, x: cx - 60, y: cy - 30 },
        { id: 3, x: cx + 50, y: cy - 30 },
        { id: 4, x: cx - 10, y: cy - 30 }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 3, node2: 3 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 3, type: 'prismatic' },
        { id: 3, nodeId: 4, type: 'higher' }
      ];
    } else {
      this.nodes = [
        { id: 1, x: cx - 150, y: cy + 60, fixed: true },
        { id: 2, x: cx - 70, y: cy - 70 },
        { id: 3, x: cx + 90, y: cy - 40 },
        { id: 4, x: cx + 150, y: cy + 60, fixed: true }
      ];
      this.links = [
        { id: 1, node1: 1, node2: 2 },
        { id: 2, node1: 2, node2: 3 },
        { id: 3, node1: 3, node2: 4 }
      ];
      this.joints = [
        { id: 1, nodeId: 1, type: 'fixed' },
        { id: 2, nodeId: 2, type: 'revolute' },
        { id: 3, nodeId: 3, type: 'revolute' },
        { id: 4, nodeId: 4, type: 'fixed' }
      ];
    }
    this.calculateDOF();
    this.draw();
  },

  draw: function() {
    var canvas = document.getElementById('dof-canvas');
    if (!canvas) return;
    var info = CanvasUtil.setupHiDPI(canvas, canvas.parentElement);
    var ctx = info.ctx, w = info.w, h = info.h;
    CanvasUtil.fillPanelBackground(ctx, w, h);
    CanvasUtil.drawGrid(ctx, w, h, 40);

    if (this.nodes.length === 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(100,116,139,0.7)';
      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('点击左侧预设或使用工具创建机构', w / 2, h / 2);
      ctx.restore();
      return;
    }

    var self = this;

    this.links.forEach(function(link) {
      if (link.node1 === link.node2) return;
      var n1 = self.nodes.find(function(n) { return n.id === link.node1; });
      var n2 = self.nodes.find(function(n) { return n.id === link.node2; });
      if (!n1 || !n2) return;
      CanvasUtil.drawRealLink(ctx, n1.x, n1.y, n2.x, n2.y, 12, [91, 141, 239]);
    });

    this.joints.forEach(function(j) {
      if (j.type !== 'prismatic') return;
      var node = self.nodes.find(function(n) { return n.id === j.nodeId; });
      if (!node) return;
      CanvasUtil.drawRealGuideRail(ctx, node.x - 120, node.y, node.x + 120, node.y, 10);
      CanvasUtil.drawRealSlider(ctx, node.x, node.y, 36, 22, node.y);
    });

    this.nodes.forEach(function(node) {
      var nodeJoints = self.joints.filter(function(j) { return j.nodeId === node.id; });
      var hasFixed = nodeJoints.some(function(j) { return j.type === 'fixed'; });
      var hasHigher = nodeJoints.some(function(j) { return j.type === 'higher'; });
      var revCount = nodeJoints.filter(function(j) { return j.type === 'revolute'; }).length;

      if (hasFixed) {
        CanvasUtil.drawRealGround(ctx, node.x, node.y, 56, false);
      }
      if (hasHigher) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, 10, 0, Math.PI * 2);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(node.x, node.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.restore();
      }

      if (!hasHigher) {
        CanvasUtil.drawRealPin(ctx, node.x, node.y, 8, 3);
      }

      if (revCount >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#34d399';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('复合铰', node.x + 16, node.y + 3);
        ctx.restore();
      }

      if (node.localDOF) {
        ctx.save();
        ctx.fillStyle = '#a78bfa';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText("F'", node.x + 16, node.y - 8);
        ctx.restore();
      }

      if (node.virtualConstraint) {
        ctx.save();
        ctx.fillStyle = '#fb923c';
        ctx.font = '9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText("P''", node.x + 16, node.y + 14);
        ctx.restore();
      }

      ctx.fillStyle = '#475569';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('N' + node.id, node.x, node.y - 16);
    });
  }
};
