    const mongoose = require("mongoose");

    const emailVerificationTokenSchema = new mongoose.Schema(
    {
        user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User is required"],
        },

        token: {
        type: String,
        required: [true, "Verification token is required"],
        },

        expiresAt: {
        type: Date,
        required: [true, "Expiration date is required"],
        },
    },
    { timestamps: true }
    );

    module.exports = mongoose.model(
    "EmailVerificationToken",
    emailVerificationTokenSchema
    );