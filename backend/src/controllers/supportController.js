import Support from '../models/Support.js';
import User from '../models/User.js';
import AdminUser from '../models/AdminUser.js';

// @desc    Get all support tickets (Admin only)
// @route   GET /api/support/list
// @access  Private (Admin)
export const getSupportTickets = async (req, res) => {
  try {
    const { 
      status, 
      priority, 
      search, 
      page = 1, 
      limit = 10 
    } = req.query;
    
    let filter = {};
    
    // Add filters based on query parameters
    if (status && status !== 'all') {
      filter.status = status;
    }
    if (priority && priority !== 'all') {
      filter.priority = priority;
    }
    
    // Add search functionality
    if (search) {
      filter.$or = [
        { subject: { $regex: search, $options: 'i' } },
        { message: { $regex: search, $options: 'i' } },
        { 'user.name': { $regex: search, $options: 'i' } },
        { 'user.email': { $regex: search, $options: 'i' } },
        { id: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Get total count for pagination
    const total = await Support.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);
    
    // Get tickets with pagination
    const tickets = await Support.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();
    
    res.status(200).json({
      success: true,
      data: tickets,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Error fetching support tickets:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching support tickets',
      error: error.message
    });
  }
};

// @desc    Get support tickets by user ID
// @route   GET /api/support/user/:userId
// @access  Private (User)
export const getUserSupportTickets = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const tickets = await Support.find({ 'user.userId': userId })
      .sort({ createdAt: -1 })
      .lean();
    
    res.status(200).json({
      success: true,
      data: tickets
    });
  } catch (error) {
    console.error('Error fetching user support tickets:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user support tickets',
      error: error.message
    });
  }
};

// @desc    Get support ticket by ID
// @route   GET /api/support/:id
// @access  Private
export const getSupportTicketById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const ticket = await Support.findOne({ id });
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: ticket
    });
  } catch (error) {
    console.error('Error fetching support ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching support ticket',
      error: error.message
    });
  }
};

// @desc    Create new support ticket
// @route   POST /api/support/create
// @access  Private (User)
export const createSupportTicket = async (req, res) => {
  try {
    const { subject, message, userId } = req.body;
    
    console.log('Creating support ticket:', { subject, message, userId, hasFile: !!req.file });
    
    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      console.log('User not found:', userId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    console.log('User found:', { id: user._id, displayName: user.displayName, email: user.email });
    
    // Generate unique ticket ID
    const ticketId = await Support.generateTicketId();
    console.log('Generated ticket ID:', ticketId);
    
    // Normalize file path like document upload
    let docUrl = null;
    if (req.file && req.file.path) {
      const pathParts = req.file.path.split(/uploads[\\/]/);
      docUrl = pathParts.length > 1 ? `/uploads/${pathParts[1].replace(/\\/g, '/')}` : req.file.path;
    }

    // Create support ticket
    const supportTicket = new Support({
      id: ticketId,
      subject,
      message,
      attachment: req.file ? {
        name: req.file.originalname,
        size: req.file.size,
        path: docUrl
      } : null,
      user: {
        name: user.displayName,
        email: user.email,
        phone: user.phoneNumber,
        userId: user._id
      }
    });
    
    console.log('Saving support ticket...');
    await supportTicket.save();
    console.log('Support ticket saved successfully:', supportTicket.id);
    
    res.status(201).json({
      success: true,
      message: 'Support ticket created successfully',
      data: {
        id: supportTicket.id,
        subject: supportTicket.subject,
        status: supportTicket.status,
        priority: supportTicket.priority,
        createdAt: supportTicket.createdAt
      }
    });
  } catch (error) {
    console.error('Error creating support ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating support ticket',
      error: error.message
    });
  }
};

// @desc    Update support ticket status (Admin only)
// @route   PUT /api/support/update/:id
// @access  Private (Admin)
export const updateSupportTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    console.log('Updating support ticket status:', { id, status });
    
    const ticket = await Support.findOne({ id });
    if (!ticket) {
      console.log('Support ticket not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found'
      });
    }
    
    console.log('Support ticket found:', ticket.id);
    
    // Update ticket status
    const updateData = {
      status: status,
      lastUpdated: new Date()
    };
    
    console.log('Update data:', updateData);
    
    const updatedTicket = await Support.findOneAndUpdate(
      { id },
      updateData,
      { new: true, runValidators: true }
    );
    
    console.log('Support ticket updated successfully:', updatedTicket.id);
    
    res.status(200).json({
      success: true,
      message: 'Support ticket updated successfully',
      data: updatedTicket
    });
  } catch (error) {
    console.error('Error updating support ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating support ticket',
      error: error.message
    });
  }
};

// @desc    Add message to support ticket (User)
// @route   POST /api/support/message/:id
// @access  Private (User)
export const addUserMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, userId } = req.body;
    
    console.log('Adding user message to ticket:', { id, message, hasFile: !!req.file });
    
    const ticket = await Support.findOne({ id });
    if (!ticket) {
      console.log('Support ticket not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found'
      });
    }
    
    // Verify the ticket belongs to the user
    if (ticket.user.userId.toString() !== userId) {
      console.log('User does not own this ticket');
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to add messages to this ticket'
      });
    }
    
    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      console.log('User not found:', userId);
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    console.log('User found:', { id: user._id, displayName: user.displayName });
    
    // Prepare message object
    let messageDocUrl = null;
    if (req.file && req.file.path) {
      const pathParts = req.file.path.split(/uploads[\\/]/);
      messageDocUrl = pathParts.length > 1 ? `/uploads/${pathParts[1].replace(/\\/g, '/')}` : req.file.path;
    }

    const newMessage = {
      message: message,
      senderType: 'user',
      senderName: user.displayName,
      attachment: req.file ? {
        name: req.file.originalname,
        size: req.file.size,
        path: messageDocUrl
      } : null,
      createdAt: new Date()
    };
    
    // Add message to messages array and set status to pending
    const updatedTicket = await Support.findOneAndUpdate(
      { id },
      { 
        $push: { messages: newMessage },
        status: 'pending', // Set back to pending when user replies
        lastUpdated: new Date()
      },
      { new: true, runValidators: true }
    );
    
    console.log('User message added successfully:', updatedTicket.id);
    
    res.status(200).json({
      success: true,
      message: 'Message sent successfully',
      data: updatedTicket
    });
  } catch (error) {
    console.error('Error adding user message:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending message',
      error: error.message
    });
  }
};

// @desc    Add message to support ticket (Admin only)
// @route   POST /api/support/reply/:id
// @access  Private (Admin)
export const addAdminReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { replyMessage } = req.body;
    
    console.log('Adding admin reply to ticket:', { id, replyMessage, hasFile: !!req.file });
    console.log('Admin user from token:', req.user);
    
    const ticket = await Support.findOne({ id });
    if (!ticket) {
      console.log('Support ticket not found:', id);
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found'
      });
    }
    
    console.log('Support ticket found:', ticket.id);
    
    // Get admin user info
    let adminUser;
    if (req.user.id === 'hardcoded-admin-id') {
      // Handle hardcoded admin user
      adminUser = {
        _id: 'hardcoded-admin-id',
        name: req.user.name || 'Super Admin',
        email: req.user.email || 'admin@aarogya.com',
        role: 'superadmin'
      };
      console.log('Using hardcoded admin user:', adminUser);
    } else {
      // Handle real admin user from database
      adminUser = await AdminUser.findById(req.user.id);
      if (!adminUser) {
        console.log('Admin user not found:', req.user.id);
        return res.status(404).json({
          success: false,
          message: 'Admin user not found'
        });
      }
      console.log('Admin user found:', { id: adminUser._id, name: adminUser.name });
    }
    
    // Prepare message object
    let replyDocUrl = null;
    if (req.file && req.file.path) {
      const pathParts = req.file.path.split(/uploads[\\/]/);
      replyDocUrl = pathParts.length > 1 ? `/uploads/${pathParts[1].replace(/\\/g, '/')}` : req.file.path;
    }

    const newMessage = {
      message: replyMessage,
      senderType: 'admin',
      senderName: adminUser.name,
      attachment: req.file ? {
        name: req.file.originalname,
        size: req.file.size,
        path: replyDocUrl
      } : null,
      createdAt: new Date()
    };
    
    // Add message to messages array
    const updatedTicket = await Support.findOneAndUpdate(
      { id },
      { 
        $push: { messages: newMessage },
        status: 'resolved', // Automatically set to resolved when admin replies
        lastUpdated: new Date()
      },
      { new: true, runValidators: true }
    );
    
    console.log('Admin reply added successfully:', updatedTicket.id);
    
    res.status(200).json({
      success: true,
      message: 'Reply sent successfully',
      data: updatedTicket
    });
  } catch (error) {
    console.error('Error adding admin reply:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding reply',
      error: error.message
    });
  }
};

// @desc    Delete support ticket (Admin only)
// @route   DELETE /api/support/delete/:id
// @access  Private (Admin)
export const deleteSupportTicket = async (req, res) => {
  try {
    const { id } = req.params;
    
    const ticket = await Support.findOne({ id });
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Support ticket not found'
      });
    }
    
    await Support.findOneAndDelete({ id });
    
    res.status(200).json({
      success: true,
      message: 'Support ticket deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting support ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting support ticket',
      error: error.message
    });
  }
};

// @desc    Get support statistics (Admin only)
// @route   GET /api/support/stats
// @access  Private (Admin)
export const getSupportStats = async (req, res) => {
  try {
    const total = await Support.countDocuments();
    const pending = await Support.countDocuments({ status: 'pending' });
    const resolved = await Support.countDocuments({ status: 'resolved' });
    const highPriority = await Support.countDocuments({ priority: 'high' });
    
    res.status(200).json({
      success: true,
      data: {
        total,
        pending,
        resolved,
        highPriority
      }
    });
  } catch (error) {
    console.error('Error fetching support stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching support statistics',
      error: error.message
    });
  }
};
