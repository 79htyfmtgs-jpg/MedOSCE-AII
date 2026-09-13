import { Router, type IRouter } from "express";
import healthRouter from "./health";
import medosceRouter from "./medosce";

const router: IRouter = Router();

router.use(healthRouter);
router.use(medosceRouter);

export default router;
