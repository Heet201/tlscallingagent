#!/bin/bash

# Kill any existing ssh tunnel processes to a.pinggy.io to avoid conflicts
pkill -f "ssh.*a.pinggy.io"

echo "Starting Pinggy tunnel on port 3000..."
rm -f tunnel.log

# Start the tunnel in the background
script -q -c "ssh -p 443 -o StrictHostKeyChecking=no -R 80:localhost:3000 a.pinggy.io" tunnel.log > /dev/null &

# Wait for the HTTPS URL to be generated
echo -n "Waiting for public HTTPS URL"
URL=""
for i in {1..20}; do
    echo -n "."
    sleep 1
    if [ -f tunnel.log ]; then
        URL=$(grep -o -E "https://[a-zA-Z0-9.-]+\.pinggy-free\.link|https://[a-zA-Z0-9.-]+\.pinggy\.net" tunnel.log | head -n 1)
        if [ ! -z "$URL" ]; then
            echo ""
            break
        fi
    fi
done

if [ -z "$URL" ]; then
    echo ""
    echo "Error: Failed to obtain public URL from Pinggy."
    echo "Check tunnel.log for details:"
    cat tunnel.log
    exit 1
fi

echo "Success! Tunnel is live at: $URL"

# Create or update .env file
if [ -f .env ]; then
    # Remove existing APP_URL if present
    grep -v "^APP_URL=" .env > .env.tmp
    mv .env.tmp .env
else
    # Copy from example if .env doesn't exist
    cp .env.example .env
    # Remove MY_APP_URL placeholder
    grep -v "^APP_URL=" .env > .env.tmp
    mv .env.tmp .env
fi

# Append the new APP_URL
echo "APP_URL=\"$URL\"" >> .env
echo "Updated .env file with APP_URL."

# Suggest server restart
echo ""
echo "Please restart your backend server so it picks up the new APP_URL!"
