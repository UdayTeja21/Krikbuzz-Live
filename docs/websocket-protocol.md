# Krikbuzz Live — WebSocket Protocol & Reconnect Replay

## Endpoint
`ws://<host>/ws?matchId=demo&since=0`

## Event Types

### 1. Ball Event (`type: "ball"`)
```json
{
  "type": "ball",
  "seq": 101,
  "matchId": "demo",
  "innings": 1,
  "over": 12,
  "ball": 3,
  "overBall": "11.3",
  "runs": 4,
  "batterRuns": 4,
  "extras": 0,
  "extraType": null,
  "batter": "Virat Kohli",
  "nonStriker": "Suryakumar Yadav",
  "bowler": "Pat Cummins",
  "isWicket": false,
  "wicketType": null,
  "isLegal": true,
  "commentary": "FOUR! Virat Kohli finds the gap off Pat Cummins and races to the rope.",
  "aiGenerated": false,
  "createdAt": "2026-12-23T18:00:00+00:00"
}
```

### 2. Commentary Update (`type: "commentary_update"`)
Emitted asynchronously when Gemini finishes enriching a ball's commentary without blocking the live feed.

### 3. Chat Message (`type: "chat_message"`)
Broadcast to all fans connected to the match room after passing rate limiting and AI moderation.

### 4. Prediction Scored (`type: "prediction_scored"`)
Emitted when an over completes and pending predictions are scored.

## Race-Free Reconnect Synchronization
```mermaid
sequenceDiagram
    participant Client
    participant WSManager
    participant DB as PostgreSQL
    participant Redis as Redis Pub/Sub

    Client->>WSManager: Connect /ws?matchId=demo&since=104
    WSManager->>WSManager: Register client in live_subscribers (replaying=true)
    WSManager->>DB: SELECT * FROM balls WHERE match_id='demo' AND seq > 104 ORDER BY seq ASC
    DB-->>WSManager: Balls 105, 106, 107, 108 (high_water_mark=108)
    Note over Redis,WSManager: If ball 109 arrives mid-replay, it is buffered in replay_buffer
    WSManager-->>Client: Send 105, 106, 107, 108
    WSManager->>WSManager: finish_replay(108): drain buffer where seq > 108, set replaying=false
    WSManager-->>Client: Send 109 (live)
```
This guarantees **zero gaps** and **zero duplicate sequence numbers** during reconnection.
