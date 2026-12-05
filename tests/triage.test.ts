import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HelpdeskData = require('../js/data.js');
const HelpdeskTriage = require('../js/triage.js');

test('SAMPLE_TICKETS has at least 10 realistic tickets covering all categories', () => {
  assert.ok(HelpdeskData.SAMPLE_TICKETS.length >= 10);
  const categoriesPresent = new Set(HelpdeskData.SAMPLE_TICKETS.map((t: any) => t.category));
  for (const cat of HelpdeskData.CATEGORIES) {
    assert.ok(categoriesPresent.has(cat), `Missing sample ticket for category: ${cat}`);
  }
});

test('classifyCategory routes all 7 exact categories accurately', () => {
  assert.equal(
    HelpdeskTriage.classifyCategory('Received a suspicious phishing email asking for my Okta password').category,
    'Security'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('I am locked out of Okta SSO because my MFA token expired').category,
    'Login/Account'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('Corporate VPN keeps disconnecting and Wi-Fi drops constantly').category,
    'Network/Internet/VPN'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('Outlook shared mailbox and Teams calendar invites are not syncing').category,
    'Email/Collaboration'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('My MacBook laptop battery is swollen and monitor dock is flickering').category,
    'Hardware/Laptop'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('Please install VS Code and approve a Figma license for my workstation').category,
    'Software Access/Installation'
  );
  assert.equal(
    HelpdeskTriage.classifyCategory('Could you clarify the office relocation timeline for next month?').category,
    'Other'
  );
});

test('classifyPriority assigns P1-P4 and always returns a concise one-line reason', () => {
  const p1 = HelpdeskTriage.classifyPriority(
    'VPN gateway outage is blocking the entire finance team from running payroll.',
    'Network/Internet/VPN'
  );
  assert.equal(p1.priority, 'P1 Critical');
  assert.ok(p1.reason.length > 10 && !p1.reason.includes('\n'));

  const p1Sec = HelpdeskTriage.classifyPriority(
    'Found a strange attachment in my inbox.',
    'Security'
  );
  assert.equal(p1Sec.priority, 'P1 Critical');

  const p2 = HelpdeskTriage.classifyPriority(
    'My laptop won\'t boot since morning and I am completely blocked.',
    'Hardware/Laptop'
  );
  assert.equal(p2.priority, 'P2 High');
  assert.ok(p2.reason.length > 10);

  const p2BlocksAccess = HelpdeskTriage.classifyPriority(
    'My corporate VPN disconnects every 5 minutes and blocks my access to internal engineering dashboards.',
    'Network/Internet/VPN'
  );
  assert.equal(p2BlocksAccess.priority, 'P2 High');

  const p3 = HelpdeskTriage.classifyPriority(
    'Requesting installation of Adobe Acrobat license on my desktop.',
    'Software Access/Installation'
  );
  assert.equal(p3.priority, 'P3 Medium');
  assert.ok(p3.reason.length > 10);

  const p4 = HelpdeskTriage.classifyPriority(
    'How to update my directory bio whenever convenient next week?',
    'Other'
  );
  assert.equal(p4.priority, 'P4 Low');
  assert.ok(p4.reason.length > 10);
});

test('validateTicketInput blocks empty fields, invalid emails, and short descriptions', () => {
  const emptyRes = HelpdeskTriage.validateTicketInput({
    employeeName: '',
    email: '',
    description: ''
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.employeeName);
  assert.ok(emptyRes.errors.email);
  assert.ok(emptyRes.errors.description);

  const badEmailRes = HelpdeskTriage.validateTicketInput({
    employeeName: 'Alex Rivera',
    email: 'not-an-email',
    description: 'Laptop keyboard keys are sticking'
  });
  assert.equal(badEmailRes.valid, false);
  assert.ok(badEmailRes.errors.email);

  const shortDescRes = HelpdeskTriage.validateTicketInput({
    employeeName: 'Alex Rivera',
    email: 'alex@acme-corp.com',
    description: 'help me'
  });
  assert.equal(shortDescRes.valid, false);
  assert.ok(shortDescRes.errors.description);

  const validRes = HelpdeskTriage.validateTicketInput({
    employeeName: '  Alex Rivera ',
    email: 'alex.rivera@acme-corp.com',
    description: 'My corporate VPN disconnects every 5 minutes.'
  });
  assert.equal(validRes.valid, true);
  assert.equal(validRes.cleaned.employeeName, 'Alex Rivera');
});

test('triageTicket assigns team and tailored suggested response', () => {
  const result = HelpdeskTriage.triageTicket({
    id: 'TKT-9999',
    employeeName: 'Samira Chen',
    email: 'samira.chen@acme-corp.com',
    description: 'Cannot connect to office Wi-Fi or VPN gateway since morning.'
  });
  assert.equal(result.category, 'Network/Internet/VPN');
  assert.equal(result.supportTeam, 'Network & VPN Operations');
  assert.equal(result.priority, 'P2 High');
  assert.ok(result.suggestedResponse.includes('Samira'));
  assert.ok(result.suggestedResponse.includes('TKT-9999'));
  assert.ok(result.suggestedResponse.includes('Network & VPN Operations'));
});

test('filterTickets filters by search query, category, and priority', () => {
  const all = HelpdeskData.SAMPLE_TICKETS;
  const vpnOnly = HelpdeskTriage.filterTickets(all, {
    query: '',
    category: 'Network/Internet/VPN',
    priority: 'All'
  });
  assert.ok(vpnOnly.length >= 2);
  assert.ok(vpnOnly.every((t: any) => t.category === 'Network/Internet/VPN'));

  const searchMaya = HelpdeskTriage.filterTickets(all, {
    query: 'maya',
    category: 'All',
    priority: 'All'
  });
  assert.equal(searchMaya.length, 1);
  assert.equal(searchMaya[0].id, 'TKT-1001');

  const p1Security = HelpdeskTriage.filterTickets(all, {
    query: '',
    category: 'Security',
    priority: 'P1 Critical'
  });
  assert.ok(p1Security.length >= 2);
  assert.ok(p1Security.every((t: any) => t.category === 'Security' && t.priority === 'P1 Critical'));
});

test('computeDashboardMetrics aggregates counts accurately', () => {
  const metrics = HelpdeskTriage.computeDashboardMetrics(HelpdeskData.SAMPLE_TICKETS);
  assert.equal(metrics.total, HelpdeskData.SAMPLE_TICKETS.length);
  const sumCategories = Object.values(metrics.categoryCounts).reduce(
    (acc: number, v: any) => acc + Number(v),
    0
  );
  assert.equal(sumCategories, metrics.total);
  const sumPriorities = Object.values(metrics.priorityCounts).reduce(
    (acc: number, v: any) => acc + Number(v),
    0
  );
  assert.equal(sumPriorities, metrics.total);
});

test('sortTickets orders by priority-desc and id-asc', () => {
  const byPriority = HelpdeskTriage.sortTickets(HelpdeskData.SAMPLE_TICKETS, 'priority-desc');
  assert.equal(byPriority[0].priority, 'P1 Critical');
  assert.equal(byPriority[byPriority.length - 1].priority, 'P4 Low');

  const byId = HelpdeskTriage.sortTickets(HelpdeskData.SAMPLE_TICKETS, 'id-asc');
  assert.equal(byId[0].id, 'TKT-1001');
  assert.equal(byId[byId.length - 1].id, 'TKT-1012');
});

test('groupTicketsByTeam groups tickets cleanly across all 7 teams', () => {
  const groups = HelpdeskTriage.groupTicketsByTeam(HelpdeskData.SAMPLE_TICKETS);
  assert.equal(groups.length, 7);
  const totalGrouped = groups.reduce((acc: number, g: any) => acc + g.tickets.length, 0);
  assert.equal(totalGrouped, HelpdeskData.SAMPLE_TICKETS.length);
  const infosec = groups.find((g: any) => g.category === 'Security');
  assert.ok(infosec && infosec.urgentCount >= 2);
});

test('getSlaForPriority returns SLA target strings', () => {
  assert.ok(HelpdeskTriage.getSlaForPriority('P1 Critical').includes('15 min'));
  assert.ok(HelpdeskTriage.getSlaForPriority('P4 Low').includes('1 business day'));
});

