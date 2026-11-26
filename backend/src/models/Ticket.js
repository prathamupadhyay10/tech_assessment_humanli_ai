const mongoose = require('mongoose');
const Counter = require('./Counter');
const {
  TICKET_STATUS,
  TICKET_PRIORITY,
  TICKET_CATEGORY,
  PRIORITY_WEIGHT,
} = require('../config/constants');

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      unique: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 5,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: Object.values(TICKET_CATEGORY),
      default: TICKET_CATEGORY.GENERAL,
    },
    priority: {
      type: String,
      enum: Object.values(TICKET_PRIORITY),
      default: TICKET_PRIORITY.MEDIUM,
    },
    priorityWeight: {
      type: Number,
      default: PRIORITY_WEIGHT.medium,
      select: false,
    },
    status: {
      type: String,
      enum: Object.values(TICKET_STATUS),
      default: TICKET_STATUS.OPEN,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    commentCount: {
      type: Number,
      default: 0,
    },
    resolvedAt: Date,
    closedAt: Date,
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        delete ret.priorityWeight;
        return ret;
      },
    },
  }
);

// "My tickets" listing and the admin dashboard filters are the hot paths.
ticketSchema.index({ createdBy: 1, createdAt: -1 });
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, status: 1 });

ticketSchema.pre('validate', async function assignTicketNumber() {
  if (this.isNew && !this.ticketNumber) {
    const seq = await Counter.next('ticket');
    this.ticketNumber = `TKT-${String(seq).padStart(5, '0')}`;
  }
});

ticketSchema.pre('save', function syncPriorityWeight() {
  if (this.isModified('priority') || this.isNew) {
    this.priorityWeight = PRIORITY_WEIGHT[this.priority];
  }
});

module.exports = mongoose.model('Ticket', ticketSchema);
