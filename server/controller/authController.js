    import { createRequire } from "module";
    const require = createRequire(import.meta.url);

    const jwt = require("jsonwebtoken");
    const crypto = require("crypto");
    const catchAsync = require("../utils/catchAsync.js").default;
    const AppError = require("../utils/appError.js").default;
    const User = require("../models/userModel.js");
    const EmailVerificationToken = require("../models/EmailVerificationToken.js");
    const PasswordResetToken = require("../models/PasswordResetToken.js");
    const RefreshToken = require("../models/RefreshToken.js");

    // Helper function to generate token
    const signToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "90d",
    });
    };

    // @desc user registration
    exports.registerUser = catchAsync(async (req, res, next) => {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return next(new AppError("User with this email already exists", 400));
    }

    // Create user
    const newUser = await User.create({
        name,
        email,
        password,
    });

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    await EmailVerificationToken.create({
        user: newUser._id,
        token: hashedToken,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    });

    // TODO: Send verification email with verificationToken
    // const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;

    const token = signToken(newUser._id);
    res.status(201).json({
        status: "success",
        token,
        message:
        "User registered successfully. Please check your email to verify your account.",
        data: newUser,
    });
    });

    // @desc verify email
    exports.verifyEmail = catchAsync(async (req, res, next) => {
    const { token } = req.body;

    if (!token) {
        return next(new AppError("Verification token is required", 400));
    }

    // Hash the token from request
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find the token in database
    const verificationToken = await EmailVerificationToken.findOne({
        token: hashedToken,
        expiresAt: { $gt: Date.now() },
    });

    if (!verificationToken) {
        return next(new AppError("Invalid or expired verification token", 400));
    }

    // Update user verification status
    const user = await User.findById(verificationToken.user);
    if (!user) {
        return next(new AppError("User not found", 404));
    }

    user.isVerified = true;
    await user.save({ validateBeforeSave: false });

    // Delete the verification token
    await EmailVerificationToken.findByIdAndDelete(verificationToken._id);

    res.status(200).json({
        status: "success",
        message: "Email verified successfully",
    });
    });

    // @desc user login
    exports.loginUser = catchAsync(async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return next(new AppError("Please provide email and password", 400));
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password, user.password))) {
        return next(new AppError("Incorrect email or password", 401));
    }

    // Check if user is verified
    if (!user.isVerified) {
        return next(
        new AppError("Please verify your email before logging in", 401),
        );
    }

    // Check if user is suspended
    if (user.isSuspended) {
        return next(new AppError("Your account has been suspended", 403));
    }

    const token = signToken(user._id);
    res.json({
        status: "success",
        token,
        data: user,
    });
    });

    // @desc refresh access token
    exports.refreshToken = catchAsync(async (req, res, next) => {
    const { refreshToken: token } = req.body;

    if (!token) {
        return next(new AppError("Refresh token is required", 400));
    }

    // Check if refresh token exists in database
    const refreshTokenDoc = await RefreshToken.findOne({
        token,
        expiresAt: { $gt: Date.now() },
    });

    if (!refreshTokenDoc) {
        return next(new AppError("Invalid or expired refresh token", 401));
    }

    // Verify the token
    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        return next(new AppError("Invalid refresh token", 401));
    }

    // Get user
    const user = await User.findById(decoded.id);
    if (!user) {
        return next(new AppError("User not found", 404));
    }

    // Check if user is suspended
    if (user.isSuspended) {
        return next(new AppError("Your account has been suspended", 403));
    }

    const newToken = signToken(user._id);
    res.json({
        status: "success",
        token: newToken,
        data: user,
    });
    });

    // @desc logout user
    exports.logoutUser = catchAsync(async (req, res, next) => {
    const { refreshToken: token } = req.body;

    if (!token) {
        return next(new AppError("Refresh token is required", 400));
    }

    // Delete the refresh token from database
    const result = await RefreshToken.findOneAndDelete({ token });

    if (!result) {
        return next(new AppError("Refresh token not found", 404));
    }

    res.status(200).json({
        status: "success",
        message: "Logged out successfully",
    });
    });

    // @desc forgot password
    exports.forgotPassword = catchAsync(async (req, res, next) => {
    const { email } = req.body;

    if (!email) {
        return next(new AppError("Please provide your email", 400));
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
        return next(new AppError("No user found with that email address", 404));
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    // Delete any existing reset tokens for this user
    await PasswordResetToken.deleteMany({ user: user._id });

    // Create new password reset token
    await PasswordResetToken.create({
        user: user._id,
        token: hashedToken,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
    });

    // TODO: Send reset email with resetToken
    // const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    res.status(200).json({
        status: "success",
        message: "Password reset link has been sent to your email",
    });
    });

    // @desc reset password
    exports.resetPassword = catchAsync(async (req, res, next) => {
    const { token, password } = req.body;

    if (!token || !password) {
        return next(new AppError("Token and new password are required", 400));
    }

    // Hash the token from request
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find the token in database
    const resetToken = await PasswordResetToken.findOne({
        token: hashedToken,
        expiresAt: { $gt: Date.now() },
    });

    if (!resetToken) {
        return next(new AppError("Invalid or expired reset token", 400));
    }

    // Get user and update password
    const user = await User.findById(resetToken.user);
    if (!user) {
        return next(new AppError("User not found", 404));
    }

    user.password = password;
    user.passwordChangedAt = Date.now();
    await user.save();

    // Delete the reset token
    await PasswordResetToken.findByIdAndDelete(resetToken._id);

    // Delete all refresh tokens for this user (log out from all devices)
    await RefreshToken.deleteMany({ user: user._id });

    const newToken = signToken(user._id);
    res.status(200).json({
        status: "success",
        token: newToken,
        message: "Password reset successfully",
        data: user,
    });
    });
