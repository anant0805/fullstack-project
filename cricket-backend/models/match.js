const mongoose = require("mongoose");
//create schema of the match 
const matchSchema = new mongoose.Schema({
    matchId: {//for unique id of each match
        type: String,
        required: true,
        unique: true
    },
    team1: {//for t1
        type: String,
        required: true
    },
    team2: {
        type: String,
        required: true
    },
    status: {//who won and all
        type: String
    },
    venue: {
        type: String
    },
    score: {
        type: String
    },
    lastUpdated: {//when was the data last updated
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Match", matchSchema);//exporting the module