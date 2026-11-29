import { Router, type IRouter } from "express";
import healthRouter from "./health";
import medosceRouter from "./medosce";
import assistantRouter from "./assistant";

const router: IRouter = Router();

router.use(healthRouter);
router.use(medosceRouter);
router.use(assistantRouter);

export default router;
