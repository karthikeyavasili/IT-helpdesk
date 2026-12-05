/**
 * js/app.js
 * Organized UI controller for TriageDesk (PS-01: AI IT Helpdesk Ticket Triage).
 *
 * Sections:
 *   1. Shared Utilities & Formatting
 *   2. Theme & Navigation Chrome
 *   3. HomeView (index.html)
 *   4. RaiseTicketView (raise-ticket.html)
 *   5. TicketsView (tickets.html) — Tabs, Search, Filters, Sorting, Table & Team Groups
 *   6. DashboardView (dashboard.html) — KPIs, Chart.js + Offline Canvas, Team Workload
 */
(function () {
  'use strict';

  var Data = window.HelpdeskData;
  var Triage = window.HelpdeskTriage;

  var chartInstances = {
    category: null,
    priority: null
  };

  /* ------------------------------------------------------------------------
     1. Shared Utilities
     ------------------------------------------------------------------------ */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPriorityClass(priority) {
    if (priority === 'P1 Critical') return 'priority-p1';
    if (priority === 'P2 High') return 'priority-p2';
    if (priority === 'P3 Medium') return 'priority-p3';
    return 'priority-p4';
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch (_e) {
      return '';
    }
  }

  /* ------------------------------------------------------------------------
     2. Theme & Navigation Chrome
     ------------------------------------------------------------------------ */
  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
    Data.setThemePreference(theme);
    updateThemeToggleUI(theme);

    if (document.body.getAttribute('data-page') === 'dashboard') {
      renderDashboardCharts(Triage.computeDashboardMetrics(Data.getAllTickets()));
    }
  }

  function updateThemeToggleUI(theme) {
    var btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    var isLight = theme === 'light';
    btn.setAttribute('aria-pressed', isLight ? 'false' : 'true');
    btn.setAttribute('aria-label', isLight ? 'Switch to mocha dark mode' : 'Switch to champagne light mode');
    btn.setAttribute('title', isLight ? 'Switch to mocha dark mode' : 'Switch to champagne light mode');

    var sunIcon = btn.querySelector('[data-icon="sun"]');
    var moonIcon = btn.querySelector('[data-icon="moon"]');
    if (sunIcon && moonIcon) {
      sunIcon.style.display = isLight ? 'none' : 'block';
      moonIcon.style.display = isLight ? 'block' : 'none';
    }
  }

  function initSharedChrome() {
    var initialTheme = Data.getThemePreference();
    if (initialTheme === 'light') {
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
    }
    updateThemeToggleUI(initialTheme);

    var themeBtn = document.getElementById('themeToggleBtn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var isCurrentlyLight = document.documentElement.classList.contains('light');
        applyTheme(isCurrentlyLight ? 'dark' : 'light');
      });
    }

    var menuBtn = document.getElementById('mobileMenuBtn');
    var drawer = document.getElementById('mobileDrawer');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', function () {
        var open = drawer.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer.classList.contains('open')) {
          drawer.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
          menuBtn.focus();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. HomeView (index.html)
     ------------------------------------------------------------------------ */
  function initHomePage() {
    var tickets = Data.getAllTickets();
    var metrics = Triage.computeDashboardMetrics(tickets);

    var totalEl = document.getElementById('homeTotalTickets');
    var urgentEl = document.getElementById('homeUrgentTickets');
    if (totalEl) totalEl.textContent = String(metrics.total);
    if (urgentEl) urgentEl.textContent = String(metrics.highUrgencyCount);

    var scenarios = [
      {
        ticketId: 'TKT-1001',
        description: 'Corporate VPN gateway is timing out for our entire 14-person finance team and blocking payroll exports.'
      },
      {
        ticketId: 'TKT-1002',
        description: 'Received a suspicious phishing email asking to verify my Okta password via an external link.'
      },
      {
        ticketId: 'TKT-1005',
        description: 'Need a Figma Organization editor license and installation approved for the Q1 design sprint.'
      }
    ];

    var switchBtns = document.querySelectorAll('[data-preview-index]');
    var previewDescEl = document.getElementById('heroPreviewDesc');
    var previewCatEl = document.getElementById('heroPreviewCategory');
    var previewPrioEl = document.getElementById('heroPreviewPriority');
    var previewTeamEl = document.getElementById('heroPreviewTeam');
    var previewReasonEl = document.getElementById('heroPreviewReason');
    var previewIdEl = document.getElementById('heroPreviewId');

    function renderHeroScenario(idx) {
      var item = scenarios[idx] || scenarios[0];
      var result = Triage.triageTicket({
        id: item.ticketId,
        employeeName: 'Sample Employee',
        email: 'employee@acme-corp.com',
        description: item.description
      });

      if (previewIdEl) previewIdEl.textContent = item.ticketId;
      if (previewDescEl) previewDescEl.textContent = '"' + item.description + '"';
      if (previewCatEl) previewCatEl.textContent = result.category;
      if (previewTeamEl) previewTeamEl.textContent = result.supportTeam;
      if (previewReasonEl) previewReasonEl.textContent = result.priorityReason;
      if (previewPrioEl) {
        previewPrioEl.className = 'priority-badge ' + getPriorityClass(result.priority);
        previewPrioEl.textContent = result.priority;
      }

      for (var i = 0; i < switchBtns.length; i++) {
        var active = Number(switchBtns[i].getAttribute('data-preview-index')) === idx;
        switchBtns[i].setAttribute('aria-pressed', active ? 'true' : 'false');
        switchBtns[i].classList.toggle('active', active);
      }
    }

    for (var i = 0; i < switchBtns.length; i++) {
      switchBtns[i].addEventListener('click', function () {
        renderHeroScenario(Number(this.getAttribute('data-preview-index')));
      });
    }

    if (previewDescEl) renderHeroScenario(0);

    // Home Directory Tabs (Routing Directory vs Priority & SLA Matrix)
    var dirTabs = document.querySelectorAll('[data-dir-tab]');
    var routingPanel = document.getElementById('dirRoutingPanel');
    var slaPanel = document.getElementById('dirSlaPanel');

    for (var d = 0; d < dirTabs.length; d++) {
      dirTabs[d].addEventListener('click', function () {
        var target = this.getAttribute('data-dir-tab');
        for (var j = 0; j < dirTabs.length; j++) {
          var isMatch = dirTabs[j].getAttribute('data-dir-tab') === target;
          dirTabs[j].classList.toggle('active', isMatch);
          dirTabs[j].setAttribute('aria-selected', isMatch ? 'true' : 'false');
        }
        if (routingPanel) routingPanel.hidden = target !== 'routing';
        if (slaPanel) slaPanel.hidden = target !== 'sla';
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. RaiseTicketView (raise-ticket.html)
     ------------------------------------------------------------------------ */
  function initRaiseTicketPage() {
    var form = document.getElementById('ticketForm');
    if (!form) return;

    var nameInput = document.getElementById('employeeName');
    var emailInput = document.getElementById('email');
    var descInput = document.getElementById('description');
    var charCountEl = document.getElementById('descCharCount');
    var formBanner = document.getElementById('formAlertBanner');
    var clearBtn = document.getElementById('clearFormBtn');
    var submitAnotherBtn = document.getElementById('submitAnotherBtn');

    var emptyState = document.getElementById('triageEmptyState');
    var resultPanel = document.getElementById('triageResultPanel');

    var DEMO_SAMPLES = {
      phishing: {
        name: 'Jordan Vance',
        email: 'jordan.vance@acme-corp.com',
        description: 'I received a suspicious phishing email claiming to be IT payroll and asking me to sign in via an external link.'
      },
      vpn: {
        name: 'Elena Rostova',
        email: 'elena.rostova@acme-corp.com',
        description: 'VPN keeps disconnecting every 5 minutes and our entire engineering squad is blocked from reaching internal servers.'
      },
      mfa: {
        name: 'Devon Carter',
        email: 'devon.carter@acme-corp.com',
        description: 'Locked out of Okta SSO after getting a new phone and my MFA authenticator codes no longer work.'
      },
      software: {
        name: 'Nina Kapoor',
        email: 'nina.kapoor@acme-corp.com',
        description: 'Could you install VS Code and approve a GitHub Copilot license for my workstation this week?'
      }
    };

    function setFieldError(inputEl, errorId, message) {
      var errEl = document.getElementById(errorId);
      if (message) {
        inputEl.classList.add('invalid');
        inputEl.setAttribute('aria-invalid', 'true');
        if (errEl) {
          errEl.textContent = message;
          errEl.classList.add('visible');
        }
      } else {
        inputEl.classList.remove('invalid');
        inputEl.removeAttribute('aria-invalid');
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.remove('visible');
        }
      }
    }

    function updateCharCount() {
      if (!charCountEl || !descInput) return;
      var len = descInput.value.trim().length;
      charCountEl.textContent = len + ' characters (minimum 10 required)';
    }

    function resetFormOnly() {
      form.reset();
      setFieldError(nameInput, 'employeeNameError', '');
      setFieldError(emailInput, 'emailError', '');
      setFieldError(descInput, 'descriptionError', '');
      if (formBanner) formBanner.classList.remove('visible');
      updateCharCount();
    }

    if (descInput) {
      descInput.addEventListener('input', function () {
        updateCharCount();
        setFieldError(descInput, 'descriptionError', '');
      });
    }
    if (nameInput) {
      nameInput.addEventListener('input', function () {
        setFieldError(nameInput, 'employeeNameError', '');
      });
    }
    if (emailInput) {
      emailInput.addEventListener('input', function () {
        setFieldError(emailInput, 'emailError', '');
      });
    }

    var sampleBtns = document.querySelectorAll('[data-sample-key]');
    for (var s = 0; s < sampleBtns.length; s++) {
      sampleBtns[s].addEventListener('click', function () {
        var sample = DEMO_SAMPLES[this.getAttribute('data-sample-key')];
        if (!sample) return;
        nameInput.value = sample.name;
        emailInput.value = sample.email;
        descInput.value = sample.description;
        setFieldError(nameInput, 'employeeNameError', '');
        setFieldError(emailInput, 'emailError', '');
        setFieldError(descInput, 'descriptionError', '');
        if (formBanner) formBanner.classList.remove('visible');
        updateCharCount();
        descInput.focus();
      });
    }

    if (clearBtn) clearBtn.addEventListener('click', resetFormOnly);

    if (submitAnotherBtn) {
      submitAnotherBtn.addEventListener('click', function () {
        resetFormOnly();
        if (emptyState) emptyState.hidden = false;
        if (resultPanel) resultPanel.hidden = true;
        nameInput.focus();
      });
    }

    function renderTriageResult(ticket) {
      if (emptyState) emptyState.hidden = true;
      if (!resultPanel) return;
      resultPanel.hidden = false;

      document.getElementById('resTicketId').textContent = ticket.id;
      document.getElementById('resSubmitterMeta').textContent =
        ticket.employeeName + ' · ' + ticket.email + ' · Saved to local queue';

      var badgeEl = document.getElementById('resPriorityBadge');
      badgeEl.className = 'priority-badge ' + getPriorityClass(ticket.priority);
      badgeEl.textContent = ticket.priority;

      document.getElementById('resCategory').textContent = ticket.category;
      document.getElementById('resTeam').textContent = ticket.supportTeam;

      var slaEl = document.getElementById('resSlaTarget');
      if (slaEl) slaEl.textContent = Triage.getSlaForPriority(ticket.priority);

      var matchedEl = document.getElementById('resMatchedKeywords');
      if (matchedEl) {
        matchedEl.textContent =
          ticket.matchedKeywords && ticket.matchedKeywords.length > 0
            ? ticket.matchedKeywords.slice(0, 4).join(', ')
            : 'General fallback rule';
      }

      document.getElementById('resPriorityReason').textContent = ticket.priorityReason;
      document.getElementById('resSuggestedReply').textContent = ticket.suggestedResponse;

      var copyBtn = document.getElementById('copyReplyBtn');
      if (copyBtn) copyBtn.textContent = 'Copy Suggested Reply';

      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    var copyBtn = document.getElementById('copyReplyBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = document.getElementById('resSuggestedReply').textContent || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            copyBtn.textContent = 'Copied to Clipboard';
          });
        } else {
          copyBtn.textContent = 'Ready to Copy';
        }
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var validation = Triage.validateTicketInput({
        employeeName: nameInput.value,
        email: emailInput.value,
        description: descInput.value
      });

      setFieldError(nameInput, 'employeeNameError', validation.errors.employeeName || '');
      setFieldError(emailInput, 'emailError', validation.errors.email || '');
      setFieldError(descInput, 'descriptionError', validation.errors.description || '');

      if (!validation.valid) {
        if (formBanner) {
          formBanner.className = 'form-alert form-alert-error visible';
          formBanner.textContent = 'Please correct the highlighted fields below before submitting your ticket.';
        }
        if (validation.errors.employeeName) nameInput.focus();
        else if (validation.errors.email) emailInput.focus();
        else if (validation.errors.description) descInput.focus();
        return;
      }

      var triaged = Triage.triageTicket(validation.cleaned);
      Data.saveSubmittedTicket(triaged);

      if (formBanner) {
        formBanner.className = 'form-alert form-alert-success visible';
        formBanner.textContent =
          'Ticket ' + triaged.id + ' triaged and saved. Routed to ' + triaged.supportTeam + '.';
      }

      renderTriageResult(triaged);
    });

    updateCharCount();
  }

  /* ------------------------------------------------------------------------
     5. TicketsView (tickets.html)
     ------------------------------------------------------------------------ */
  function initTicketsPage() {
    var tableBody = document.getElementById('ticketsTableBody');
    if (!tableBody) return;

    var state = {
      queueTab: 'all', // 'all' | 'P1 Critical' | 'P2 High' | 'P3 Medium' | 'P4 Low' | 'user'
      viewMode: 'table' // 'table' | 'grouped'
    };

    var searchInput = document.getElementById('ticketSearch');
    var categorySelect = document.getElementById('categoryFilter');
    var sortSelect = document.getElementById('sortSelect');
    var clearFiltersBtn = document.getElementById('clearFiltersBtn');
    var resetDemoBtn = document.getElementById('resetDemoBtn');
    var countTextEl = document.getElementById('ticketsResultCount');
    var emptyStateEl = document.getElementById('ticketsEmptyState');
    var tableWrapEl = document.getElementById('ticketsTableWrap');
    var groupedWrapEl = document.getElementById('ticketsGroupedWrap');
    var statusNoticeEl = document.getElementById('ticketsStatusNotice');

    var modalBackdrop = document.getElementById('ticketModalBackdrop');
    var modalCloseBtn = document.getElementById('ticketModalClose');

    if (categorySelect && categorySelect.options.length <= 1) {
      for (var c = 0; c < Data.CATEGORIES.length; c++) {
        var opt = document.createElement('option');
        opt.value = Data.CATEGORIES[c];
        opt.textContent = Data.CATEGORIES[c];
        categorySelect.appendChild(opt);
      }
    }

    function openTicketModal(ticket) {
      if (!modalBackdrop || !ticket) return;
      document.getElementById('modalTicketId').textContent = ticket.id;
      document.getElementById('modalSubmitter').textContent =
        ticket.employeeName + ' · ' + ticket.email;

      var badge = document.getElementById('modalPriorityBadge');
      badge.className = 'priority-badge ' + getPriorityClass(ticket.priority);
      badge.textContent = ticket.priority;

      document.getElementById('modalCategory').textContent = ticket.category;
      document.getElementById('modalTeam').textContent = ticket.supportTeam;

      var modalSla = document.getElementById('modalSla');
      if (modalSla) modalSla.textContent = Triage.getSlaForPriority(ticket.priority);

      document.getElementById('modalDescription').textContent = ticket.description;
      document.getElementById('modalReason').textContent = ticket.priorityReason;
      document.getElementById('modalSuggestedReply').textContent = ticket.suggestedResponse;

      modalBackdrop.classList.add('open');
      modalBackdrop.setAttribute('aria-hidden', 'false');
      if (modalCloseBtn) modalCloseBtn.focus();
    }

    function closeTicketModal() {
      if (!modalBackdrop) return;
      modalBackdrop.classList.remove('open');
      modalBackdrop.setAttribute('aria-hidden', 'true');
    }

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeTicketModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', function (e) {
        if (e.target === modalBackdrop) closeTicketModal();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modalBackdrop.classList.contains('open')) {
          closeTicketModal();
        }
      });
    }

    function updateQueueTabsUI(allTickets) {
      var metrics = Triage.computeDashboardMetrics(allTickets);
      var tabMap = {
        all: 'All (' + metrics.total + ')',
        'P1 Critical': 'P1 Critical (' + metrics.priorityCounts['P1 Critical'] + ')',
        'P2 High': 'P2 High (' + metrics.priorityCounts['P2 High'] + ')',
        'P3 Medium': 'P3 Medium (' + metrics.priorityCounts['P3 Medium'] + ')',
        'P4 Low': 'P4 Low (' + metrics.priorityCounts['P4 Low'] + ')',
        user: 'New Submissions (' + metrics.userSubmitted + ')'
      };

      var tabBtns = document.querySelectorAll('[data-queue-tab]');
      for (var i = 0; i < tabBtns.length; i++) {
        var key = tabBtns[i].getAttribute('data-queue-tab');
        if (tabMap[key]) tabBtns[i].textContent = tabMap[key];
        var isActive = state.queueTab === key;
        tabBtns[i].classList.toggle('active', isActive);
        tabBtns[i].setAttribute('aria-selected', isActive ? 'true' : 'false');
      }
    }

    function bindInspectButtons(container, ticketsList) {
      var inspectBtns = container.querySelectorAll('[data-inspect-id]');
      for (var b = 0; b < inspectBtns.length; b++) {
        inspectBtns[b].addEventListener('click', function () {
          var id = this.getAttribute('data-inspect-id');
          for (var j = 0; j < ticketsList.length; j++) {
            if (ticketsList[j].id === id) {
              openTicketModal(ticketsList[j]);
              break;
            }
          }
        });
      }
    }

    function renderTickets() {
      var allTickets = Data.getAllTickets();
      var metrics = Triage.computeDashboardMetrics(allTickets);

      var kpiTotal = document.getElementById('kpiTotalTickets');
      var kpiP1 = document.getElementById('kpiP1Tickets');
      var kpiP2 = document.getElementById('kpiP2Tickets');
      var kpiUser = document.getElementById('kpiUserTickets');
      if (kpiTotal) kpiTotal.textContent = String(metrics.total);
      if (kpiP1) kpiP1.textContent = String(metrics.p1Count);
      if (kpiP2) kpiP2.textContent = String(metrics.p2Count);
      if (kpiUser) kpiUser.textContent = String(metrics.userSubmitted);

      updateQueueTabsUI(allTickets);

      var priorityFilterVal =
        state.queueTab === 'P1 Critical' ||
        state.queueTab === 'P2 High' ||
        state.queueTab === 'P3 Medium' ||
        state.queueTab === 'P4 Low'
          ? state.queueTab
          : 'All';

      var filtered = Triage.filterTickets(allTickets, {
        query: searchInput ? searchInput.value : '',
        category: categorySelect ? categorySelect.value : 'All',
        priority: priorityFilterVal
      });

      if (state.queueTab === 'user') {
        filtered = filtered.filter(function (t) {
          return t.source === 'user';
        });
      }

      var sorted = Triage.sortTickets(filtered, sortSelect ? sortSelect.value : 'newest');

      if (countTextEl) {
        countTextEl.textContent =
          'Showing ' + sorted.length + ' of ' + allTickets.length + ' tickets';
      }

      if (sorted.length === 0) {
        tableBody.innerHTML = '';
        if (groupedWrapEl) groupedWrapEl.innerHTML = '';
        if (tableWrapEl) tableWrapEl.hidden = true;
        if (groupedWrapEl) groupedWrapEl.hidden = true;
        if (emptyStateEl) emptyStateEl.hidden = false;
        return;
      }

      if (emptyStateEl) emptyStateEl.hidden = true;

      if (state.viewMode === 'grouped' && groupedWrapEl) {
        if (tableWrapEl) tableWrapEl.hidden = true;
        groupedWrapEl.hidden = false;

        var groups = Triage.groupTicketsByTeam(sorted).filter(function (g) {
          return g.tickets.length > 0;
        });

        var groupsHtml = '';
        for (var g = 0; g < groups.length; g++) {
          var grp = groups[g];
          groupsHtml +=
            '<article class="team-group-card">' +
            '<div class="team-group-header">' +
            '<div>' +
            '<div class="team-group-title">' + escapeHtml(grp.team) + '</div>' +
            '<div class="team-group-sub">' + escapeHtml(grp.category) + '</div>' +
            '</div>' +
            '<span class="mono ticket-submeta">' + grp.tickets.length + ' ticket' + (grp.tickets.length === 1 ? '' : 's') + '</span>' +
            '</div>' +
            '<div class="team-ticket-list">';

          for (var k = 0; k < grp.tickets.length; k++) {
            var item = grp.tickets[k];
            groupsHtml +=
              '<div class="team-ticket-row">' +
              '<div style="min-width: 0; flex: 1">' +
              '<div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px">' +
              '<span class="ticket-id-cell">' + escapeHtml(item.id) + '</span>' +
              '<span class="priority-badge ' + getPriorityClass(item.priority) + '">' + escapeHtml(item.priority) + '</span>' +
              '</div>' +
              '<div class="ticket-summary-title">' + escapeHtml(item.description) + '</div>' +
              '<div class="ticket-submeta">' + escapeHtml(item.employeeName) + ' · ' + escapeHtml(item.email) + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-secondary btn-sm" data-inspect-id="' + escapeHtml(item.id) + '">Inspect</button>' +
              '</div>';
          }

          groupsHtml += '</div></article>';
        }

        groupedWrapEl.innerHTML = groupsHtml;
        bindInspectButtons(groupedWrapEl, sorted);
        return;
      }

      // Table view
      if (groupedWrapEl) groupedWrapEl.hidden = true;
      if (tableWrapEl) tableWrapEl.hidden = false;

      var rowsHtml = '';
      for (var i = 0; i < sorted.length; i++) {
        var t = sorted[i];
        var dateText = formatShortDate(t.createdAt);
        var originLabel = t.source === 'user' ? 'New submission' : 'Sample';
        rowsHtml +=
          '<tr>' +
          '<td class="ticket-id-cell" data-label="Ticket ID">' + escapeHtml(t.id) + '</td>' +
          '<td data-label="Summary & Submitter">' +
          '<div class="ticket-summary-title">' + escapeHtml(t.description) + '</div>' +
          '<div class="ticket-submeta">' +
          escapeHtml(t.employeeName) + ' · ' + escapeHtml(t.email) +
          (dateText ? ' · ' + escapeHtml(dateText) : '') +
          ' · ' + escapeHtml(originLabel) +
          '</div>' +
          '</td>' +
          '<td data-label="Category">' + escapeHtml(t.category) + '</td>' +
          '<td data-label="Priority"><span class="priority-badge ' + getPriorityClass(t.priority) + '">' + escapeHtml(t.priority) + '</span></td>' +
          '<td data-label="Support Team">' + escapeHtml(t.supportTeam) + '</td>' +
          '<td data-label="Details"><button type="button" class="btn btn-secondary btn-sm" data-inspect-id="' + escapeHtml(t.id) + '">Inspect</button></td>' +
          '</tr>';
      }

      tableBody.innerHTML = rowsHtml;
      bindInspectButtons(tableBody, sorted);
    }

    // Wire Queue Tabs
    var queueTabBtns = document.querySelectorAll('[data-queue-tab]');
    for (var q = 0; q < queueTabBtns.length; q++) {
      queueTabBtns[q].addEventListener('click', function () {
        state.queueTab = this.getAttribute('data-queue-tab') || 'all';
        renderTickets();
      });
    }

    // Wire View Mode Toggle (Table vs Grouped by Team)
    var viewModeBtns = document.querySelectorAll('[data-view-mode]');
    for (var v = 0; v < viewModeBtns.length; v++) {
      viewModeBtns[v].addEventListener('click', function () {
        state.viewMode = this.getAttribute('data-view-mode') || 'table';
        for (var j = 0; j < viewModeBtns.length; j++) {
          var isAct = viewModeBtns[j].getAttribute('data-view-mode') === state.viewMode;
          viewModeBtns[j].classList.toggle('active', isAct);
          viewModeBtns[j].setAttribute('aria-pressed', isAct ? 'true' : 'false');
        }
        renderTickets();
      });
    }

    if (searchInput) searchInput.addEventListener('input', renderTickets);
    if (categorySelect) categorySelect.addEventListener('change', renderTickets);
    if (sortSelect) sortSelect.addEventListener('change', renderTickets);

    function resetAllFilters() {
      state.queueTab = 'all';
      if (searchInput) searchInput.value = '';
      if (categorySelect) categorySelect.value = 'All';
      if (sortSelect) sortSelect.value = 'newest';
      renderTickets();
    }

    if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', resetAllFilters);

    var emptyClearBtn = document.getElementById('emptyClearFiltersBtn');
    if (emptyClearBtn) emptyClearBtn.addEventListener('click', resetAllFilters);

    if (resetDemoBtn) {
      resetDemoBtn.addEventListener('click', function () {
        Data.resetDemoData();
        resetAllFilters();
        if (statusNoticeEl) {
          statusNoticeEl.className = 'form-alert form-alert-success visible';
          statusNoticeEl.textContent = 'Demo queue restored to the 12 default sample tickets.';
        }
      });
    }

    renderTickets();
  }

  /* ------------------------------------------------------------------------
     6. DashboardView (dashboard.html)
     ------------------------------------------------------------------------ */
  function drawFallbackBarChart(canvas, labels, values, colors, isDark) {
    if (!canvas || !canvas.getContext) return;
    var parent = canvas.parentElement;
    var width = (parent && parent.clientWidth) || 460;
    var height = 270;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    var ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    var textColor = isDark ? '#FAF5F0' : '#3B2B1E';
    var gridColor = isDark ? '#4B3726' : '#EFE4D8';
    var padLeft = 165;
    var padRight = 34;
    var padTop = 16;
    var padBottom = 20;
    var chartW = Math.max(80, width - padLeft - padRight);
    var chartH = height - padTop - padBottom;
    var maxVal = Math.max.apply(null, values.concat([1]));
    var rowH = chartH / Math.max(1, labels.length);

    ctx.font = '500 12px "DM Sans", sans-serif';
    ctx.textBaseline = 'middle';

    for (var i = 0; i < labels.length; i++) {
      var y = padTop + i * rowH + rowH / 2;
      var barH = Math.min(20, rowH * 0.56);
      var barW = (values[i] / maxVal) * chartW;

      ctx.fillStyle = textColor;
      ctx.textAlign = 'right';
      var shortLabel = labels[i].length > 22 ? labels[i].slice(0, 20) + '…' : labels[i];
      ctx.fillText(shortLabel, padLeft - 12, y);

      ctx.fillStyle = gridColor;
      ctx.fillRect(padLeft, y - barH / 2, chartW, barH);

      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(padLeft, y - barH / 2, Math.max(barW, values[i] > 0 ? 6 : 0), barH);

      ctx.fillStyle = textColor;
      ctx.textAlign = 'left';
      ctx.fillText(String(values[i]), padLeft + barW + 8, y);
    }
  }

  function renderDashboardCharts(metrics) {
    var catCanvas = document.getElementById('categoryChartCanvas');
    var prioCanvas = document.getElementById('priorityChartCanvas');
    if (!catCanvas || !prioCanvas) return;

    var isDark = !document.documentElement.classList.contains('light');
    var textColor = isDark ? '#FAF5F0' : '#3B2B1E';
    var gridColor = isDark ? 'rgba(230, 213, 195, 0.2)' : 'rgba(89, 67, 47, 0.14)';

    var catLabels = Data.CATEGORIES.slice();
    var catValues = catLabels.map(function (c) {
      return metrics.categoryCounts[c] || 0;
    });
    var catColors = ['#E6D5C3', '#98785A', '#C8A986', '#7A5C43', '#D8C7B6', '#D96B52', '#B59B82'];

    var prioLabels = ['P1 Critical', 'P2 High', 'P3 Medium', 'P4 Low'];
    var prioValues = prioLabels.map(function (p) {
      return metrics.priorityCounts[p] || 0;
    });
    var prioColors = ['#ef4444', '#f59e0b', '#3b82f6', '#14b8a6'];

    if (typeof window.Chart === 'function') {
      if (chartInstances.category) chartInstances.category.destroy();
      if (chartInstances.priority) chartInstances.priority.destroy();

      chartInstances.category = new window.Chart(catCanvas, {
        type: 'doughnut',
        data: {
          labels: catLabels,
          datasets: [
            {
              data: catValues,
              backgroundColor: catColors,
              borderColor: isDark ? '#59432F' : '#FFFFFF',
              borderWidth: 2
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'right',
              labels: { color: textColor, boxWidth: 12, padding: 12, font: { size: 12 } }
            }
          }
        }
      });

      chartInstances.priority = new window.Chart(prioCanvas, {
        type: 'bar',
        data: {
          labels: prioLabels,
          datasets: [
            {
              label: 'Tickets',
              data: prioValues,
              backgroundColor: prioColors,
              borderRadius: 6,
              maxBarThickness: 48
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: textColor }, grid: { display: false } },
            y: { beginAtZero: true, ticks: { color: textColor, stepSize: 1, precision: 0 }, grid: { color: gridColor } }
          }
        }
      });
    } else {
      var fallbackNote = document.getElementById('chartModeLabel');
      if (fallbackNote) fallbackNote.textContent = 'Offline Canvas Mode';
      drawFallbackBarChart(catCanvas, catLabels, catValues, catColors, isDark);
      drawFallbackBarChart(prioCanvas, prioLabels, prioValues, prioColors, isDark);
    }
  }

  function initDashboardPage() {
    var allTickets = Data.getAllTickets();
    var metrics = Triage.computeDashboardMetrics(allTickets);

    var totalEl = document.getElementById('dashTotalTickets');
    var p1El = document.getElementById('dashP1Tickets');
    var p2El = document.getElementById('dashP2Tickets');
    var userEl = document.getElementById('dashUserTickets');

    if (totalEl) totalEl.textContent = String(metrics.total);
    if (p1El) p1El.textContent = String(metrics.p1Count);
    if (p2El) p2El.textContent = String(metrics.p2Count);
    if (userEl) userEl.textContent = String(metrics.userSubmitted);

    var teamGroups = Triage.groupTicketsByTeam(allTickets);
    var catListEl = document.getElementById('categoryBreakdownList');
    if (catListEl) {
      var html = '';
      for (var i = 0; i < teamGroups.length; i++) {
        var grp = teamGroups[i];
        var count = grp.tickets.length;
        var pct = metrics.total > 0 ? Math.round((count / metrics.total) * 100) : 0;
        html +=
          '<div>' +
          '<div class="bar-row-top">' +
          '<span><strong>' + escapeHtml(grp.team) + '</strong> · <span class="ticket-submeta">' + escapeHtml(grp.category) + '</span></span>' +
          '<span class="mono">' + count + ' (' + grp.urgentCount + ' urgent · ' + pct + '%)</span>' +
          '</div>' +
          '<div class="bar-track"><div class="bar-fill" style="width: ' + pct + '%"></div></div>' +
          '</div>';
      }
      catListEl.innerHTML = html;
    }

    var slaListEl = document.getElementById('slaReferenceBody');
    if (slaListEl) {
      var slaHtml = '';
      for (var p = 0; p < Data.PRIORITIES.length; p++) {
        var item = Data.PRIORITIES[p];
        var pCount = metrics.priorityCounts[item.level] || 0;
        slaHtml +=
          '<tr>' +
          '<td><span class="priority-badge ' + getPriorityClass(item.level) + '">' + escapeHtml(item.level) + '</span></td>' +
          '<td class="mono">' + pCount + '</td>' +
          '<td>' + escapeHtml(item.sla) + '</td>' +
          '<td>' + escapeHtml(item.description) + '</td>' +
          '</tr>';
      }
      slaListEl.innerHTML = slaHtml;
    }

    renderDashboardCharts(metrics);
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', function () {
    initSharedChrome();
    var page = document.body.getAttribute('data-page');
    if (page === 'home') initHomePage();
    else if (page === 'raise-ticket') initRaiseTicketPage();
    else if (page === 'tickets') initTicketsPage();
    else if (page === 'dashboard') initDashboardPage();
  });
})();
