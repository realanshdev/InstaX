import { Router } from "express";
import {
    addnewPost,
    getAllPosts,
    getPostById,
    getPostsByUserId,
    likeAndUnlikePost,
    deletePost,
    bookmarkAndUnbookmarkPost,
    addComment,
    deleteComment,
    getAllComments
} from "../controllers/post.controller.js";
import { isAuthenticated } from "../middleware/isAuthenticated";
import upload from "../middleware/multer.js";
const router=Router();
router.post("/create", isAuthenticated, upload.single("image"), addnewPost);

router.get("/all", isAuthenticated, getAllPosts);

router.get("/user/:id", isAuthenticated, getPostsByUserId);

router.get("/:id", isAuthenticated, getPostById);

router.post("/like/:id", isAuthenticated, likeAndUnlikePost);

router.post("/bookmark/:id", isAuthenticated, bookmarkAndUnbookmarkPost);

router.delete("/:id", isAuthenticated, deletePost);

// Comment routes
router.post("/comment/:id", isAuthenticated, addComment);

router.get("/comments/:id", isAuthenticated, getAllComments);

router.delete("/comment/:id", isAuthenticated, deleteComment);

export default router;

