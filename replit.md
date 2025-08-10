# CRTV Studio - Replit Development Guide

## Overview

CRTV Studio is a collaborative project management application designed to streamline idea development and transform concepts into reality. It supports a role-based workflow system for Sources, Directors, Project Managers, and Producers, enhanced with AI-powered idea assessment and project management capabilities. The application aims to provide a comprehensive solution for managing creative projects from inception through to market penetration.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **Styling**: Tailwind CSS with shadcn/ui components
- **Build Tool**: Vite

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL store
- **API Design**: RESTful APIs with role-based access control

### Data Model Structure
- **IdeaObjectives**: Core submission entity for stakeholder ideas/objectives.
- **Projects**: Represents individual development phases (5 per idea).
- **Checkpoints**: Key delivery milestones (3-5 per project phase).
- **Tasks**: Granular work units linked to checkpoints.
- **ProjectTags**: Many-to-many user-project associations.
- **ProducerAssignments**: Workload and performance tracking, including HR feedback reports and producer leveling.

### Core Services
- **ProjectOrchestrationService**: Handles automated workflow generation (5-stage CRTV workflow with tasks and checkpoints).
- **StorageV2**: Enhanced data access layer with workflow operations.
- **OpenAI Integration**: AI assessment, task suggestions, project brief generation, and social media profile analysis for producer skill evaluation.
- **Real-time Notification System**: WebSocket-based notifications with a comprehensive notification service and UI.

### Workflow Structure
The application orchestrates a 5-stage project workflow:
1.  **Idea Inception & Validation**
2.  **Product & Brand Design**
3.  **Campaign Development**
4.  **Campaign Production**
5.  **Launch & Market Penetration**

### Key Features
- **Authentication System**: Replit Auth, PostgreSQL-backed sessions, role-based user management.
- **Project Management**: Kanban-style project board, hierarchical task management, AI-powered task generation, comment system, and real-time notifications.
- **AI Integration**: GPT-4o model for idea assessment, project phase categorization, task generation, project brief creation, and producer skill evaluation via social media analysis.
- **Role-Based Workflow**: Distinct interfaces and functionalities for Stakeholders, Directors, Project Managers, Producers, and HR.
- **Mobile-First Design**: Responsive layouts and role-aware bottom navigation.
- **Performance Optimization**: N+1 query elimination, virtual scrolling, optimistic updates, pagination, and caching.

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection.
- **drizzle-orm**: Database ORM and query builder.
- **express**: Web framework for API server.
- **@tanstack/react-query**: Server state management.
- **openai**: AI integration for idea assessment and task suggestions.
- **passport**: Authentication middleware.

### UI Dependencies
- **@radix-ui/***: Headless UI components.
- **tailwindcss**: Utility-first CSS framework.
- **lucide-react**: Icon library.
- **react-hook-form**: Form management.
- **wouter**: Lightweight routing.

### Development Dependencies
- **typescript**: Type checking.
- **vite**: Build tool and dev server.
- **tsx**: TypeScript execution.
- **esbuild**: Fast bundler for production.