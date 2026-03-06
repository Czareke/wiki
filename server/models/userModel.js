    const mongoose = require("mongoose");
    const validator = require('validator');
    const bcrypt = require('bcryptjs');
    const crypto = require('crypto');


    const userSchema = new mongoose.Schema(
    {
        name: {
        type: String,
        required: [true, "Name is required"],
        trim: true,
        },

        email: {
        type: String,
        required: [true, "Email is required"],
        unique: true,
        lowercase: true,
        trim: true,
        },

        password:{
        type: String,
        required: [true, 'Enter Valid Password With Uppercase and Lowercase And Must be at least 8 characters long'],
        match: [
            /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/,
            'Password must contain at least one uppercase letter, one lowercase letter, and be at least 8 characters long.',
        ],
        select: false,
        minlength: 8,
        maxlength: 15,
        },
        role: {
        type: String,
        enum: {
            values: ["USER", "EDITOR", "ADMIN"],
            message: "Role must be USER, EDITOR, or ADMIN",
        },
        default: "USER",
        },

        // profileImage: {
        // type: String,
        // default: "",
        // },

        isVerified: {
        type: Boolean,
        default: false,
        },

        isSuspended: {
        type: Boolean,
        default: false,
        },
    passwordChangedAt: Date,
    passwordResetOTP: String,
    passwordResetOTPExpires: Date,
    },
    { timestamps: true },
    );
    
    userSchema.pre("save", async function (next) {
        // Run only when password is modified
        if (!this.isModified("password")) return next();
    
        // hash password with cost of 12
        this.password = await bcrypt.hash(this.password, 12);
    
        // Deleted the passwordConfirm field
        this.confirmPassword = undefined;
    
        next();
    });
    userSchema.pre("save", function (next) {
        if (!this.isModified("password") || this.isNew) return next();
        this.passwordChangedAt = Date.now() - 1000;
        next();
    });
    
    userSchema.methods.comparePassword = async function(candidatePassword, userPassword) {
        return bcrypt.compare(candidatePassword, userPassword);
    };
    
    userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
        if (this.passwordChangedAt) {
        const changedTimestamp = parseInt(
            this.passwordChangedAt.getTime() / 1000,
            10
        );
        console.log(this.passwordChangedAt, JWTTimestamp);
        return JWTTimestamp < changedTimestamp;
        }
    };
    userSchema.methods.createPasswordResetOTP = function() {
        const otp = Math.floor(100000 + Math.random() * 900000).toString(); // Generate 6-digit OTP
        this.passwordResetOTP = crypto.createHash('sha256').update(otp).digest('hex');
        this.passwordResetOTPExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
        return otp;
    }; 

    module.exports = mongoose.model("User", userSchema);