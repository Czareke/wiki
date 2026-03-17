    import { createRequire } from "module";
    const require = createRequire(import.meta.url);

    const catchAsync = require("../utils/catchAsync.js").default;
    const AppError = require("../utils/appError.js").default;
    const User = require("../models/userModel.js");

    // Helper to filter allowed fields from req.body
    const filterObj = (obj, ...allowedFields) => {
    const newObj = {};
    Object.keys(obj).forEach((el) => {
        if (allowedFields.includes(el)) newObj[el] = obj[el];
    });
    return newObj;
    };

    // @desc get all users (admin)
    exports.getAllUsers = catchAsync(async (req, res, next) => {
    const users = await User.find();

    res.status(200).json({
        status: "success",
        results: users.length,
        data: users,
    });
    });

    // @desc get single user by id (admin)
    exports.getUser = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return next(new AppError("No user found with that ID", 404));
    }

    res.status(200).json({
        status: "success",
        data: user,
    });
    });

    // @desc get current logged-in user profile
    exports.getMe = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.user.id);

    if (!user) {
        return next(new AppError("User not found", 404));
    }

    res.status(200).json({
        status: "success",
        data: user,
    });
    });

    // @desc update current logged-in user profile (name, email only)
    exports.updateMe = catchAsync(async (req, res, next) => {
    // Prevent password updates through this route
    if (req.body.password) {
        return next(
        new AppError(
            "This route is not for password updates. Please use /update-password",
            400,
        ),
        );
    }

    // Filter out fields that are not allowed to be updated
    const filteredBody = filterObj(req.body, "name", "email");

    const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
        new: true,
        runValidators: true,
    });

    res.status(200).json({
        status: "success",
        data: updatedUser,
    });
    });

    // @desc delete current logged-in user account
    exports.deleteMe = catchAsync(async (req, res, next) => {
    await User.findByIdAndDelete(req.user.id);

    res.status(204).json({
        status: "success",
        data: null,
    });
    });

    // @desc update user by id (admin)
    exports.updateUser = catchAsync(async (req, res, next) => {
    // Prevent password updates through this route
    if (req.body.password) {
        return next(new AppError("This route is not for password updates", 400));
    }

    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
    });

    if (!user) {
        return next(new AppError("No user found with that ID", 404));
    }

    res.status(200).json({
        status: "success",
        data: user,
    });
    });

    // @desc delete user by id (admin)
    exports.deleteUser = catchAsync(async (req, res, next) => {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
        return next(new AppError("No user found with that ID", 404));
    }

    res.status(204).json({
        status: "success",
        data: null,
    });
    });

    // @desc suspend or unsuspend a user (admin)
    exports.suspendUser = catchAsync(async (req, res, next) => {
    const user = await User.findById(req.params.id);

    if (!user) {
        return next(new AppError("No user found with that ID", 404));
    }

    user.isSuspended = !user.isSuspended;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
        status: "success",
        message: `User has been ${user.isSuspended ? "suspended" : "unsuspended"}`,
        data: user,
    });
    });
