#!/usr/bin/env node

/**
 * MongoDB Connection Tester
 * Run: node test-mongodb.cjs
 */

const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

console.log('\n🔍 Testing MongoDB Connection...\n');
console.log('Cluster:', 'cluster0.8phbhhb.mongodb.net');
console.log('Database:', process.env.DATABASE_URL?.match(/\.net\/([^?]+)/)?.[1] || 'unknown');
console.log('User:', process.env.DATABASE_URL?.match(/\/\/([^:]+):/)?.[1] || 'unknown');
console.log('\n' + '='.repeat(60) + '\n');

async function testConnection() {
  try {
    console.log('⏳ Connecting to MongoDB Atlas...');
    
    await mongoose.connect(process.env.DATABASE_URL, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 5000,
    });
    
    console.log('✅ SUCCESS! MongoDB connection established!');
    console.log('📊 Connection details:');
    console.log('   - Status: Connected');
    console.log('   - Database:', mongoose.connection.db.databaseName);
    console.log('   - Host:', mongoose.connection.host);
    
    await mongoose.connection.close();
    console.log('\n✅ All good! Your database connection is working.\n');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ CONNECTION FAILED!\n');
    console.error('Error:', error.message);
    console.error('\n🔍 Troubleshooting:\n');
    
    if (error.message.includes('Authentication failed')) {
      console.error('   Problem: Wrong username or password');
      console.error('   Solution:');
      console.error('   1. Go to MongoDB Atlas → Database Access');
      console.error('   2. Check if your user exists');
      console.error('   3. Create new user with simple password');
      console.error('   4. Update .env.local with new credentials\n');
    } else if (error.message.includes('timeout')) {
      console.error('   Problem: IP address not whitelisted or network issue');
      console.error('   Solution:');
      console.error('   1. Go to MongoDB Atlas → Network Access');
      console.error('   2. Add your IP or use 0.0.0.0/0 (allow all)');
      console.error('   3. Wait 60 seconds for changes to apply\n');
    } else {
      console.error('   Problem: Connection string might be invalid');
      console.error('   Solution:');
      console.error('   1. Go to MongoDB Atlas → Database → Connect');
      console.error('   2. Choose "Connect your application"');
      console.error('   3. Copy new connection string');
      console.error('   4. Update .env.local\n');
    }
    
    process.exit(1);
  }
}

testConnection();

