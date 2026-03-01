import { Router } from 'express';
import {
  createLink,
  listLinks,
  getLinkDetail,
  updateLink,
  deleteLink,
} from '../controllers/link.controller';

const router = Router();

router.post('/', createLink);
router.get('/', listLinks);
router.get('/:code', getLinkDetail);
router.put('/:code', updateLink);
router.delete('/:code', deleteLink);

export default router;
