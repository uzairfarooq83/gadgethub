import { Router } from 'express';
import { body } from 'express-validator';
import { listCampaigns, publicGlobal, createCampaign, updateCampaign, deleteCampaign, affectedProducts } from '../controllers/discountController.js';
import { admin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const r = Router();
r.get('/public/global', publicGlobal);
r.get('/', admin, listCampaigns);
r.get('/:id/affected', admin, affectedProducts);
r.post('/', admin,
  body('name').trim().notEmpty().withMessage('Campaign name is required'),
  body('type').isIn(['GLOBAL', 'SELECTED_PRODUCTS']).withMessage('Invalid campaign type'),
  body('percentage').isFloat({ gt: 0, max: 100 }).withMessage('Percentage must be between 1 and 100'),
  body('selectedProducts').optional().isArray(), body('selectedProducts.*').optional().isMongoId(), validate, createCampaign);
r.put('/:id', admin, body('percentage').optional().isFloat({ gt: 0, max: 100 }).withMessage('Percentage must be between 1 and 100'), validate, updateCampaign);
r.delete('/:id', admin, deleteCampaign);
export default r;
