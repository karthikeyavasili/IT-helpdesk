/**
 * js/data.js
 * Core dataset, category-to-team mappings, SLA definitions, suggested first
 * responses, and localStorage helpers for PS-01: AI IT Helpdesk Ticket Triage.
 *
 * Designed as an IIFE + UMD export so it runs cleanly over file:// (no CORS
 * module errors) as well as in Node.js unit tests.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.HelpdeskData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var STORAGE_KEYS = {
    SUBMITTED_TICKETS: 'triagedesk_submitted_tickets_v1',
    THEME: 'triagedesk_theme_v1'
  };

  var CATEGORIES = [
    'Login/Account',
    'Hardware/Laptop',
    'Software Access/Installation',
    'Network/Internet/VPN',
    'Email/Collaboration',
    'Security',
    'Other'
  ];

  var PRIORITIES = [
    {
      level: 'P1 Critical',
      sla: '15 min response · 4 hr target',
      description: 'Widespread outage, active security threat, or complete blocker halting team operations.'
    },
    {
      level: 'P2 High',
      sla: '1 hr response · 8 hr target',
      description: 'Single user completely blocked from core work, or degraded business-critical service.'
    },
    {
      level: 'P3 Medium',
      sla: '4 hr response · 2 business days',
      description: 'Standard software install, access request, or intermittent issue with a workaround.'
    },
    {
      level: 'P4 Low',
      sla: '1 business day · 5 business days',
      description: 'General how-to question, cosmetic defect, or non-urgent advance scheduling.'
    }
  ];

  var CATEGORY_TO_TEAM = {
    'Login/Account': 'Identity & Access Management',
    'Hardware/Laptop': 'Workplace Hardware Team',
    'Software Access/Installation': 'Application & Licensing Team',
    'Network/Internet/VPN': 'Network & VPN Operations',
    'Email/Collaboration': 'Messaging & Collaboration Team',
    'Security': 'InfoSec / Incident Response',
    'Other': 'General IT Service Desk'
  };

  /**
   * Builds a polite, actionable first reply tailored to the detected category.
   */
  function buildSuggestedResponse(category, employeeName, ticketId) {
    var firstName = (employeeName || 'there').trim().split(/\s+/)[0] || 'there';
    var ref = ticketId ? ' (Ref: ' + ticketId + ')' : '';

    var templates = {
      'Login/Account':
        'Hi ' + firstName + ', thanks for reaching out' + ref + '. Your account access request has been routed to Identity & Access Management. While an engineer reviews your SSO/MFA status, please verify your backup authenticator app is synced and avoid repeated login attempts that may extend a lockout.',
      'Hardware/Laptop':
        'Hi ' + firstName + ', we have logged your hardware issue' + ref + ' with our Workplace Hardware Team. Please save any open work and note your laptop asset tag on the underside of the device; a technician will follow up shortly with diagnostics or a loaner replacement option.',
      'Software Access/Installation':
        'Hi ' + firstName + ', your software request' + ref + ' has been assigned to the Application & Licensing Team. We are checking seat availability and manager approval rules now, and will push the package or provisioning link directly to your workstation shortly.',
      'Network/Internet/VPN':
        'Hi ' + firstName + ', Network & VPN Operations has received your connectivity report' + ref + '. In the meantime, please note whether you are on office Wi-Fi, home broadband, or mobile hotspot, and avoid toggling the VPN client repeatedly while we inspect gateway logs.',
      'Email/Collaboration':
        'Hi ' + firstName + ', the Messaging & Collaboration Team is reviewing your ticket' + ref + '. If this affects a shared mailbox, calendar, or Teams/Slack channel, please keep any error bounce headers handy so we can trace delivery right away.',
      'Security':
        'Hi ' + firstName + ', thank you for reporting this promptly' + ref + '. InfoSec / Incident Response has prioritized your alert. Please do not click any links, reply to the sender, or forward attachments—keep the device online unless instructed otherwise while an analyst reaches out.',
      'Other':
        'Hi ' + firstName + ', thank you for contacting the IT Service Desk' + ref + '. Your request has been queued with our General IT Service Desk specialists, who will review the details and follow up with next steps shortly.'
    };

    return templates[category] || templates['Other'];
  }

  /**
   * 12 realistic default IT helpdesk tickets covering all 7 categories and 4 priorities.
   */
  var SAMPLE_TICKETS = [
    {
      id: 'TKT-1001',
      employeeName: 'Maya Lin',
      email: 'maya.lin@acme-corp.com',
      description: 'Corporate VPN gateway is timing out for our entire 14-person finance team and blocking payroll exports.',
      category: 'Network/Internet/VPN',
      priority: 'P1 Critical',
      priorityReason: 'Matched multi-user outage and business-critical blocker keywords ("entire", "blocking", "payroll").',
      supportTeam: 'Network & VPN Operations',
      suggestedResponse: buildSuggestedResponse('Network/Internet/VPN', 'Maya Lin', 'TKT-1001'),
      createdAt: '2026-12-04T08:15:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1002',
      employeeName: 'Daniel Okafor',
      email: 'd.okafor@acme-corp.com',
      description: 'Received a suspicious phishing email asking to verify my Okta password via an external link.',
      category: 'Security',
      priority: 'P1 Critical',
      priorityReason: 'Security threat keyword ("phishing", "suspicious") requires immediate InfoSec triage.',
      supportTeam: 'InfoSec / Incident Response',
      suggestedResponse: buildSuggestedResponse('Security', 'Daniel Okafor', 'TKT-1002'),
      createdAt: '2026-12-04T08:42:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1003',
      employeeName: 'Priya Nair',
      email: 'priya.nair@acme-corp.com',
      description: 'My Okta MFA token stopped syncing after I replaced my phone and now I am locked out of my account.',
      category: 'Login/Account',
      priority: 'P2 High',
      priorityReason: 'Individual lockout keyword ("locked out") prevents sign-in to core work tools.',
      supportTeam: 'Identity & Access Management',
      suggestedResponse: buildSuggestedResponse('Login/Account', 'Priya Nair', 'TKT-1003'),
      createdAt: '2026-12-04T09:05:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1004',
      employeeName: 'Lucas Meyer',
      email: 'lucas.meyer@acme-corp.com',
      description: 'ThinkPad battery is swollen and the trackpad no longer clicks reliably during meetings.',
      category: 'Hardware/Laptop',
      priority: 'P2 High',
      priorityReason: 'Hardware safety and functional failure ("swollen", "no longer") requires prompt replacement.',
      supportTeam: 'Workplace Hardware Team',
      suggestedResponse: buildSuggestedResponse('Hardware/Laptop', 'Lucas Meyer', 'TKT-1004'),
      createdAt: '2026-12-04T09:28:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1005',
      employeeName: 'Sofia Alvarez',
      email: 'sofia.alvarez@acme-corp.com',
      description: 'Need a Figma Organization editor license and installation approved for the Q1 design sprint.',
      category: 'Software Access/Installation',
      priority: 'P3 Medium',
      priorityReason: 'Standard provisioning request ("license", "installation") with no active outage.',
      supportTeam: 'Application & Licensing Team',
      suggestedResponse: buildSuggestedResponse('Software Access/Installation', 'Sofia Alvarez', 'TKT-1005'),
      createdAt: '2026-12-04T09:50:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1006',
      employeeName: 'Ethan Brooks',
      email: 'ethan.brooks@acme-corp.com',
      description: 'Outlook shared mailbox for customer-support@acme-corp.com is failing to sync new replies since morning.',
      category: 'Email/Collaboration',
      priority: 'P2 High',
      priorityReason: 'Service failure affecting shared team communications ("failing", "since morning").',
      supportTeam: 'Messaging & Collaboration Team',
      suggestedResponse: buildSuggestedResponse('Email/Collaboration', 'Ethan Brooks', 'TKT-1006'),
      createdAt: '2026-12-04T10:12:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1007',
      employeeName: 'Hannah Kim',
      email: 'hannah.kim@acme-corp.com',
      description: 'Floor 4 conference room Wi-Fi signal drops intermittently when presenting video calls.',
      category: 'Network/Internet/VPN',
      priority: 'P3 Medium',
      priorityReason: 'Intermittent connectivity degradation ("intermittently", "drops") with wired fallback.',
      supportTeam: 'Network & VPN Operations',
      suggestedResponse: buildSuggestedResponse('Network/Internet/VPN', 'Hannah Kim', 'TKT-1007'),
      createdAt: '2026-12-04T10:40:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1008',
      employeeName: 'Noah Patel',
      email: 'noah.patel@acme-corp.com',
      description: 'Could you please show me how to update my emergency contact directory details next week?',
      category: 'Other',
      priority: 'P4 Low',
      priorityReason: 'Informational inquiry and flexible timeline ("how to", "next week").',
      supportTeam: 'General IT Service Desk',
      suggestedResponse: buildSuggestedResponse('Other', 'Noah Patel', 'TKT-1008'),
      createdAt: '2026-12-04T11:05:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1009',
      employeeName: 'Claire Dubois',
      email: 'claire.dubois@acme-corp.com',
      description: 'Unknown USB drive was found plugged into a lobby kiosk; possible unauthorized hardware risk.',
      category: 'Security',
      priority: 'P1 Critical',
      priorityReason: 'Active physical security indicator ("unauthorized", "security risk") escalated to InfoSec.',
      supportTeam: 'InfoSec / Incident Response',
      suggestedResponse: buildSuggestedResponse('Security', 'Claire Dubois', 'TKT-1009'),
      createdAt: '2026-12-04T11:30:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1010',
      employeeName: 'Marcus Vance',
      email: 'marcus.vance@acme-corp.com',
      description: 'Please install Docker Desktop and grant local developer package access on my workstation.',
      category: 'Software Access/Installation',
      priority: 'P3 Medium',
      priorityReason: 'Routine software installation and entitlement request ("install", "access").',
      supportTeam: 'Application & Licensing Team',
      suggestedResponse: buildSuggestedResponse('Software Access/Installation', 'Marcus Vance', 'TKT-1010'),
      createdAt: '2026-12-04T12:00:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1011',
      employeeName: 'Aisha Rahman',
      email: 'aisha.rahman@acme-corp.com',
      description: 'Need a password reset link for my legacy HR portal account before Friday.',
      category: 'Login/Account',
      priority: 'P3 Medium',
      priorityReason: 'Standard credential reset request ("password reset") with non-immediate deadline.',
      supportTeam: 'Identity & Access Management',
      suggestedResponse: buildSuggestedResponse('Login/Account', 'Aisha Rahman', 'TKT-1011'),
      createdAt: '2026-12-04T13:10:00Z',
      source: 'sample'
    },
    {
      id: 'TKT-1012',
      employeeName: 'Owen Gallagher',
      email: 'owen.gallagher@acme-corp.com',
      description: 'Question about ordering a spare USB-C monitor cable whenever hardware inventory is restocked.',
      category: 'Hardware/Laptop',
      priority: 'P4 Low',
      priorityReason: 'Low-urgency accessory inquiry ("question", "whenever") without work stoppage.',
      supportTeam: 'Workplace Hardware Team',
      suggestedResponse: buildSuggestedResponse('Hardware/Laptop', 'Owen Gallagher', 'TKT-1012'),
      createdAt: '2026-12-04T14:20:00Z',
      source: 'sample'
    }
  ];

  function safeGetStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage;
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function loadSubmittedTickets() {
    var storage = safeGetStorage();
    if (!storage) return [];
    try {
      var raw = storage.getItem(STORAGE_KEYS.SUBMITTED_TICKETS);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveSubmittedTicket(ticket) {
    var existing = loadSubmittedTickets();
    var updated = [ticket].concat(existing);
    var storage = safeGetStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEYS.SUBMITTED_TICKETS, JSON.stringify(updated));
      } catch (_err) {
        // Ignore quota errors in restricted browsing contexts
      }
    }
    return updated;
  }

  function getAllTickets() {
    var submitted = loadSubmittedTickets();
    return submitted.concat(SAMPLE_TICKETS);
  }

  function generateNextTicketId() {
    var all = getAllTickets();
    var maxNum = 1000;
    for (var i = 0; i < all.length; i++) {
      var match = /^TKT-(\d+)$/i.exec(String(all[i].id || ''));
      if (match) {
        var n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    return 'TKT-' + (maxNum + 1);
  }

  function resetDemoData() {
    var storage = safeGetStorage();
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEYS.SUBMITTED_TICKETS);
      } catch (_err) {
        // No-op
      }
    }
    return SAMPLE_TICKETS.slice();
  }

  function getThemePreference() {
    var storage = safeGetStorage();
    if (storage) {
      try {
        var saved = storage.getItem(STORAGE_KEYS.THEME);
        if (saved === 'dark' || saved === 'light') return saved;
      } catch (_err) {
        // Fall through
      }
    }
    return 'dark';
  }

  function setThemePreference(theme) {
    var storage = safeGetStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEYS.THEME, theme);
      } catch (_err) {
        // No-op
      }
    }
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    CATEGORIES: CATEGORIES,
    PRIORITIES: PRIORITIES,
    CATEGORY_TO_TEAM: CATEGORY_TO_TEAM,
    SAMPLE_TICKETS: SAMPLE_TICKETS,
    buildSuggestedResponse: buildSuggestedResponse,
    loadSubmittedTickets: loadSubmittedTickets,
    saveSubmittedTicket: saveSubmittedTicket,
    getAllTickets: getAllTickets,
    generateNextTicketId: generateNextTicketId,
    resetDemoData: resetDemoData,
    getThemePreference: getThemePreference,
    setThemePreference: setThemePreference
  };
});
