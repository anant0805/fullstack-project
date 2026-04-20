const mongoose = require("mongoose");
//create schema of the match 
const matchSchema = new mongoose.Schema({
    matchId: {//for unique id of each match
        type: String,
        required: true,
        unique: true
    },
    // All other fields dynamically accepted
}, { strict: false });

module.exports = mongoose.model("Match", matchSchema);//exporting the module