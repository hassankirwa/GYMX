import { Router, type IRouter } from "express";
import healthRouter from "./health";
import memberStateRouter from "./member-state";

const router: IRouter = Router();

router.use(healthRouter);
router.use(memberStateRouter);

export default router;
