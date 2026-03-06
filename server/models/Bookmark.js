    const mongoose = require("mongoose");

    const bookmarkSchema = new mongoose.Schema(
    {
        user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User is required"],
        },

        article: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Article",
        required: [true, "Article is required"],
        },
    },
    { timestamps: true }
    );

    bookmarkSchema.index({ user: 1, article: 1 }, { unique: true });

    module.exports = mongoose.model("Bookmark", bookmarkSchema);