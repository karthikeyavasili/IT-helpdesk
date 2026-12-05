/**
 * js/triage.js
 * Deterministic keyword & urgency classification engine for PS-01:
 * AI IT Helpdesk Ticket Triage.
 *
 * Pure functions only (no DOM dependencies) so rules are transparent,
 * maintainable, and covered by unit tests.
 */
(function (root, factory) {
  var dataModule = typeof require === 'function' ? require('./data.js') : root.HelpdeskData;
  var api = factory(dataModule);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.HelpdeskTriage = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (HelpdeskData) {
  'use strict';

  /**
   * Ordered category keyword rules.
   * Security is evaluated first so phishing emails or unauthorized access
   * alerts route to InfoSec rather than Email or Login.
   */
  var CATEGORY_RULES = [
    {
      category: 'Security',
      keywords: [
        'phishing', 'suspicious email', 'suspicious link', 'malware', 'ransomware',
        'virus', 'trojan', 'breach', 'data leak', 'unauthorized', 'compromised',
        'hacked', 'scam', 'spoof', 'unknown usb', 'security alert', 'vulnerability',
        'suspicious attachment', 'credential theft', 'stolen laptop'
      ]
    },
    {
      category: 'Login/Account',
      keywords: [
        'password', 'reset password', 'password reset', 'locked out', 'account locked',
        'mfa', '2fa', 'two-factor', 'authenticator', 'sso', 'okta', 'login', 'log in',
        'sign in', 'signin', 'active directory', 'username', 'passkey', 'biometric',
        'expired token', 'cannot login', 'unable to login'
      ]
    },
    {
      category: 'Network/Internet/VPN',
      keywords: [
        'vpn', 'wi-fi', 'wifi', 'internet', 'network', 'ethernet', 'dns', 'ip address',
        'bandwidth', 'packet loss', 'firewall', 'proxy', 'hotspot', 'gateway',
        'no connection', 'disconnecting', 'disconnects', 'cannot connect', 'offline', 'lan cable'
      ]
    },
    {
      category: 'Email/Collaboration',
      keywords: [
        'outlook', 'gmail', 'email', 'e-mail', 'mailbox', 'shared mailbox', 'calendar',
        'invite', 'teams', 'microsoft teams', 'slack', 'zoom', 'google meet',
        'distribution list', 'bounce', 'undeliverable', 'spam filter', 'meeting link'
      ]
    },
    {
      category: 'Hardware/Laptop',
      keywords: [
        'laptop', 'macbook', 'thinkpad', 'dell', 'workstation', 'desktop', 'monitor',
        'display', 'screen', 'flicker', 'keyboard', 'mouse', 'trackpad', 'docking',
        'dock', 'battery', 'swollen', 'charger', 'power adapter', 'webcam',
        'headset', 'microphone', 'printer', 'scanner', 'usb-c', 'overheating', 'fan noise'
      ]
    },
    {
      category: 'Software Access/Installation',
      keywords: [
        'install', 'installation', 'software', 'license', 'licence', 'figma', 'vscode',
        'vs code', 'adobe', 'photoshop', 'acrobat', 'excel', 'office 365', 'jira',
        'confluence', 'github', 'docker', 'python', 'tableau', 'salesforce', 'plugin',
        'extension', 'upgrade', 'update app', 'provisioning', 'admin rights', 'access to'
      ]
    }
  ];

  var PRIORITY_RULES = {
    P1: {
      level: 'P1 Critical',
      keywords: [
        'entire team', 'whole team', 'whole office', 'all users', 'company-wide',
        'everyone', 'production down', 'server down', 'outage', 'payroll',
        'critical', 'emergency', 'urgent', 'immediately', 'asap', 'deadline today',
        'data breach', 'ransomware', 'malware', 'phishing', 'stolen laptop',
        'unauthorized', 'compromised', 'swollen'
      ]
    },
    P2: {
      level: 'P2 High',
      keywords: [
        'locked out', 'cannot work', 'can\'t work', 'blocked', 'blocking', 'blocks',
        'unable to work', 'unable to access', 'completely down', 'won\'t boot', 'won\'t turn on',
        'no longer', 'keeps crashing', 'keeps disconnecting', 'disconnects', 'crashes',
        'failing', 'failed', 'cannot connect', 'can\'t connect', 'cannot login',
        'unable to login', 'since morning', 'broken', 'error 500', 'timeout', 'timing out',
        'stuck', 'unusable'
      ]
    },
    P3: {
      level: 'P3 Medium',
      keywords: [
        'install', 'installation', 'license', 'licence', 'access to', 'request',
        'password reset', 'reset password', 'slow', 'intermittent', 'intermittently',
        'drops', 'calendar', 'shared', 'upgrade', 'setup', 'configure', 'before friday'
      ]
    },
    P4: {
      level: 'P4 Low',
      keywords: [
        'question', 'how to', 'how do i', 'whenever', 'no rush', 'low priority',
        'next week', 'next month', 'future', 'minor', 'cosmetic', 'typo',
        'spare', 'curious', 'guidance', 'documentation'
      ]
    }
  };

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function findMatchedKeywords(normalizedText, keywords) {
    var matches = [];
    for (var i = 0; i < keywords.length; i++) {
      var kw = keywords[i];
      var pattern = new RegExp('(^|[^a-z0-9])' + escapeRegExp(kw) + '([^a-z0-9]|$)', 'i');
      if (pattern.test(normalizedText)) {
        matches.push(kw);
      }
    }
    return matches;
  }

  /**
   * Classifies ticket description into one of the 7 required categories.
   */
  function classifyCategory(description) {
    var text = String(description || '').toLowerCase();
    var bestCategory = 'Other';
    var bestScore = 0;
    var bestMatches = [];

    for (var i = 0; i < CATEGORY_RULES.length; i++) {
      var rule = CATEGORY_RULES[i];
      var matches = findMatchedKeywords(text, rule.keywords);
      if (matches.length > 0) {
        // Security receives a slight priority boost when phishing/breach terms appear alongside email/login terms
        var score = matches.length + (rule.category === 'Security' ? 1.5 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestCategory = rule.category;
          bestMatches = matches;
        }
      }
    }

    return {
      category: bestCategory,
      matchedKeywords: bestMatches
    };
  }

  /**
   * Assigns P1 Critical, P2 High, P3 Medium, or P4 Low and produces a concise
   * one-line reason explaining why that priority was selected.
   */
  function classifyPriority(description, category) {
    var text = String(description || '').toLowerCase();

    var p1Matches = findMatchedKeywords(text, PRIORITY_RULES.P1.keywords);
    if (p1Matches.length > 0) {
      return {
        priority: 'P1 Critical',
        reason: 'Urgent or multi-user impact signal detected ("' + p1Matches.slice(0, 2).join('", "') + '").'
      };
    }

    if (category === 'Security') {
      return {
        priority: 'P1 Critical',
        reason: 'Security incidents are automatically escalated to P1 Critical for InfoSec containment.'
      };
    }

    var p2Matches = findMatchedKeywords(text, PRIORITY_RULES.P2.keywords);
    if (p2Matches.length > 0) {
      return {
        priority: 'P2 High',
        reason: 'Active work blocker or service failure detected ("' + p2Matches.slice(0, 2).join('", "') + '").'
      };
    }

    var p4Matches = findMatchedKeywords(text, PRIORITY_RULES.P4.keywords);
    var p3Matches = findMatchedKeywords(text, PRIORITY_RULES.P3.keywords);

    if (p4Matches.length > 0 && p3Matches.length === 0) {
      return {
        priority: 'P4 Low',
        reason: 'Informational or flexible-timeline indicator detected ("' + p4Matches.slice(0, 2).join('", "') + '").'
      };
    }

    if (p3Matches.length > 0) {
      return {
        priority: 'P3 Medium',
        reason: 'Standard operational or access request detected ("' + p3Matches.slice(0, 2).join('", "') + '").'
      };
    }

    return {
      priority: 'P3 Medium',
      reason: 'Default P3 Medium assigned for standard single-user IT assistance.'
    };
  }

  /**
   * Validates ticket form fields before running triage.
   */
  function validateTicketInput(input) {
    var name = String((input && input.employeeName) || '').trim();
    var email = String((input && input.email) || '').trim();
    var description = String((input && input.description) || '').trim();

    var errors = {};

    if (!name) {
      errors.employeeName = 'Please enter your full name.';
    } else if (name.length < 2) {
      errors.employeeName = 'Employee name must be at least 2 characters.';
    }

    var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email) {
      errors.email = 'Please enter your work email address.';
    } else if (!emailRegex.test(email)) {
      errors.email = 'Please enter a valid email address (e.g., alex.rivera@company.com).';
    }

    if (!description) {
      errors.description = 'Please describe the IT issue you are experiencing.';
    } else if (description.length < 10) {
      errors.description = 'Please provide at least 10 characters so triage rules can classify the issue.';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      cleaned: {
        employeeName: name,
        email: email,
        description: description
      }
    };
  }

  /**
   * Runs full end-to-end triage for a validated ticket submission.
   */
  function triageTicket(input) {
    var name = String((input && input.employeeName) || '').trim();
    var email = String((input && input.email) || '').trim();
    var description = String((input && input.description) || '').trim();
    var ticketId = (input && input.id) || HelpdeskData.generateNextTicketId();

    var catResult = classifyCategory(description);
    var prioResult = classifyPriority(description, catResult.category);
    var supportTeam = HelpdeskData.CATEGORY_TO_TEAM[catResult.category] || 'General IT Service Desk';
    var suggestedResponse = HelpdeskData.buildSuggestedResponse(catResult.category, name, ticketId);

    return {
      id: ticketId,
      employeeName: name,
      email: email,
      description: description,
      category: catResult.category,
      matchedKeywords: catResult.matchedKeywords,
      priority: prioResult.priority,
      priorityReason: prioResult.reason,
      supportTeam: supportTeam,
      suggestedResponse: suggestedResponse,
      createdAt: new Date().toISOString(),
      source: 'user'
    };
  }

  /**
   * Filters tickets by live search query, category, and priority.
   */
  function filterTickets(tickets, filters) {
    var list = Array.isArray(tickets) ? tickets : [];
    var query = String((filters && filters.query) || '').trim().toLowerCase();
    var category = String((filters && filters.category) || 'All');
    var priority = String((filters && filters.priority) || 'All');

    return list.filter(function (ticket) {
      if (category !== 'All' && ticket.category !== category) {
        return false;
      }
      if (priority !== 'All' && ticket.priority !== priority) {
        return false;
      }
      if (query) {
        var haystack = [
          ticket.id,
          ticket.employeeName,
          ticket.email,
          ticket.description,
          ticket.category,
          ticket.priority,
          ticket.supportTeam
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  /**
   * Computes counts by category and priority for the Dashboard page.
   */
  function computeDashboardMetrics(tickets) {
    var list = Array.isArray(tickets) ? tickets : [];
    var categoryCounts = {};
    var priorityCounts = {
      'P1 Critical': 0,
      'P2 High': 0,
      'P3 Medium': 0,
      'P4 Low': 0
    };
    var userSubmittedCount = 0;

    for (var c = 0; c < HelpdeskData.CATEGORIES.length; c++) {
      categoryCounts[HelpdeskData.CATEGORIES[c]] = 0;
    }

    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (Object.prototype.hasOwnProperty.call(categoryCounts, t.category)) {
        categoryCounts[t.category] += 1;
      } else {
        categoryCounts['Other'] = (categoryCounts['Other'] || 0) + 1;
      }

      if (Object.prototype.hasOwnProperty.call(priorityCounts, t.priority)) {
        priorityCounts[t.priority] += 1;
      }

      if (t.source === 'user') {
        userSubmittedCount += 1;
      }
    }

    return {
      total: list.length,
      userSubmitted: userSubmittedCount,
      p1Count: priorityCounts['P1 Critical'],
      p2Count: priorityCounts['P2 High'],
      highUrgencyCount: priorityCounts['P1 Critical'] + priorityCounts['P2 High'],
      categoryCounts: categoryCounts,
      priorityCounts: priorityCounts
    };
  }

  var PRIORITY_RANK = {
    'P1 Critical': 1,
    'P2 High': 2,
    'P3 Medium': 3,
    'P4 Low': 4
  };

  function getSlaForPriority(priority) {
    var list = HelpdeskData.PRIORITIES || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].level === priority) {
        return list[i].sla;
      }
    }
    return '4 hr response · 2 business days';
  }

  /**
   * Sorts tickets by newest, highest priority first, or ticket ID.
   */
  function sortTickets(tickets, sortBy) {
    var list = (Array.isArray(tickets) ? tickets : []).slice();
    var mode = sortBy || 'newest';

    list.sort(function (a, b) {
      if (mode === 'priority-desc') {
        var rankDiff = (PRIORITY_RANK[a.priority] || 99) - (PRIORITY_RANK[b.priority] || 99);
        if (rankDiff !== 0) return rankDiff;
      }
      if (mode === 'id-asc') {
        return String(a.id || '').localeCompare(String(b.id || ''));
      }
      // Default: newest (user-submitted first, then newest timestamp)
      var timeA = Date.parse(a.createdAt || '') || 0;
      var timeB = Date.parse(b.createdAt || '') || 0;
      if (timeB !== timeA) return timeB - timeA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });

    return list;
  }

  /**
   * Groups tickets by their assigned IT support team for organized queue views.
   */
  function groupTicketsByTeam(tickets) {
    var list = Array.isArray(tickets) ? tickets : [];
    var groups = [];
    var byTeam = {};

    for (var c = 0; c < HelpdeskData.CATEGORIES.length; c++) {
      var cat = HelpdeskData.CATEGORIES[c];
      var teamName = HelpdeskData.CATEGORY_TO_TEAM[cat];
      var entry = {
        category: cat,
        team: teamName,
        tickets: [],
        urgentCount: 0
      };
      byTeam[teamName] = entry;
      groups.push(entry);
    }

    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var target = byTeam[t.supportTeam] || byTeam['General IT Service Desk'];
      if (target) {
        target.tickets.push(t);
        if (t.priority === 'P1 Critical' || t.priority === 'P2 High') {
          target.urgentCount += 1;
        }
      }
    }

    return groups;
  }

  return {
    CATEGORY_RULES: CATEGORY_RULES,
    PRIORITY_RULES: PRIORITY_RULES,
    classifyCategory: classifyCategory,
    classifyPriority: classifyPriority,
    validateTicketInput: validateTicketInput,
    triageTicket: triageTicket,
    filterTickets: filterTickets,
    sortTickets: sortTickets,
    groupTicketsByTeam: groupTicketsByTeam,
    getSlaForPriority: getSlaForPriority,
    computeDashboardMetrics: computeDashboardMetrics
  };
});
