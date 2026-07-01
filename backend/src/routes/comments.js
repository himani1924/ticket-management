const express = require('express');
const ticketService = require('../services/ticketService');

const router = express.Router({ mergeParams: true });

router.get('/', async (req, res, next) => {
  try {
    const comments = await ticketService.listComments(req.params.id);
    res.json(comments);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const comment = await ticketService.createComment(
      req.params.id,
      req.body.message,
      req.currentUserId
    );
    res.status(201).json(comment);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
