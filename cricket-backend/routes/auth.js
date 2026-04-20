const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const otp_store = {};

const CRICKET_WORDS = [
    "FastBowler","SixHitter","WicketKeeper","SpinKing","OpeningBat",
    "SlipFielder","CoverDrive","SquareCut","NoblePacer","LegBreak",
    "SwingBowler","PullShot","HookShot","FlipperBall","StickyWicket"
];

function generateUsername() {
    return `${CRICKET_WORDS[Math.floor(Math.random() * CRICKET_WORDS.length)]}_${Math.floor(1000 + Math.random() * 9000)}`;
}

function generatePassword(length = 10) {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$";
    let res = "";
    for (let i = 0; i < length; i++) {
        res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
}

function generateOtp() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendEmailOtp(toEmail, otp, subject = "Your Cricket App OTP") {
    let transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_APP_PASSWORD,
        },
    });

    await transporter.sendMail({
        from: `"${process.env.GMAIL_USER}" <${process.env.GMAIL_USER}>`,
        to: toEmail,
        subject: subject,
        text: `Hi!\n\nYour OTP is: ${otp}\n\nValid for 10 minutes.\n\n– Cricket App`
    });
}

async function uniqueUsername() {
    for (let i = 0; i < 20; i++) {
        let uname = generateUsername();
        const user = await User.findOne({ username: uname });
        if (!user) return uname;
    }
    throw new Error("Could not generate unique username");
}

router.post('/auth/google', async (req, res) => {
    try {
        const email = (req.body.email || "").trim();
        if (!email) return res.status(400).json({ message: "Email required" });
        const otp = generateOtp();
        otp_store[email] = { otp, expires: Date.now() / 1000 + 600 };
        await sendEmailOtp(email, otp);
        return res.status(200).json({ message: "OTP sent to your email" });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/auth/send-otp/phone', async (req, res) => {
    try {
        const phone = (req.body.phone || "").trim();
        if (!phone) return res.status(400).json({ message: "Phone required" });
        const otp = generateOtp();
        otp_store[phone] = { otp, expires: Date.now() / 1000 + 600 };
        console.log(`\n📱 OTP for ${phone}: ${otp}\n`);
        return res.status(200).json({ message: "OTP sent", dev_otp: otp });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/auth/verify-otp', async (req, res) => {
    try {
        const identifier = (req.body.identifier || "").trim();
        const otp = (req.body.otp || "").trim();
        const keep = req.body.keep || false;

        const stored = otp_store[identifier];
        if (!stored) return res.status(400).json({ message: "OTP not found" });
        if (Date.now() / 1000 > stored.expires) {
            delete otp_store[identifier];
            return res.status(400).json({ message: "OTP expired" });
        }
        if (stored.otp !== otp) return res.status(400).json({ message: "Incorrect OTP" });
        if (!keep) delete otp_store[identifier];
        return res.status(200).json({ message: "Verified", success: true });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/signup/otp-complete', async (req, res) => {
    try {
        const identifier = (req.body.identifier || "").trim();
        const id_type = req.body.type || "email";
        if (!identifier) return res.status(400).json({ message: "Identifier required" });
        
        const existingUser = await User.findOne({ contact: identifier });
        if (existingUser) {
            return res.status(200).json({
                message: "Login successful",
                already_exists: true,
                username: existingUser.username,
                contact: existingUser.contact,
                contact_type: existingUser.contact_type
            });
        }

        const username = await uniqueUsername();
        const plainPass = generatePassword();
        const hash = await bcrypt.hash(plainPass, 10);

        await User.create({
            username,
            password_hash: hash,
            contact: identifier,
            contact_type: id_type
        });

        return res.status(201).json({ message: "Account created", username, password: plainPass });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const username = (req.body.username || "").trim();
        const password = (req.body.password || "").trim();
        if (!username || !password) return res.status(400).json({ message: "Username and password required" });
        
        const user = await User.findOne({ $or: [{ username }, { contact: username }] });
        if (!user) return res.status(404).json({ message: "User not found" });
        
        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(401).json({ message: "Incorrect password" });

        return res.status(200).json({
            message: "Login successful",
            username: user.username,
            contact: user.contact,
            contact_type: user.contact_type
        });
    } catch (e) {
        return res.status(500).json({ message: "Server error" });
    }
});

router.get('/user/:username', async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username }, { password_hash: 0, _id: 0 });
        if (!user) return res.status(404).json({ message: "User not found" });
        return res.status(200).json(user);
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/profile/update-username', async (req, res) => {
    try {
        const oldName = (req.body.username || "").trim();
        const newName = (req.body.new_username || "").trim();
        if (!oldName || !newName) return res.status(400).json({ message: "Both fields required" });
        if (newName.length < 3) return res.status(400).json({ message: "Min 3 chars" });
        
        const existing = await User.findOne({ username: newName });
        if (existing) return res.status(400).json({ message: "Username taken" });

        const updated = await User.findOneAndUpdate({ username: oldName }, { username: newName });
        if (!updated) return res.status(404).json({ message: "User not found" });

        return res.status(200).json({ message: "Updated", new_username: newName });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/profile/send-change-password-otp', async (req, res) => {
    try {
        const username = (req.body.username || "").trim();
        const user = await User.findOne({ username });
        if (!user) return res.status(404).json({ message: "User not found" });

        const contact = user.contact;
        const contact_type = user.contact_type;
        if (!contact) return res.status(400).json({ message: "No contact info" });

        const key = `pwd_change:${user.username}`;
        const otp = generateOtp();
        otp_store[key] = { otp, expires: Date.now() / 1000 + 600 };

        if (contact_type === "email") {
            await sendEmailOtp(contact, otp, "Cricket App — Password Change OTP");
            return res.status(200).json({ message: `OTP sent to ${contact}` });
        }
        console.log(`\n📱 PWD CHANGE OTP ${contact}: ${otp}\n`);
        return res.status(200).json({ message: "OTP sent", dev_otp: otp });

    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/profile/verify-and-change-password', async (req, res) => {
    try {
        const username = (req.body.username || "").trim();
        const otp = (req.body.otp || "").trim();
        const new_pwd = (req.body.new_password || "").trim();

        if (!username || !otp || !new_pwd) return res.status(400).json({ message: "All fields required" });
        if (new_pwd.length < 6) return res.status(400).json({ message: "Min 6 chars" });

        const key = `pwd_change:${username}`;
        const stored = otp_store[key];

        if (!stored) return res.status(400).json({ message: "OTP not found" });
        if (Date.now() / 1000 > stored.expires) {
            delete otp_store[key];
            return res.status(400).json({ message: "OTP expired" });
        }
        if (stored.otp !== otp) return res.status(400).json({ message: "Incorrect OTP" });

        delete otp_store[key];
        const hash = await bcrypt.hash(new_pwd, 10);
        await User.updateOne({ username }, { password_hash: hash });
        return res.status(200).json({ message: "Password changed" });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/auth/forgot-password/send-otp', async (req, res) => {
    try {
        const identifier = (req.body.identifier || "").trim();
        if (!identifier) return res.status(400).json({ message: "Identifier required" });

        const user = await User.findOne({ $or: [{ username: identifier }, { contact: identifier }] });
        if (!user) return res.status(404).json({ message: "No account found" });

        const contact = user.contact;
        const contact_type = user.contact_type;
        const username = user.username;

        if (!contact) return res.status(400).json({ message: "No contact linked" });

        const key = `forgot_pwd:${username}`;
        const otp = generateOtp();
        otp_store[key] = { otp, expires: Date.now() / 1000 + 600 };

        if (contact_type === "email") {
            await sendEmailOtp(contact, otp, "Cricket App — Password Reset OTP");
            return res.status(200).json({ message: `OTP sent to ${contact}`, username });
        }
        
        console.log(`\n📱 FORGOT OTP ${contact}: ${otp}\n`);
        return res.status(200).json({ message: "OTP sent", username, dev_otp: otp });

    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

router.post('/auth/forgot-password/reset', async (req, res) => {
    try {
        const username = (req.body.username || "").trim();
        const otp = (req.body.otp || "").trim();
        const new_pwd = (req.body.new_password || "").trim();

        if (!username || !otp || !new_pwd) return res.status(400).json({ message: "All fields required" });
        if (new_pwd.length < 6) return res.status(400).json({ message: "Min 6 chars" });

        const key = `forgot_pwd:${username}`;
        const stored = otp_store[key];

        if (!stored) return res.status(400).json({ message: "OTP not found" });
        if (Date.now() / 1000 > stored.expires) {
            delete otp_store[key];
            return res.status(400).json({ message: "OTP expired" });
        }
        if (stored.otp !== otp) return res.status(400).json({ message: "Incorrect OTP" });

        delete otp_store[key];
        const hash = await bcrypt.hash(new_pwd, 10);
        await User.updateOne({ username }, { password_hash: hash });
        return res.status(200).json({ message: "Password reset successful" });
    } catch (e) {
        return res.status(500).json({ message: e.message });
    }
});

module.exports = router;
