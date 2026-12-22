/*
API tests | Bingebook
Needs the seeded database: createdb bingebook_db, then psql -d bingebook_db -f db/bingebook_db.sql
OMDb is faked, so no key or network is needed.
*/


const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, describe, it } = require('node:test');
const axios = require('axios');

const app = require('./app');
const db = require('./helpers/db');

const username = 'test_new_user';
const removeTestUser = () => db.none('DELETE FROM users WHERE username = $1', [username]);

let server;
let baseUrl;

const request = async (path, method = 'GET', body) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  const text = await response.text();
  return { status: response.status, json: text.startsWith('{') ? JSON.parse(text) : null };
};

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  await removeTestUser();
});

after(async () => {
  await removeTestUser();
  server.close();
  await db.$pool.end();
});

describe('database routes', () => {
  const paths = [
    '/users', '/users/1', '/shows', '/shows/1', '/shows/imdb/tt2442560', '/shows/genre/1/1',
    '/genres', '/users-shows', '/users-shows/user/1', '/users-shows/user/1/imdb/tt2442560', '/comments/1/1'
  ];

  for (const path of paths) {
    it(`GET ${path} succeeds`, async () => {
      const { status, json } = await request(path);
      assert.equal(status, 200);
      assert.equal(json.status, 'success');
    });
  }

  it('adds a user once', async () => {
    assert.equal((await request('/users', 'POST', { username })).status, 201);
    assert.equal((await request('/users', 'POST', { username })).status, 403);
  });

  it('rejects a request without a body', async () => {
    assert.equal((await request('/users', 'POST')).status, 400);
  });

  it('answers 404 when updating a show the user does not have', async () => {
    const { status } = await request('/users-shows/update/1/999999', 'PATCH', { watchStatus: 'now' });
    assert.equal(status, 404);
  });

  it('answers 404 for an unknown route', async () => {
    assert.equal((await request('/nope')).status, 404);
  });

  it('sends security headers that still allow avatars and posters', async () => {
    const response = await fetch(`${baseUrl}/nope`);
    const policy = response.headers.get('content-security-policy');

    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-site');
    assert.match(policy, /img-src 'self' data: http:\/\/localhost:11211 https:/);
    assert.doesNotMatch(policy, /upgrade-insecure-requests/);
  });
});

describe('OMDb routes', () => {
  it('says so when no key is set', async () => {
    delete process.env.API_OMDB_KEY;
    const { status, json } = await request('/omdb/search?terms=office');
    assert.equal(status, 503);
    assert.match(json.message, /key is not set/);
  });

  it('keeps the search text from adding parameters to the OMDb request', async (t) => {
    process.env.API_OMDB_KEY = 'test-key';
    const get = t.mock.method(axios, 'get', async () => ({ data: { Search: [] } }));
    const { status } = await request(`/omdb/search?terms=${encodeURIComponent('office&apikey=other')}`);

    assert.equal(status, 200);
    const [url, { params }] = get.mock.calls[0].arguments;
    assert.equal(url, 'https://www.omdbapi.com/');
    assert.deepEqual(params, { apikey: 'test-key', s: 'office&apikey=other' });
  });
});
