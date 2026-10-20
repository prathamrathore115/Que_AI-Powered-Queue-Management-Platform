import { Router } from 'express';
import { discoveryController } from './discovery.controller.js';
import { authenticate, optionalAuthenticate } from '../../middleware/authenticate.js';

const router = Router();

// ── Public Discovery Search & Profile ──
router.get('/discovery/search', optionalAuthenticate, discoveryController.search);
router.get('/discovery/businesses/:slugOrId', optionalAuthenticate, discoveryController.getPublicProfile);
router.post('/discovery/listings/:listingId/request-to-join', optionalAuthenticate, discoveryController.requestToJoin);

// ── Customer Favorites ──
router.get('/favorites', authenticate, discoveryController.listFavorites);
router.post('/favorites/:businessId', authenticate, discoveryController.toggleFavorite);
router.delete('/favorites/:businessId', authenticate, discoveryController.removeFavorite);

export default router;
