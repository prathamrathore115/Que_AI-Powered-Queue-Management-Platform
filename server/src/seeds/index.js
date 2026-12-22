import mongoose from 'mongoose';
import env from '../config/env.js';
import User from '../models/User.js';
import Business from '../models/Business.js';
import BusinessMembership from '../models/BusinessMembership.js';
import Service from '../models/Service.js';
import Queue from '../models/Queue.js';
import QueueEntry from '../models/QueueEntry.js';
import Appointment from '../models/Appointment.js';
import Review from '../models/Review.js';
import { hashPassword } from '../utils/security.js';

async function seed() {
  if (env.NODE_ENV === 'production' || !/^mongodb:\/\/(localhost|127\.0\.0\.1):27017\/que$/.test(env.MONGODB_URI)) {
    throw new Error('Demo seed clears data and is restricted to the local development database.');
  }
  console.log('Connecting to database...');
  await mongoose.connect(env.MONGODB_URI);
  console.log('Clearing existing test data...');

  await Promise.all([
    User.deleteMany({}),
    Business.deleteMany({}),
    BusinessMembership.deleteMany({}),
    Service.deleteMany({}),
    Queue.deleteMany({}),
    QueueEntry.deleteMany({}),
    Appointment.deleteMany({}),
    Review.deleteMany({}),
  ]);

  console.log('Creating demo users...');
  const adminHash = await hashPassword('AdminPass123!');
  const ownerHash = await hashPassword('OwnerPass123!');
  const staffHash = await hashPassword('StaffPass123!');
  const customerHash = await hashPassword('CustomerPass123!');

  const admin = await User.create({
    name: 'Platform Administrator',
    email: 'admin@que.local',
    passwordHash: adminHash,
    phone: '+1-555-0001',
    globalRole: 'admin',
    isEmailVerified: true,
    isActive: true,
  });

  const owner = await User.create({
    name: 'Dr. Evelyn Metropolis',
    email: 'owner@metropolis.local',
    passwordHash: ownerHash,
    phone: '+1-555-0002',
    globalRole: 'business_owner',
    isEmailVerified: true,
    isActive: true,
  });

  const staff = await User.create({
    name: 'Sarah Connor',
    email: 'staff@metropolis.local',
    passwordHash: staffHash,
    phone: '+1-555-0003',
    globalRole: 'customer',
    isEmailVerified: true,
    isActive: true,
  });

  const customer = await User.create({
    name: 'Alex Rivera',
    email: 'customer@example.com',
    passwordHash: customerHash,
    phone: '+1-555-0100',
    globalRole: 'customer',
    isEmailVerified: true,
    isActive: true,
  });

  console.log('Creating demo businesses...');
  const business1 = await Business.create({
    name: 'Metropolis Dental & Wellness Clinic',
    slug: 'metropolis-dental',
    description: 'Premier modern dental care, cosmetic dentistry, and dental hygiene with AI queue intelligence.',
    category: 'clinic',
    contactEmail: 'contact@metropolisdental.local',
    phone: '+1-555-4000',
    website: 'https://metropolisdental.local',
    ownerId: owner._id,
    address: {
      street: '450 Lexington Ave, Suite 800',
      city: 'New York',
      state: 'NY',
      zipCode: '10017',
      country: 'US',
    },
    coordinates: {
      lat: 40.7533,
      lng: -73.9744,
    },
    ratingAverage: 4.9,
    ratingCount: 18,
    isClaimed: true,
    isVerified: true,
    status: 'active',
  });

  const business2 = await Business.create({
    name: 'Apex Barbershop & Grooming Lounge',
    slug: 'apex-barbershop',
    description: 'Classic bespoke cuts, hot towel shaves, and executive beard grooming.',
    category: 'salon_barber',
    contactEmail: 'info@apexbarber.local',
    phone: '+1-555-7000',
    ownerId: owner._id,
    address: {
      street: '124 Grand Street',
      city: 'New York',
      state: 'NY',
      zipCode: '10013',
      country: 'US',
    },
    coordinates: {
      lat: 40.7209,
      lng: -74.0003,
    },
    ratingAverage: 4.8,
    ratingCount: 12,
    isClaimed: true,
    isVerified: true,
    status: 'active',
  });

  console.log('Creating business memberships...');
  await BusinessMembership.create([
    {
      businessId: business1._id,
      userId: owner._id,
      role: 'owner',
      permissions: ['manage_business', 'manage_queues', 'manage_appointments', 'manage_staff', 'view_analytics'],
      isActive: true,
    },
    {
      businessId: business1._id,
      userId: staff._id,
      role: 'staff',
      permissions: ['operate_counter', 'manage_queues', 'view_appointments'],
      isActive: true,
    },
  ]);

  console.log('Creating services catalog...');
  const s1 = await Service.create({
    businessId: business1._id,
    name: 'Teeth Cleaning & Oral Checkup',
    description: 'Comprehensive dental hygiene, plaque removal, and checkup.',
    durationMinutes: 30,
    price: 85,
    currency: 'USD',
    category: 'Hygiene',
    requiresAppointment: false,
    isActive: true,
  });

  const s2 = await Service.create({
    businessId: business1._id,
    name: 'Doctor Consultation & X-Ray',
    description: 'Full oral exam with digital panoramic x-ray.',
    durationMinutes: 20,
    price: 65,
    currency: 'USD',
    category: 'Consultation',
    requiresAppointment: false,
    isActive: true,
  });

  const s3 = await Service.create({
    businessId: business1._id,
    name: 'Emergency Dental Relief',
    description: 'Immediate care for severe pain, tooth fracture, or trauma.',
    durationMinutes: 45,
    price: 150,
    currency: 'USD',
    category: 'Emergency',
    requiresAppointment: false,
    isActive: true,
  });

  console.log('Creating virtual queues...');
  const queue1 = await Queue.create({
    businessId: business1._id,
    name: 'General Dental Queue',
    description: 'Walk-ins and mobile check-ins for standard appointments and consultations.',
    prefix: 'A',
    serviceId: s2._id,
    status: 'open',
    capacity: 50,
    counters: [
      { name: 'Counter 1 - Consultation', operatorId: owner._id, isActive: true },
      { name: 'Counter 2 - Express Hygiene', operatorId: staff._id, isActive: true },
    ],
    isActive: true,
  });

  console.log('Creating queue tickets...');
  // Serving ticket
  await QueueEntry.create({
    queueId: queue1._id,
    businessId: business1._id,
    serviceId: s2._id,
    ticketNumber: 'A-101',
    sequenceNumber: 1,
    customerName: 'Marcus Vance',
    partySize: 1,
    status: 'serving',
    assignedCounter: 'Counter 1 - Consultation',
    servedAt: new Date(Date.now() - 5 * 60 * 1000),
    joinedAt: new Date(Date.now() - 25 * 60 * 1000),
    trackerToken: 'trk_serving_101',
    estimatedWaitMinutes: 0,
  });

  // Called ticket
  await QueueEntry.create({
    queueId: queue1._id,
    businessId: business1._id,
    serviceId: s1._id,
    ticketNumber: 'A-102',
    sequenceNumber: 2,
    customerName: 'Elena Rostova',
    partySize: 1,
    status: 'called',
    assignedCounter: 'Counter 2 - Express Hygiene',
    calledAt: new Date(),
    joinedAt: new Date(Date.now() - 20 * 60 * 1000),
    trackerToken: 'trk_called_102',
    estimatedWaitMinutes: 0,
  });

  // Waiting customer ticket
  const customerTicket = await QueueEntry.create({
    queueId: queue1._id,
    businessId: business1._id,
    serviceId: s1._id,
    userId: customer._id,
    ticketNumber: 'A-103',
    sequenceNumber: 3,
    customerName: customer.name,
    customerEmail: customer.email,
    partySize: 1,
    status: 'waiting',
    joinedAt: new Date(Date.now() - 10 * 60 * 1000),
    trackerToken: 'trk_customer_103',
    estimatedWaitMinutes: 12,
  });

  // Another waiting ticket
  await QueueEntry.create({
    queueId: queue1._id,
    businessId: business1._id,
    serviceId: s2._id,
    ticketNumber: 'A-104',
    sequenceNumber: 4,
    customerName: 'Jordan Lee',
    partySize: 2,
    status: 'waiting',
    joinedAt: new Date(Date.now() - 5 * 60 * 1000),
    trackerToken: 'trk_waiting_104',
    estimatedWaitMinutes: 24,
  });

  // Completed visit with review
  const completedEntry = await QueueEntry.create({
    queueId: queue1._id,
    businessId: business1._id,
    serviceId: s1._id,
    userId: customer._id,
    ticketNumber: 'A-099',
    sequenceNumber: 99,
    customerName: customer.name,
    partySize: 1,
    status: 'completed',
    assignedCounter: 'Counter 2 - Express Hygiene',
    servedAt: new Date(Date.now() - 80 * 60 * 1000),
    completedAt: new Date(Date.now() - 50 * 60 * 1000),
    joinedAt: new Date(Date.now() - 100 * 60 * 1000),
    trackerToken: 'trk_completed_099',
  });

  console.log('Creating customer reviews...');
  await Review.create({
    businessId: business1._id,
    userId: customer._id,
    queueEntryId: completedEntry._id,
    rating: 5,
    comment: 'Exceptional service! The AI wait estimate was accurate to within 2 minutes and I was called right on time.',
    status: 'approved',
    ownerReply: {
      comment: 'Thank you Alex! It was a pleasure serving you at Metropolis Dental.',
      repliedAt: new Date(),
    },
  });

  console.log('Seed completed successfully!');
  console.log('---------------------------------------------------------');
  console.log('Platform Admin:   admin@que.local       / AdminPass123!');
  console.log('Business Owner:   owner@metropolis.local / OwnerPass123!');
  console.log('Staff Operator:   staff@metropolis.local / StaffPass123!');
  console.log('Customer User:    customer@example.com  / CustomerPass123!');
  console.log('Demo Business:    /b/metropolis-dental');
  console.log('Customer Tracker: /tracker/' + customerTicket.trackerToken);
  console.log('---------------------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
