# CRTV Studio - AI-Powered Project Management Platform

A comprehensive AI-powered project management platform that transforms complex collaboration into intuitive, streamlined workflows. The system leverages advanced diagnostic capabilities, real-time communication, and intelligent project management to enhance team productivity and engagement.

## 🚀 Features

### Core Capabilities
- **AI-Powered Project Orchestration** - Automatic conversion of ideas into structured 5-stage workflows
- **Role-Based Dashboard System** - Tailored experiences for Stakeholders, Directors, Project Managers, and Producers
- **Real-Time Collaboration** - WebSocket-powered notifications and live updates
- **Intelligent Producer Assessment** - AI-driven skill evaluation across 14 creative specializations
- **Advanced Project Visualization** - Optimized performance with virtual scrolling and batch loading

### Workflow Management
- **5-Stage CRTV Workflow**:
  1. Idea Inception & Validation
  2. Product & Brand Design
  3. Campaign Development
  4. Campaign Production
  5. Launch & Market Penetration

### AI Integration
- **OpenAI GPT-4** integration for intelligent insights
- **Automated Task Generation** based on project phases
- **Quality Assessment** with feasibility and market potential scoring
- **Skill-Based Task Assignment** using producer capabilities

## 🛠 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** + shadcn/ui components
- **Wouter** for client-side routing
- **TanStack Query** for server state management
- **Vite** for development and build tooling

### Backend
- **Node.js** with Express.js
- **PostgreSQL** with Drizzle ORM
- **OpenAI API** integration
- **WebSocket** for real-time communication
- **Authentication** with session management

### Database
- **PostgreSQL** with Neon serverless connection
- **Drizzle ORM** for type-safe database operations
- **Comprehensive schema** supporting complex workflow relationships

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/jeromegreenjr-ideas/Crtv-V1-replit-.git
   cd Crtv-V1-replit-
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file with:
   ```
   DATABASE_URL=your_postgresql_connection_string
   OPENAI_API_KEY=your_openai_api_key
   SESSION_SECRET=your_session_secret
   ```

4. **Push database schema**
   ```bash
   npm run db:push
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

## 🏗 Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Application pages
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utility functions
├── server/                # Express.js backend
│   ├── auth/              # Authentication services
│   ├── routes/            # API route handlers
│   ├── services/          # Business logic services
│   └── storage.ts         # Database access layer
├── shared/                # Shared types and schemas
│   └── schema.ts          # Drizzle database schema
└── docs/                  # Documentation
```

## 🎯 Usage

### For Stakeholders
1. Submit ideas and objectives through the intuitive onboarding flow
2. Monitor project progress across all 5 workflow stages
3. Access comprehensive project reports and analytics

### For Producers
1. Complete skill assessments for optimal task matching
2. Manage assigned tasks through the producer dashboard
3. Update task progress and collaborate in real-time

### For Project Managers
1. Oversee project orchestration and resource allocation
2. Monitor team performance and project health
3. Coordinate cross-functional collaboration

## 🔧 Development

### Available Scripts
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run check` - Type checking
- `npm run db:push` - Push schema changes to database

### Database Management
- Uses Drizzle ORM for type-safe database operations
- Schema defined in `shared/schema.ts`
- Migrations handled via `npm run db:push`

## 🚀 Deployment

The application is designed for deployment on modern platforms with:
- Node.js 18+ support
- PostgreSQL database
- Environment variable configuration
- Production build optimization

## 📊 Performance Features

- **N+1 Query Elimination** - Batch loading for optimal database performance
- **Virtual Scrolling** - Handle 1000+ projects without performance impact
- **Optimistic Updates** - Real-time UI updates with fallback handling
- **Caching Layer** - In-memory caching with TTL support
- **Performance Monitoring** - Built-in metrics tracking

## 🤖 AI Features

- **Intelligent Project Planning** - Automated breakdown of complex ideas
- **Skill-Based Matching** - AI-powered producer-task assignment
- **Quality Scoring** - Comprehensive idea assessment metrics
- **Social Media Analysis** - Professional profile integration for enhanced assessments

## 📄 License

MIT License - see LICENSE file for details

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

For support and questions, please open an issue in this repository.

---

Built with ❤️ by the CRTV Studio team