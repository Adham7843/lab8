process.env.NODE_ENV = 'test';

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import app from '../src/app.js';
import { store } from '../src/store.js';

describe('mini-Twitter REST API', () => {
  beforeEach(() => {
    store.reset();
  });

  async function seedPost(overrides = {}) {
    const res = await request(app)
      .post('/posts')
      .send({ author: 'alice', content: 'First post!', ...overrides });
    assert.equal(res.status, 201);
    return res.body;
  }

  describe('GET /posts', () => {
    it('returns an empty array when there are no posts', async () => {
      const res = await request(app).get('/posts');
      assert.equal(res.status, 200);
      assert.deepEqual(res.body, []);
    });

    it('returns every created post in creation order', async () => {
      const first = await seedPost({ content: 'one' });
      const second = await seedPost({ content: 'two' });

      const res = await request(app).get('/posts');

      assert.equal(res.status, 200);
      assert.deepEqual(
        res.body.map((post) => post.id),
        [first.id, second.id]
      );
    });
  });

  describe('GET /posts/:id', () => {
    it('returns the requested post', async () => {
      const created = await seedPost();

      const res = await request(app).get(`/posts/${created.id}`);

      assert.equal(res.status, 200);
      assert.deepEqual(res.body, created);
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app).get('/posts/999');
      assert.equal(res.status, 404);
      assert.equal(typeof res.body.error, 'string');
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).get('/posts/abc');
      assert.equal(res.status, 400);
      assert.equal(typeof res.body.error, 'string');
    });
  });

  describe('POST /posts', () => {
    it('creates a post with defaults and returns 201', async () => {
      const res = await request(app)
        .post('/posts')
        .send({ author: 'alice', content: 'Hello world' });

      assert.equal(res.status, 201);
      assert.equal(res.headers.location, `/posts/${res.body.id}`);
      assert.equal(typeof res.body.id, 'number');
      assert.equal(res.body.author, 'alice');
      assert.equal(res.body.content, 'Hello world');
      assert.equal(res.body.likes, 0);
      assert.deepEqual(res.body.comments, []);
      assert.ok(!Number.isNaN(Date.parse(res.body.createdAt)));
    });

    it('assigns increasing ids', async () => {
      const first = await seedPost();
      const second = await seedPost();
      assert.ok(second.id > first.id);
    });

    it('trims author and content', async () => {
      const post = await seedPost({ author: '  bob  ', content: '  spaced  ' });
      assert.equal(post.author, 'bob');
      assert.equal(post.content, 'spaced');
    });

    it('returns 400 when author is missing', async () => {
      const res = await request(app).post('/posts').send({ content: 'no author' });
      assert.equal(res.status, 400);
      assert.equal(typeof res.body.error, 'string');
    });

    it('returns 400 when content is missing', async () => {
      const res = await request(app).post('/posts').send({ author: 'alice' });
      assert.equal(res.status, 400);
      assert.equal(typeof res.body.error, 'string');
    });

    it('returns 400 when author is blank', async () => {
      const res = await request(app)
        .post('/posts')
        .send({ author: '   ', content: 'hello' });
      assert.equal(res.status, 400);
    });

    it('returns 400 when content is not a string', async () => {
      const res = await request(app)
        .post('/posts')
        .send({ author: 'alice', content: 42 });
      assert.equal(res.status, 400);
    });

    it('ignores client-supplied id, likes, comments and createdAt', async () => {
      const post = await seedPost({
        id: 999,
        likes: 50,
        comments: [{ id: 1 }],
        createdAt: '2000-01-01T00:00:00.000Z',
      });
      assert.notEqual(post.id, 999);
      assert.equal(post.likes, 0);
      assert.deepEqual(post.comments, []);
      assert.notEqual(post.createdAt, '2000-01-01T00:00:00.000Z');
    });
  });

  describe('PATCH /posts/:id', () => {
    it('updates only the provided fields', async () => {
      const created = await seedPost();

      const res = await request(app)
        .patch(`/posts/${created.id}`)
        .send({ content: 'edited content' });

      assert.equal(res.status, 200);
      assert.equal(res.body.content, 'edited content');
      assert.equal(res.body.author, created.author);
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app).patch('/posts/999').send({ content: 'x' });
      assert.equal(res.status, 404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).patch('/posts/abc').send({ content: 'x' });
      assert.equal(res.status, 400);
    });

    it('returns 400 when no updatable field is provided', async () => {
      const created = await seedPost();
      const res = await request(app).patch(`/posts/${created.id}`).send({});
      assert.equal(res.status, 400);
    });

    it('returns 400 when content is blank', async () => {
      const created = await seedPost();
      const res = await request(app)
        .patch(`/posts/${created.id}`)
        .send({ content: '   ' });
      assert.equal(res.status, 400);
    });

    it('does not let likes or comments be overwritten', async () => {
      const created = await seedPost();
      await request(app).post(`/posts/${created.id}/like`);

      const res = await request(app)
        .patch(`/posts/${created.id}`)
        .send({ likes: 0, comments: [] });

      assert.equal(res.status, 400);
    });
  });

  describe('PUT /posts/:id', () => {
    it('updates author and content together', async () => {
      const created = await seedPost();

      const res = await request(app)
        .put(`/posts/${created.id}`)
        .send({ author: 'carol', content: 'replaced' });

      assert.equal(res.status, 200);
      assert.equal(res.body.author, 'carol');
      assert.equal(res.body.content, 'replaced');
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app)
        .put('/posts/999')
        .send({ author: 'a', content: 'b' });
      assert.equal(res.status, 404);
    });
  });

  describe('DELETE /posts/:id', () => {
    it('deletes the post and returns 204', async () => {
      const created = await seedPost();

      const res = await request(app).delete(`/posts/${created.id}`);

      assert.equal(res.status, 204);
      assert.equal(res.text, '');

      const after = await request(app).get(`/posts/${created.id}`);
      assert.equal(after.status, 404);
    });

    it('removes the post from the list', async () => {
      const created = await seedPost();
      await request(app).delete(`/posts/${created.id}`);

      const list = await request(app).get('/posts');
      assert.deepEqual(list.body, []);
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app).delete('/posts/999');
      assert.equal(res.status, 404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).delete('/posts/abc');
      assert.equal(res.status, 400);
    });
  });

  describe('GET /posts/:id/comments', () => {
    it('returns an empty array when the post has no comments', async () => {
      const created = await seedPost();

      const res = await request(app).get(`/posts/${created.id}/comments`);

      assert.equal(res.status, 200);
      assert.deepEqual(res.body, []);
    });

    it('returns all comments for the post', async () => {
      const created = await seedPost();
      await request(app)
        .post(`/posts/${created.id}/comments`)
        .send({ author: 'bob', content: 'nice one' });
      await request(app)
        .post(`/posts/${created.id}/comments`)
        .send({ author: 'carol', content: 'agreed' });

      const res = await request(app).get(`/posts/${created.id}/comments`);

      assert.equal(res.status, 200);
      assert.equal(res.body.length, 2);
      assert.deepEqual(
        res.body.map((comment) => comment.content),
        ['nice one', 'agreed']
      );
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app).get('/posts/999/comments');
      assert.equal(res.status, 404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).get('/posts/abc/comments');
      assert.equal(res.status, 400);
    });
  });

  describe('POST /posts/:id/comments', () => {
    it('adds a comment and returns 201', async () => {
      const created = await seedPost();

      const res = await request(app)
        .post(`/posts/${created.id}/comments`)
        .send({ author: 'bob', content: 'nice post' });

      assert.equal(res.status, 201);
      assert.equal(typeof res.body.id, 'number');
      assert.equal(res.body.author, 'bob');
      assert.equal(res.body.content, 'nice post');
      assert.ok(!Number.isNaN(Date.parse(res.body.createdAt)));

      const post = await request(app).get(`/posts/${created.id}`);
      assert.equal(post.body.comments.length, 1);
      assert.equal(post.body.comments[0].content, 'nice post');
    });

    it('returns 400 when author is missing', async () => {
      const created = await seedPost();
      const res = await request(app)
        .post(`/posts/${created.id}/comments`)
        .send({ content: 'orphan comment' });
      assert.equal(res.status, 400);
    });

    it('returns 400 when content is missing', async () => {
      const created = await seedPost();
      const res = await request(app)
        .post(`/posts/${created.id}/comments`)
        .send({ author: 'bob' });
      assert.equal(res.status, 400);
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app)
        .post('/posts/999/comments')
        .send({ author: 'bob', content: 'hi' });
      assert.equal(res.status, 404);
    });
  });

  describe('POST /posts/:id/like', () => {
    it('increments likes and returns the updated post', async () => {
      const created = await seedPost();

      const first = await request(app).post(`/posts/${created.id}/like`);
      assert.equal(first.status, 200);
      assert.equal(first.body.likes, 1);

      const second = await request(app).post(`/posts/${created.id}/like`);
      assert.equal(second.body.likes, 2);
    });

    it('returns 404 for an unknown post', async () => {
      const res = await request(app).post('/posts/999/like');
      assert.equal(res.status, 404);
    });

    it('returns 400 for a non-numeric id', async () => {
      const res = await request(app).post('/posts/abc/like');
      assert.equal(res.status, 400);
    });
  });

  describe('fallbacks', () => {
    it('returns 404 JSON for an unknown route', async () => {
      const res = await request(app).get('/nope');
      assert.equal(res.status, 404);
      assert.equal(typeof res.body.error, 'string');
    });

    it('returns 400 JSON for malformed JSON bodies', async () => {
      const res = await request(app)
        .post('/posts')
        .set('Content-Type', 'application/json')
        .send('{"author": "alice", ');
      assert.equal(res.status, 400);
      assert.equal(typeof res.body.error, 'string');
    });
  });
});
