const state = {
  posts: [],
  nextPostId: 1,
  nextCommentId: 1,
};

export const store = {
  reset() {
    state.posts.length = 0;
    state.nextPostId = 1;
    state.nextCommentId = 1;
  },

  listPosts() {
    return state.posts;
  },

  getPost(id) {
    return state.posts.find((post) => post.id === id);
  },

  createPost({ author, content }) {
    const post = {
      id: state.nextPostId++,
      author,
      content,
      likes: 0,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    state.posts.push(post);
    return post;
  },

  updatePost(id, fields) {
    const post = this.getPost(id);
    if (!post) return undefined;
    if (fields.author !== undefined) post.author = fields.author;
    if (fields.content !== undefined) post.content = fields.content;
    return post;
  },

  deletePost(id) {
    const index = state.posts.findIndex((post) => post.id === id);
    if (index === -1) return false;
    state.posts.splice(index, 1);
    return true;
  },

  addComment(postId, { author, content }) {
    const post = this.getPost(postId);
    if (!post) return undefined;
    const comment = {
      id: state.nextCommentId++,
      author,
      content,
      createdAt: new Date().toISOString(),
    };
    post.comments.push(comment);
    return comment;
  },

  likePost(id) {
    const post = this.getPost(id);
    if (!post) return undefined;
    post.likes += 1;
    return post;
  },
};
