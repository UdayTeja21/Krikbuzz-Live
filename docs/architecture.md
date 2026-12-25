# Krikbuzz Live — System Architecture

## Overview
Krikbuzz Live is a real-time cricket broadcasting, prediction, fan chat, and AI analytics platform built with **React + TypeScript + Vite** on the frontend, **FastAPI + SQLAlchemy 2.0 + PostgreSQL** on the backend, **Redis Pub/Sub** for multi-instance event distribution, and **Google Gemini** for AI services.

## Single-Instance vs Multi-Instance Architecture
- **Single-Instance Mode**: One Uvicorn/FastAPI process handles HTTP REST endpoints, WebSocket connections, and the background `SimulatorRunner` for the `demo` match. Events are persisted to PostgreSQL and published via Redis Pub/Sub (with automatic `FakeRedis` fallback in local dev if Redis is not running).
- **Multi-Instance Mode**: Multiple FastAPI/Uvicorn replicas sit behind a Layer-7 load balancer (Nginx / Envoy / AWS ALB with WebSocket upgrade support).
  - **Distributed Simulator Lock**: Only one replica acquires the Redis distributed lock (`lock:simulator:demo`) to run the `demo` match simulator, preventing duplicate deliveries.
  - **Cross-Instance Fan-out**: When the simulator (or chat service) persists an event, it publishes to Redis Pub/Sub channel `match:{match_id}:events`. Every backend replica subscribes to `match:*:events` and broadcasts to its own locally connected WebSocket clients.

## Component Flow
1. **Live Ball Simulator (`app/simulator/engine.py`)**: Generates realistic cricket deliveries every 3 seconds, computes legal/illegal balls, extras, strike rotation, and over/innings transitions, and commits to PostgreSQL **before** publishing.
2. **WebSocket Manager (`app/websocket/manager.py`)**: Handles `/ws?matchId=demo&since=0` with race-free replay/live synchronization.
3. **AI Services (`app/ai/`)**:
   - **Ball-by-Ball Commentary**: Runs asynchronously after ball broadcast so AI latency never blocks live delivery.
   - **Ask the Match**: Queries PostgreSQL for live match stats, passes structured context to Gemini, and validates numeric claims against DB facts.
   - **Chat Moderation**: Independent moderation service with rate limiting (5 msgs/10s) and strict fallback rules.
   - **Innings Summary**: Generates a 3-highlight summary when an innings completes.
