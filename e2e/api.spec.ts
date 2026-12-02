import { test, expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'crypto';
import { PASSWORD, TEST_LOCATION, USERS, query, type E2EUser } from './helpers';
import { SHEET_IDS, TOOLS_SHEET_ID, USER_DETAILS_SHEET_ID, LEAVE_SHEET_ID } from '../lib/config';

// Server-side rules, checked without the UI.

const FETCH = { 'sec-fetch-mode': 'cors', 'sec-fetch-dest': 'empty' };
const dataUrl = (sheetId: string, range: string) =>
  `/api/data?sheetId=${encodeURIComponent(sheetId)}&range=${encodeURIComponent(range)}`;

async function signIn(request: APIRequestContext, user: E2EUser) {
  const res = await request.post('/api/login', {
    data: { identifier: user.loginWith === 'username' ? user.username : user.email, password: PASSWORD, location: TEST_LOCATION },
  });
  expect(res.status()).toBe(200);
}

test('every data route refuses requests without a login', async ({ playwright, baseURL }) => {
  const anon = await playwright.request.newContext({ baseURL });
  for (const path of ['/api/bandwidth-tasks', '/api/pm-bandwidth', '/api/marketing-team', '/api/inhouse', '/api/pm-users', '/api/admin-users', dataUrl(TOOLS_SHEET_ID, "'News'!A1:Z10000")]) {
    expect((await anon.get(path, { headers: FETCH })).status(), path).toBe(401);
  }
  expect((await anon.post('/api/update-status', { data: {} })).status()).toBe(401);
  expect((await anon.post('/api/forms', { data: {} })).status()).toBe(401);
  await anon.dispose();
});

test('the data routes only serve and edit the dashboard\'s own datasets', async ({ request }) => {
  await signIn(request, USERS.team);
  expect((await request.get(dataUrl(TOOLS_SHEET_ID, "'News'!A1:Z10000"), { headers: FETCH })).status()).toBe(200);
  expect((await request.get(dataUrl(USER_DETAILS_SHEET_ID, "'Sheet2'!A1:D200"), { headers: FETCH })).status()).toBe(403);
  expect((await request.get(dataUrl(LEAVE_SHEET_ID, "'Sheet2'!A1:D200"), { headers: FETCH })).status()).toBe(403);
  expect((await request.get(dataUrl(USER_DETAILS_SHEET_ID, "'UserDetails'!A1:Z200"), { headers: FETCH })).status()).toBe(403);
  const write = (spreadsheetId: string, sheetName: string) =>
    request.post('/api/update-status', { data: { spreadsheetId, sheetName, row: 1, colIndex: 0, value: 'x' } });
  expect((await write(USER_DETAILS_SHEET_ID, 'UserDetails')).status()).toBe(403);
  expect((await write(LEAVE_SHEET_ID, 'Sheet2')).status()).toBe(403);
  expect((await write(SHEET_IDS['1'], 'Leaderboard')).status()).toBe(403);
});

test('entry forms validate answers and store a submission only once', async ({ request }) => {
  await signIn(request, USERS.admin);
  const missing = await request.post('/api/forms', { data: { form: 'web-task', submissionId: randomUUID(), answers: { 'Project Name': 'YDB' } } });
  expect(missing.status()).toBe(422);
  expect(Object.keys((await missing.json()).errors)).toEqual(expect.arrayContaining(['Task Name', 'Task URL', 'Task Priority', 'Team Required']));

  const base = { 'Project Name': 'YDB', 'Task Name': 'Video Editing', 'Task URL': 'x', 'Team Required': 'QA' };
  const bad = await request.post('/api/forms', { data: { form: 'web-task', submissionId: randomUUID(), answers: { ...base, 'Task Priority': 'Whenever' } } });
  expect(bad.status()).toBe(422);
  const extra = await request.post('/api/forms', { data: { form: 'web-task', submissionId: randomUUID(), answers: { ...base, 'Task Priority': 'Low', 'PM Status': 'Approved' } } });
  expect(extra.status()).toBe(422);

  const submissionId = randomUUID();
  const project = `E2E Once ${submissionId.slice(0, 8)}`;
  const answers = { ...base, 'Project Name': project, 'Task Priority': 'Low' };
  const first = await (await request.post('/api/forms', { data: { form: 'web-task', submissionId, answers } })).json();
  const second = await (await request.post('/api/forms', { data: { form: 'web-task', submissionId, answers } })).json();
  expect(first).toMatchObject({ success: true, duplicate: false });
  expect(second).toMatchObject({ success: true, duplicate: true });
  const rows = await query<{ n: number }[]>('SELECT COUNT(*) AS n FROM web_tasks WHERE project_name = ?', [project]);
  expect(Number(rows[0].n)).toBe(1);
});

test('nothing is offered to search engines', async ({ request }) => {
  for (const path of ['/', '/api/login', '/favicon.ico']) {
    expect((await request.get(path)).headers()['x-robots-tag'], path).toBe('noindex, nofollow, noarchive');
  }
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/<meta name="robots" content="noindex, nofollow, nocache"/);
});

test('the retired Google Forms endpoint no longer accepts anything', async ({ request }) => {
  const res = await request.post('/api/intake', { data: { form: 'leaderboard' }, headers: { authorization: 'Bearer x' } });
  expect(res.status()).toBe(404);
});
