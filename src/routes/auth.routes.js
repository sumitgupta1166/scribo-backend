import { Router } from "express";
import { signup, login, me, refresh, logout } from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", verifyJWT, me);
router.post("/refresh", refresh);
router.post("/logout", logout); // logout no longer requires verifyJWT; token may be in cookie/body

export default router;
