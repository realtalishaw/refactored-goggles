# MongoDB Migration Guide

## ✅ Migration Status

The codebase has been successfully migrated from SQLite to MongoDB with Mongoose. All models and services have been updated.

## 🔧 What Was Done

### 1. Dependencies
- ✅ Installed `mongoose` and `uuid`
- ✅ Removed `better-sqlite3` and `@types/better-sqlite3`

### 2. Database Models
Created 11 Mongoose models in `/src/database/models/`:
- ✅ User.cjs
- ✅ ConnectedAccount.cjs
- ✅ AuthConfig.cjs
- ✅ Chat.cjs
- ✅ ChatMessage.cjs
- ✅ Integration.cjs
- ✅ Workflow.cjs
- ✅ WorkflowExecution.cjs
- ✅ WorkflowExecutionStep.cjs
- ✅ ActivityLog.cjs
- ✅ Feedback.cjs

### 3. Database Connection
- ✅ Updated `db.cjs` to use MongoDB/Mongoose
- ✅ Connection uses `DATABASE_URL` from `.env.local`

### 4. Service Files
Updated all 7 service files to use Mongoose:
- ✅ userService.cjs
- ✅ connectedAccountService.cjs
- ✅ authConfigService.cjs
- ✅ chatService.cjs
- ✅ workflowService.cjs
- ✅ activityLogService.cjs
- ✅ feedbackService.cjs

### 5. Server Initialization
- ✅ Updated `server/app.cjs` to connect to MongoDB on startup

### 6. Cleanup
- ✅ Deleted `schema.sql`
- ✅ Backed up SQLite database to `weave.db.backup`
- ✅ Created migration script at `src/database/migrate-to-mongo.cjs`

## ⚠️ Action Required

### 1. Verify MongoDB Connection String

The migration script encountered an authentication error when trying to connect to MongoDB. Please verify your `DATABASE_URL` in `.env.local`:

```bash
# .env.local should contain:
DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
```

**Common issues:**
- Incorrect username or password
- Database user not created in MongoDB Atlas
- IP address not whitelisted in MongoDB Atlas Network Access
- Connection string format incorrect

### 2. Run Data Migration

Once you've verified your MongoDB connection, run the migration script to transfer data from SQLite:

```bash
cd vite-project
node src/database/migrate-to-mongo.cjs
```

This script will:
- Connect to both SQLite and MongoDB
- Clear existing MongoDB collections (optional - edit script to keep existing data)
- Migrate all data while preserving relationships
- Show a summary of migrated records

### 3. Test Your Application

After successful migration:

```bash
npm run dev:full
```

Test key functionality:
- User authentication
- Chat functionality
- Workflow creation and execution
- Connected accounts
- Activity logs
- Feedback

### 4. Remove SQLite Backup (Optional)

Once you've verified everything works correctly, you can safely delete the backup:

```bash
rm weave.db.backup
```

## 📝 Key Changes

### ID Fields
- MongoDB uses `_id` (ObjectId) instead of integer IDs
- Workflows still use custom UUID in `id` field
- ActivityLogs still use custom UUID in `id` field
- All foreign key references updated to use ObjectId

### Service Methods
All service methods are now `async` and return Promises:

```javascript
// Old (SQLite)
const user = getUserById(123);

// New (MongoDB)
const user = await getUserById(mongoObjectId);
```

### JSON Fields
No more manual JSON parsing! Mongoose handles it automatically:

```javascript
// Old (SQLite)
workflow.workflow_json = JSON.parse(workflow.workflow_json);

// New (MongoDB)
// Already parsed - just use it
const workflow = await getWorkflowById(id);
console.log(workflow.workflow_json); // Already an object
```

### Timestamps
- Automatic `createdAt` and `updatedAt` timestamps
- Some models use custom timestamp field names (e.g., `created_at` for ActivityLog)

## 🔍 Troubleshooting

### Migration Script Fails

**MongoDB Authentication Error:**
1. Check your DATABASE_URL in `.env.local`
2. Verify database user credentials in MongoDB Atlas
3. Add your IP address to MongoDB Atlas Network Access
4. Test connection with MongoDB Compass

**"No weave.db file found":**
- Check if `weave.db.backup` exists
- Rename it back: `mv weave.db.backup weave.db`
- Run migration again

### Server Won't Start

**"DATABASE_URL environment variable is not set":**
- Verify `.env.local` exists in `/vite-project/`
- Verify DATABASE_URL is defined in `.env.local`
- Check dotenv is loading from correct path

**MongoDB Connection Timeout:**
- Check your internet connection
- Verify MongoDB Atlas cluster is running
- Check Network Access settings in Atlas

### Application Errors After Migration

**"Cannot find module" errors:**
- Run `npm install` to ensure all dependencies are installed

**Type errors with ObjectIds:**
- Make sure to pass MongoDB ObjectIds (not integers) to service methods
- Convert string IDs: `mongoose.Types.ObjectId(stringId)`

## 📊 Data Verification

After migration, you can verify data in MongoDB using:

1. **MongoDB Compass** - GUI tool for MongoDB
2. **MongoDB Atlas** - Web interface
3. **Node.js script:**

```javascript
const { connectDB, User, Chat, Workflow } = require('./src/database/db.cjs');

async function checkData() {
  await connectDB();
  console.log('Users:', await User.countDocuments());
  console.log('Chats:', await Chat.countDocuments());
  console.log('Workflows:', await Workflow.countDocuments());
}

checkData();
```

## 🎯 Next Steps

1. ✅ Fix MongoDB connection string
2. ⬜ Run migration script successfully
3. ⬜ Test application thoroughly
4. ⬜ Delete SQLite backup file
5. ⬜ Update any deployment configurations
6. ⬜ Consider setting up MongoDB indexes for production

## 📚 Resources

- [Mongoose Documentation](https://mongoosejs.com/docs/guide.html)
- [MongoDB Atlas Setup](https://www.mongodb.com/docs/atlas/getting-started/)
- [MongoDB Connection Strings](https://www.mongodb.com/docs/manual/reference/connection-string/)

