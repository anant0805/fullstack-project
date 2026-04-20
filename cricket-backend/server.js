const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');

// Import routes
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const matchRoutes = require('./routes/matchroutes');
const playerRoutes = require('./routes/playerroutes');

// Connect Database
connectDB();

const app = express();

// Init Middleware
app.use(cors());
app.use(express.json());

// Define Routes
// Matches the original flask endpoints:
// login, signup, user endpoints are directly inside authRoutes, some starting with '/'
app.use('/', authRoutes);

// General cricbuzz and utils
app.use('/', apiRoutes);

// Controllers mounted appropriately
// App.py had `/matches/live` etc, but matchroutes has `/live` so `/matches` is correct mount point
app.use('/matches', matchRoutes);

// playerRoutes has '/', '/:id' 
app.use('/players', playerRoutes); // Though app.py had `/player/<id>` and `/search/players`, match and player controllers provide slightly different layouts. We'll stick to original or match what controller exports.

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
