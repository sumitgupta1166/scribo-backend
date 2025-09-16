import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import { RefreshToken } from "../models/refreshToken.model.js";
import { v4 as uuidv4 } from "uuid";
import jwt from "jsonwebtoken";

/* Helper: create access token (JWT) */
const createAccessToken = (user) => {
  const payload = { _id: user._id };
  const token = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "1h",
  });
  return token;
};

/* Helper: create refresh token (persisted) */
const createRefreshTokenRecord = async (userId) => {
  // generate random token
  const token = uuidv4() + "-" + uuidv4(); // longer
  const days = parseInt(process.env.REFRESH_TOKEN_EXPIRY_DAYS || "7", 10);
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const r = new RefreshToken({ token, user: userId, expiresAt });
  await r.save();
  return r;
};

/* Signup */
const signup = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password)
    throw new ApiError(400, "Email and password are required");

  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(400, "Email already registered");

  const user = new User({ email, password, name });
  await user.save();

  const accessToken = createAccessToken(user);
  const refreshRecord = await createRefreshTokenRecord(user._id);

  // set httpOnly cookie for refresh token
  res.cookie("refreshToken", refreshRecord.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: refreshRecord.expiresAt,
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        accessToken,
        refreshToken: refreshRecord.token, // helpful for Postman; frontend will use cookie
        user: { _id: user._id, email: user.email, name: user.name },
      },
      "User created"
    )
  );
});

/* Login */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    throw new ApiError(400, "Email and password are required");

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(401, "Invalid credentials");

  const ok = await user.verifyPassword(password);
  if (!ok) throw new ApiError(401, "Invalid credentials");

  const accessToken = createAccessToken(user);
  const refreshRecord = await createRefreshTokenRecord(user._id);

  res.cookie("refreshToken", refreshRecord.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: refreshRecord.expiresAt,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        accessToken,
        refreshToken: refreshRecord.token, // for Postman convenience
        user: { _id: user._id, email: user.email, name: user.name },
      },
      "Logged in"
    )
  );
});

/* Me (protected) */
const me = asyncHandler(async (req, res) => {
  const { user } = req;
  return res.status(200).json(new ApiResponse(200, user, "Me"));
});

/* Refresh endpoint: rotate refresh token -> issue new access token (and refresh token) */
const refresh = asyncHandler(async (req, res) => {
  // accept token from cookie or body
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) throw new ApiError(400, "Refresh token required");

  // find token record
  const record = await RefreshToken.findOne({ token });
  if (!record) throw new ApiError(401, "Invalid refresh token");
  if (record.revoked) throw new ApiError(401, "Refresh token revoked");
  if (record.expiresAt < new Date())
    throw new ApiError(401, "Refresh token expired");

  const user = await User.findById(record.user);
  if (!user) throw new ApiError(401, "Invalid refresh token owner");

  // rotate: revoke old and create new
  record.revoked = true;
  const newRecord = await createRefreshTokenRecord(user._id);
  record.replacedByToken = newRecord.token;
  await record.save();

  // set new cookie
  res.cookie("refreshToken", newRecord.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: newRecord.expiresAt,
  });

  const accessToken = createAccessToken(user);
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { accessToken, refreshToken: newRecord.token },
        "Token refreshed"
      )
    );
});

/* Logout: revoke refresh token (from cookie or body) */
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (token) {
    const record = await RefreshToken.findOne({ token });
    if (record) {
      record.revoked = true;
      await record.save();
    }
  }

  // clear cookie
  res.clearCookie("refreshToken");

  return res
    .status(200)
    .json(new ApiResponse(200, null, "Logged out successfully"));
});

export { signup, login, me, refresh, logout };
