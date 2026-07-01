const express = require('express');
const userService = require('../services/userService');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const users = await userService.listUsers();
    res.json(users);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
