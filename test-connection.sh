#!/bin/bash

echo ""
echo "🧪 Testing MongoDB Connection..."
echo "================================"
echo ""

cd /Users/talishawhite/weave-ai-prototype/vite-project
node test-mongodb.cjs

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 SUCCESS! Now run the data migration:"
    echo ""
    echo "   cd vite-project"
    echo "   node src/database/migrate-to-mongo.cjs"
    echo ""
else
    echo ""
    echo "❌ Still having issues. Let's troubleshoot:"
    echo ""
    echo "1. Did you create the user 'weaveuser' in MongoDB Atlas?"
    echo "2. Did you wait 60 seconds after creating the user?"
    echo "3. Did you allow access from anywhere in Network Access?"
    echo "4. Did you update the .env.local file?"
    echo ""
fi

