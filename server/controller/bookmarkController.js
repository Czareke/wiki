    import { createRequire } from "module";
    const require = createRequire(import.meta.url);

    const catchAsync = require("../utils/catchAsync.js").default;
    const AppError = require("../utils/appError.js").default;
    const Bookmark = require("../models/Bookmark.js");
    const Article = require("../models/articleModel.js");

    // @desc toggle bookmark on an article
    exports.toggleBookmark = catchAsync(async (req, res, next) => {
    const article = await Article.findById(req.params.id);

    if (!article) {
        return next(new AppError("No article found with that ID", 404));
    }

    const existingBookmark = await Bookmark.findOne({
        user: req.user.id,
        article: req.params.id,
    });

    if (existingBookmark) {
        await Bookmark.findByIdAndDelete(existingBookmark._id);
        return res.status(200).json({
        status: "success",
        message: "Bookmark removed",
        bookmarked: false,
        });
    }

    const bookmark = await Bookmark.create({
        user: req.user.id,
        article: req.params.id,
    });

    res.status(201).json({
        status: "success",
        message: "Article bookmarked",
        bookmarked: true,
        data: bookmark,
    });
    });

    // @desc get all bookmarked articles for logged-in user
    exports.getMyBookmarks = catchAsync(async (req, res, next) => {
    const bookmarks = await Bookmark.find({ user: req.user.id }).populate({
        path: "article",
        populate: { path: "author", select: "name email" },
    });

    const data = bookmarks
        .filter((bookmark) => bookmark.article !== null)
        .map((bookmark) => bookmark.article);

    res.status(200).json({
        status: "success",
        results: data.length,
        data,
    });
    });

    // @desc get logged-in user bookmark article ids
    exports.getMyBookmarkIds = catchAsync(async (req, res, next) => {
    const bookmarks = await Bookmark.find({ user: req.user.id }).select(
        "article",
    );

    const data = bookmarks.map((bookmark) => bookmark.article.toString());

    res.status(200).json({
        status: "success",
        results: data.length,
        data,
    });
    });

    // @desc remove a bookmarked article by article id
    exports.removeBookmark = catchAsync(async (req, res, next) => {
    const bookmark = await Bookmark.findOneAndDelete({
        user: req.user.id,
        article: req.params.id,
    });

    if (!bookmark) {
        return next(new AppError("Bookmark not found", 404));
    }

    res.status(200).json({
        status: "success",
        message: "Bookmark removed",
    });
    });
