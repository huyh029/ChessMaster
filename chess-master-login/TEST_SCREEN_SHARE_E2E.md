# End-to-End Screen Share Testing Guide

## Overview
This guide helps you test the complete screen sharing functionality between the BroadcastPage (streamer) and WatchPage (viewer).

## Prerequisites
1. Backend server running on port 5000
2. Frontend running on port 3000 (or your dev server)
3. Two browser windows/tabs or different browsers

## Test Steps

### Step 1: Start Backend Server
```bash
cd be
npm run dev
```
Verify server is running and shows "Server running on port 5000"

### Step 2: Start Frontend
```bash
cd chess-master-login
npm run dev
```

### Step 3: Create Test Live Matches
```bash
cd be
node test-create-live-match.js
```
This creates test matches that will appear in the WatchPage.

### Step 4: Test Screen Sharing

#### Browser Window 1 (Streamer):
1. Open http://localhost:3000
2. Login with any account
3. Navigate to "Broadcast" page
4. Click "Start Stream"
5. Click "Screen Share" button
6. Allow screen sharing permissions when prompted
7. You should see:
   - Screen preview showing your actual screen
   - "Screen sharing started!" message in chat
   - Console logs showing WebRTC connection

#### Browser Window 2 (Viewer):
1. Open http://localhost:3000 (new tab/window)
2. Login with any account  
3. Navigate to "Watch" page
4. You should see live matches listed
5. Click "Watch Screen (Demo)" on any match
6. You should see:
   - Screen share modal opens
   - Either real stream (if streamer is sharing) or demo content
   - Console logs showing WebRTC viewer connection

### Expected Results

#### When Working Correctly:
- **Streamer side**: Screen preview shows actual screen content
- **Viewer side**: Can see the streamer's screen in real-time
- **Console logs**: Show WebRTC signaling messages
- **Chat**: Shows viewer join/leave notifications

#### Current Status (Demo Mode):
- **Streamer side**: Screen sharing works, WebRTC signaling connects
- **Viewer side**: Shows demo content with animated chess board
- **Backend**: WebRTC signaling is fully functional (all tests pass)
- **Frontend**: Basic WebRTC connection established, needs full peer-to-peer implementation

## Troubleshooting

### No Live Matches Showing:
- Run `node test-create-live-match.js` in the `be` folder
- Check backend server is running
- Check browser console for API errors

### Screen Share Permission Denied:
- Make sure you're using HTTPS or localhost
- Check browser permissions for screen sharing
- Try different browser (Chrome/Firefox/Edge)

### WebRTC Connection Issues:
- Check browser console for WebRTC errors
- Verify both streamer and viewer are connected to same backend
- Check firewall/network settings

### Demo Content Instead of Real Stream:
- This is expected behavior currently
- Real peer-to-peer WebRTC streaming requires additional implementation
- The signaling server is working, but full WebRTC peer connection needs completion

## Technical Notes

### What's Working:
✅ WebRTC signaling server (backend)
✅ Screen capture API (frontend)
✅ Socket.io communication
✅ Live match detection
✅ Basic WebRTC connection setup

### What Needs Implementation:
🔄 Full WebRTC peer-to-peer connection
🔄 Stream forwarding from streamer to viewers
🔄 Real-time video transmission
🔄 Multiple viewer support
🔄 Stream quality controls

### Architecture:
```
Streamer Browser → Screen Capture API → WebRTC → Signaling Server
                                                        ↓
Viewer Browser ← WebRTC Peer Connection ← Socket.io ← Server
```

The foundation is solid - the signaling server works perfectly and can coordinate between streamers and viewers. The next step is implementing the full WebRTC peer connection to transmit actual video data.