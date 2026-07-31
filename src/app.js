const express = require('express');
const webhook = require('./routes/webhook');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(express.json());
app.use('/', webhook);
app.use(errorHandler);

module.exports = app;