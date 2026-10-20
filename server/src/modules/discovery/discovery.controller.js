import { placesService } from '../../services/places/places.service.js';
import Favorite from '../../models/Favorite.js';
import JoinRequest from '../../models/JoinRequest.js';
import Business from '../../models/Business.js';
import Queue from '../../models/Queue.js';
import QueueEntry from '../../models/QueueEntry.js';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';

export const discoveryController = {
  /**
   * Search businesses across Que and public listings
   */
  async search(req, res, next) {
    try {
      const {
        query,
        category,
        lat,
        lng,
        radius,
        openNow,
        queueOnly,
        bookingsOnly,
        sort,
      } = req.query;

      const userId = req.user?.id || req.user?._id || null;

      const location = lat && lng ? { lat: parseFloat(lat), lng: parseFloat(lng) } : null;

      const result = await placesService.search({
        query: query || '',
        category: category || '',
        location,
        radiusKm: radius ? parseFloat(radius) : 25,
        openNow: openNow === 'true',
        queueOnly: queueOnly === 'true',
        bookingsOnly: bookingsOnly === 'true',
        sort: sort || 'relevance',
        userId,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Get single business public profile
   */
  async getPublicProfile(req, res, next) {
    try {
      const { slugOrId } = req.params;
      const userId = req.user?.id || req.user?._id || null;

      const profile = await placesService.getBusinessPublicProfile(slugOrId, userId);
      if (!profile) {
        throw new NotFoundError('Business listing not found');
      }

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Request / invite an unregistered listing to join Que (DIS-6)
   */
  async requestToJoin(req, res, next) {
    try {
      const { listingId } = req.params;
      const { businessName, businessAddress, contactEmail, requesterEmail } = req.body;
      const userId = req.user?.id || req.user?._id || null;

      if (!businessName) {
        throw new BadRequestError('Business name is required');
      }

      // Check if already requested recently
      const existing = await JoinRequest.findOne({
        providerListingId: listingId,
        ...(userId ? { userId } : { requesterEmail: requesterEmail || 'anonymous' }),
      });

      if (existing) {
        return res.status(200).json({
          success: true,
          message: 'You have already requested this business to join Que. Thank you!',
          data: existing,
        });
      }

      const joinRequest = await JoinRequest.create({
        userId,
        providerListingId: listingId,
        businessName: businessName.trim(),
        businessAddress: businessAddress || '',
        contactEmail: (contactEmail || '').trim().toLowerCase(),
        requesterEmail: (requesterEmail || req.user?.email || '').trim().toLowerCase(),
        status: 'pending',
      });

      res.status(201).json({
        success: true,
        data: joinRequest,
        message: 'Request recorded! We will reach out to invite this business to Que.',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Toggle favorite (DIS-5)
   */
  async toggleFavorite(req, res, next) {
    try {
      const { businessId } = req.params;
      const userId = req.user?.id || req.user?._id;

      const existing = await Favorite.findOne({ userId, businessId });
      if (existing) {
        await Favorite.deleteOne({ _id: existing._id });
        return res.status(200).json({
          success: true,
          isFavorited: false,
          message: 'Removed from favorites',
        });
      }

      await Favorite.create({ userId, businessId });
      res.status(201).json({
        success: true,
        isFavorited: true,
        message: 'Saved to favorites',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Remove from favorites
   */
  async removeFavorite(req, res, next) {
    try {
      const { businessId } = req.params;
      const userId = req.user?.id || req.user?._id;

      await Favorite.deleteOne({ userId, businessId });
      res.status(200).json({
        success: true,
        message: 'Removed from favorites',
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * List user favorites with live queue status
   */
  async listFavorites(req, res, next) {
    try {
      const userId = req.user?.id || req.user?._id;

      const favorites = await Favorite.find({ userId })
        .populate('businessId')
        .sort({ createdAt: -1 });

      const enrichedFavorites = await Promise.all(
        favorites
          .filter((f) => f.businessId) // Filter out deleted businesses
          .map(async (f) => {
            const biz = f.businessId;
            const queues = await Queue.find({ businessId: biz._id, isActive: true }).lean();
            const openQueues = queues.filter((q) => q.status === 'open');

            let totalWaiting = 0;
            if (queues.length > 0) {
              const qIds = queues.map((q) => q._id);
              totalWaiting = await QueueEntry.countDocuments({
                queueId: { $in: qIds },
                status: 'waiting',
              });
            }

            return {
              favoriteId: f._id.toString(),
              business: {
                id: biz._id.toString(),
                name: biz.name,
                slug: biz.slug,
                category: biz.category,
                address: biz.address,
                phone: biz.phone,
                ratingAverage: biz.ratingAverage || 4.8,
                queueStats: {
                  hasQueue: queues.length > 0,
                  isOpen: openQueues.length > 0,
                  status: openQueues.length > 0 ? 'open' : queues.length > 0 ? 'closed' : 'none',
                  waitingCount: totalWaiting,
                  primaryQueueId: openQueues[0]?._id?.toString() || queues[0]?._id?.toString() || null,
                },
              },
            };
          })
      );

      res.status(200).json({
        success: true,
        data: enrichedFavorites,
      });
    } catch (err) {
      next(err);
    }
  },
};
