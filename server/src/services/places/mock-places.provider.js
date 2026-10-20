/**
 * Mock Places Provider (PRD Section 21.1)
 * Serves a curated, clearly synthetic list of public-style directory listings.
 * Each item is flagged as unregistered with provider attribution.
 */

export const MOCK_PUBLIC_LISTINGS = [
  {
    id: 'mock-place-101',
    name: 'Gotham Central Health Center',
    category: 'clinic',
    description: 'General outpatient clinic and community health practice.',
    address: {
      street: '450 Lexington Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10017',
      country: 'US',
    },
    coordinates: { lat: 40.7527, lng: -73.9772 },
    phone: '+1 (212) 555-0144',
    ratingAverage: 4.2,
    ratingCount: 38,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'OpenStreetMap & Public Health Directory',
  },
  {
    id: 'mock-place-102',
    name: 'SoHo Barber & Styling Lounge',
    category: 'salon_barber',
    description: 'Classic barber cuts, beard trims, and contemporary hairstyling.',
    address: {
      street: '128 Prince St',
      city: 'New York',
      state: 'NY',
      zipCode: '10012',
      country: 'US',
    },
    coordinates: { lat: 40.7251, lng: -73.9998 },
    phone: '+1 (212) 555-0182',
    ratingAverage: 4.6,
    ratingCount: 89,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'Local Merchant Directory',
  },
  {
    id: 'mock-place-103',
    name: 'Broadway Express Auto Service',
    category: 'automotive',
    description: 'Vehicle maintenance, brake diagnostics, and oil change service.',
    address: {
      street: '2150 Broadway',
      city: 'New York',
      state: 'NY',
      zipCode: '10023',
      country: 'US',
    },
    coordinates: { lat: 40.7812, lng: -73.9814 },
    phone: '+1 (212) 555-0199',
    ratingAverage: 4.1,
    ratingCount: 52,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'Auto Care Business Listings',
  },
  {
    id: 'mock-place-104',
    name: 'Hudson Trattoria & Pizzeria',
    category: 'restaurant',
    description: 'Artisanal wood-fired pizzas, fresh pasta, and Italian specialties.',
    address: {
      street: '350 Hudson St',
      city: 'New York',
      state: 'NY',
      zipCode: '10014',
      country: 'US',
    },
    coordinates: { lat: 40.7289, lng: -74.0076 },
    phone: '+1 (212) 555-0120',
    ratingAverage: 4.5,
    ratingCount: 142,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'Dining Guide Network',
  },
  {
    id: 'mock-place-105',
    name: 'Midtown Passport & Civic Services',
    category: 'government_university',
    description: 'City documentation, identity renewal, and municipal certificates.',
    address: {
      street: '125 W 55th St',
      city: 'New York',
      state: 'NY',
      zipCode: '10019',
      country: 'US',
    },
    coordinates: { lat: 40.7634, lng: -73.9798 },
    phone: '+1 (212) 555-0111',
    ratingAverage: 3.8,
    ratingCount: 95,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'Public Government Registry',
  },
  {
    id: 'mock-place-106',
    name: 'Sunset District Dental Practice',
    category: 'clinic',
    description: 'Family dentistry, cleanings, and orthodontics.',
    address: {
      street: '1840 Irving St',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94122',
      country: 'US',
    },
    coordinates: { lat: 37.7635, lng: -122.4784 },
    phone: '+1 (415) 555-0165',
    ratingAverage: 4.7,
    ratingCount: 64,
    isRegistered: false,
    source: 'mock_places',
    providerAttribution: 'California Dental Registry',
  },
];

export const mockPlacesProvider = {
  /**
   * Search external mock places
   */
  async search({ query = '', category = '', location = null, radiusKm = 25 } = {}) {
    let results = [...MOCK_PUBLIC_LISTINGS];

    if (category && category !== 'all') {
      results = results.filter((p) => p.category === category);
    }

    if (query && query.trim()) {
      const q = query.toLowerCase().trim();
      results = results.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.address.city.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }

    return results;
  },

  /**
   * Get specific mock place details
   */
  async getDetails(id) {
    return MOCK_PUBLIC_LISTINGS.find((p) => p.id === id) || null;
  },
};
