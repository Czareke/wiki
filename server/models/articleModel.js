    const mongoose = require("mongoose");

    const articleSchema = new mongoose.Schema(
    {
        title: {
        type: String,
        required: [true, "Article title is required"],
        trim: true,
        },

        slug: {
        type: String,
        required: [true, "Slug is required"],
        unique: true,
        lowercase: true,
        trim: true,
        },

        content: {
        type: String,
        required: [true, "Article content is required"],
        },

        coverImage: {
        type: String,
        default: "",
        },

        tags: [
        {
            type: String,
            trim: true,
        },
        ],

        published: {
        type: Boolean,
        default: false,
        },

        views: {
        type: Number,
        default: 0,
        },

        author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "Author is required"],
        },
    },
    { timestamps: true }
    );

    module.exports = mongoose.model("Article", articleSchema);