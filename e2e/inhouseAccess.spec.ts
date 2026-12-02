import { test, expect } from '@playwright/test';
import { getNavItems, isNavParent, canSeeInternal, type AuthUser, type Role } from '../lib/auth';

// Cybernext InHouse in the side panel, by role: one section with Internal (Super Admin, HM and Mod only), then the
// Documentations group (Brand Kit, Project Documents, Maintenance for Super Admin and HM, Holiday Calendar, Leave Status
// where the role has it) and the Tools group (Clock Room, AI Tools).

const user = (role: Role) => ({ username: 'x', role, displayName: 'X', email: 'x@example.invalid' }) as AuthUser;
const section = (role: Role) => {
  const item = getNavItems(user(role)).find(i => isNavParent(i) && i.label === 'Cybernext InHouse');
  if (!item || !isNavParent(item)) throw new Error('no Cybernext InHouse section');
  return item.children;
};
const labels = (role: Role) => section(role).map(l => l.label);

test('Internal is for Super Admin, HM and Mod only', () => {
  for (const role of ['Admin', 'HM', 'Mod'] as Role[]) {
    expect(canSeeInternal(role), role).toBe(true);
    expect(labels(role)[0], role).toBe('Internal');
  }
  for (const role of ['PMWebAdmin', 'PMMarketingAdmin', 'WebAdmin', 'MarketingAdmin', 'WebTeam', 'MarketingTeam'] as Role[]) {
    expect(canSeeInternal(role), role).toBe(false);
    expect(labels(role), role).not.toContain('Internal');
  }
});

test('Maintenance: Super Admin, HM, Mod, the PMs, Web Admin and the Web team', () => {
  for (const role of ['Admin', 'HM', 'Mod', 'PMWebAdmin', 'PMMarketingAdmin', 'WebAdmin', 'WebTeam'] as Role[]) expect(labels(role), role).toContain('Maintenance');
  for (const role of ['MarketingAdmin', 'MarketingTeam'] as Role[]) expect(labels(role), role).not.toContain('Maintenance');
});

test('the order, the headings and Maintenance', () => {
  const hm = section('HM');
  expect(hm.map(l => l.label)).toEqual(['Internal', 'Brand Kit', 'Project Documents', 'Maintenance', 'Holiday Calendar', 'Leave Status', 'Clock Room', 'AI Tools']);
  expect(hm.filter(l => l.group).map(l => [l.group, l.label])).toEqual([['Documentations', 'Brand Kit'], ['Tools', 'Clock Room']]);
  // Mod sees Internal and Maintenance; the Web team sees Maintenance but not Internal; the Marketing team neither
  expect(labels('Mod')).toEqual(['Internal', 'Brand Kit', 'Project Documents', 'Maintenance', 'Holiday Calendar', 'Leave Status', 'Clock Room', 'AI Tools']);
  expect(labels('Mod')).toContain('Maintenance');
  expect(labels('WebTeam')).toEqual(['Brand Kit', 'Project Documents', 'Maintenance', 'Holiday Calendar', 'Clock Room', 'AI Tools']);
  expect(labels('MarketingTeam')).toEqual(['Brand Kit', 'Project Documents', 'Holiday Calendar', 'Clock Room', 'AI Tools']);
  // Internal is one page with the three tabs
  expect(hm[0].tabs?.map(t => t.label)).toEqual(['Websites', 'Case Studies', 'Documentations']);
});
