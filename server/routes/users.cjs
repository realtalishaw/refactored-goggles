const express = require('express');
const router = express.Router();

// Import user service functions
const { 
  createUser, 
  getUserByClerkId, 
  updateUser, 
  userExists,
  getAllUsers
} = require('../../src/database/userService.cjs');

// Create or update user endpoint
router.post('/api/users/sync', async (req, res) => {
  try {
    const { clerk_user_id, email, first_name, last_name } = req.body;
    
    if (!clerk_user_id) {
      return res.status(400).json({ error: 'clerk_user_id is required' });
    }
    
    // Check if user already exists
    const existingUser = await getUserByClerkId(clerk_user_id);
    
    if (existingUser) {
      // Update existing user
      const updatedUser = await updateUser(existingUser.id, {
        email,
        first_name,
        last_name
      });
      res.json({ user: updatedUser, created: false });
    } else {
      // Create new user
      const newUser = await createUser({
        clerk_user_id,
        email,
        first_name,
        last_name
      });
      res.json({ user: newUser, created: true });
    }
  } catch (error) {
    console.error('Error syncing user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user by Clerk ID endpoint
router.get('/api/users/:clerk_user_id', async (req, res) => {
  try {
    const { clerk_user_id } = req.params;
    const user = await getUserByClerkId(clerk_user_id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user by Clerk ID (alternative endpoint)
router.get('/api/users/clerk/:clerkId', async (req, res) => {
  try {
    const { clerkId } = req.params;
    console.log('Looking up user with Clerk ID:', clerkId);
    
    if (!clerkId) {
      return res.status(400).json({ error: 'Clerk ID is required' });
    }

    const user = await getUserByClerkId(clerkId);
    console.log('Found user:', user);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new user
router.post('/api/users', async (req, res) => {
  try {
    const { clerk_user_id, email, first_name, last_name } = req.body;
    console.log('Creating user with data:', { clerk_user_id, email, first_name, last_name });
    
    if (!clerk_user_id) {
      return res.status(400).json({ error: 'Clerk user ID is required' });
    }

    // Check if user already exists
    const existingUser = await getUserByClerkId(clerk_user_id);
    if (existingUser) {
      console.log('User already exists:', existingUser);
      return res.json(existingUser);
    }

    const user = await createUser({
      clerk_user_id,
      email,
      first_name,
      last_name
    });
    
    console.log('Created new user:', user);
    res.status(201).json(user);
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
