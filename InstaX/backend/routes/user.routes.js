import { Router } from "express";

import {
    register,
    login,
    logout,
    getProfile,
    editProfile,
    followorUnfollowUser,
    getSuggestedUsers
} from "../controllers/user.controller.js";

import { isAuthenticated } from "../middleware/isAuthenticated.js";
import upload from "../middleware/multer.js";

const router = Router();

router.post("/register", register);

router.post("/login", login);

router.post("/logout", logout);

router.get("/profile/:id", isAuthenticated, getProfile);

router.put("/profile/edit", isAuthenticated,
    upload.single("profilePicture"), editProfile);

router.post("/follow/:id", isAuthenticated, followorUnfollowUser);

router.get("/suggested-users", isAuthenticated, getSuggestedUsers);

export default router;