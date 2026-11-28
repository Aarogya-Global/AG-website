import mongoose from 'mongoose';

const supportSchema = new mongoose.Schema({
  id: {
    type: String,
    required: [true, 'Support ticket ID is required'],
    trim: true,
    unique: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true
  },
  attachment: {
    name: {
      type: String,
      trim: true
    },
    size: {
      type: Number
    },
    path: {
      type: String,
      trim: true
    }
  },
  status: {
    type: String,
    enum: ['pending', 'resolved'],
    default: 'pending',
    required: true
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low',
    required: true
  },
  user: {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required']
    }
  },
  messages: [{
    message: {
      type: String,
      trim: true
    },
    senderType: {
      type: String,
      enum: ['user', 'admin'],
      required: true
    },
    senderName: {
      type: String,
      trim: true
    },
    attachment: {
      name: {
        type: String,
        trim: true
      },
      size: {
        type: Number
      },
      path: {
        type: String,
        trim: true
      }
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for better search performance
supportSchema.index({ id: 1 }, { unique: true });
supportSchema.index({ status: 1 });
supportSchema.index({ priority: 1 });
supportSchema.index({ 'user.email': 1 });
supportSchema.index({ 'user.userId': 1 });
supportSchema.index({ createdAt: -1 });
supportSchema.index({ lastUpdated: -1 });

// Pre-save middleware to calculate priority based on time
supportSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('createdAt')) {
    const now = new Date();
    const created = this.createdAt || now;
    const hoursDiff = (now - created) / (1000 * 60 * 60);
    
    if (hoursDiff >= 48) {
      this.priority = 'high';
    } else if (hoursDiff >= 24) {
      this.priority = 'medium';
    } else {
      this.priority = 'low';
    }
  }
  next();
});

// Pre-save middleware to update lastUpdated when messages are added
supportSchema.pre('save', function(next) {
  if (this.isModified('messages') && this.messages && this.messages.length > 0) {
    this.lastUpdated = new Date();
  }
  next();
});

// Static method to generate unique ticket ID
supportSchema.statics.generateTicketId = async function() {
  let ticketId;
  let isUnique = false;
  
  while (!isUnique) {
    ticketId = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
    const existingTicket = await this.findOne({ id: ticketId });
    if (!existingTicket) {
      isUnique = true;
    }
  }
  
  return ticketId;
};

const Support = mongoose.model('Support', supportSchema);

export default Support;
