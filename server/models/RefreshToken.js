    const mongoose = require("mongoose");

    const refreshTokenSchema = new mongoose.Schema(
    {
        token: {
        type: String,
        required: [true, "Refresh token is required"],
        },

        user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User reference is required"],
        },

        expiresAt: {
        type: Date,
        required: [true, "Expiration date is required"],
        },
    },
    { timestamps: true }
    );

    module.exports = mongoose.model("RefreshToken", refreshTokenSchema);