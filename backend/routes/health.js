const { Router } = require('express');
const { checkDatabase } = require('../controllers/healthController');

const router = Router();

router.get('/', checkDatabase);

module.exports = router;
