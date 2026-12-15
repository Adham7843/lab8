import { Router } from 'express';

import { store } from '../store.js';
import { HttpError, parseId, validatePostBody } from '../validation.js';

const router = Router();

function getPostOrThrow(rawId) {
  const id = parseId(rawId);
  const post = store.getPost(id);
  if (!post) throw new HttpError(404, `Post ${id} not found`);
  return post;
}

router.get('/', (req, res) => {
  res.json(store.listPosts());
});

router.get('/:id', (req, res) => {
  const post = getPostOrThrow(req.params.id);
  res.json(post);
});

router.post('/', (req, res) => {
  const data = validatePostBody(req.body);
  const post = store.createPost(data);
  res.status(201).location(`/posts/${post.id}`).json(post);
});

function updatePost(req, res) {
  const post = getPostOrThrow(req.params.id);
  const data = validatePostBody(req.body, { partial: true });
  res.json(store.updatePost(post.id, data));
}

router.put('/:id', updatePost);
router.patch('/:id', updatePost);

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (!store.deletePost(id)) throw new HttpError(404, `Post ${id} not found`);
  res.status(204).end();
});

router.get('/:id/comments', (req, res) => {
  const post = getPostOrThrow(req.params.id);
  res.json(post.comments);
});

router.post('/:id/comments', (req, res) => {
  const post = getPostOrThrow(req.params.id);
  const data = validatePostBody(req.body);
  const comment = store.addComment(post.id, data);
  res.status(201).json(comment);
});

router.post('/:id/like', (req, res) => {
  const post = getPostOrThrow(req.params.id);
  res.json(store.likePost(post.id));
});

export default router;
