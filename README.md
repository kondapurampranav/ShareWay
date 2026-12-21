ShareWay

Better Commutes, Stronger Communities.

ShareWay is a verified community-based carpooling platform designed to connect people travelling along similar routes within trusted communities such as colleges, universities, technology parks and residential communities.

The platform enables members to share their existing or planned journeys, find suitable travel companions and split commuting expenses through a transparent contribution-sharing system.

Unlike conventional ride-hailing services, ShareWay focuses on community-driven mobility rather than commercial transportation. Its goal is to make everyday commuting more affordable, convenient and sustainable.

Features

* Community-Based Access: Verified membership ensures that only eligible community members can participate.
* Driver Commutes: Members can publish journeys with origin, destination, departure time and available seats.
* Ride Discovery and Matching: Passengers can discover suitable commutes based on their travel requirements.
* Passenger Ride Requests: Members can publish travel requirements when looking for a ride.
* Contribution Negotiation: Drivers and passengers can propose and agree on fair travel contributions.
* Booking Management: Manage ride requests, booking confirmations, cancellations and seat availability.
* Notifications: Receive updates about booking activities and contribution proposals.
* Ratings and Reports: Promote accountability and trust within the community.
* Role-Based Access Control: Separate permissions for members, community administrators and platform administrators.

Tech Stack

Layer	Technology
Frontend	React.js, Vite, Tailwind CSS
Frontend Language	JavaScript
Backend	Node.js, Express.js
Backend Language	JavaScript
Database	MySQL
ORM	Prisma
Authentication	JWT, bcrypt
API Testing	Postman
Version Control	Git and GitHub

User Roles

Role	Responsibilities
MEMBER	Publish commutes, discover rides, request bookings and negotiate contributions.
COMMUNITY_ADMIN	Manage and monitor activities within their respective communities.
PLATFORM_ADMIN	Oversee platform-level operations, communities and administrative activities.

Team Module Distribution

The project is developed collaboratively by a team of four members, with responsibilities divided into the following domains.

Member	Module	Responsibilities
Member 1	Authentication, Community and Shared Foundations	Authentication, authorization, community management and shared infrastructure.
Member 2	Driver Commutes, Recurring Schedules and Matching	Commute management, recurring journeys and passenger-driver matching.
Member 3	Passenger Requests, Bookings and Contribution Negotiation	Ride requests, booking workflows, seat management and contribution proposals.
Member 4	Notifications, Ratings, Reports and Admin Dashboard	Notifications, user ratings, reporting system and administrative dashboard.

Shared File Ownership and Rules

Certain files affect multiple modules and require coordination before modification.

File	Owner	Modification Rules
server/prisma/schema.prisma	All (Lead: Member 1)	PR required; all four members must review.
server/src/config/constants.js	Member 1	PR required; notify all members.
server/src/middleware/	Member 1	PR required.
server/src/utils/	Member 1	Discuss shared changes before modification.
client/src/context/AuthContext.jsx	Member 1	PR required.
client/src/services/api.js	Member 1	PR required.

Before Implementing Feature Modules

The team must agree on the following shared foundations:

1. Database Schema: prisma/schema.prisma — entities, relationships, constraints and enums.
2. Application Constants: server/src/config/constants.js — shared status values and application constants.
3. API Response Format: ApiError.js and ApiResponse.js — consistent error and success responses.
4. JWT Payload Structure: Standardize authentication claims (userId, role, communityId) across the application.

Getting Started

Prerequisites

* Node.js >= 18
* MySQL 8+
* npm

1. Clone the Repository

git clone <repository-url>
cd ShareWay

2. Install Dependencies

Backend:

cd server
npm install

Frontend:

cd ../client
npm install

3. Configure Environment Variables

Backend:

cd server
cp .env.example .env

Configure server/.env:

DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/shareway"
JWT_SECRET="your_secret_key"
PORT=5000

Frontend:

cd client
cp .env.example .env

Configure client/.env:

VITE_API_BASE_URL=http://localhost:5000/api

Replace the example database credentials and secrets with your local configuration.

Note: If port 5000 is already occupied, use another available port, such as 5001, and update both the backend PORT and frontend VITE_API_BASE_URL accordingly.

4. Database Setup

Navigate to the backend directory:

cd server

Run Prisma migrations:

npx prisma migrate dev --name init

Seed the database:

npx prisma db seed

5. Run the Application

Start the backend:

cd server
npm run dev

Start the frontend in another terminal:

cd client
npm run dev

Application URLs:

Service	URL
Frontend	http://localhost:5173
Backend	http://localhost:5000

Development Principles

* Community membership verification is central to platform access.
* Users can only modify resources they own or have appropriate administrative permissions for.
* Booking operations must maintain accurate seat availability.
* Concurrent booking requests must be handled safely using database transactions.
* Contribution negotiation must follow an explicit acceptance/rejection workflow.
* Authentication and authorization must be enforced on the backend, not just the frontend.

Project Vision

ShareWay aims to make daily commuting more affordable and accessible by utilizing existing travel capacity within trusted communities.

By connecting people with similar destinations and travel schedules, the platform encourages cost sharing, stronger community relationships and more efficient use of available transportation.

ShareWay — Better Commutes, Stronger Communities.
