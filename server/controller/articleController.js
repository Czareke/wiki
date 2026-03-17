    import { createRequire } from "module";
    const require = createRequire(import.meta.url);

    const catchAsync = require("../utils/catchAsync.js").default;
    const AppError = require("../utils/appError.js").default;
    const Article = require("../models/articleModel.js");
    const Bookmark = require("../models/Bookmark.js");

    // Helper to generate slug from title
    const generateSlug = (title) => {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
    };

    // @desc get all published articles
    exports.getAllArticles = catchAsync(async (req, res, next) => {
    const { tag, search, page = 1, limit = 10 } = req.query;

    const filter = { published: true };

    if (tag) filter.tags = { $in: [tag] };
    if (search) filter.title = { $regex: search, $options: "i" };

    const skip = (Number(page) - 1) * Number(limit);

    const articles = await Article.find(filter)
        .populate("author", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit));

    const total = await Article.countDocuments(filter);

    res.status(200).json({
        status: "success",
        results: articles.length,
        total,
        data: articles,
    });
    });

    // @desc get single article by slug and increment views
    exports.getArticle = catchAsync(async (req, res, next) => {
    const article = await Article.findOneAndUpdate(
        { slug: req.params.slug, published: true },
        { $inc: { views: 1 } },
        { new: true },
    ).populate("author", "name email");

    if (!article) {
        return next(new AppError("No article found with that slug", 404));
    }

    res.status(200).json({
        status: "success",
        data: article,
    });
    });

    // @desc create a new article
    exports.createArticle = catchAsync(async (req, res, next) => {
    const { title, content, coverImage, tags, published } = req.body;

    if (!title || !content) {
        return next(new AppError("Title and content are required", 400));
    }

    // Generate slug from title
    let slug = generateSlug(title);

    // Ensure slug is unique
    const existingSlug = await Article.findOne({ slug });
    if (existingSlug) {
        slug = `${slug}-${Date.now()}`;
    }

    const article = await Article.create({
        title,
        slug,
        content,
        coverImage,
        tags,
        published: published || false,
        author: req.user.id,
    });

    res.status(201).json({
        status: "success",
        data: article,
    });
    });

    // @desc update an article (author or admin)
    exports.updateArticle = catchAsync(async (req, res, next) => {
    const article = await Article.findById(req.params.id);

    if (!article) {
        return next(new AppError("No article found with that ID", 404));
    }

    // Only the author or admin can update
    if (article.author.toString() !== req.user.id && req.user.role !== "ADMIN") {
        return next(
        new AppError("You do not have permission to update this article", 403),
        );
    }

    // Regenerate slug if title is being updated
    if (req.body.title) {
        req.body.slug = generateSlug(req.body.title);
    }

    const updatedArticle = await Article.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true },
    ).populate("author", "name email");

    res.status(200).json({
        status: "success",
        data: updatedArticle,
    });
    });

    // @desc delete an article (author or admin)
    exports.deleteArticle = catchAsync(async (req, res, next) => {
    const article = await Article.findById(req.params.id);

    if (!article) {
        return next(new AppError("No article found with that ID", 404));
    }

    // Only the author or admin can delete
    if (article.author.toString() !== req.user.id && req.user.role !== "ADMIN") {
        return next(
        new AppError("You do not have permission to delete this article", 403),
        );
    }

    await Article.findByIdAndDelete(req.params.id);

    // Remove all bookmarks for this article
    await Bookmark.deleteMany({ article: req.params.id });

    res.status(204).json({
        status: "success",
        data: null,
    });
    });

    // @desc publish or unpublish an article (author or admin)
    exports.publishArticle = catchAsync(async (req, res, next) => {
    const article = await Article.findById(req.params.id);

    if (!article) {
        return next(new AppError("No article found with that ID", 404));
    }

    // Only the author or admin can publish/unpublish
    if (article.author.toString() !== req.user.id && req.user.role !== "ADMIN") {
        return next(
        new AppError("You do not have permission to publish this article", 403),
        );
    }

    article.published = !article.published;
    await article.save();

    res.status(200).json({
        status: "success",
        message: `Article has been ${article.published ? "published" : "unpublished"}`,
        data: article,
    });
    });

    // @desc get all articles by logged-in user
    exports.getMyArticles = catchAsync(async (req, res, next) => {
    const articles = await Article.find({ author: req.user.id }).sort({
        createdAt: -1,
    });

    res.status(200).json({
        status: "success",
        results: articles.length,
        data: articles,
    });
    });

    // @desc get all articles by a specific user id (admin)
    exports.getUserArticles = catchAsync(async (req, res, next) => {
    const articles = await Article.find({ author: req.params.userId })
        .populate("author", "name email")
        .sort({ createdAt: -1 });

    res.status(200).json({
        status: "success",
        results: articles.length,
        data: articles,
    });
    });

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

    await Bookmark.create({
        user: req.user.id,
        article: req.params.id,
    });

    res.status(201).json({
        status: "success",
        message: "Article bookmarked",
        bookmarked: true,
    });
    });

    // @desc get all bookmarked articles for logged-in user
    exports.getMyBookmarks = catchAsync(async (req, res, next) => {
    const bookmarks = await Bookmark.find({ user: req.user.id }).populate({
        path: "article",
        match: { published: true },
        populate: { path: "author", select: "name email" },
    });

    // Filter out null articles (unpublished ones matched away)
    const data = bookmarks
        .filter((b) => b.article !== null)
        .map((b) => b.article);

    res.status(200).json({
        status: "success",
        results: data.length,
        data,
    });
    });
