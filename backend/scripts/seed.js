/**
 * Creates the first admin account (admins can't sign up through the API).
 *
 *   npm run seed         -> admin only
 *   npm run seed:demo    -> admin + a demo user + a few sample tickets
 *
 * Safe to run more than once: existing accounts are left untouched.
 */
const mongoose = require('mongoose');
const config = require('../src/config/env');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Ticket = require('../src/models/Ticket');
const Comment = require('../src/models/Comment');
const { ROLES } = require('../src/config/constants');

const withDemo = process.argv.includes('--demo');

async function upsertUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`  - ${role} ${email} already exists, skipping`);
    return existing;
  }
  const user = await User.create({ name, email, password, role });
  console.log(`  + created ${role} ${email}`);
  return user;
}

const demoTickets = [
  {
    title: 'Unable to reset my password',
    description: 'I click on "Forgot password" but the reset email never arrives. Checked spam folder as well.',
    category: 'account',
    priority: 'high',
  },
  {
    title: 'Charged twice for the monthly plan',
    description: 'My card statement shows two charges of the same amount for this month. Please refund one of them.',
    category: 'billing',
    priority: 'urgent',
    status: 'in_progress',
  },
  {
    title: 'Dark mode for the dashboard',
    description: 'It would be really nice to have a dark theme, I work late and the white screen is very bright.',
    category: 'feature_request',
    priority: 'low',
  },
  {
    title: 'Reports page loads very slowly',
    description: 'The reports page takes more than 20 seconds to load when I pick the last 90 days range.',
    category: 'technical',
    priority: 'medium',
    status: 'resolved',
  },
];

async function run() {
  await connectDB(config.mongoUri);
  console.log('Seeding database...');

  const admin = await upsertUser({
    name: process.env.SEED_ADMIN_NAME || 'Support Admin',
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@helpdesk.com').toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
    role: ROLES.ADMIN,
  });

  if (withDemo) {
    const demoUser = await upsertUser({
      name: 'Demo User',
      email: 'user@helpdesk.com',
      password: 'User@12345',
      role: ROLES.USER,
    });

    const hasTickets = await Ticket.exists({ createdBy: demoUser._id });
    if (!hasTickets) {
      for (const data of demoTickets) {
        const extra = {};
        if (data.status === 'in_progress') extra.assignedTo = admin._id;
        if (data.status === 'resolved') Object.assign(extra, { assignedTo: admin._id, resolvedAt: new Date() });

        // eslint-disable-next-line no-await-in-loop
        const ticket = await Ticket.create({ ...data, ...extra, createdBy: demoUser._id });
        if (data.status) {
          // eslint-disable-next-line no-await-in-loop
          await Comment.create({
            ticket: ticket._id,
            author: admin._id,
            message: 'Thanks for reporting this, our team is looking into it.',
          });
          ticket.commentCount = 1;
          // eslint-disable-next-line no-await-in-loop
          await ticket.save();
        }
      }
      console.log(`  + created ${demoTickets.length} demo tickets`);
    }
  }

  console.log('Done.');
}

run()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.connection.close());
