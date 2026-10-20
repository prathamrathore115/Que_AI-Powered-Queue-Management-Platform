import Business from '../../models/Business.js';
import Queue from '../../models/Queue.js';
import QueueEntry from '../../models/QueueEntry.js';
import Service from '../../models/Service.js';
import Favorite from '../../models/Favorite.js';
import { mockPlacesProvider } from './mock-places.provider.js';

export const placesService = {
  /**
   * Search and merge Que-registered businesses and public provider listings (DIS-1, DIS-2, DIS-3)
   */
  async search({
    query = '',
    category = '',
    location = null,
    radiusKm = 25,
    openNow = false,
    queueOnly = false,
    bookingsOnly = false,
    sort = 'relevance',
    userId = null,
  } = {}) {
    // 1. Query Que Registered Businesses
    const queQuery = {
      status: 'active',
    };

    if (category && category !== 'all') {
      queQuery.category = category;
    }

    if (query && query.trim()) {
      const qRegex = new RegExp(query.trim(), 'i');
      queQuery.$or = [
        { name: qRegex },
        { description: qRegex },
        { 'address.city': qRegex },
        { category: qRegex },
      ];
    }

    const queBusinesses = await Business.find(queQuery).lean();

    // Fetch user favorites if logged in
    let userFavoriteIds = new Set();
    if (userId) {
      const favs = await Favorite.find({ userId }).select('businessId').lean();
      userFavoriteIds = new Set(favs.map((f) => f.businessId.toString()));
    }

    // Enrich Que businesses with live queues and services
    const enrichedQueBusinesses = await Promise.all(
      queBusinesses.map(async (biz) => {
        const queues = await Queue.find({ businessId: biz._id, isActive: true }).lean();
        const openQueues = queues.filter((q) => q.status === 'open');

        let totalWaiting = 0;
        let avgWait = 15;
        if (queues.length > 0) {
          const qIds = queues.map((q) => q._id);
          totalWaiting = await QueueEntry.countDocuments({
            queueId: { $in: qIds },
            status: 'waiting',
          });
          const totalAvg = queues.reduce((acc, q) => acc + (q.averageServiceMinutes || 15), 0);
          avgWait = Math.round(totalAvg / queues.length);
        }

        const services = await Service.find({ businessId: biz._id, isActive: true }).lean();
        const hasBookable = services.some((s) => s.isBookable !== false);

        return {
          id: biz._id.toString(),
          _id: biz._id.toString(),
          name: biz.name,
          slug: biz.slug,
          description: biz.description,
          category: biz.category,
          address: biz.address,
          coordinates: biz.coordinates || { lat: 40.7128, lng: -74.006 },
          phone: biz.phone,
          ratingAverage: biz.ratingAverage || 4.8,
          ratingCount: biz.ratingCount || 12,
          isOnQue: true,
          isRegistered: true,
          source: 'que_platform',
          providerAttribution: null,
          isFavorited: userFavoriteIds.has(biz._id.toString()),
          queueStats: {
            hasQueue: queues.length > 0,
            isOpen: openQueues.length > 0,
            status: openQueues.length > 0 ? 'open' : queues.length > 0 ? 'closed' : 'none',
            waitingCount: totalWaiting,
            estimatedWaitMinutes: totalWaiting > 0 ? totalWaiting * avgWait : avgWait,
            primaryQueueId: openQueues[0]?._id?.toString() || queues[0]?._id?.toString() || null,
          },
          isBookable: hasBookable,
        };
      })
    );

    // Apply Que-specific filters
    let filteredQue = enrichedQueBusinesses;
    if (openNow) {
      filteredQue = filteredQue.filter((b) => b.queueStats.isOpen);
    }
    if (bookingsOnly) {
      filteredQue = filteredQue.filter((b) => b.isBookable);
    }

    // 2. Query Mock Public Directory (Unless queueOnly is true)
    let publicListings = [];
    let providerNotice = null;

    if (!queueOnly && !bookingsOnly) {
      try {
        const rawPublic = await mockPlacesProvider.search({
          query,
          category,
          location,
          radiusKm,
        });

        // DIS-3: Deduplicate against Que businesses (check name or phone)
        const existingNames = new Set(filteredQue.map((b) => b.name.toLowerCase().trim()));
        const existingPhones = new Set(filteredQue.map((b) => b.phone.replace(/\D/g, '')));

        publicListings = rawPublic
          .filter((p) => {
            const cleanPhone = (p.phone || '').replace(/\D/g, '');
            return (
              !existingNames.has(p.name.toLowerCase().trim()) &&
              (!cleanPhone || !existingPhones.has(cleanPhone))
            );
          })
          .map((p) => ({
            ...p,
            isOnQue: false,
            isRegistered: false,
            isFavorited: false,
            queueStats: null,
            isBookable: false,
          }));
      } catch {
        // DIS-2: Degrade gracefully if provider fails
        providerNotice = 'Showing Que businesses only. Public directory listings are currently unavailable.';
      }
    }

    // 3. Merge & Sort (DIS-3: Que businesses ranked first)
    let combined = [...filteredQue, ...publicListings];

    if (sort === 'wait') {
      combined.sort((a, b) => {
        if (a.isOnQue && !b.isOnQue) return -1;
        if (!a.isOnQue && b.isOnQue) return 1;
        return (a.queueStats?.estimatedWaitMinutes || 999) - (b.queueStats?.estimatedWaitMinutes || 999);
      });
    } else if (sort === 'rating') {
      combined.sort((a, b) => (b.ratingAverage || 0) - (a.ratingAverage || 0));
    } else {
      // Relevance default: Que businesses first, then rating
      combined.sort((a, b) => {
        if (a.isOnQue && !b.isOnQue) return -1;
        if (!a.isOnQue && b.isOnQue) return 1;
        return (b.ratingAverage || 0) - (a.ratingAverage || 0);
      });
    }

    return {
      results: combined,
      totalQue: filteredQue.length,
      totalPublic: publicListings.length,
      totalResults: combined.length,
      providerNotice,
    };
  },

  /**
   * Get single business public profile details (DIS-4, DIS-7)
   */
  async getBusinessPublicProfile(slugOrId, userId = null) {
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(slugOrId);
    let biz = null;

    if (isObjectId) {
      biz = await Business.findById(slugOrId);
    } else {
      biz = await Business.findOne({ slug: slugOrId });
    }

    // If not found in Que, check mock places provider
    if (!biz) {
      const publicPlace = await mockPlacesProvider.getDetails(slugOrId);
      if (publicPlace) {
        return {
          ...publicPlace,
          isOnQue: false,
          isRegistered: false,
          isClaimable: true,
          queues: [],
          services: [],
          queueStats: null,
        };
      }
      return null;
    }

    const [queues, services] = await Promise.all([
      Queue.find({ businessId: biz._id, isActive: true }).lean(),
      Service.find({ businessId: biz._id, isActive: true }).lean(),
    ]);

    let isFavorited = false;
    if (userId) {
      const fav = await Favorite.findOne({ userId, businessId: biz._id });
      isFavorited = !!fav;
    }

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
      id: biz._id.toString(),
      _id: biz._id.toString(),
      name: biz.name,
      slug: biz.slug,
      description: biz.description,
      category: biz.category,
      address: biz.address,
      coordinates: biz.coordinates,
      phone: biz.phone,
      contactEmail: biz.contactEmail,
      openingHours: biz.openingHours,
      holidayDates: biz.holidayDates,
      timezone: biz.timezone,
      ratingAverage: biz.ratingAverage || 4.8,
      ratingCount: biz.ratingCount || 15,
      isOnQue: true,
      isRegistered: true,
      isFavorited,
      source: 'que_platform',
      queues: queues.map((q) => ({
        id: q._id.toString(),
        name: q.name,
        prefix: q.prefix,
        status: q.status,
        capacity: q.capacity,
        averageServiceMinutes: q.averageServiceMinutes,
        isVirtualAllowed: q.isVirtualAllowed,
      })),
      services: services.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        description: s.description,
        durationMinutes: s.durationMinutes,
        price: s.price,
        isBookable: s.isBookable,
        isQueueEnabled: s.isQueueEnabled,
      })),
      queueStats: {
        hasQueue: queues.length > 0,
        isOpen: openQueues.length > 0,
        waitingCount: totalWaiting,
        primaryQueueId: openQueues[0]?._id?.toString() || queues[0]?._id?.toString() || null,
      },
    };
  },
};
