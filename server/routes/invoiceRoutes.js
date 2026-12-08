const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/invoiceController');
const { verifyToken, authorizeRoles } = require('../middlewares/authMiddleware');

router.use(verifyToken);

router.get('/prepare', authorizeRoles('landlord'), ctrl.getRoomsForBilling);
router.post('/bulk', authorizeRoles('landlord'), ctrl.createBulkInvoices);
router.get('/', authorizeRoles('landlord', 'tenant'), ctrl.getInvoices);
router.get('/:id', authorizeRoles('landlord', 'tenant'), ctrl.getInvoiceById);
router.patch('/:id/pay', authorizeRoles('landlord'), ctrl.markAsPaid);

module.exports = router;