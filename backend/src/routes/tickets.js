const express = require('express');
const ticketService = require('../services/ticketService');
const { getAllowedTransitions } = require('../stateMachine');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const tickets = await ticketService.listTickets({
      q: req.query.q,
      status: req.query.status,
    });
    res.json(tickets);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const ticket = await ticketService.getTicketById(req.params.id, true);
    ticket.allowedTransitions = getAllowedTransitions(ticket.status);
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const ticket = await ticketService.createTicket(req.body, req.currentUserId);
    res.status(201).json(ticket);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/transitions', async (req, res, next) => {
  try {
    const ticket = await ticketService.transitionTicket(req.params.id, req.body);
    ticket.allowedTransitions = getAllowedTransitions(ticket.status);
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const ticket = await ticketService.updateTicket(req.params.id, req.body);
    res.json(ticket);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
