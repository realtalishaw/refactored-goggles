# MongoDB Atlas Connection Checklist

## Step 1: Verify Database User

1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Select your project
3. Click **Database Access** in the left sidebar
4. Check if user `dylan` exists
5. If not, create a new user:
   - Click **Add New Database User**
   - Username: `dylan` (or any name)
   - Authentication Method: Password
   - Set a **simple password** (no special characters for testing)
   - Database User Privileges: **Atlas Admin** or **Read and write to any database**
   - Click **Add User**

## Step 2: Whitelist Your IP Address

1. In MongoDB Atlas, click **Network Access** in left sidebar
2. Check if your IP is listed
3. If not, click **Add IP Address**
4. Options:
   - **Allow access from anywhere**: `0.0.0.0/0` (easiest for testing, less secure)
   - **Add current IP address**: Click this button
5. Click **Confirm**
6. Wait 1-2 minutes for changes to apply

## Step 3: Get Fresh Connection String

1. In MongoDB Atlas, click **Database** in left sidebar
2. Click **Connect** on your cluster
3. Click **Connect your application**
4. Select: **Driver: Node.js**, **Version: 5.5 or later**
5. Copy the connection string
6. Replace `<password>` with your actual password
7. Replace `<database>` with `test-db-ai` (or your database name)

## Step 4: Update .env.local

```bash
# Example format:
DATABASE_URL=mongodb+srv://username:password@cluster0.8phbhhb.mongodb.net/test-db-ai?retryWrites=true&w=majority

# If password has special characters, URL-encode them:
# @ becomes %40
# # becomes %23
# $ becomes %24
# etc.
```

## Step 5: Test Connection

Run this command:
```bash
cd vite-project
node -e "const mongoose = require('mongoose'); require('dotenv').config({path:'.env.local'}); mongoose.connect(process.env.DATABASE_URL).then(() => {console.log('✅ SUCCESS!'); process.exit(0);}).catch(e => {console.error('❌ FAILED:', e.message); process.exit(1);});"
```

Expected output: `✅ SUCCESS!`

## Common Errors and Solutions

### "Authentication failed"
- ✅ Wrong password
- ✅ Special characters not URL-encoded
- ✅ User doesn't exist in Database Access
- ✅ User doesn't have correct permissions

### "Connection timeout"
- ✅ IP address not whitelisted
- ✅ Firewall blocking connection
- ✅ Wrong cluster URL

### "Database does not exist"
- ℹ️ This is OK! MongoDB creates databases automatically when you insert data

## Quick Fix (Recommended for Testing)

**Create a new user with a simple password:**

1. MongoDB Atlas → Database Access → Add New Database User
2. Username: `weave-user`
3. Password: `simplepass123` (no special chars)
4. Privileges: **Atlas Admin**
5. Add user and wait 1 minute

**Update .env.local:**
```bash
DATABASE_URL=mongodb+srv://weave-user:simplepass123@cluster0.8phbhhb.mongodb.net/test-db-ai?retryWrites=true&w=majority
```

**Test again:**
```bash
node src/database/migrate-to-mongo.cjs
```

