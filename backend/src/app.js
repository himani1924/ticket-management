const express = require('express');
const cors = require('cors');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const { currentUserMiddleware } = require('./middleware/currentUser');
const ticketsRouter = require('./routes/tickets');
const commentsRouter = require('./routes/comments');
const usersRouter = require('./routes/users');

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());
app.use('/api', currentUserMiddleware);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/users', usersRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/tickets/:id/comments', commentsRouter);

app.use(errorHandler);

module.exports = app;
