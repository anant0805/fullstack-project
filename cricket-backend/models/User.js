const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    password_hash: {
        type: String,
        required: true
    },
    contact: {
        type: String,
        required: true,
        unique: true
    },
    contact_type: {
        type: String, // 'email' or 'phone'
        required: true
    },
    created_at: {
        type: Number,
        default: () => Date.now() / 1000
    }
}, { collection: 'users' }); // Ensure it maps to the existing users collection

module.exports = mongoose.model('User', userSchema);
