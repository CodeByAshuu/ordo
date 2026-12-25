# Ordo — Project Overview

## Problem Statement

Physical service centers (clinics, banks, government offices, and campus desks) often rely on paper tickets or manual sign-in sheets. Customers lack visibility into their queue position and estimated wait time, while staff struggle with manual calling, skipped tickets, and fragmented coordination.

## Project Objectives

- Replace physical waiting lines with digital queue tokens.
- Provide customers with live queue visibility, people-ahead counts, and estimated wait times.
- Give staff a dedicated control desk for calling, serving, skipping, recalling, and pausing queues.
- Provide administrators with centralized queue management, staff provisioning, customer management, and real-time analytics.

## Core Features

1. **Authentication & Role-Based Access Control (RBAC)**
   - JWT-based authentication with bcrypt password hashing.
   - Three roles: `customer`, `staff`, and `admin`.
   - Public registration strictly creates `customer` accounts.
2. **Core Queue Engine**
   - Atomic token allocation using MongoDB `$inc` and unique compound indexes.
   - Duplicate active token prevention per customer per queue.
   - Queue lifecycle states: `active`, `paused`, and `closed`.
3. **Real-Time Synchronization (Socket.IO)**
   - JWT-authenticated WebSocket connections.
   - Queue-specific rooms (`queue:<queueId>`) with staff assignment verification.
4. **Role-Specific Dashboards**
   - **Customer Dashboard**: Browse/search queues, join queues, track active tokens & progress, cancel waiting tokens, and view queue history.
   - **Staff Dashboard**: View assigned queues, Call Next, Mark as Served, Skip, Recall, and Pause/Resume.
   - **Admin Dashboard**: Overview metrics, queue CRUD & staff assignment, staff directory & account creation, customer directory, and 7-day/queue-wise analytics.

## User Roles & Workflows

- **Customer**: Registers/logs in → browses active queues → joins a queue → receives sequential token → tracks live progress → cancels if needed.
- **Staff**: Logs in → selects assigned queue → calls next waiting token → recalls, marks as served, or skips → pauses/resumes queue.
- **Admin**: Logs in → creates/edits/pauses/closes queues → creates staff accounts & assigns them to queues → monitors analytics & user accounts.
